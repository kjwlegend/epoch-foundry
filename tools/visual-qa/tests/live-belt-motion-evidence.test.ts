import { SIMULATION_CONTENT } from "@fluxloom/content";
import { Simulation, decodeSave } from "@fluxloom/sim";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import {
  buildRouteSamples,
  LIVE_BELT_GEOMETRY_CONTRACT,
  projectPointToRoute
} from "../live-belt-motion-geometry";
import {
  analyzeTrajectoryContinuity,
  phaseTransitionMetric,
  type TracerTrajectorySample
} from "../live-belt-motion-analysis";
import { createLiveBeltMotionFixture } from "../live-belt-motion-fixture";
import {
  comparePngRoi,
  cropPng,
  detectTracer
} from "../live-belt-motion-pixels";

describe("live belt motion fixture", () => {
  it("keeps a unique tracer moving on an open multi-turn route", () => {
    const fixture = createLiveBeltMotionFixture();
    expect(fixture.route).toHaveLength(132);
    expect(fixture.turnCellIndices).toEqual([
      20, 32, 51, 61, 78, 86, 101, 107, 120, 124, 129, 130, 131
    ]);
    expect(new Set(fixture.route.map(({ x, y }) => `${x},${y}`)).size)
      .toBe(fixture.route.length);
    expect(fixture.route.at(-1)).toMatchObject({ x: 0, y: 1, direction: 0 });

    const simulation = Simulation.fromSave(
      decodeSave(fixture.serialized, SIMULATION_CONTENT),
      SIMULATION_CONTENT
    );
    const initial = tracerPosition(simulation, fixture.tracer.instanceId);
    simulation.tickSteps(240);
    const afterTwelveSeconds = tracerPosition(
      simulation,
      fixture.tracer.instanceId
    );
    expect(initial).toEqual({ x: 0, y: -6 });
    expect(afterTwelveSeconds).toEqual({ x: -2, y: 6 });
    expect(simulation.delivered).toBeGreaterThan(6);

    const probe = simulation.getBuilding(fixture.emptyTrackProbe);
    expect(probe).toMatchObject({ kind: "belt", item: null });
  });
});

describe("live belt pixel attribution", () => {
  it("compares only the declared empty-track ROI", () => {
    const first = solidPng(12, 8, [10, 20, 30, 255]);
    const second = solidPng(12, 8, [10, 20, 30, 255]);
    setPixel(second, 1, 1, [90, 20, 30, 255]);
    setPixel(second, 8, 5, [10, 80, 30, 255]);
    const roi = { x: 6, y: 4, width: 4, height: 3 };

    expect(comparePngRoi(PNG.sync.write(first), PNG.sync.write(second), roi))
      .toMatchObject({ changedPixels: 1, totalPixels: 12, maxChannelDelta: 60 });
    const cropped = PNG.sync.read(cropPng(PNG.sync.write(second), roi));
    expect([cropped.width, cropped.height]).toEqual([4, 3]);
  });

  it("detects the plank tint and projects its centroid onto a corner", () => {
    const route = [
      { x: 0, y: 0, direction: 1 as const },
      { x: 1, y: 0, direction: 2 as const },
      { x: 1, y: 1, direction: 2 as const }
    ];
    const samples = buildRouteSamples(route, { zoom: 1, worldX: 40, worldY: 40 });
    const cornerSample = required(samples.find(
      ({ cellIndex, cellProgress }) =>
        cellIndex === 1 && Math.abs(cellProgress - 0.5) < 0.001
    ));
    const target = projectPointToRoute(cornerSample, samples);
    const image = solidPng(140, 140, [0, 0, 0, 255]);
    fillRect(
      image,
      Math.round(cornerSample.x) - 5,
      Math.round(cornerSample.y) - 5,
      11,
      11,
      [0xc9, 0x9b, 0x5b, 255]
    );

    const detected = detectTracer(PNG.sync.write(image), samples);
    expect(detected).not.toBeNull();
    expect(detected?.componentPixels).toBe(121);
    expect(detected?.projection.crossTrackErrorPx).toBeLessThanOrEqual(1);
    expect(target.distancePx).toBeGreaterThan(40);
  });

  it("uses the renderer public 28px edge geometry with a zero-gap cell handoff", () => {
    const route = [
      { x: 0, y: 0, direction: 1 as const },
      { x: 1, y: 0, direction: 2 as const },
      { x: 1, y: 1, direction: 2 as const }
    ];
    const samples = buildRouteSamples(route, { zoom: 1, worldX: 40, worldY: 40 });
    const firstEnd = samples.find(
      ({ cellIndex, cellProgress }) => cellIndex === 0 && cellProgress === 1
    );
    const secondStart = samples.find(
      ({ cellIndex, cellProgress }) => cellIndex === 1 && cellProgress === 0
    );

    expect(LIVE_BELT_GEOMETRY_CONTRACT).toMatchObject({
      source: "renderer-public-path-geometry-v2",
      cellSizePx: 56,
      historicalItemTravelAssumptionPx: null
    });
    expect(firstEnd).toMatchObject({ x: 68, y: 40, routeProgressCells: 1 });
    expect(secondStart).toMatchObject({ x: 68, y: 40, routeProgressCells: 1 });
    expect(secondStart?.distancePx).toBe(firstEnd?.distancePx);
  });
});

