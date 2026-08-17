import { CONTENT_CATALOG } from "@fluxloom/content";
import type {
  BuildingDiagnostic,
  BuildingSnapshot,
  Direction,
  SplitterBranchDiagnostic,
  SplitterOutputPortId
} from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import { describe, expect, it } from "vitest";
import {
  buildingSpatialRenderModel
} from "../src/presentation/renderer/building-spatial-render-model";
import {
  drawPrecisionSplitterActivity
} from "../src/presentation/renderer/precision-splitter-activity-drawing";
import {
  drawPrecisionSplitterBody
} from "../src/presentation/renderer/precision-splitter-body-drawing";
import {
  precisionSplitterRenderModel
} from "../src/presentation/renderer/precision-splitter-render-model";
import {
  queryFocusedRoute
} from "../src/presentation/renderer/route-focus-query";

describe("precision splitter renderer boundary", () => {
  it.each([
    {
      direction: 0,
      input: { x: 5, y: 6 },
      left: { x: 4, y: 5 },
      right: { x: 6, y: 5 }
    },
    {
      direction: 1,
      input: { x: 4, y: 5 },
      left: { x: 5, y: 4 },
      right: { x: 5, y: 6 }
    },
    {
      direction: 2,
      input: { x: 5, y: 4 },
      left: { x: 6, y: 5 },
      right: { x: 4, y: 5 }
    },
    {
      direction: 3,
      input: { x: 6, y: 5 },
      left: { x: 5, y: 6 },
      right: { x: 5, y: 4 }
    }
  ] as const)(
    "resolves one rear input and two local outputs in direction $direction",
    ({ direction, input, left, right }) => {
      const spatial = buildingSpatialRenderModel(
        splitterSnapshot({ direction }),
        CONTENT_CATALOG
      );

      expect(spatial.outputTarget).toBeNull();
      expect(spatial.portTargets).toEqual([
        expect.objectContaining({ portId: "input.back", position: input }),
        expect.objectContaining({ portId: "output.left", position: left }),
        expect.objectContaining({ portId: "output.right", position: right })
      ]);
    }
  );

  it("resolves the current three-phase splitter through production content", () => {
    expect(buildingSpatialRenderModel(
      splitterSnapshot(),
      CONTENT_CATALOG
    ).buildingId).toBe("building.logistics.three-phase-splitter");
  });

  it("projects cursor, moving item and a single failed branch without inventing percentages", () => {
    const model = precisionSplitterRenderModel(
      splitterSnapshot({
        itemProgress: 375,
        nextOutputPortId: "output.right",
        state: "ready-to-output",
        branches: [
          branch("output.left", "target-full", "building"),
          branch("output.right", "accepting", "building")
        ]
      })
    );

    expect(model).toMatchObject({
      preferredPortId: "output.right",
      itemProgress: 0.375,
      overallState: "degraded",
      left: { state: "blocked", isFault: true },
      right: { state: "ready", isFault: false }
    });
  });

  it("shows empty untried ports as physical disconnections and input rejection as the overall cause", () => {
    const disconnected = precisionSplitterRenderModel(
      splitterSnapshot()
    );
    const wrongInput = precisionSplitterRenderModel(
      splitterSnapshot({ state: "invalid-input" })
    );

    expect(disconnected.overallState).toBe("disconnected");
    expect(disconnected.left.state).toBe("disconnected");
    expect(disconnected.right.state).toBe("disconnected");
    expect(wrongInput.overallState).toBe("wrong-input");
  });

  it("marks two non-accepting receiver branches as a full stop", () => {
    const blocked = precisionSplitterRenderModel(
      splitterSnapshot({
        itemProgress: 1_000,
        branches: [
          branch("output.left", "target-full", "building"),
          branch("output.right", "target-full", "building")
        ]
      })
    );

    expect(blocked.overallState).toBe("blocked");
  });

  it("fails closed when stable branch identities are duplicated", () => {
    const source = splitterSnapshot();
    const duplicate = branch(
      "output.left",
      "not-attempted",
      "building"
    );
    expect(() =>
      precisionSplitterRenderModel({
        ...source,
        branchDiagnostics: [duplicate, duplicate]
      })
    ).toThrow(/one output.left diagnostic/);
  });

  it.each([0, 1, 2, 3] as const)(
    "draws a directionally stable Y body and non-color state marks in direction %s",
    (direction) => {
      const body = new Graphics();
      const activity = new Graphics();
      const snapshot = splitterSnapshot({
        direction,
        itemProgress: 500,
        state: "blocked-output",
        branches: [
          branch("output.left", "target-full", "building"),
          branch("output.right", "disconnected", "empty")
        ]
      });

      drawPrecisionSplitterBody(body, 0, 0, direction, 1);
      drawPrecisionSplitterActivity(
        activity,
        snapshot,
        0,
        0,
        { reducedMotion: true, selected: true }
      );

      expect(body.getLocalBounds().width).toBeGreaterThan(48);
      expect(body.getLocalBounds().height).toBeGreaterThan(48);
      expect(activity.getLocalBounds().width).toBeGreaterThan(54);
      expect(activity.getLocalBounds().height).toBeGreaterThan(54);
    }
  );

  it("projects both splitter outputs into the focused route graph", () => {
    const splitter = splitterSnapshot({
      position: { x: 2, y: 2 },
      branches: [
        branch("output.left", "accepting", "building"),
        branch("output.right", "accepting", "building")
      ]
    });
    const route = queryFocusedRoute(
      [
        belt({ x: 1, y: 2 }, 3),
        splitter,
        belt({ x: 3, y: 2 }, 1)
      ],
      splitter.position,
      CONTENT_CATALOG
    );

    expect(
      route?.connections
        .filter(({ from }) => from.x === 2 && from.y === 2)
        .map(({ sourcePortId }) => sourcePortId)
    ).toEqual(["output.left", "output.right"]);
    expect(route?.positions).toHaveLength(3);
  });
});

