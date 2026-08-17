import { describe, expect, expectTypeOf, it } from "vitest";
import * as publicApi from "../src";
import type {
  CivilizationCommand
} from "../src/domain/civilization-model";
import type {
  CivilizationDefinitionPort,
  CivilizationLogisticsBridgeDefinitionPort,
  CivilizationReceiverBindingDefinition,
  GridPosition,
  ItemId,
  SimulationContent
} from "../src";
import {
  validateCivilizationLogisticsBridgeDefinition
} from "../src";
import type {
  BridgeDeliveryClassification,
  BridgeReceiverRuntimeState,
  BridgeTargetRuntimeState
} from "../src/domain/civilization-logistics-bridge-classification";
import {
  classifyBridgeDelivery
} from "../src/domain/civilization-logistics-bridge-classification";
import type {
  PhysicalReceiverEndpoint,
  TransportDeliveryCandidate
} from "../src/domain/civilization-logistics-bridge-contract";
import {
  resolveBridgeDelivery
} from "../src/domain/civilization-logistics-bridge-resolution";
import type {
  BridgeDeliveryPlanEntry,
  BridgeTickPlan
} from "../src/domain/civilization-logistics-bridge-order";
import {
  compareBridgeDeliveryPlanEntries,
  createBridgeTickPlan,
  sortBridgeDeliveryPlanEntries
} from "../src/domain/civilization-logistics-bridge-order";
import { TEST_CIVILIZATION_DEFINITION } from "./fixtures/civilization-definition";
import { TEST_SIMULATION_CONTENT } from "./fixtures/test-simulation-content";

const BRIDGE_ITEM = "item.wood-plank" as ItemId;
const HQ_ANCHOR = TEST_CIVILIZATION_DEFINITION.headquarters.position;
const OUTPOST_ANCHOR = TEST_CIVILIZATION_DEFINITION.settlement.position;
const HQ_TARGET = TEST_CIVILIZATION_DEFINITION.headquarters.project.targetId;
const OUTPOST_TARGET = TEST_CIVILIZATION_DEFINITION.settlement.project.targetId;

const HQ_BINDING: CivilizationReceiverBindingDefinition = {
  receiverDefinitionId: TEST_CIVILIZATION_DEFINITION.headquarters.buildingId,
  anchor: HQ_ANCHOR,
  inputPortId: "input.all",
  targetId: HQ_TARGET,
  acceptedItemIds: [BRIDGE_ITEM]
};

const OUTPOST_BINDING: CivilizationReceiverBindingDefinition = {
  receiverDefinitionId: TEST_CIVILIZATION_DEFINITION.settlement.definitionId,
  anchor: OUTPOST_ANCHOR,
  inputPortId: "input.primary",
  targetId: OUTPOST_TARGET,
  acceptedItemIds: [BRIDGE_ITEM]
};

const BRIDGE_DEFINITION: CivilizationLogisticsBridgeDefinitionPort = {
  ...TEST_CIVILIZATION_DEFINITION,
  receiverBindings: [HQ_BINDING, OUTPOST_BINDING]
};

const TEST_BRIDGE_CONTENT: SimulationContent = {
  ...TEST_SIMULATION_CONTENT,
  itemIds: [...TEST_SIMULATION_CONTENT.itemIds, BRIDGE_ITEM]
};

type ConstructionTargetState = Extract<
  BridgeTargetRuntimeState,
  { readonly phase: "construction" }
>;
type SustainedTargetState = Extract<
  BridgeTargetRuntimeState,
  { readonly phase: "sustained" }
>;
type UnavailableTargetState = Extract<
  BridgeTargetRuntimeState,
  { readonly phase: "unavailable" }
>;

const SOURCE = {
  position: { x: -3, y: 2 },
  portId: "output.front"
} as const;

function candidate(
  receiver: PhysicalReceiverEndpoint,
  itemId: ItemId = BRIDGE_ITEM,
  itemInstanceId = 11
): TransportDeliveryCandidate {
  return {
    source: SOURCE,
    receiver,
    item: { id: itemInstanceId, itemId }
  };
}

