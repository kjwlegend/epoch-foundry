import { describe, expect, it } from "vitest";
import { runCivilizationBridgeTransaction } from "../src/systems/civilization-bridge-transaction";
import { runSimulationTickTransaction } from "../src/systems/simulation-tick-transaction";
import { Simulation } from "../src";
import { compileSimulationContent, createItemCounts } from "../src/domain/simulation-content";
import { createBuildingCounts } from "../src/domain/simulation-content-counts";
import { createInitialProgression } from "../src/systems/progression-system";
import { createCivilization } from "./fixtures/civilization-definition";
import {
  BRIDGE_SIMULATION_CONTENT,
  CIVILIZATION_BRIDGE_COMPOSITION,
  CIVILIZATION_BRIDGE_DEFINITION,
  CONTROLLED_OBJECTIVE_TECHNOLOGY_MAPPING
} from "./fixtures/civilization-bridge-definition";
import { bridgeCandidate, HQ_RECEIVER } from "./fixtures/civilization-bridge-route";
import { advanceUntil, placeBridgeWoodAndConverterRoutes } from "./fixtures/civilization-bridge-route";

describe("bridge failure atomicity", () => {
  it("keeps a valid candidate while locally rejecting a wrong item", () => {
    const civ = createCivilization();
    expect(civ.authorizeConstruction(
      CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.projectId,
      CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.targetId
    ).ok).toBe(true);
    const result = runCivilizationBridgeTransaction({
      state: civ.state(),
      definition: CIVILIZATION_BRIDGE_DEFINITION,
      bridge: CIVILIZATION_BRIDGE_DEFINITION,
      candidates: [
        bridgeCandidate(HQ_RECEIVER, 1),
        bridgeCandidate(HQ_RECEIVER, 2, "item.raw-material")
      ],
      legacyHubAvailable: true
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.diagnostics.map((entry) => entry.ok)).toEqual([false, true]);
    expect(result.state.headquarters.project?.contributedItems[0]?.amount).toBe(1);
  });

  it("discards the entire private draft on post-validation failure", () => {
    const civ = createCivilization();
    expect(civ.authorizeConstruction(
      CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.projectId,
      CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.targetId
    ).ok).toBe(true);
    const before = civ.state();
    const result = runCivilizationBridgeTransaction({
      state: before,
      definition: CIVILIZATION_BRIDGE_DEFINITION,
      bridge: CIVILIZATION_BRIDGE_DEFINITION,
      candidates: [bridgeCandidate(HQ_RECEIVER, 1)],
      legacyHubAvailable: true,
      forceValidationFailure: true
    });
    expect(result).toMatchObject({ ok: false, reason: "whole-tick-invariant-failed", events: [] });
    expect(civ.state()).toEqual(before);
  });

  it("does not publish a corrupted production tick before the full draft validates", () => {
    const simulation = new Simulation(47, BRIDGE_SIMULATION_CONTENT, {
      composition: CIVILIZATION_BRIDGE_COMPOSITION,
      objectiveTechnologyMapping: CONTROLLED_OBJECTIVE_TECHNOLOGY_MAPPING
    });
    placeBridgeWoodAndConverterRoutes(simulation);
    advanceUntil(simulation, () => Boolean(simulation.civilizationSnapshot()?.completedTechnologyIds.length), "forced rollback fixture mapping");
    const internal = simulation as unknown as Record<string, any>;
    const beforeSnapshot = simulation.snapshot();
    const beforeCivilization = simulation.civilizationSnapshot();
    const beforeSave = simulation.serializeSaveGameV8();
    const beforeDiagnostics = simulation.civilizationBridgeDiagnostics();
    simulation.drainEvents();
    simulation.drainCivilizationEvents();
    const corruptions: readonly ((draft: any) => void)[] = [
      (draft) => {
        draft.progression.currentObjectiveId = "objective.corrupt";
      },
      (draft) => {
        const firstKey = draft.buildingRuntime.keys().next().value as string | undefined;
        if (firstKey) draft.buildingRuntime.delete(firstKey);
      },
      (draft) => {
        draft.civilizationState = null;
      },
      (draft) => {
        draft.domainEvents.push({ type: "item.delivered" });
      },
      (draft) => {
        draft.civilizationEvents.push({
          eventId: 1,
          tick: simulation.tick + 1,
          sequenceInTick: 0,
          event: { type: "item.delivered" }
        });
      }
    ];
    for (const corruptDraft of corruptions) {
      expect(() => runSimulationTickTransaction({
        seed: simulation.seed,
        tick: simulation.tick + 1,
        content: BRIDGE_SIMULATION_CONTENT,
        compiledContent: internal.compiledContent ?? compileSimulationContent(BRIDGE_SIMULATION_CONTENT),
        buildings: internal.buildings,
        buildingRuntime: internal.buildingRuntime,
        progression: internal.progression,
        delivered: internal.deliveredValue,
        deliveredByItem: internal.deliveredByItemValue ?? createItemCounts(BRIDGE_SIMULATION_CONTENT),
        nextItemId: internal.nextItemId,
        deliveryRecords: internal.deliveryRecords,
        buildingCounts: internal.worldIndex.buildingCounts(),
        bridgeComposition: internal.bridgeCompositionValue,
        objectiveTechnologyMapping: internal.objectiveTechnologyMappingValue,
        civilizationState: internal.civilizationStateValue,
        afterDraft: corruptDraft
      })).toThrow();
    }
    expect(simulation.tick).toBe(beforeSnapshot.tick);
    expect(simulation.snapshot()).toEqual(beforeSnapshot);
    expect(simulation.civilizationSnapshot()).toEqual(beforeCivilization);
    expect(simulation.serializeSaveGameV8()).toBe(beforeSave);
    expect(simulation.civilizationBridgeDiagnostics()).toEqual(beforeDiagnostics);
    expect(simulation.drainEvents()).toEqual([]);
    expect(simulation.drainCivilizationEvents()).toEqual([]);
  });

  it("commits a same-tick valid physical delivery while retaining a locally rejected raw item", () => {
    const simulation = new Simulation(48, BRIDGE_SIMULATION_CONTENT, {
      composition: CIVILIZATION_BRIDGE_COMPOSITION,
      objectiveTechnologyMapping: CONTROLLED_OBJECTIVE_TECHNOLOGY_MAPPING
    });
    placeBridgeWoodAndConverterRoutes(simulation);
    advanceUntil(simulation, () => Boolean(simulation.civilizationSnapshot()?.completedTechnologyIds.length), "same-tick fixture mapping");
    expect(simulation.authorizeCivilizationConstruction(CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.projectId)?.ok).toBe(true);
    simulation.drainEvents();
    simulation.drainCivilizationEvents();
    let observed = false;
    for (let index = 0; index <= 700; index += 1) {
      const beforeSnapshot = simulation.snapshot();
      const beforeAmount = simulation.civilizationSnapshot()?.headquarters.project?.contributedItems[0]?.amount ?? 0;
      simulation.tickSteps(1);
      const tickEvents = simulation.drainEvents();
      const allDiagnostics = simulation.civilizationBridgeDiagnostics();
      const diagnostics = allDiagnostics.filter((entry) =>
        entry.targetId === CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.targetId
      );
      if (!diagnostics.some((entry) => entry.ok) || !diagnostics.some((entry) => !entry.ok)) continue;
      const accepted = diagnostics.find((entry) => entry.ok)!;
      const rejected = diagnostics.find((entry) => !entry.ok)!;
      expect(allDiagnostics.map((entry) => entry.order)).toEqual(
        allDiagnostics.map((_entry, index) => index)
      );
      expect(new Set(allDiagnostics.map((entry) => entry.order)).size).toBe(allDiagnostics.length);
      for (const diagnostic of diagnostics) {
        expect(diagnostic.tick).toBe(simulation.tick);
        expect(diagnostic.targetId).toBe(CIVILIZATION_BRIDGE_DEFINITION.headquarters.project.targetId);
        expect(diagnostic.receiver).toEqual({
          receiverDefinitionId: "building.hub",
          anchor: { x: 0, y: 0 },
          inputPortId: "input.all"
        });
      }
      expect(accepted.accountingPath).toBe("construction");
      expect(accepted.sourceRetained).toBe(false);
      expect(accepted.source).toEqual({ position: { x: -1, y: 0 }, portId: "output.front" });
      expect(rejected.source).toEqual({ position: { x: 0, y: 1 }, portId: "output.front" });
      expect(rejected.order).toBe(allDiagnostics.indexOf(rejected));
      expect(rejected.reason).toBe("wrong-item");
      expect(rejected.itemId).toBe("item.wood");
      expect(rejected.sourceRetained).toBe(true);
      const acceptedCount = diagnostics.filter((entry) => entry.ok && entry.accountingPath === "construction").length;
      expect(acceptedCount).toBeGreaterThanOrEqual(1);
      const afterAmount = simulation.civilizationSnapshot()?.headquarters.project?.contributedItems[0]?.amount ?? 0;
      expect(afterAmount - beforeAmount).toBe(acceptedCount);
      expect(simulation.snapshot().delivered - beforeSnapshot.delivered).toBe(
        tickEvents.filter(({ event }) => event.type === "item.delivered").length
      );
      expect(tickEvents.filter(({ event }) => event.type === "item.delivered")).toHaveLength(0);
      for (const acceptedDiagnostic of diagnostics.filter((entry) => entry.ok)) {
        expect(simulation.snapshot().buildings.some((building) =>
          "item" in building && building.item?.id === acceptedDiagnostic.itemInstanceId
        )).toBe(false);
      }
      const rejectedSource = simulation.getBuilding({ x: 0, y: 1 });
      expect(rejectedSource?.kind).toBe("extractor");
      if (rejectedSource?.kind === "extractor") {
        expect(rejectedSource.outputQueue.some((item) => item.id === rejected.itemInstanceId)).toBe(true);
      }
      const copiedDiagnostics = simulation.civilizationBridgeDiagnostics() as any[];
      const diagnosticJson = JSON.stringify(copiedDiagnostics);
      const first = copiedDiagnostics[0];
      if (first?.source && first.receiver) {
        first.source.position.x = 999;
        first.receiver.anchor.x = 999;
      }
      expect(JSON.stringify(simulation.civilizationBridgeDiagnostics())).toBe(diagnosticJson);
      observed = true;
      break;
    }
    expect(observed).toBe(true);
  });
});

function civState() {
  return createCivilization().state();
}
