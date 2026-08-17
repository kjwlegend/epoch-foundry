import { describe, expect, it } from "vitest";
import {
  ITEM_PROGRESS_MAX,
  Simulation,
  compileSimulationContent,
  type BeltBuilding,
  type BuildingState,
  type ItemState,
  type SplitterBuilding
} from "../src";
import {
  createTransportTopology,
  runTransferStage
} from "../src/systems/transport-system";
import { transferRejectionReason } from "../src/systems/transport-transfer-rules";
import {
  TEST_PRECISION_SPLITTER_DEFINITION,
  TEST_PRECISION_SPLITTER_ID,
  precisionSplitterTestContent
} from "./fixtures/test-precision-splitter-content";
import {
  TEST_RAW_ITEM_ID
} from "./fixtures/test-simulation-content";

describe("precision splitter deterministic transport", () => {
  it("keeps legacy edge inspection fail-closed and requires an explicit output port", () => {
    const content = precisionSplitterTestContent();
    const simulation = new Simulation(91, content);
    expect(
      simulation.placeBuilding(
        TEST_PRECISION_SPLITTER_ID,
        { x: 0, y: -2 },
        0
      )
    ).toEqual(
      expect.objectContaining({ ok: true })
    );
    expect(
      simulation.placeBuilding(
        "building.belt",
        { x: -1, y: -2 },
        0
      )
    ).toEqual(expect.objectContaining({ ok: true }));
    expect(
      simulation.placeBuilding(
        "building.belt",
        { x: 1, y: -2 },
        0
      )
    ).toEqual(expect.objectContaining({ ok: true }));

    expect(simulation.inspectOutputEdge({ x: 0, y: -2 })).toBeNull();
    expect(
      simulation.inspectOutputPort(
        { x: 0, y: -2 },
        "output.left"
      )
    ).toEqual({
      portId: "output.left",
      status: "unknown",
      sourcePosition: { x: 0, y: -2 },
      itemId: null,
      target: {
        kind: "building",
        position: { x: -1, y: -2 },
        buildingId: "building.belt",
        runtimeKind: "belt"
      },
      reason: "no-current-output-item"
    });
    expect(
      simulation.inspectOutputPort(
        { x: 0, y: -2 },
        "output.front"
      )
    ).toBeNull();
  });

  it("routes both-open outputs in exact L/R/L/R order", () => {
    const fixture = routingFixture();
    const sequence: string[] = [];

    for (let id = 1; id <= 4; id += 1) {
      fixture.source.item = readyItem(id);
      fixture.left.item = null;
      fixture.right.item = null;
      const result = transfer(fixture);
      const success = result[0]?.attempts.at(-1);
      sequence.push(success?.portId ?? "missing");
    }

    expect(sequence).toEqual([
      "output.left",
      "output.right",
      "output.left",
      "output.right"
    ]);
    expect(fixture.source.nextOutputPortId).toBe("output.left");
  });

  it("falls back work-conservingly and points the cursor to the other side of the chosen output", () => {
    const fixture = routingFixture();
    fixture.source.item = readyItem(1);
    fixture.left.item = readyItem(20);

    const [result] = transfer(fixture);

    expect(result?.attempts).toEqual([
      expect.objectContaining({
        portId: "output.left",
        outcome: "rejected",
        reason: "target-full"
      }),
      expect.objectContaining({
        portId: "output.right",
        outcome: "transferred",
        reason: null
      })
    ]);
    expect(fixture.source.item).toBeNull();
    expect(fixture.right.item?.id).toBe(1);
    expect(fixture.source.nextOutputPortId).toBe("output.left");
  });

  it("falls back from right to left and immediately prefers the recovered right branch", () => {
    const fixture = routingFixture();
    fixture.source.nextOutputPortId = "output.right";
    fixture.source.item = readyItem(1);
    fixture.right.item = readyItem(20);

    const [fallback] = transfer(fixture);
    expect(
      fallback?.attempts.map(({ portId, outcome }) => [
        portId,
        outcome
      ])
    ).toEqual([
      ["output.right", "rejected"],
      ["output.left", "transferred"]
    ]);
    expect(fixture.source.nextOutputPortId).toBe("output.right");

    fixture.source.item = readyItem(2);
    fixture.left.item = null;
    fixture.right.item = null;
    const [recovered] = transfer(fixture);
    expect(recovered?.attempts).toEqual([
      expect.objectContaining({
        portId: "output.right",
        outcome: "transferred"
      })
    ]);
    expect(fixture.right.item).toEqual(
      expect.objectContaining({ id: 2 })
    );
  });

  it("keeps item, progress, and cursor byte-for-byte stable when both outputs reject", () => {
    const fixture = routingFixture();
    fixture.source.item = readyItem(1);
    fixture.left.item = readyItem(20);
    fixture.right.item = readyItem(21);
    const before = JSON.stringify(fixture.source);

    const [result] = transfer(fixture);

    expect(result?.attempts.map(({ portId, reason }) => [
      portId,
      reason
    ])).toEqual([
      ["output.left", "target-full"],
      ["output.right", "target-full"]
    ]);
    expect(JSON.stringify(fixture.source)).toBe(before);
  });

  it("resolves left/right by stable port ID instead of definition array order", () => {
    const reversed = {
      ...TEST_PRECISION_SPLITTER_DEFINITION,
      ports: [...TEST_PRECISION_SPLITTER_DEFINITION.ports].reverse()
    };
    const fixture = routingFixture(
      precisionSplitterTestContent(reversed)
    );
    fixture.source.item = readyItem(1);

    const [result] = transfer(fixture);

    expect(result?.attempts).toEqual([
      expect.objectContaining({
        portId: "output.left",
        targetPosition: { x: -1, y: 0 },
        outcome: "transferred"
      })
    ]);
    expect(fixture.left.item?.id).toBe(1);
  });

  it("prioritizes target-full over wrong-input-side when receiving", () => {
    const content = precisionSplitterTestContent();
    const compiled = compileSimulationContent(content);
    const target: SplitterBuilding = {
      buildingId: TEST_PRECISION_SPLITTER_ID,
      kind: "splitter",
      position: { x: 0, y: 0 },
      direction: 0,
      item: readyItem(9),
      nextOutputPortId: "output.left"
    };

    expect(
      transferRejectionReason(
        { x: -1, y: 0 },
        TEST_RAW_ITEM_ID,
        target,
        false,
        false,
        compiled
      )
    ).toBe("target-full");
    target.item = null;
    expect(
      transferRejectionReason(
        { x: -1, y: 0 },
        TEST_RAW_ITEM_ID,
        target,
        false,
        true,
        compiled
      )
    ).toBe("wrong-input-side");
    expect(
      transferRejectionReason(
        { x: 0, y: 1 },
        TEST_RAW_ITEM_ID,
        target,
        false,
        true,
        compiled
      )
    ).toBeNull();
  });

  it("delivers through an explicit hub branch and preserves one success per tick", () => {
    const content = precisionSplitterTestContent();
    const compiled = compileSimulationContent(content);
    const source: SplitterBuilding = {
      buildingId: TEST_PRECISION_SPLITTER_ID,
      kind: "splitter",
      position: { x: -1, y: 0 },
      direction: 0,
      item: readyItem(1),
      nextOutputPortId: "output.right"
    };
    const buildings: BuildingState[] = [source];
    const topology = createTransportTopology(
      buildings,
      new Map([["-1,0", source]]),
      compiled
    );

    const [result] = runTransferStage(
      buildings,
      compiled,
      () => {},
      topology
    );

    expect(result?.attempts).toEqual([
      {
        portId: "output.right",
        targetPosition: { x: 0, y: 0 },
        targetIndex: null,
        targetIsHub: true,
        outcome: "delivered",
        reason: null
      }
    ]);
    expect(source.item).toBeNull();
    expect(source.nextOutputPortId).toBe("output.left");
  });

  it("accepts a compatible processor and reports unsupported items on the same explicit port", () => {
    const content = precisionSplitterTestContent();
    const compiled = compileSimulationContent(content);
    const source: SplitterBuilding = {
      buildingId: TEST_PRECISION_SPLITTER_ID,
      kind: "splitter",
      position: { x: 0, y: 0 },
      direction: 0,
      item: null,
      nextOutputPortId: "output.left"
    };
    const processor: BuildingState = {
      buildingId: "building.processor.test",
      kind: "tuner",
      position: { x: -1, y: 0 },
      direction: 3,
      item: null,
      processingTicks: 0
    };

    expect(
      transferRejectionReason(
        source.position,
        TEST_RAW_ITEM_ID,
        processor,
        false,
        true,
        compiled
      )
    ).toBeNull();
    expect(
      transferRejectionReason(
        source.position,
        "item.processed-material",
        processor,
        false,
        true,
        compiled
      )
    ).toBe("unsupported-item");
  });
});

function routingFixture(
  content = precisionSplitterTestContent()
) {
  const source: SplitterBuilding = {
    buildingId: TEST_PRECISION_SPLITTER_ID,
    kind: "splitter",
    position: { x: 0, y: 0 },
    direction: 0,
    item: null,
    nextOutputPortId: "output.left"
  };
  const left = belt(-1);
  const right = belt(1);
  const buildings: BuildingState[] = [left, source, right];
  return {
    content,
    compiled: compileSimulationContent(content),
    source,
    left,
    right,
    buildings
  };
}

function transfer(fixture: ReturnType<typeof routingFixture>) {
  const byPosition = new Map(
    fixture.buildings.map((building) => [
      `${building.position.x},${building.position.y}`,
      building
    ])
  );
  const topology = createTransportTopology(
    fixture.buildings,
    byPosition,
    fixture.compiled
  );
  return runTransferStage(
    fixture.buildings,
    fixture.compiled,
    () => {},
    topology
  );
}

function belt(x: number): BeltBuilding {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position: { x, y: 0 },
    direction: 0,
    item: null
  };
}

function readyItem(id: number): ItemState {
  return {
    id,
    itemId: TEST_RAW_ITEM_ID,
    progress: ITEM_PROGRESS_MAX
  };
}