type SplitterSnapshot = Extract<
  BuildingSnapshot,
  { readonly kind: "splitter" }
>;

interface SplitterOptions {
  readonly position?: SplitterSnapshot["position"];
  readonly direction?: Direction;
  readonly itemProgress?: number;
  readonly nextOutputPortId?: SplitterOutputPortId;
  readonly state?: BuildingDiagnostic["state"];
  readonly branches?: readonly [
    SplitterBranchDiagnostic,
    SplitterBranchDiagnostic
  ];
}

function splitterSnapshot(
  options: SplitterOptions = {}
): SplitterSnapshot {
  const position = options.position ?? { x: 5, y: 5 };
  const direction = options.direction ?? 0;
  const nextOutputPortId =
    options.nextOutputPortId ?? "output.left";
  return {
    buildingId: "building.logistics.three-phase-splitter",
    kind: "splitter",
    position,
    direction,
    item:
      options.itemProgress === undefined
        ? null
        : {
            id: 1,
            itemId: "item.wood",
            progress: options.itemProgress
          },
    nextOutputPortId,
    resolvedFootprint: [{ ...position }],
    portTargets: [],
    branchDiagnostics:
      options.branches ??
      [
        branch("output.left", "not-attempted", "empty"),
        branch("output.right", "not-attempted", "empty")
      ],
    diagnostic: diagnostic(
      options.state ??
        (options.itemProgress === undefined
          ? "waiting-input"
          : "moving")
    )
  };
}

function branch(
  portId: SplitterOutputPortId,
  status: SplitterBranchDiagnostic["status"],
  targetKind: SplitterBranchDiagnostic["targetKind"]
): SplitterBranchDiagnostic {
  return {
    portId,
    targetPosition:
      portId === "output.left"
        ? { x: 4, y: 5 }
        : { x: 6, y: 5 },
    preferred: portId === "output.left",
    status,
    targetKind,
    targetBuildingId:
      targetKind === "building" ? "building.belt" : null
  };
}

function belt(
  position: SplitterSnapshot["position"],
  direction: Direction
): BuildingSnapshot {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position,
    direction,
    item: null,
    diagnostic: diagnostic("moving")
  };
}

function diagnostic(
  state: BuildingDiagnostic["state"]
): BuildingDiagnostic {
  return {
    state,
    reason: null,
    stateSinceTick: 0,
    stateDurationTicks: 0,
    blockedTicks: 0,
    lastRejection: null,
    recipeId: null,
    theoreticalRatePerMinute: 60,
    currentRatePerMinute: 0,
    progressPermille: 0,
    remainingTicks: 0
  };
}
