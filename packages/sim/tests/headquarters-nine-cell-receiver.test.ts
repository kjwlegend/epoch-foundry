import { describe, expect, it } from "vitest";
import { compileSimulationContent } from "../src";
import {
  cachedHubSpatialAuthority
} from "../src/domain/hub-spatial-authority";
import {
  expandAggregateHubPhysicalEndpoints
} from "../src/systems/bridge-physical-endpoints";
import {
  createTransportTopology,
  runTransferStage
} from "../src/systems/transport-system";
import type {
  BuildingState,
  SimulationContent
} from "../src";
import {
  TEST_RAW_ITEM_ID,
  TEST_SIMULATION_CONTENT
} from "./fixtures/test-simulation-content";

const THREE_BY_THREE_CONTENT: SimulationContent = {
  ...TEST_SIMULATION_CONTENT,
  buildings: TEST_SIMULATION_CONTENT.buildings.map((building) =>
    building.id === "building.hub"
      ? {
          ...building,
          footprint: [
            { right: -1, back: -1 }, { right: 0, back: -1 }, { right: 1, back: -1 },
            { right: -1, back: 0 }, { right: 0, back: 0 }, { right: 1, back: 0 },
            { right: -1, back: 1 }, { right: 0, back: 1 }, { right: 1, back: 1 }
          ],
          ports: [{
            id: "input.all",
            kind: "input" as const,
            side: "all" as const,
            offset: { right: 0, back: 0 }
          }]
        }
      : building
  )
};

describe("headquarters nine-cell aggregate receiver", () => {
  it("derives nine physical cells from one logical input.all port", () => {
    const compiled = compileSimulationContent(THREE_BY_THREE_CONTENT);
    const authority = cachedHubSpatialAuthority(compiled);

    expect(authority.receiverPortIds).toEqual(["input.all"]);
    expect(authority.receiverPositions).toEqual([
      { x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 },
      { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 },
      { x: -1, y: 1 }, { x: 0, y: 1 }, { x: 1, y: 1 }
    ]);
  });

  it("expands one civilization endpoint without multiplying its identity", () => {
    const compiled = compileSimulationContent(THREE_BY_THREE_CONTENT);
    const endpoint = {
      endpoint: {
        receiverDefinitionId: "building.hub",
        anchor: { x: 0, y: 0 },
        inputPortId: "input.all"
      },
      position: { x: 0, y: 0 }
    } as const;

    const expanded = expandAggregateHubPhysicalEndpoints(
      [endpoint],
      compiled
    );

    expect(expanded).toHaveLength(9);
    expect(new Set(expanded.map(({ position }) => `${position.x},${position.y}`)).size)
      .toBe(9);
    expect(new Set(expanded.map(({ endpoint: value }) =>
      `${value.receiverDefinitionId}:${value.inputPortId}:${value.anchor.x},${value.anchor.y}`
    ))).toEqual(new Set(["building.hub:input.all:0,0"]));
  });

  it("delivers through a perimeter cell instead of only the center", () => {
    const compiled = compileSimulationContent(THREE_BY_THREE_CONTENT);
    const source: BuildingState = {
      buildingId: "building.belt",
      kind: "belt",
      position: { x: -2, y: -1 },
      direction: 1,
      item: { id: 9, itemId: TEST_RAW_ITEM_ID, progress: 1_000 }
    };
    const topology = createTransportTopology(
      [source],
      () => null,
      compiled
    );
    const outcomes: string[] = [];

    runTransferStage(
      [source],
      compiled,
      (kind) => {
        outcomes.push(kind);
      },
      topology
    );

    expect(outcomes).toEqual(["delivered"]);
    expect(source.item).toBeNull();
  });
});