function receiver(
  binding: CivilizationReceiverBindingDefinition
): PhysicalReceiverEndpoint {
  return {
    receiverDefinitionId: binding.receiverDefinitionId,
    anchor: binding.anchor,
    inputPortId: binding.inputPortId
  };
}

function constructionState(
  remainingItems: ConstructionTargetState["remainingItems"] = [
    { itemId: BRIDGE_ITEM, amount: 1 }
  ],
  available = true,
  targetId: string = OUTPOST_TARGET
): ConstructionTargetState {
  return {
    targetId: targetId as ConstructionTargetState["targetId"],
    phase: "construction",
    available,
    remainingItems
  };
}

function sustainedState(
  available = true,
  targetId: string = OUTPOST_TARGET
): SustainedTargetState {
  return {
    targetId: targetId as SustainedTargetState["targetId"],
    phase: "sustained",
    available
  };
}

function unavailableState(
  targetId: string = OUTPOST_TARGET
): UnavailableTargetState {
  return {
    targetId: targetId as UnavailableTargetState["targetId"],
    phase: "unavailable",
    available: false
  };
}

function hqRuntime(
  bindingState: BridgeReceiverRuntimeState["bindingState"],
  target: BridgeTargetRuntimeState = constructionState(undefined, true, HQ_TARGET)
): BridgeReceiverRuntimeState {
  return {
    receiverDefinitionId: HQ_BINDING.receiverDefinitionId,
    anchor: HQ_BINDING.anchor,
    inputPortId: HQ_BINDING.inputPortId,
    bindingState,
    target
  };
}

function outpostRuntime(target: BridgeTargetRuntimeState): BridgeReceiverRuntimeState {
  return {
    receiverDefinitionId: OUTPOST_BINDING.receiverDefinitionId,
    anchor: OUTPOST_BINDING.anchor,
    inputPortId: OUTPOST_BINDING.inputPortId,
    bindingState: "active",
    target
  };
}

function resolveOk(input: TransportDeliveryCandidate) {
  const result = resolveBridgeDelivery(BRIDGE_DEFINITION, input);
  if (!result.ok) throw new Error(`fixture resolution failed: ${result.reason}`);
  return result;
}

function classify(
  input: TransportDeliveryCandidate,
  receiverState: BridgeReceiverRuntimeState,
  itemAvailability: "at-source" | "already-consumed" | "missing" = "at-source"
): BridgeDeliveryClassification {
  return classifyBridgeDelivery(BRIDGE_DEFINITION, resolveOk(input).identity, {
    receiverStates: [receiverState],
    legacyHubAvailable: true,
    itemAvailability
  });
}

