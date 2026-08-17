import { CONTENT_CATALOG } from "@fluxloom/content";
import type {
  BuildingSnapshot,
  Direction,
  GridPosition
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  CONNECTED_BELT_FOUNDATION_WIDTH,
  MACHINE_PORT_CLEARANCE_HALF_WIDTH,
  ORDINARY_MACHINE_FOUNDATION_DIAMETER,
  machinePortHardwareSegments,
  projectMachineFoundations
} from "../src/presentation/renderer/machine-foundation-model";

describe("machine foundation projection", () => {
  it("makes each ordinary role materially wider than the unchanged belt", () => {
    const foundations = projectMachineFoundations(
      [
        extractor({ x: 0, y: 0 }, 0),
        converter({ x: 2, y: 0 }, 1),
        splitter({ x: 4, y: 0 }, 2)
      ],
      CONTENT_CATALOG
    );

    expect(foundations.map(({ role }) => role)).toEqual([
      "extraction",
      "processing",
      "distribution"
    ]);
    for (const foundation of foundations) {
      expect(foundation.width).toBe(
        ORDINARY_MACHINE_FOUNDATION_DIAMETER
      );
      expect(foundation.height).toBe(
        ORDINARY_MACHINE_FOUNDATION_DIAMETER
      );
      expect(foundation.width).toBeGreaterThanOrEqual(
        CONNECTED_BELT_FOUNDATION_WIDTH * 1.75
      );
      expect(foundation.overhang).toBe(6);
    }
  });

  it("derives real port seams for extraction, processing, and distribution", () => {
    const foundations = projectMachineFoundations(
      [
        extractor({ x: 0, y: 0 }, 0),
        converter({ x: 2, y: 0 }, 1),
        splitter({ x: 4, y: 0 }, 2)
      ],
      CONTENT_CATALOG
    );
    const extraction = foundations[0];
    const processing = foundations[1];
    const distribution = foundations[2];

    expect(extraction?.ports).toEqual([
      expect.objectContaining({
        portId: "output.front",
        kind: "output",
        centerX: 0,
        centerY: -28,
        outwardX: 0,
        outwardY: -1
      })
    ]);
    expect(processing?.ports).toEqual([
      expect.objectContaining({
        portId: "input.back",
        centerX: 84,
        centerY: 0,
        outwardX: -1,
        outwardY: 0
      }),
      expect.objectContaining({
        portId: "output.front",
        centerX: 140,
        centerY: 0,
        outwardX: 1,
        outwardY: 0
      })
    ]);
    expect(distribution?.ports).toEqual([
      expect.objectContaining({ portId: "input.back" }),
      expect.objectContaining({ portId: "output.left" }),
      expect.objectContaining({ portId: "output.right" })
    ]);
  });

  it("keeps all mechanical rails outside the connection corridor", () => {
    const foundation = projectMachineFoundations(
      [converter({ x: 0, y: 0 }, 0)],
      CONTENT_CATALOG
    )[0];
    expect(foundation).toBeDefined();

    for (const port of foundation?.ports ?? []) {
      const tangent = {
        x: -port.outwardY,
        y: port.outwardX
      };
      const segments = machinePortHardwareSegments(port);
      expect(segments).toHaveLength(2);
      for (const segment of segments) {
        for (const point of [
          { x: segment.fromX, y: segment.fromY },
          { x: segment.toX, y: segment.toY }
        ]) {
          const across =
            (point.x - port.centerX) * tangent.x +
            (point.y - port.centerY) * tangent.y;
          expect(Math.abs(across)).toBeGreaterThan(
            MACHINE_PORT_CLEARANCE_HALF_WIDTH
          );
        }
      }
    }
  });

  it("uses the real specialist footprint and limits its visual overhang", () => {
    const specialist = projectMachineFoundations(
      [
        extractor(
          { x: 8, y: 4 },
          1,
          "building.extractor.forestry"
        )
      ],
      CONTENT_CATALOG
    )[0];

    expect(specialist).toMatchObject({
      role: "extraction",
      width: 118,
      height: 118,
      overhang: 3
    });
    expect(specialist?.ports).toHaveLength(1);
  });
});

function extractor(
  position: GridPosition,
  direction: Direction,
  buildingId: Extract<
    BuildingSnapshot,
    { kind: "extractor" }
  >["buildingId"] = "building.extractor"
): BuildingSnapshot {
  return {
    buildingId,
    kind: "extractor",
    position,
    direction,
    sourceStates: [],
    outputQueue: [],
    diagnostic: diagnostic()
  };
}

function converter(
  position: GridPosition,
  direction: Direction
): BuildingSnapshot {
  return {
    buildingId: "building.processor.material-converter",
    kind: "tuner",
    position,
    direction,
    item: null,
    processingTicks: 0,
    diagnostic: diagnostic()
  };
}

function splitter(
  position: GridPosition,
  direction: Direction
): BuildingSnapshot {
  return {
    buildingId: "building.logistics.three-phase-splitter",
    kind: "splitter",
    position,
    direction,
    item: null,
    nextOutputPortId: "output.left",
    resolvedFootprint: [{ ...position }],
    portTargets: [],
    branchDiagnostics: [
      splitterBranch("output.left"),
      splitterBranch("output.right")
    ],
    diagnostic: diagnostic()
  };
}

function splitterBranch(
  portId: "output.left" | "output.right"
) {
  return {
    portId,
    targetPosition: { x: 0, y: 0 },
    preferred: portId === "output.left",
    status: "not-attempted" as const,
    targetKind: "empty" as const,
    targetBuildingId: null
  };
}

function diagnostic(): BuildingSnapshot["diagnostic"] {
  return {
    state: "ready",
    reason: null,
    stateSinceTick: 0,
    stateDurationTicks: 0,
    blockedTicks: 0,
    lastRejection: null,
    recipeId: null,
    theoreticalRatePerMinute: 0,
    currentRatePerMinute: 0,
    progressPermille: 0,
    remainingTicks: 0
  };
}
