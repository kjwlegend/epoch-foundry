import type {
  ComponentChildren,
  VNode
} from "preact";
import {
  Simulation,
  type BuildingDiagnostic,
  type BuildingSnapshot,
  type Direction,
  type GridPosition
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  diagnosticRecoveryKeys
} from "../src/ui/building-inspector/DiagnosticSummary";
import {
  ExtractorSpatialSummary
} from "../src/ui/building-inspector/ExtractorSpatialSummary";
import {
  projectExtractorSpatialSummary,
  type ExtractorSpatialSummaryModel
} from "../src/ui/building-inspector/extractor-spatial-summary-model";
import {
  formatRate
} from "../src/ui/building-inspector/extractor-summary-labels";
import {
  contentWithInitiallyUnlocked
} from "./material-extractor-test-fixtures";

describe("extractor spatial summary", () => {
  it("uses one shared compact format for integer and fractional rates", () => {
    expect(formatRate(60)).toBe("60");
    expect(formatRate(133.33333333333334)).toBe("133.3");
  });

  it("projects a dual-source mine with independent cycles and authoritative layout", () => {
    const simulation = surfaceMineAt(
      { x: 5, y: 0 },
      3
    );
    simulation.tickSteps(10);

    const model = requiredModel(simulation, { x: 6, y: 0 });

    expect(model.anchor).toEqual({ x: 5, y: 0 });
    expect(model.footprint).toEqual([
      { x: 5, y: 0 },
      { x: 6, y: 0 }
    ]);
    expect(model).toMatchObject({
      footprintWidth: 2,
      footprintHeight: 1,
      outputTarget: { x: 4, y: 0 },
      queue: {
        capacity: 3,
        itemIds: [],
        headItemId: null,
        isFull: false
      }
    });
    expect(model.sources).toHaveLength(2);
    expect(model.sources).toEqual([
      expect.objectContaining({
        resourceNodeId: "resource-node.iron-surface",
        position: { x: 5, y: 0 },
        cycleTicks: 10,
        intervalTicks: 18,
        remainingTicks: 8,
        outputAmount: 1
      }),
      expect.objectContaining({
        resourceNodeId: "resource-node.iron-surface",
        position: { x: 6, y: 0 },
        cycleTicks: 10,
        intervalTicks: 18,
        remainingTicks: 8,
        outputAmount: 1
      })
    ]);
    expect(model.theoreticalRatePerMinute).toBeCloseTo(
      133.333,
      3
    );
  });

  it("renders an empty queue with semantic cycle progress", () => {
    const model = requiredModel(
      surfaceMineAt({ x: 5, y: 0 }, 3),
      { x: 5, y: 0 }
    );
    const tree = inspectComponent(model, "en");

    expect(tree.text).toContain("Per-source cycles");
    expect(tree.text).toContain("No item");
    expect(
      tree.elements.find(
        (props) => props["data-queue-state"] === "empty"
      )
    ).toBeDefined();
    expect(
      tree.elements.filter(
        (props) => props.role === "progressbar"
      )
    ).toHaveLength(2);
    expect(
      tree.elements.filter(
        (props) =>
          typeof props["data-queue-slot"] === "number"
      )
    ).toHaveLength(3);
  });

  it("renders batch-three production, a full FIFO, its head, and recovery action", () => {
    const simulation = surfaceMineAt(
      { x: 0, y: 9 },
      0
    );
    simulation.tickSteps(80);
    const model = requiredModel(simulation, { x: 0, y: 10 });
    const tree = inspectComponent(model, "en");

    expect(model.sources.map((source) => source.outputAmount))
      .toEqual([3, 3]);
    expect(model.queue).toMatchObject({
      capacity: 3,
      itemIds: ["item.coal", "item.coal", "item.coal"],
      headItemId: "item.coal",
      isFull: true
    });
    expect(tree.text).toContain("Full batch×3");
    expect(tree.text).toContain("Queue head: Coal");
    expect(tree.text).toContain(
      "Clear the arrowed output cell or unblock downstream"
    );
    expect(
      tree.elements.find(
        (props) => props["data-queue-state"] === "full"
      )
    ).toBeDefined();
    expect(
      tree.elements.find(
        (props) => props["data-queue-head"] === "true"
      )
    ).toBeDefined();
  });

  it.each([
    [0, { x: -6, y: -1 }],
    [1, { x: -5, y: 0 }],
    [2, { x: -6, y: 1 }],
    [3, { x: -7, y: 0 }]
  ] as const)(
    "uses the simulation spatial resolver for direction %s output",
    (direction, expectedOutput) => {
      const simulation = new Simulation(
        9988,
        contentWithInitiallyUnlocked()
      );
      expect(
        simulation.placeBuilding(
          "building.extractor",
          { x: -6, y: 0 },
          direction
        )
      ).toMatchObject({ ok: true });

      expect(
        requiredModel(
          simulation,
          { x: -6, y: 0 }
        ).outputTarget
      ).toEqual(expectedOutput);
    }
  );

  it("provides visible recovery copy for blocked and invalid states", () => {
    const base = requiredBuilding(
      surfaceMineAt({ x: 0, y: 9 }, 0),
      { x: 0, y: 9 }
    ).diagnostic;

    expect(
      diagnosticRecoveryKeys({
        ...base,
        state: "blocked-output",
        reason: "target-full"
      })
    ).toEqual({
      reasonKey: "ui.local-flow.reason.target-full",
      actionKey: "ui.local-flow.action.target-full"
    });
    expect(
      diagnosticRecoveryKeys({
        ...base,
        state: "invalid-input",
        reason: null
      })
    ).toEqual({
      reasonKey: "ui.inspector.invalid-reason",
      actionKey: "ui.inspector.invalid-action"
    });
  });
});