describe("civilization logistics bridge B-stage contract", () => {
  it("root-exports only the C schema and validator, not low-level D callables", () => {
    expectTypeOf<CivilizationLogisticsBridgeDefinitionPort>().toExtend<
      CivilizationDefinitionPort
    >();
    expectTypeOf<CivilizationReceiverBindingDefinition>().toMatchTypeOf<{
      receiverDefinitionId: string;
      anchor: GridPosition;
      inputPortId: string;
      targetId: string;
      acceptedItemIds: readonly string[];
    }>();
    expect(Object.keys(HQ_BINDING).sort()).toEqual([
      "acceptedItemIds",
      "anchor",
      "inputPortId",
      "receiverDefinitionId",
      "targetId"
    ]);
    expect(publicApi).not.toHaveProperty("resolveBridgeDelivery");
    expect(publicApi).not.toHaveProperty("classifyBridgeDelivery");
    expect(publicApi).not.toHaveProperty("createBridgeTickPlan");
  });

  it("validates the injected definition/content pair and rejects version or item drift", () => {
    expect(
      validateCivilizationLogisticsBridgeDefinition(BRIDGE_DEFINITION, TEST_BRIDGE_CONTENT)
    ).toBe(BRIDGE_DEFINITION);
    expect(() =>
      validateCivilizationLogisticsBridgeDefinition(
        BRIDGE_DEFINITION,
        { ...TEST_BRIDGE_CONTENT, contentVersion: "content.drift" }
      )
    ).toThrow("content version drift");
    expect(() =>
      validateCivilizationLogisticsBridgeDefinition(
        BRIDGE_DEFINITION,
        { ...TEST_BRIDGE_CONTENT, rulesetVersion: "ruleset.drift" }
      )
    ).toThrow("ruleset version drift");
    expect(() =>
      validateCivilizationLogisticsBridgeDefinition(
        BRIDGE_DEFINITION,
        { ...TEST_BRIDGE_CONTENT, itemIds: TEST_SIMULATION_CONTENT.itemIds }
      )
    ).toThrow("phase item is missing");
  });

  it("derives receiver IDs and anchors from injected definitions, not MVP literals", () => {
    const customBuildingId = "building.core" as const;
    const customSettlementId = "settlement.frontier-01" as const;
    const customDefinition: CivilizationLogisticsBridgeDefinitionPort = {
      ...BRIDGE_DEFINITION,
      headquarters: {
        ...BRIDGE_DEFINITION.headquarters,
        buildingId: customBuildingId,
        position: { x: -7, y: 9 }
      },
      settlement: {
        ...BRIDGE_DEFINITION.settlement,
        definitionId: customSettlementId,
        position: { x: 20, y: -4 }
      },
      receiverBindings: [
        {
          ...HQ_BINDING,
          receiverDefinitionId: customBuildingId,
          anchor: { x: -7, y: 9 }
        },
        {
          ...OUTPOST_BINDING,
          receiverDefinitionId: customSettlementId,
          anchor: { x: 20, y: -4 }
        }
      ]
    };
    const customContent: SimulationContent = {
      ...TEST_BRIDGE_CONTENT,
      buildings: TEST_BRIDGE_CONTENT.buildings.map((building) =>
        building.id === "building.hub"
          ? { ...building, id: customBuildingId }
          : building
      )
    };
    expect(
      validateCivilizationLogisticsBridgeDefinition(customDefinition, customContent)
    ).toBe(customDefinition);
  });

  it("fails closed for empty, one-sided, duplicate, or third receiver bindings", () => {
    const cases: readonly CivilizationReceiverBindingDefinition[][] = [
      [],
      [HQ_BINDING],
      [OUTPOST_BINDING],
      [HQ_BINDING, HQ_BINDING],
      [HQ_BINDING, { ...OUTPOST_BINDING, receiverDefinitionId: "building.belt" }],
      [OUTPOST_BINDING, OUTPOST_BINDING],
      [HQ_BINDING, OUTPOST_BINDING, { ...OUTPOST_BINDING, inputPortId: "input.other" }]
    ];
    for (const receiverBindings of cases) {
      expect(() =>
        validateCivilizationLogisticsBridgeDefinition(
          { ...BRIDGE_DEFINITION, receiverBindings },
          TEST_BRIDGE_CONTENT
        )
      ).toThrow();
    }
  });

  it("calls the existing civilization validator before bridge-specific validation", () => {
  const invalidBase = {
      ...BRIDGE_DEFINITION,
      worldBounds: { ...BRIDGE_DEFINITION.worldBounds, minX: 1000 },
      receiverBindings: []
    } as CivilizationLogisticsBridgeDefinitionPort;
    expect(() =>
      validateCivilizationLogisticsBridgeDefinition(invalidBase, TEST_BRIDGE_CONTENT)
    ).toThrow("Civilization world bounds are invalid");
  });

  it("keeps HQ port validation receiver-scoped and settlement port ownership explicit", () => {
    expect(() =>
      validateCivilizationLogisticsBridgeDefinition(
        {
          ...BRIDGE_DEFINITION,
          receiverBindings: [
            { ...HQ_BINDING, inputPortId: "output.front" },
            OUTPOST_BINDING
          ]
        },
        TEST_BRIDGE_CONTENT
      )
    ).toThrow("HQ input port");
    expect(() =>
      validateCivilizationLogisticsBridgeDefinition(
        {
          ...BRIDGE_DEFINITION,
          receiverBindings: [
            HQ_BINDING,
            { ...OUTPOST_BINDING, inputPortId: "" }
          ]
        },
        TEST_BRIDGE_CONTENT
      )
    ).toThrow("invalid reference");
    expect(() =>
      validateCivilizationLogisticsBridgeDefinition(
        {
          ...BRIDGE_DEFINITION,
          receiverBindings: [
            HQ_BINDING,
            { ...OUTPOST_BINDING, inputPortId: null as unknown as string }
          ]
        },
        TEST_BRIDGE_CONTENT
      )
    ).toThrow("invalid reference");

    // B intentionally does not prove settlement input.primary through the
    // unrelated hub input.all. Exact settlementId+anchor+inputPortId is a C
    // Content/Scenario hard gate, not a global Sim port-name lookup.
    const globalCollision = {
      ...BRIDGE_DEFINITION,
      receiverBindings: [HQ_BINDING, { ...OUTPOST_BINDING, inputPortId: "input.all" }]
    };
    expect(
      validateCivilizationLogisticsBridgeDefinition(globalCollision, TEST_BRIDGE_CONTENT)
    ).toBe(globalCollision);
  });

  it("rejects HQ/settlement endpoint and phase-item drift", () => {
    const driftCases: readonly CivilizationLogisticsBridgeDefinitionPort[] = [
      {
        ...BRIDGE_DEFINITION,
        receiverBindings: [
          { ...HQ_BINDING, anchor: { x: 1, y: 1 } },
          OUTPOST_BINDING
        ]
      },
      {
        ...BRIDGE_DEFINITION,
        receiverBindings: [
          { ...HQ_BINDING, targetId: OUTPOST_TARGET },
          OUTPOST_BINDING
        ]
      },
      {
        ...BRIDGE_DEFINITION,
        receiverBindings: [
          { ...HQ_BINDING, acceptedItemIds: [] },
          OUTPOST_BINDING
        ]
      },
      {
        ...BRIDGE_DEFINITION,
        receiverBindings: [
          HQ_BINDING,
          { ...OUTPOST_BINDING, acceptedItemIds: ["item.processed-material"] }
        ]
      },
      {
        ...BRIDGE_DEFINITION,
        receiverBindings: [
          HQ_BINDING,
          { ...OUTPOST_BINDING, acceptedItemIds: [BRIDGE_ITEM, "item.processed-material"] }
        ]
      },
      {
        ...BRIDGE_DEFINITION,
        receiverBindings: [
          { ...HQ_BINDING, acceptedItemIds: [BRIDGE_ITEM, BRIDGE_ITEM] },
          OUTPOST_BINDING
        ]
      }
    ];
    for (const definition of driftCases) {
      expect(() =>
        validateCivilizationLogisticsBridgeDefinition(definition, TEST_BRIDGE_CONTENT)
      ).toThrow();
    }
  });

  it("resolves target identity before classifying item acceptance", () => {
    const input = candidate(receiver(HQ_BINDING), "item.processed-material");
    const resolved = resolveBridgeDelivery(BRIDGE_DEFINITION, input);
    expect(resolved).toMatchObject({ ok: true });
    if (!resolved.ok) throw new Error("expected endpoint resolution");
    expect(resolved.identity).toEqual({
      itemInstanceId: input.item.id,
      itemId: input.item.itemId,
      source: input.source,
      target: input.receiver,
      targetId: HQ_TARGET
    });
    const rejected = classifyBridgeDelivery(BRIDGE_DEFINITION, resolved.identity, {
      receiverStates: [hqRuntime("active")],
      legacyHubAvailable: true,
      itemAvailability: "at-source"
    });
    expect(rejected).toMatchObject({
      ok: false,
      reason: "wrong-item",
      sourceItemDisposition: "retained",
      legacyFallback: false,
      identity: resolved.identity
    });
  });

  it("keeps HQ precedence: active rejects wrong item, inactive/completed use legacy once", () => {
    const wrongItem = candidate(receiver(HQ_BINDING), "item.processed-material");
    expect(classify(wrongItem, hqRuntime("active"))).toMatchObject({
      ok: false,
      reason: "wrong-item",
      sourceItemDisposition: "retained",
      legacyFallback: false
    });
    for (const bindingState of ["inactive", "completed"] as const) {
      const legacy = classify(wrongItem, hqRuntime(bindingState));
      expect(legacy).toMatchObject({
        ok: true,
        phase: "legacy",
        accountingPath: "legacy-hub",
        legacyFallback: false
      });
      if (legacy.ok) {
        expect(Object.keys(legacy).filter((key) => key === "accountingPath")).toHaveLength(1);
      }
    }
  });

  it("keeps active HQ unavailable/overdelivery atomic with no legacy fallback", () => {
    expect(
      classify(candidate(receiver(HQ_BINDING)), hqRuntime("active", unavailableState(HQ_TARGET)))
    ).toMatchObject({ ok: false, reason: "target-unavailable", legacyFallback: false });
    expect(
      classify(candidate(receiver(HQ_BINDING)), hqRuntime("active", constructionState([], true, HQ_TARGET)))
    ).toMatchObject({ ok: false, reason: "overdelivery", legacyFallback: false });
  });

  it("uses construction remainder only in construction and allows sustained empty remainder", () => {
    const finalPlank = classify(
      candidate(receiver(OUTPOST_BINDING)),
      outpostRuntime(constructionState([{ itemId: BRIDGE_ITEM, amount: 1 }]))
    );
    expect(finalPlank).toMatchObject({ ok: true, phase: "construction", accountingPath: "construction" });

    const constructionOverdelivery = classify(
      candidate(receiver(OUTPOST_BINDING)),
      outpostRuntime(constructionState([]))
    );
    expect(constructionOverdelivery).toMatchObject({
      ok: false,
      reason: "overdelivery",
      legacyFallback: false
    });

    const sustained = classify(candidate(receiver(OUTPOST_BINDING)), outpostRuntime(sustainedState()));
    expect(sustained).toMatchObject({ ok: true, phase: "sustained", accountingPath: "sustained" });
    if (sustained.ok) expect(sustained).not.toHaveProperty("remainingItems");
  });

  it("keeps an outpost unavailable from falling back to the legacy hub", () => {
    expect(
      classify(candidate(receiver(OUTPOST_BINDING)), outpostRuntime(unavailableState()))
    ).toMatchObject({
      ok: false,
      reason: "target-unavailable",
      legacyFallback: false
    });
  });

  it("unifies already-consumed duplicate state as item-not-at-source", () => {
    const resolved = resolveOk(candidate(receiver(HQ_BINDING)));
    expect(
      classifyBridgeDelivery(BRIDGE_DEFINITION, resolved.identity, {
        receiverStates: [hqRuntime("active")],
        legacyHubAvailable: true,
        itemAvailability: "already-consumed"
      })
    ).toMatchObject({
      ok: false,
      reason: "item-not-at-source",
      sourceItemDisposition: "already-consumed",
      legacyFallback: false,
      identity: resolved.identity
    });
  });

  it("returns structured target-unknown for malformed nested candidates", () => {
    const malformedCandidates: readonly unknown[] = [
      null,
      { source: null, receiver: receiver(HQ_BINDING), item: { id: 1, itemId: BRIDGE_ITEM } },
      { source: SOURCE, receiver: null, item: { id: 1, itemId: BRIDGE_ITEM } },
      { source: SOURCE, receiver: { ...receiver(HQ_BINDING), anchor: null }, item: { id: 1, itemId: BRIDGE_ITEM } },
      { source: SOURCE, receiver: receiver(HQ_BINDING), item: null },
      { source: { portId: SOURCE.portId }, receiver: receiver(HQ_BINDING), item: { id: 1, itemId: BRIDGE_ITEM } },
      { source: SOURCE, receiver: receiver(HQ_BINDING), item: { id: 1, itemId: BRIDGE_ITEM }, targetId: HQ_TARGET },
      { source: { ...SOURCE, position: { x: 1.5, y: 2 } }, receiver: receiver(HQ_BINDING), item: { id: 1, itemId: BRIDGE_ITEM } },
      { source: SOURCE, receiver: receiver(HQ_BINDING), item: { id: 0, itemId: BRIDGE_ITEM } },
      { source: SOURCE, receiver: receiver(HQ_BINDING), item: { id: -1, itemId: BRIDGE_ITEM } },
      { source: SOURCE, receiver: receiver(HQ_BINDING), item: { id: Number.MAX_SAFE_INTEGER + 1, itemId: BRIDGE_ITEM } }
    ];
    for (const malformed of malformedCandidates) {
      expect(() =>
        resolveBridgeDelivery(BRIDGE_DEFINITION, malformed as TransportDeliveryCandidate)
      ).not.toThrow();
      expect(
        resolveBridgeDelivery(BRIDGE_DEFINITION, malformed as TransportDeliveryCandidate)
      ).toMatchObject({
        ok: false,
        reason: "target-unknown",
        candidate: null,
        sourceItemDisposition: "retained",
        legacyFallback: false
      });
    }
  });

  it("orders deterministically and rejects mismatched plan entries", () => {
    const first = resolveOk({
      ...candidate(receiver(HQ_BINDING), BRIDGE_ITEM, 10),
      source: { position: { x: 0, y: 1 }, portId: "output.10" }
    });
    const second = resolveOk({
      ...candidate(receiver(HQ_BINDING), BRIDGE_ITEM, 2),
      source: { position: { x: 0, y: 1 }, portId: "output.2" }
    });
    const firstEntry: BridgeDeliveryPlanEntry = {
      tick: 7,
      resolution: first,
      classification: classifyBridgeDelivery(BRIDGE_DEFINITION, first.identity, {
        receiverStates: [hqRuntime("active")],
        legacyHubAvailable: true,
        itemAvailability: "at-source"
      })
    };
    const secondEntry: BridgeDeliveryPlanEntry = {
      tick: 8,
      resolution: second,
      classification: classifyBridgeDelivery(BRIDGE_DEFINITION, second.identity, {
        receiverStates: [hqRuntime("active")],
        legacyHubAvailable: true,
        itemAvailability: "at-source"
      })
    };
    expect(compareBridgeDeliveryPlanEntries(secondEntry, firstEntry)).toBeGreaterThan(0);
    expect(sortBridgeDeliveryPlanEntries([secondEntry, firstEntry]).map((entry) => entry.tick)).toEqual([7, 8]);

    const plan = createBridgeTickPlan(7, [firstEntry]);
    expect(plan.accepted).toHaveLength(1);
    expect(plan.rejected).toHaveLength(0);
    expect(plan.publication).toEqual({
      stateSwap: "one-after-post-validation",
      result: "after-state-swap",
      event: "after-state-swap",
      query: "after-state-swap",
      failedWholeTick: "discard-without-publication"
    });
    expect(() => createBridgeTickPlan(7, [secondEntry])).toThrow("tick");
    expect(() =>
      createBridgeTickPlan(7, [
        {
          tick: 7,
          resolution: first,
          classification: classifyBridgeDelivery(BRIDGE_DEFINITION, second.identity, {
            receiverStates: [hqRuntime("active")],
            legacyHubAvailable: true,
            itemAvailability: "at-source"
          })
        }
      ])
    ).toThrow("identity");
  });

  it("does not add sequence/history authority or a technology.complete command", () => {
    const shape: TransportDeliveryCandidate = candidate(receiver(HQ_BINDING));
    expect(shape).not.toHaveProperty("targetId");
    expect(shape).not.toHaveProperty("nextDeliverySequence");
    expect(shape).not.toHaveProperty("deliveryLedger");
    // @ts-expect-error technology.complete is not a public CivilizationCommand.
    const forbiddenCommand: CivilizationCommand = { type: "technology.complete" };
    expect(forbiddenCommand).toBeDefined();
  });
});
