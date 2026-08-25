import { describe, expect, it } from "vitest";
import {
  InvalidSaveGameV8Error,
  ProtectedV7SaveError,
  UnsupportedNewerSaveGameV8Error,
  decodeSaveGameV8,
  decodeSaveGameV8State,
  encodeSaveGameV8,
  Simulation,
  createSaveGameV8,
  validateCivilizationState,
  validateCivilizationDefinition,
  validateSaveGameV8,
  type ValidatedCivilizationState
} from "../src";
import type { CapabilityId } from "../src/domain/civilization-model";
import type { CivilizationDefinitionPort } from "../src";
import { CivilizationSimulation } from "../src/systems/civilization-simulation";
import { createSimulationSaveGameV8 } from "../src/persistence/save-v8-simulation-projection";
import { TEST_SIMULATION_CONTENT } from "./fixtures/test-simulation-content";
import {
  createCivilization,
  createV8Save,
  prepareOutpost,
  prepareQualified,
  TEST_CIVILIZATION_DEFINITION,
  TEST_HQ_PROJECT,
  TEST_HQ_TARGET,
  TEST_OUTPOST_TARGET,
  TEST_PLANK
} from "./fixtures/civilization-definition";

describe("SaveGame V8 domain boundary", () => {
  it("drops expired diagnostic output ticks when projecting a current save", () => {
    const civilization = createCivilization();
    const simulation = new Simulation(
      civilization.state().seed,
      TEST_SIMULATION_CONTENT
    );
    expect(simulation.placeBuilding(
      "building.belt",
      { x: 1, y: 0 },
      0
    ).ok).toBe(true);
    const base = simulation.toSave();
    civilization.tickSteps(1_000);
    const state = civilization.state();
    const projected = createSimulationSaveGameV8(
      {
        ...base,
        tick: state.tick,
        buildingRuntime: base.buildingRuntime.map((runtime) => ({
          ...runtime,
          outputTicks: [600, 601, 999]
        }))
      },
      state,
      TEST_CIVILIZATION_DEFINITION,
      TEST_SIMULATION_CONTENT
    );

    expect(projected.buildingRuntime[0]?.outputTicks).toEqual([601, 999]);
  });

  it("protects V7 raw bytes exactly, including whitespace and key order", () => {
    const raw = ' \n { "z": 1, "schemaVersion": 7, "a": 2 } \n ';
    try {
      decodeSaveGameV8(raw, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT);
      throw new Error("expected protected V7");
    } catch (error) {
      expect(error).toBeInstanceOf(ProtectedV7SaveError);
      expect((error as ProtectedV7SaveError).rawBytes).toBe(raw);
    }
  });

  it("fails closed for malformed, future, missing dependency, bad reference, and half-state saves", () => {
    expect(() => decodeSaveGameV8("{", TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
    expect(() => decodeSaveGameV8('{"schemaVersion":9}', TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow(UnsupportedNewerSaveGameV8Error);
    const save = createV8Save(createCivilization());
    expect(() => (validateSaveGameV8 as unknown as (...args: unknown[]) => unknown)(save, undefined, TEST_SIMULATION_CONTENT)).toThrow();
    expect(() => (validateSaveGameV8 as unknown as (...args: unknown[]) => unknown)(save, TEST_CIVILIZATION_DEFINITION, undefined)).toThrow();
    expect(() => validateSaveGameV8({ ...save, headquarters: { ...save.headquarters, id: "headquarters.bad" } }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
    expect(() => validateSaveGameV8({ ...save, worldBounds: { ...save.worldBounds, maxX: save.worldBounds.maxX + 1 } }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
    expect(() => validateSaveGameV8({ ...save, worldBounds: { ...save.worldBounds, minX: save.worldBounds.minX - 1 } }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
    expect(() => validateSaveGameV8({ ...save, worldBounds: { ...save.worldBounds, minY: save.worldBounds.minY - 1 } }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
    expect(() => validateSaveGameV8({ ...save, worldBounds: { ...save.worldBounds, maxY: save.worldBounds.maxY + 1 } }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
    expect(() => validateSaveGameV8({ ...save, headquarters: { ...save.headquarters, position: { x: 1, y: 0 } } }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
    expect(() => validateSaveGameV8({ ...save, headquarters: { ...save.headquarters, position: { x: 0, y: 1 } } }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
    expect(() => validateSaveGameV8({
      ...save,
      supplyTargets: save.supplyTargets.map((target) => target.targetId === TEST_HQ_TARGET
        ? { ...target, phase: "sustained" as const }
        : target)
    }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
    expect(() => validateSaveGameV8({ ...save, settlement: { ...save.settlement, position: { x: 0, y: 8 } } }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
    expect(() => validateSaveGameV8({ ...save, settlement: { ...save.settlement, position: { x: 12, y: 0 } } }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
    expect(() => validateCivilizationDefinition({ ...TEST_CIVILIZATION_DEFINITION, settlement: { ...TEST_CIVILIZATION_DEFINITION.settlement, position: { x: 50, y: 8 } } })).toThrow();
    expect(() => validateCivilizationDefinition({ ...TEST_CIVILIZATION_DEFINITION, settlement: { ...TEST_CIVILIZATION_DEFINITION.settlement, position: { x: 0, y: 0 } } })).toThrow();
    expect(() => validateCivilizationDefinition({ ...TEST_CIVILIZATION_DEFINITION, settlement: { ...TEST_CIVILIZATION_DEFINITION.settlement, footprint: [{ x: 100, y: 0 }] } })).toThrow();
    expect(() => validateCivilizationDefinition({ ...TEST_CIVILIZATION_DEFINITION, initialEraId: "era.frontier" })).toThrow();
    expect(() => validateCivilizationDefinition({
      ...TEST_CIVILIZATION_DEFINITION,
      transition: { ...TEST_CIVILIZATION_DEFINITION.transition, requiredHeadquartersLevelId: TEST_CIVILIZATION_DEFINITION.headquarters.initialLevelId }
    })).toThrow();
    expect(() => validateCivilizationDefinition({
      ...TEST_CIVILIZATION_DEFINITION,
      headquarters: { ...TEST_CIVILIZATION_DEFINITION.headquarters, requiredTechnologyId: "technology.other" }
    })).toThrow();
    expect(() => validateSaveGameV8({ ...save, headquarters: { ...save.headquarters, levelId: TEST_CIVILIZATION_DEFINITION.headquarters.awakenedLevelId } }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
  });

  it("accepts Fireseed empty grants and Frontier exact grants, but rejects partial or extra grants", () => {
    const fireseed = createV8Save(createCivilization());
    expect(fireseed.grantedCapabilityIds).toEqual([]);
    expect(fireseed.activeObjectiveIds).toEqual([]);
    expect(validateSaveGameV8(fireseed, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toEqual(fireseed);

    const frontierSimulation = createCivilization();
    prepareQualified(frontierSimulation);
    expect(frontierSimulation.authorizeEraTransition().ok).toBe(true);
    const frontier = createV8Save(frontierSimulation);
    expect(frontier.grantedCapabilityIds).toEqual(["capability.frontier.outpost-operations"]);
    expect(frontier.activeObjectiveIds).toEqual(["objective.frontier.maintain-outpost"]);
    expect(validateSaveGameV8(frontier, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toEqual(frontier);
    expect(() => validateSaveGameV8({ ...frontier, grantedCapabilityIds: [] }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
    expect(() => validateSaveGameV8({ ...fireseed, grantedCapabilityIds: ["capability.frontier.outpost-operations"] }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
    expect(() => validateSaveGameV8({ ...frontier, grantedCapabilityIds: ["capability.frontier.outpost-operations", "capability.frontier.extra"] }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
  });

  it("accepts every registered era in an ordered seven-era chain", () => {
    const advancedEraIds = [
      "steam",
      "electric",
      "automation",
      "planetary",
      "starseed"
    ] as const;
    let fromEraId = TEST_CIVILIZATION_DEFINITION.transition.toEraId;
    const advancedTransitions: NonNullable<CivilizationDefinitionPort["advancedTransitions"]> =
      advancedEraIds.map((eraSlug) => {
        const toEraId = `era.${eraSlug}` as const;
        const transition = {
          transitionId: `era-transition.${fromEraId.slice(4)}-to-${eraSlug}-test` as const,
          fromEraId,
          toEraId,
          automaticFacts: [
            {
              kind: "technology.completed" as const,
              technologyId: `technology.${fromEraId.slice(4)}.test` as const
            }
          ],
          commitGrants: {
            buildingIds: [],
            revealedResourceNodeIds: [],
            initialSelectedTechnologyId: `technology.${eraSlug}.test` as const,
            capabilityIds: [`capability.${eraSlug}.test`]
          }
        };
        fromEraId = toEraId;
        return transition;
      });
    const definition: CivilizationDefinitionPort = {
      ...TEST_CIVILIZATION_DEFINITION,
      advancedTransitions
    };
    validateCivilizationDefinition(definition);

    const frontierSimulation = createCivilization();
    prepareQualified(frontierSimulation);
    expect(frontierSimulation.authorizeEraTransition().ok).toBe(true);
    const frontier = createV8Save(frontierSimulation);
    const reachedCapabilities: CapabilityId[] = [
      ...TEST_CIVILIZATION_DEFINITION.transition.grantedCapabilityIds
    ];

    expect(validateSaveGameV8(frontier, definition, TEST_SIMULATION_CONTENT).activeEraId)
      .toBe("era.frontier");
    for (const transition of advancedTransitions) {
      reachedCapabilities.push(
        ...transition.commitGrants.capabilityIds.map((id) => id as CapabilityId)
      );
      const save = {
        ...frontier,
        activeEraId: transition.toEraId,
        readyEraId: null,
        grantedCapabilityIds: [...reachedCapabilities]
      };
      const validated = validateSaveGameV8(save, definition, TEST_SIMULATION_CONTENT);
      expect(validated.activeEraId).toBe(transition.toEraId);
      expect(decodeSaveGameV8State(
        encodeSaveGameV8(validated, definition, TEST_SIMULATION_CONTENT),
        definition,
        TEST_SIMULATION_CONTENT
      ).civilizationState.activeEraId).toBe(transition.toEraId);
    }

    expect(() => validateSaveGameV8({
      ...frontier,
      activeEraId: "era.unknown"
    }, definition, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
    expect(() => validateSaveGameV8({
      ...frontier,
      activeEraId: "era.steam"
    }, definition, TEST_SIMULATION_CONTENT)).toThrow(InvalidSaveGameV8Error);
  });

  it("binds validated state to its definition and freezes an independent deep copy", () => {
    const source = createCivilization();
    prepareOutpost(source);
    expect(source.acceptTargetedDelivery(TEST_OUTPOST_TARGET, TEST_PLANK, 6).ok).toBe(true);
    const input = source.state();
    const validated = validateCivilizationState(input, TEST_CIVILIZATION_DEFINITION);
    expect(validated).not.toBe(input);
    expect(Object.isFrozen(validated)).toBe(true);
    expect(Object.isFrozen(validated.worldBounds)).toBe(true);
    expect(Object.isFrozen(validated.headquarters.position)).toBe(true);
    expect(Object.isFrozen(validated.headquarters.project)).toBe(true);
    expect(Object.isFrozen(validated.headquarters.project?.cost)).toBe(true);
    expect(Object.isFrozen(validated.settlement.project)).toBe(true);
    expect(Object.isFrozen(validated.settlement.project?.contributedItems)).toBe(true);
    expect(Object.isFrozen(validated.supplyTargets)).toBe(true);
    expect(Object.isFrozen(validated.supplyTargets[0])).toBe(true);
    const sustainedTarget = validated.supplyTargets.find((target) => target.targetId === TEST_OUTPOST_TARGET);
    expect(Object.isFrozen(sustainedTarget)).toBe(true);
    expect(Object.isFrozen(sustainedTarget?.deliveries)).toBe(true);
    expect(Object.isFrozen(sustainedTarget?.deliveries[0])).toBe(true);
    writeValue(input.settlement.position, "x", 99);
    expect(validated.settlement.position.x).toBe(TEST_CIVILIZATION_DEFINITION.settlement.position.x);
    expect(() => writeValue(validated, "activeEraId", "era.frontier")).toThrow();
    expect(() => (validated.grantedCapabilityIds as string[]).push("capability.fake")).toThrow();
    expect(() => writeValue(validated.headquarters.position, "x", 99)).toThrow();
    expect(() => writeValue(validated.headquarters, "levelId", TEST_CIVILIZATION_DEFINITION.headquarters.initialLevelId)).toThrow();
    expect(() => writeValue(validated.headquarters.project ?? {}, "status", "waiting-materials")).toThrow();
    expect(() => writeValue(validated.settlement.position, "x", 99)).toThrow();
    expect(() => writeValue(validated.settlement, "stageId", TEST_CIVILIZATION_DEFINITION.settlement.dormantStageId)).toThrow();
    expect(() => writeValue(validated.settlement.project?.cost[0] ?? {}, "amount", 999)).toThrow();
    expect(() => writeValue(sustainedTarget ?? {}, "status", "paused")).toThrow();
    expect(() => (sustainedTarget?.deliveries as unknown as unknown[]).push({ tick: 1, itemId: TEST_PLANK, amount: 1 })).toThrow();
    expect(validated.activeEraId).toBe(TEST_CIVILIZATION_DEFINITION.transition.fromEraId);

    const alternateDefinition = {
      ...TEST_CIVILIZATION_DEFINITION,
      settlement: {
        ...TEST_CIVILIZATION_DEFINITION.settlement,
        position: { x: 13, y: 8 }
      }
    };
    expect(() => CivilizationSimulation.fromValidatedState(alternateDefinition, validated)).toThrow();
    const base = { ...new Simulation(validated.seed, TEST_SIMULATION_CONTENT).toSave(), tick: validated.tick };
    expect(() => createSaveGameV8({ state: validated, base }, alternateDefinition, TEST_SIMULATION_CONTENT)).toThrow();
    expect(() => createSaveGameV8({ state: validated, base: { ...base, seed: validated.seed + 1 } }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow();
    expect(() => createSaveGameV8({ state: validated, base: { ...base, tick: validated.tick + 1 } }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toThrow();
    expect(CivilizationSimulation.fromValidatedState(TEST_CIVILIZATION_DEFINITION, validated).state()).toEqual(validated);
  });

  it("enforces public state era, project, and supply half-state invariants", () => {
    const readySimulation = createCivilization();
    prepareQualified(readySimulation);
    const readyState = readySimulation.state();
    expect(() => validateCivilizationState({ ...readyState, readyEraId: null }, TEST_CIVILIZATION_DEFINITION)).toThrow();
    const incompleteState = createCivilization().state();
    expect(() => validateCivilizationState({
      ...incompleteState,
      readyEraId: TEST_CIVILIZATION_DEFINITION.transition.toEraId
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();
    expect(() => validateCivilizationState({
      ...readyState,
      grantedCapabilityIds: ["capability.frontier.outpost-operations"]
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();
    expect(() => validateCivilizationState({
      ...readyState,
      supplyTargets: readyState.supplyTargets.map((target) => target.targetId === TEST_OUTPOST_TARGET
        ? { ...target, status: "qualified" as const, qualifiedTicks: 0 }
        : target)
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();
    expect(() => validateCivilizationState({
      ...readyState,
      headquarters: { ...readyState.headquarters, levelId: "headquarters-level.unknown" as typeof readyState.headquarters.levelId }
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();

    const frontierSimulation = createCivilization();
    prepareQualified(frontierSimulation);
    expect(frontierSimulation.authorizeEraTransition().ok).toBe(true);
    const frontierState = frontierSimulation.state();
    const frontierTarget = frontierState.supplyTargets.find((target) => target.targetId === TEST_OUTPOST_TARGET);
    const frontierCases = [
      { ...frontierState, completedTechnologyIds: [] },
      { ...frontierState, headquarters: { ...frontierState.headquarters, levelId: TEST_CIVILIZATION_DEFINITION.headquarters.initialLevelId } },
      { ...frontierState, settlement: { ...frontierState.settlement, stageId: TEST_CIVILIZATION_DEFINITION.settlement.dormantStageId } },
      {
        ...frontierState,
        supplyTargets: frontierState.supplyTargets.map((target) => target.targetId === TEST_OUTPOST_TARGET
          ? { ...target, qualifiedTicks: TEST_CIVILIZATION_DEFINITION.settlement.sustainedSupply.qualificationTicks - 1 }
          : target)
      }
    ];
    frontierCases.forEach((candidate) => {
      expect(() => validateCivilizationState(candidate, TEST_CIVILIZATION_DEFINITION)).toThrow();
    });
    expect(frontierTarget).toBeDefined();

    const targetParameterCases = [
      { targetRatePerMinute: 19 },
      { measurementWindowTicks: 399 },
      { qualificationTicksRequired: 199 },
      { graceTicksAllowed: 79 }
    ];
    targetParameterCases.forEach((change) => {
      expect(() => validateCivilizationState({
        ...readyState,
        supplyTargets: readyState.supplyTargets.map((target) => target.targetId === TEST_OUTPOST_TARGET
          ? { ...target, ...change }
          : target)
      }, TEST_CIVILIZATION_DEFINITION)).toThrow();
    });
    expect(() => validateCivilizationState({
      ...readyState,
      supplyTargets: readyState.supplyTargets.map((target) => target.targetId === TEST_OUTPOST_TARGET
        ? { ...target, status: "grace" as const, graceTicks: 0, interruptionReason: "below-target-rate" as const }
        : target)
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();
    expect(() => validateCivilizationState({
      ...readyState,
      supplyTargets: readyState.supplyTargets.map((target) => target.targetId === TEST_OUTPOST_TARGET
        ? { ...target, status: "paused" as const, graceTicks: 80, interruptionReason: "grace-expired" as const }
        : target)
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();
    expect(() => validateCivilizationState({
      ...readyState,
      supplyTargets: readyState.supplyTargets.map((target) => target.targetId === TEST_OUTPOST_TARGET
        ? { ...target, status: "qualified" as const, interruptionReason: "below-target-rate" as const }
        : target)
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();
    expect(() => validateCivilizationState({
      ...readyState,
      supplyTargets: readyState.supplyTargets.map((target) => target.targetId === TEST_OUTPOST_TARGET
        ? { ...target, deliveries: [{ tick: readyState.tick + 1, itemId: TEST_PLANK as typeof target.itemId, amount: 6 }] }
        : target)
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();
    expect(() => validateCivilizationState({
      ...readyState,
      supplyTargets: readyState.supplyTargets.map((target) => target.targetId === TEST_OUTPOST_TARGET
        ? { ...target, deliveries: [{ tick: readyState.tick, itemId: "item.other" as typeof target.itemId, amount: 6 }] }
        : target)
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();
    expect(() => validateCivilizationState({
      ...readyState,
      supplyTargets: readyState.supplyTargets.map((target) => target.targetId === TEST_OUTPOST_TARGET
        ? { ...target, deliveries: [{ tick: readyState.tick, itemId: TEST_PLANK as typeof target.itemId, amount: 0 }] }
        : target)
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();

    const construction = createCivilization();
    expect(construction.authorizeConstruction(TEST_HQ_PROJECT.projectId, TEST_HQ_TARGET).ok).toBe(true);
    const constructionState = construction.state();
    expect(() => validateCivilizationState({
      ...constructionState,
      supplyTargets: constructionState.supplyTargets.map((target) => target.targetId === TEST_HQ_TARGET
        ? { ...target, phase: "sustained" as const }
        : target)
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();
    expect(() => validateCivilizationState({
      ...constructionState,
      completedTechnologyIds: []
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();
    expect(() => validateCivilizationState({
      ...constructionState,
      headquarters: {
        ...constructionState.headquarters,
        project: constructionState.headquarters.project
          ? { ...constructionState.headquarters.project, status: "constructing", progressTicks: constructionState.headquarters.project.completionTicks, contributedItems: constructionState.headquarters.project.cost.map((stack) => ({ ...stack })) }
          : null
      }
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();
    expect(() => validateCivilizationState({
      ...constructionState,
      headquarters: {
        ...constructionState.headquarters,
        project: constructionState.headquarters.project
          ? { ...constructionState.headquarters.project, contributedItems: [] }
          : null
      }
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();

    const dormantState = createCivilization().state();
    expect(() => validateCivilizationState({
      ...dormantState,
      supplyTargets: dormantState.supplyTargets.map((target) => target.targetId === TEST_OUTPOST_TARGET
        ? { ...target, phase: "construction" as const }
        : target)
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();
    const completedSettlement = createCivilization();
    prepareOutpost(completedSettlement);
    const completedSettlementState = completedSettlement.state();
    expect(() => validateCivilizationState({
      ...completedSettlementState,
      settlement: {
        ...completedSettlementState.settlement,
        project: completedSettlementState.settlement.project
          ? { ...completedSettlementState.settlement.project, status: "completed", contributedItems: [{ itemId: TEST_PLANK, amount: 5 }] }
          : null
      }
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();
    expect(() => validateCivilizationState({
      ...dormantState,
      settlement: {
        ...dormantState.settlement,
        project: {
          ...TEST_CIVILIZATION_DEFINITION.settlement.project,
          status: "waiting-materials",
          contributedItems: TEST_CIVILIZATION_DEFINITION.settlement.project.cost.map((stack) => ({ itemId: stack.itemId, amount: 0 })),
          progressTicks: 0
        }
      },
      supplyTargets: dormantState.supplyTargets.map((target) => target.targetId === TEST_OUTPOST_TARGET
        ? { ...target, phase: "construction" as const }
        : target)
    }, TEST_CIVILIZATION_DEFINITION)).toThrow();
  });

  it("round-trips a Frontier save after supply loss without rolling back grants", () => {
    const simulation = createCivilization();
    prepareQualified(simulation);
    expect(simulation.authorizeEraTransition().ok).toBe(true);
    simulation.drainEvents();
    simulation.tickSteps(280);
    expect(simulation.snapshot()).toMatchObject({
      activeEraId: TEST_CIVILIZATION_DEFINITION.transition.toEraId,
      readyEraId: null,
      supplyTargets: expect.arrayContaining([expect.objectContaining({ targetId: TEST_OUTPOST_TARGET, status: "paused" })])
    });
    const save = createV8Save(simulation);
    const encoded = encodeSaveGameV8(save, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT);
    const decoded = decodeSaveGameV8State(encoded, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT);
    expect(decoded.civilizationState.activeEraId).toBe(TEST_CIVILIZATION_DEFINITION.transition.toEraId);
    expect(decoded.civilizationState.readyEraId).toBeNull();
    expect(decoded.civilizationState.grantedCapabilityIds).toEqual(TEST_CIVILIZATION_DEFINITION.transition.grantedCapabilityIds);
    expect(decoded.civilizationState.activeObjectiveIds).toEqual(TEST_CIVILIZATION_DEFINITION.transition.grantedObjectiveIds);
    const restored = CivilizationSimulation.fromValidatedState(TEST_CIVILIZATION_DEFINITION, decoded.civilizationState);
    expect(restored.acceptTargetedDelivery(TEST_OUTPOST_TARGET, TEST_PLANK, 6).ok).toBe(true);
    restored.tickSteps(1);
    const resumedEventTypes = restored.drainEvents().map(({ event }) => event.type);
    expect(resumedEventTypes).not.toContain("era.transition-authorized");
    expect(resumedEventTypes).not.toContain("era.activated");
    expect(resumedEventTypes).not.toContain("content.unlocked");
    expect(restored.snapshot().activeEraId).toBe(TEST_CIVILIZATION_DEFINITION.transition.toEraId);
  });

  it("continues nextEventId monotonically after decode and validated restore", () => {
    const simulation = createCivilization();
    expect(simulation.authorizeConstruction(TEST_HQ_PROJECT.projectId, TEST_HQ_TARGET).ok).toBe(true);
    const first = simulation.acceptTargetedDelivery(TEST_HQ_TARGET, TEST_PLANK, 1);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const save = createV8Save(simulation);
    const encoded = encodeSaveGameV8(save, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT);
    const decoded = decodeSaveGameV8State(encoded, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT);
    const restored = CivilizationSimulation.fromValidatedState(TEST_CIVILIZATION_DEFINITION, decoded.civilizationState);
    const originalNext = simulation.acceptTargetedDelivery(TEST_HQ_TARGET, TEST_PLANK, 1);
    const restoredNext = restored.acceptTargetedDelivery(TEST_HQ_TARGET, TEST_PLANK, 1);
    expect(originalNext.ok).toBe(true);
    expect(restoredNext.ok).toBe(true);
    if (originalNext.ok && restoredNext.ok) {
      expect(restoredNext.events[0]?.eventId).toBeGreaterThan(first.events[0]?.eventId ?? 0);
      expect(restoredNext.events[0]?.eventId).toBe(originalNext.events[0]?.eventId);
      expect(restored.nextEventId).toBe(simulation.nextEventId);
    }
  });

  it("prunes runtime and canonical delivery history to the definition window", () => {
    const simulation = createCivilization();
    prepareOutpost(simulation);
    expect(simulation.acceptTargetedDelivery(TEST_OUTPOST_TARGET, TEST_PLANK, 6).ok).toBe(true);
    simulation.tickSteps(401);
    expect(simulation.supplyTarget(TEST_OUTPOST_TARGET)?.deliveryCountInWindow).toBe(0);

    simulation.tickSteps(79);
    const state = simulation.state();
    const dirty = {
      ...state,
      supplyTargets: state.supplyTargets.map((target) => target.targetId === TEST_OUTPOST_TARGET
        ? { ...target, deliveries: [{ tick: 0, itemId: TEST_PLANK as (typeof target)["itemId"], amount: 6 }, { tick: state.tick, itemId: TEST_PLANK as (typeof target)["itemId"], amount: 6 }] }
        : target)
    };
    const validated = validateCivilizationState(dirty, TEST_CIVILIZATION_DEFINITION);
    const save = createV8SaveFromValidated(validated, simulation.tick);
    expect(save.supplyTargets.find((target) => target.targetId === TEST_OUTPOST_TARGET)?.deliveries).toEqual([
      { tick: simulation.tick, itemId: TEST_PLANK, amount: 6 }
    ]);
    const encoded = encodeSaveGameV8(save, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT);
    expect(decodeSaveGameV8(encoded, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT)).toEqual(save);
  });

  it("rejects a raw unvalidated state at the production restore boundary", () => {
    const rawState = createCivilization().state();
    expect(() => CivilizationSimulation.fromValidatedState(
      TEST_CIVILIZATION_DEFINITION,
      rawState as unknown as ValidatedCivilizationState
    )).toThrow("validator output");
  });
});

function createV8SaveFromValidated(
  state: ValidatedCivilizationState,
  tick: number
) {
  const base = {
    ...new Simulation(state.seed, TEST_SIMULATION_CONTENT).toSave(),
    tick
  };
  return createSaveGameV8({ state, base }, TEST_CIVILIZATION_DEFINITION, TEST_SIMULATION_CONTENT);
}

function writeValue(target: object, key: string, value: unknown): void {
  (target as Record<string, unknown>)[key] = value;
}
