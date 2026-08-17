import {
  type BuildingSnapshot
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  isSplitterFlowDiagnostic,
  type FlowDiagnostic
} from "../src/application/inspection/flow-diagnostic";
import {
  projectSplitterFlowDiagnostic,
  splitterFlowFocusPosition
} from "../src/application/inspection/splitter-flow-diagnostic";
import {
  building
} from "./local-flow-test-fixtures";
import {
  branch,
  fourPhaseSplitterSnapshot,
  splitterSnapshot
} from "./splitter-flow-test-fixtures";

describe("splitter flow diagnostic projection", () => {
  it("projects authoritative input, center, cursor, and fixed left/right branches", () => {
    const source = splitterSnapshot({
      item: {
        id: 17,
        itemId: "item.wood",
        progress: 640
      },
      nextOutputPortId: "output.right",
      currentRatePerMinute: 42.5,
      theoreticalRatePerMinute: 60,
      branches: [
        branch("output.right", {
          targetPosition: { x: 6, y: 5 },
          targetKind: "building",
          targetBuildingId:
            "building.processor.material-converter",
          status: "accepting",
          preferred: true
        }),
        branch("output.left", {
          targetPosition: { x: 4, y: 5 },
          targetKind: "empty",
          status: "disconnected",
          preferred: false
        })
      ]
    });
    const before = JSON.stringify(source);

    const projected =
      projectSplitterFlowDiagnostic(source);

    expect(projected).toEqual({
      kind: "splitter",
      variant: "three-phase",
      input: {
        portId: "input.back",
        target: { x: 5, y: 6 },
        item: null
      },
      inputs: [{ portId: "input.back", target: { x: 5, y: 6 }, item: null }],
      center: {
        position: { x: 5, y: 5 },
        item: {
          id: 17,
          itemId: "item.wood",
          progress: 640
        }
      },
      nextOutputPortId: "output.right",
      branches: [
        {
          portId: "output.left",
          target: { x: 4, y: 5 },
          targetKind: "empty",
          targetBuildingId: null,
          status: "disconnected",
          preferred: false
        },
        {
          portId: "output.right",
          target: { x: 6, y: 5 },
          targetKind: "building",
          targetBuildingId:
            "building.processor.material-converter",
          status: "accepting",
          preferred: true
        }
      ],
      operatingState: "ready-to-output",
      degraded: true,
      currentRatePerMinute: 42.5,
      theoreticalRatePerMinute: 60
    });
    expect(JSON.stringify(source)).toBe(before);
    expect(projected?.center.position).not.toBe(
      source.position
    );
    expect(projected?.branches[0].target).not.toBe(
      source.branchDiagnostics[1].targetPosition
    );
  });

  it("projects the four-phase dual FIFOs, input cursor, phase, outputs, and block evidence", () => {
    const source = fourPhaseSplitterSnapshot();
    const projected = projectSplitterFlowDiagnostic(source);

    expect(projected).toMatchObject({
      kind: "splitter",
      variant: "four-phase",
      nextPreferredInputPortId: "input.right",
      distributionPhaseIndex: 1,
      nextOutputPortId: "output.right",
      inputs: [
        { portId: "input.left", target: { x: 5, y: 6 }, item: { id: 31, itemId: "item.wood" } },
        { portId: "input.right", target: { x: 6, y: 6 }, item: { id: 32, itemId: "item.wood-plank" } }
      ],
      branches: [
        { portId: "output.left", status: "target-full", preferred: false },
        { portId: "output.right", status: "accepting", preferred: true }
      ],
      degraded: true
    });
    expect(projected && splitterFlowFocusPosition(projected, "input.left"))
      .toEqual({ x: 5, y: 6 });
    expect(projected && splitterFlowFocusPosition(projected, "input.right"))
      .toEqual({ x: 6, y: 6 });
  });

  it("fails closed when four-phase held item evidence or preferred branch is inconsistent", () => {
    const complete = fourPhaseSplitterSnapshot();
    expect(projectSplitterFlowDiagnostic({
      ...complete,
      heldItemIds: [null, null]
    })).toBeNull();
    expect(projectSplitterFlowDiagnostic({
      ...complete,
      branchDiagnostics: [
        complete.branchDiagnostics[0],
        { ...complete.branchDiagnostics[1], preferred: false }
      ]
    })).toBeNull();
    expect(projectSplitterFlowDiagnostic({
      ...complete,
      distributionPhaseIndex: 0
    })).toBeNull();
  });

  it("preserves not-attempted without guessing success or degraded operation", () => {
    const projected = projectSplitterFlowDiagnostic(
      splitterSnapshot({
        item: null,
        theoreticalRatePerMinute: null,
        branches: [
          branch("output.left", {
            status: "not-attempted",
            preferred: true
          }),
          branch("output.right", {
            status: "not-attempted",
            preferred: false
          })
        ]
      })
    );

    expect(projected?.center.item).toBeNull();
    expect(
      projected?.branches.map((candidate) => candidate.status)
    ).toEqual(["not-attempted", "not-attempted"]);
    expect(projected?.degraded).toBe(false);
    expect(projected?.theoreticalRatePerMinute).toBeNull();
  });

  it("marks only one failed branch plus an accepting fallback as degraded", () => {
    const degraded = projectSplitterFlowDiagnostic(
      splitterSnapshot({
        branches: [
          branch("output.left", {
            status: "target-full",
            preferred: true,
            targetKind: "building",
            targetBuildingId: "building.belt"
          }),
          branch("output.right", {
            status: "accepting",
            preferred: false,
            targetKind: "hub"
          })
        ]
      })
    );
    const fullyBlocked = projectSplitterFlowDiagnostic(
      splitterSnapshot({
        state: "blocked-output",
        branches: [
          branch("output.left", {
            status: "target-full",
            preferred: true,
            targetKind: "building",
            targetBuildingId: "building.belt"
          }),
          branch("output.right", {
            status: "wrong-input-side",
            preferred: false,
            targetKind: "building",
            targetBuildingId:
              "building.processor.material-converter"
          })
        ]
      })
    );

    expect(degraded).toMatchObject({
      operatingState: "ready-to-output",
      degraded: true
    });
    expect(fullyBlocked).toMatchObject({
      operatingState: "blocked-output",
      degraded: false
    });
  });

  it("addresses input and both branch targets independently by stable port ID", () => {
    const projected = projectSplitterFlowDiagnostic(
      splitterSnapshot()
    );
    expect(projected).not.toBeNull();
    if (!projected) return;

    const input = splitterFlowFocusPosition(
      projected,
      "input.back"
    );
    const left = splitterFlowFocusPosition(
      projected,
      "output.left"
    );
    const right = splitterFlowFocusPosition(
      projected,
      "output.right"
    );

    expect(input).toEqual({ x: 5, y: 6 });
    expect(left).toEqual({ x: 4, y: 5 });
    expect(right).toEqual({ x: 6, y: 5 });
    expect(left).not.toBe(projected.branches[0].target);
    expect(right).not.toBe(projected.branches[1].target);
  });

  it("returns null for null, non-splitter, incomplete, or inconsistent snapshots", () => {
    expect(projectSplitterFlowDiagnostic(null)).toBeNull();
    expect(
      projectSplitterFlowDiagnostic(
        building({ x: 0, y: 0 }, 0)
      )
    ).toBeNull();

    const complete = splitterSnapshot();
    const missingInput = {
      ...complete,
      portTargets: complete.portTargets.filter(
        (port) => port.portId !== "input.back"
      )
    } as unknown as BuildingSnapshot;
    const duplicateLeft = {
      ...complete,
      branchDiagnostics: [
        complete.branchDiagnostics[0],
        complete.branchDiagnostics[0]
      ]
    } as unknown as BuildingSnapshot;
    const mismatchedTarget = {
      ...complete,
      branchDiagnostics: [
        {
          ...complete.branchDiagnostics[0],
          targetPosition: { x: 99, y: 99 }
        },
        complete.branchDiagnostics[1]
      ]
    } as unknown as BuildingSnapshot;
    const inconsistentPreferred = {
      ...complete,
      branchDiagnostics: [
        {
          ...complete.branchDiagnostics[0],
          preferred: false
        },
        complete.branchDiagnostics[1]
      ]
    } as unknown as BuildingSnapshot;
    const missingOperatingState = {
      ...complete,
      diagnostic: {
        ...complete.diagnostic,
        state: undefined
      }
    } as unknown as BuildingSnapshot;
    const malformedEntries = {
      ...complete,
      portTargets: [
        null,
        complete.portTargets[1],
        complete.portTargets[2]
      ],
      branchDiagnostics: [
        null,
        complete.branchDiagnostics[1]
      ]
    } as unknown as BuildingSnapshot;

    expect(
      projectSplitterFlowDiagnostic(missingInput)
    ).toBeNull();
    expect(
      projectSplitterFlowDiagnostic(duplicateLeft)
    ).toBeNull();
    expect(
      projectSplitterFlowDiagnostic(mismatchedTarget)
    ).toBeNull();
    expect(
      projectSplitterFlowDiagnostic(
        inconsistentPreferred
      )
    ).toBeNull();
    expect(
      projectSplitterFlowDiagnostic(
        missingOperatingState
      )
    ).toBeNull();
    expect(() =>
      projectSplitterFlowDiagnostic(malformedEntries)
    ).not.toThrow();
    expect(
      projectSplitterFlowDiagnostic(malformedEntries)
    ).toBeNull();
  });

  it.each([
    "not-attempted",
    "accepting",
    "target-full",
    "disconnected",
    "wrong-input-side",
    "unsupported-item"
  ] as const)("preserves the authoritative %s branch status", (status) => {
    const projected = projectSplitterFlowDiagnostic(
      splitterSnapshot({
        branches: [
          branch("output.left", {
            status,
            preferred: true
          }),
          branch("output.right", {
            status: "not-attempted",
            preferred: false
          })
        ]
      })
    );

    expect(projected?.branches[0].status).toBe(status);
  });

  it("provides an explicit union guard without changing the linear model", () => {
    const splitter = projectSplitterFlowDiagnostic(
      splitterSnapshot()
    );
    const linear = {
      slots: [],
      connections: [],
      firstFailure: null
    } as unknown as FlowDiagnostic;

    expect(splitter).not.toBeNull();
    expect(
      isSplitterFlowDiagnostic(splitter as FlowDiagnostic)
    ).toBe(true);
    expect(isSplitterFlowDiagnostic(linear)).toBe(false);
  });
});