describe("live belt fail-closed temporal gates", () => {
  it("accepts a dense window only when ordinary, boundary and turn residuals agree", () => {
    const samples = syntheticTrajectory(41, 0.25, 87.5);
    const analysis = analyzeTrajectoryContinuity(samples, [2, 5], 350, 180);

    expect(analysis).toMatchObject({
      pairCount: 40,
      densePairCount: 40,
      withinCellPairCount: 30,
      boundaryPairCount: 10,
      samplingSufficient: true,
      discontinuityGatePassed: true,
      backwardPairCount: 0,
      maximumBoundaryExcessCells: 0
    });
    expect(analysis.turnPairCount).toBeGreaterThanOrEqual(1);
    expect(analysis.visitedTurnCellIndices).toEqual([2, 5]);
    expect(analysis.requestedTurnCellIndices).toEqual([2, 5]);
    expect(analysis.turnCoverageRatio).toBe(1);
  });

  it("rejects a boundary teleport that coarse displacement could hide", () => {
    const samples = syntheticTrajectory(41, 0.25, 87.5).map((sample, index) => {
      const offset = index >= 12 ? 0.3 : 0;
      const routeProgressCells = sample.routeProgressCells + offset;
      return {
        ...sample,
        routeProgressCells,
        routeDistancePx: routeProgressCells * 56,
        x: routeProgressCells * 56,
        cellIndex: Math.floor(routeProgressCells)
      };
    });
    const analysis = analyzeTrajectoryContinuity(samples, [2, 5], 350, 180);

    expect(analysis.samplingSufficient).toBe(true);
    expect(analysis.maximumBoundaryExcessCells).toBeGreaterThan(0.2);
    expect(analysis.discontinuityGatePassed).toBe(false);
  });

  it("never promotes an ordinary 400ms series to the dense continuity gate", () => {
    const samples = syntheticTrajectory(21, 8 / 7, 400);
    const analysis = analyzeTrajectoryContinuity(samples, [2, 5], 350, 180);

    expect(analysis.pairCount).toBe(20);
    expect(analysis.densePairCount).toBe(0);
    expect(analysis.samplingSufficient).toBe(false);
    expect(analysis.discontinuityGatePassed).toBe(false);
  });

  it("fails pause/resume rollback and accepts a stationary transition sample", () => {
    const first = syntheticTrajectory(1, 0, 0)[0];
    expect(first).toBeDefined();
    const rollback = phaseTransitionMetric(
      first,
      { ...required(first), phase: "paused", browserEpochMs: 1_010, routeProgressCells: 0.8 },
      350
    );
    const stable = phaseTransitionMetric(
      first,
      { ...required(first), phase: "paused", browserEpochMs: 1_010, routeProgressCells: 1 },
      350
    );
    expect(rollback?.noRollback).toBe(false);
    expect(stable).toMatchObject({ noRollback: true, withinElapsedEnvelope: true });
  });
});

function tracerPosition(simulation: Simulation, itemInstanceId: number) {
  const building = simulation.snapshot().buildings.find((candidate) => {
    if (candidate.kind === "extractor") return false;
    if (candidate.kind === "splitter-four-phase") {
      return (
        candidate.inputLeftItem?.id === itemInstanceId ||
        candidate.inputRightItem?.id === itemInstanceId
      );
    }
    return candidate.item?.id === itemInstanceId;
  });
  return building?.position ?? null;
}

function syntheticTrajectory(
  count: number,
  advanceCells: number,
  elapsedMs: number
): TracerTrajectorySample[] {
  return Array.from({ length: count }, (_, index) => {
    const routeProgressCells = 1 + index * advanceCells;
    return {
      phase: "dense-continuity",
      frameIndex: index,
      targetElapsedMs: index * elapsedMs,
      actualElapsedMs: index * elapsedMs,
      browserEpochMs: 1_000 + index * elapsedMs,
      pagePerformanceMs: 100 + index * elapsedMs,
      timingSource: "decoded-video-pts",
      x: routeProgressCells * 56,
      y: 0,
      componentPixels: 100,
      candidateCount: 1,
      routeDistancePx: routeProgressCells * 56,
      routeProgressCells,
      crossTrackErrorPx: 0,
      cellIndex: Math.floor(routeProgressCells),
      routeKind: "straight"
    };
  });
}

function required<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("Missing test value");
  return value;
}

function solidPng(
  width: number,
  height: number,
  rgba: readonly [number, number, number, number]
): PNG {
  const image = new PNG({ width, height, colorType: 6 });
  fillRect(image, 0, 0, width, height, rgba);
  return image;
}

function fillRect(
  image: PNG,
  x: number,
  y: number,
  width: number,
  height: number,
  rgba: readonly [number, number, number, number]
): void {
  for (let row = y; row < y + height; row += 1) {
    for (let column = x; column < x + width; column += 1) {
      setPixel(image, column, row, rgba);
    }
  }
}

function setPixel(
  image: PNG,
  x: number,
  y: number,
  rgba: readonly [number, number, number, number]
): void {
  const offset = (y * image.width + x) * 4;
  rgba.forEach((value, channel) => {
    image.data[offset + channel] = value;
  });
}
