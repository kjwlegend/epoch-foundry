import { CONTENT_CATALOG } from "@fluxloom/content";
import type {
  BuildingOperatingState,
  BuildingSnapshot,
  SimulationSnapshot
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import type {
  AssetAuthoritativeEdge,
  AssetProjectionInput
} from "../src/application/assets/asset-module-model";
import {
  lengthPrefixedCanonical,
  projectProductionLines,
  sha256ProjectionKey
} from "../src/application/assets/production-line-projection";

describe("production line projection", () => {
  it("uses length-prefixed Web Crypto SHA-256 projection identities", async () => {
    expect(lengthPrefixedCanonical(["ab", "c"])).toBe("2:ab1:c");
    expect(await sha256ProjectionKey("")).toBe(
      "asset-line.v1.sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
    );
    expect(await sha256ProjectionKey("abc")).toBe(
      "asset-line.v1.sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    );
  });

  it("builds the same functional line from reordered snapshots and port facts", async () => {
    const buildings = [
      extractor(0, 0),
      belt(1, 0),
      tuner(2, 0, "processing")
    ];
    const edges = [
      edge(buildings[0]!, buildings[1]!, "item.wood"),
      edge(buildings[1]!, buildings[2]!, "item.wood")
    ];

    const first = await projectProductionLines(input(buildings, edges));
    const second = await projectProductionLines(input(
      [...buildings].reverse(),
      [...edges].reverse()
    ));

    expect(first).toHaveLength(2);
    expect(second).toHaveLength(2);
    expect(first.map((line) => line.projectionKey)).toEqual(
      second.map((line) => line.projectionKey)
    );
    expect(first[0]?.projectionKey).toMatch(/^asset-line\.v1\.sha256:[a-f0-9]{64}$/);
    expect(second[0]?.componentKey).toBe(first[0]?.componentKey);
    expect(first[0]?.orderedPortPaths).toEqual([
      expect.objectContaining({ sourcePortId: "output" }),
      expect.objectContaining({ sourcePortId: "output" })
    ]);
    expect(first[0]?.status).toMatchObject({
      status: "available",
      value: "running"
    });
    expect(first[0]?.history30m).toMatchObject({
      status: "unavailable",
      reason: "history-unavailable"
    });
  });

  it("keeps disconnected and rejected facts on only their component", async () => {
    const disconnected = belt(0, 0, "disconnected-output");
    const healthy = belt(8, 8);
    const lines = await projectProductionLines(input(
      [healthy, disconnected],
      [{
        sourceKey: key(disconnected),
        sourcePortId: "output",
        targetKey: "empty:1,0",
        targetPosition: { x: 1, y: 0 },
        status: "disconnected",
        itemId: "item.wood",
        reason: "no-receiver"
      }]
    ));

    expect(lines).toHaveLength(2);
    const disconnectedLine = lines.find((line) =>
      line.buildingKeys.includes(key(disconnected))
    );
    const healthyLine = lines.find((line) =>
      line.buildingKeys.includes(key(healthy))
    );
    expect(disconnectedLine?.status).toMatchObject({
      status: "available",
      value: "disconnected"
    });
    expect(healthyLine?.status).toMatchObject({
      status: "available",
      value: "running"
    });
  });

  it("splits branch and merge endpoint paths while keeping shared component identity", async () => {
    const source = extractor(0, 0);
    const branch = belt(1, 0);
    const north = belt(2, -1);
    const south = belt(2, 1);
    const northProcessor = tuner(3, -1, "processing");
    const southProcessor = tuner(3, 1, "processing");
    const merge = belt(4, 0);
    const receiver = belt(5, 0);
    const edges = [
      edge(source, branch, "item.wood"),
      edge(branch, north, "item.wood", "output.left"),
      edge(branch, south, "item.wood", "output.right"),
      edge(north, northProcessor, "item.wood"),
      edge(south, southProcessor, "item.wood"),
      edge(northProcessor, merge, "item.plank"),
      edge(southProcessor, merge, "item.plank"),
      edge(merge, receiver, "item.plank")
    ];

    const lines = await projectProductionLines(input(
      [receiver, northProcessor, source, merge, south, north, branch, southProcessor],
      [...edges].reverse()
    ));

    expect(lines.length).toBeGreaterThanOrEqual(3);
    expect(lines.filter((line) => line.domain === "material-processing")).toHaveLength(2);
    const componentKeys = new Set(lines.map((line) => line.componentKey));
    expect(componentKeys).toHaveLength(1);
    expect(new Set(lines.map((line) => line.projectionKey)).size).toBe(lines.length);
  });

  it("compresses a transport ring into one stable logistics diagnostic row", async () => {
    const ring = [belt(0, 0), belt(1, 0), belt(1, 1), belt(0, 1)];
    const edges = ring.map((building, index) =>
      edge(building, ring[(index + 1) % ring.length]!, "item.wood")
    );
    const first = await projectProductionLines(input(ring, edges));
    const shuffled = await projectProductionLines(input(
      [ring[2]!, ring[0]!, ring[3]!, ring[1]!],
      [edges[3]!, edges[1]!, edges[0]!, edges[2]!]
    ));

    expect(first).toHaveLength(1);
    expect(first[0]?.domain).toBe("logistics");
    expect(first[0]?.orderedPortPaths).toHaveLength(4);
    expect(shuffled[0]?.projectionKey).toBe(first[0]?.projectionKey);
  });
});

function input(
  buildings: readonly BuildingSnapshot[],
  authoritativeEdges: readonly AssetAuthoritativeEdge[]
): AssetProjectionInput {
  return {
    queryKey: "materials.1.3.0:40:7",
    revision: 40,
    worldRevision: 40,
    civilizationRevision: null,
    sessionRevision: 1,
    seed: 42,
    receiverCompositionFingerprint: "receiver.v1",
    simulationPaused: false,
    topologyVersion: 7,
    content: CONTENT_CATALOG,
    snapshot: snapshot(buildings),
    worldBounds: { minX: -10, maxX: 10, minY: -10, maxY: 10 },
    activeEraId: null,
    headquarters: null,
    outpost: null,
    authoritativeEdges,
    pinnedItemIds: new Set(),
    pinnedLineKeys: new Set()
  };
}

function snapshot(buildings: readonly BuildingSnapshot[]): SimulationSnapshot {
  return {
    seed: 42,
    tick: 40,
    delivered: 0,
    deliveredByItem: {},
    deliveryRatePerMinute: 0,
    deliveryRatePerMinuteByItem: {},
    progression: {
      currentObjectiveId: "objective.deliver-wood",
      completedObjectiveIds: [],
      unlockedContentIds: [],
      tutorialStepId: "tutorial.find-resource",
      currentObjective: {
        id: "objective.deliver-wood",
        kind: "delivery.total",
        itemId: "item.wood",
        progress: 0,
        goal: 10,
        finished: false
      }
    },
    buildingCounts: {},
    buildings
  };
}

function edge(
  source: BuildingSnapshot,
  target: BuildingSnapshot,
  itemId: string,
  sourcePortId = "output"
): AssetAuthoritativeEdge {
  return {
    sourceKey: key(source),
    sourcePortId,
    targetKey: key(target),
    targetPosition: target.position,
    status: "accepting",
    itemId,
    reason: null
  };
}

function key(building: BuildingSnapshot): string {
  return `${building.buildingId}@${building.position.x},${building.position.y}`;
}

function diagnostic(state: BuildingOperatingState) {
  return {
    state,
    reason: state === "disconnected-output" ? "no-receiver" as const : null,
    stateSinceTick: 0,
    stateDurationTicks: 0,
    blockedTicks: 0,
    lastRejection: null,
    recipeId: null,
    theoreticalRatePerMinute: 60,
    currentRatePerMinute: 30,
    progressPermille: 0,
    remainingTicks: 0
  };
}

function belt(
  x: number,
  y: number,
  state: BuildingOperatingState = "moving"
): BuildingSnapshot {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position: { x, y },
    direction: 1,
    item: null,
    diagnostic: diagnostic(state)
  };
}

function extractor(x: number, y: number): BuildingSnapshot {
  return {
    buildingId: "building.extractor",
    kind: "extractor",
    position: { x, y },
    direction: 1,
    sourceStates: [],
    outputQueue: [],
    diagnostic: diagnostic("collecting")
  };
}

function tuner(
  x: number,
  y: number,
  state: BuildingOperatingState
): BuildingSnapshot {
  return {
    buildingId: "building.tuner",
    kind: "tuner",
    position: { x, y },
    direction: 1,
    item: null,
    processingTicks: 0,
    diagnostic: {
      ...diagnostic(state),
      recipeId: CONTENT_CATALOG.recipes[0]?.id ?? null
    }
  };
}