function surfaceMineAt(
  position: GridPosition,
  direction: Direction
): Simulation {
  const simulation = new Simulation(
    9988,
    contentWithInitiallyUnlocked(
      "building.extractor.surface-mine"
    )
  );
  expect(
    simulation.placeBuilding(
      "building.extractor.surface-mine",
      position,
      direction
    )
  ).toMatchObject({ ok: true });
  return simulation;
}

function requiredModel(
  simulation: Simulation,
  position: GridPosition
): ExtractorSpatialSummaryModel {
  const model = projectExtractorSpatialSummary(
    requiredBuilding(simulation, position),
    simulation.summarySnapshot().seed
  );
  expect(model).not.toBeNull();
  return model!;
}

function requiredBuilding(
  simulation: Simulation,
  position: GridPosition
): BuildingSnapshot {
  const building = simulation.buildingSnapshot(position);
  expect(building).not.toBeNull();
  return building!;
}

function inspectComponent(
  model: ExtractorSpatialSummaryModel,
  locale: "zh-CN" | "en"
): {
  readonly text: string;
  readonly elements: readonly Record<string, unknown>[];
} {
  const text: string[] = [];
  const elements: Record<string, unknown>[] = [];
  visit(
    ExtractorSpatialSummary({ model, locale }),
    text,
    elements
  );
  return { text: text.join(""), elements };
}

function visit(
  node: ComponentChildren,
  text: string[],
  elements: Record<string, unknown>[]
): void {
  if (node === null || node === undefined || typeof node === "boolean") {
    return;
  }
  if (Array.isArray(node)) {
    for (const child of node) visit(child, text, elements);
    return;
  }
  if (typeof node === "string" || typeof node === "number") {
    text.push(String(node));
    return;
  }
  const vnode = node as VNode<Record<string, unknown>>;
  if (typeof vnode.type === "function") {
    const component = vnode.type as (
      props: Record<string, unknown>
    ) => ComponentChildren;
    visit(component(vnode.props), text, elements);
    return;
  }
  elements.push(vnode.props);
  visit(vnode.props.children as ComponentChildren, text, elements);
}
