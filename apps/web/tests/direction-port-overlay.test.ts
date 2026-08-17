import { CONTENT_CATALOG } from "@fluxloom/content";
import type {
  BuildingOperatingState,
  BuildingSnapshot
} from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import { describe, expect, it } from "vitest";
import { drawDirectionPortOverlay } from "../src/presentation/renderer/direction-port-overlay";

describe("building direction/port overlay", () => {
  it("never draws port badges for conveyors, selected or faulted", () => {
    const selected = new Graphics();
    const blocked = new Graphics();

    drawDirectionPortOverlay(
      selected,
      [belt("ready")],
      CONTENT_CATALOG,
      { x: 2, y: 3 }
    );
    drawDirectionPortOverlay(
      blocked,
      [belt("blocked-output")],
      CONTENT_CATALOG,
      null
    );

    expect(selected.getLocalBounds().width).toBe(0);
    expect(selected.getLocalBounds().height).toBe(0);
    expect(blocked.getLocalBounds().width).toBe(0);
    expect(blocked.getLocalBounds().height).toBe(0);
  });

  it("draws distinct input-socket and output-arrow silhouettes for a machine", () => {
    const selected = new Graphics();

    drawDirectionPortOverlay(
      selected,
      [processor()],
      CONTENT_CATALOG,
      { x: 2, y: 3 },
      { timeSeconds: 0, reducedMotion: false }
    );

    const selectedBounds = selected.getLocalBounds();
    expect(Math.max(selectedBounds.width, selectedBounds.height))
      .toBeGreaterThan(145);
    expect(Math.min(selectedBounds.width, selectedBounds.height))
      .toBeGreaterThanOrEqual(40);
    expect(pathActions(selected)).toContain("roundRect");
    expect(pathActions(selected)).toContain("poly");
  });

  it("uses a presentation-only opacity pulse and honors reduced motion", () => {
    const start = new Graphics();
    const peak = new Graphics();
    const reduced = new Graphics();

    drawDirectionPortOverlay(
      start,
      [processor()],
      CONTENT_CATALOG,
      { x: 2, y: 3 },
      { timeSeconds: 0, reducedMotion: false }
    );
    drawDirectionPortOverlay(
      peak,
      [processor()],
      CONTENT_CATALOG,
      { x: 2, y: 3 },
      { timeSeconds: 0.3125, reducedMotion: false }
    );
    drawDirectionPortOverlay(
      reduced,
      [processor()],
      CONTENT_CATALOG,
      { x: 2, y: 3 },
      { timeSeconds: 0.3125, reducedMotion: true }
    );

    expect(peak.alpha).toBeGreaterThan(start.alpha);
    expect(reduced.alpha).toBe(0.94);
  });

  it.each([
    ["building.logistics.three-phase-splitter", "splitter", 4, 1],
    ["building.logistics.four-phase-splitter", "splitter-four-phase", 4, 2]
  ] as const)(
    "draws all public resolved ports for %s while the identity stays unrotated",
    (buildingId, kind, expectedArrowPathCount, expectedInputCount) => {
      const graphics = new Graphics();
      const snapshot = {
        buildingId,
        kind,
        position: { x: 4, y: 5 },
        direction: 1,
        diagnostic: processor().diagnostic
      } as unknown as BuildingSnapshot;

      drawDirectionPortOverlay(
        graphics,
        [snapshot],
        CONTENT_CATALOG,
        { x: 4, y: 5 }
      );

      const actions = pathActions(graphics);
      expect(actions.filter((action) => action === "poly")).toHaveLength(
        expectedArrowPathCount
      );
      expect(actions.filter((action) => action === "roundRect")).toHaveLength(
        expectedInputCount * 3
      );
      expect(Math.max(
        graphics.getLocalBounds().width,
        graphics.getLocalBounds().height
      )).toBeGreaterThan(100);
    }
  );
});

function processor(): BuildingSnapshot {
  return {
    buildingId: "building.processor.material-converter",
    kind: "tuner",
    position: { x: 2, y: 3 },
    direction: 0,
    item: null,
    processingTicks: 0,
    diagnostic: {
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
    }
  };
}

function pathActions(graphics: Graphics): readonly string[] {
  const context = graphics.context as unknown as {
    readonly instructions: readonly {
      readonly data?: {
        readonly path?: {
          readonly instructions?: readonly { readonly action: string }[];
        };
      };
    }[];
  };
  return context.instructions.flatMap(
    ({ data }) => data?.path?.instructions?.map(({ action }) => action) ?? []
  );
}

function belt(state: BuildingOperatingState): BuildingSnapshot {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position: { x: 2, y: 3 },
    direction: 0,
    item: null,
    diagnostic: {
      state,
      reason: state === "blocked-output" ? "target-full" : null,
      stateSinceTick: 0,
      stateDurationTicks: 0,
      blockedTicks: state === "blocked-output" ? 1 : 0,
      lastRejection: null,
      recipeId: null,
      theoreticalRatePerMinute: 0,
      currentRatePerMinute: 0,
      progressPermille: 0,
      remainingTicks: 0
    }
  };
}
