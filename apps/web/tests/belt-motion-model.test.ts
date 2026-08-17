import { describe, expect, it } from "vitest";
import {
  BELT_BLOCKED_DECELERATION_SECONDS,
  BELT_RESUME_ACCELERATION_SECONDS,
  BELT_TREAD_SPACING_PX,
  BeltRouteMotionClock,
  beltMotionDistancesInSpan,
  beltSurfaceSpeedPxPerSecond,
  isBeltSurfaceFault,
  type BeltRouteMotionInput
} from "../src/presentation/renderer/belt-motion-model";

describe("belt surface motion", () => {
  it("derives surface speed from authoritative belt progress", () => {
    expect(beltSurfaceSpeedPxPerSecond(145)).toBeCloseTo(162.4);
    expect(beltSurfaceSpeedPxPerSecond(0)).toBe(0);
    expect(() => beltSurfaceSpeedPxPerSecond(-1)).toThrow(
      "finite and non-negative"
    );
  });

  it("advances one monotonic route clock at the derived speed", () => {
    const speedPxPerSecond = beltSurfaceSpeedPxPerSecond(145);
    const clock = new BeltRouteMotionClock();
    const first = clock.sample(routeInput(0, speedPxPerSecond));
    const second = clock.sample(routeInput(0.1, speedPxPerSecond));

    expect(first.travelDistance).toBe(0);
    expect(second.travelDistance).toBeCloseTo(
      speedPxPerSecond * 0.1
    );
    expect(second.speedMultiplier).toBe(1);
    expect(second.moving).toBe(true);
  });

  it("places adjacent route spans on exactly one shared phase", () => {
    const travelDistance = 7.5;
    const first = beltMotionDistancesInSpan(0, 56, travelDistance);
    const adjacent = beltMotionDistancesInSpan(
      56,
      56,
      travelDistance
    );
    const routeDistances = [
      ...first,
      ...adjacent.map((distance) => distance + 56)
    ];

    expect(BELT_TREAD_SPACING_PX).toBe(16);
    for (let index = 1; index < routeDistances.length; index += 1) {
      expect(
        routeDistances[index]! - routeDistances[index - 1]!
      ).toBeCloseTo(BELT_TREAD_SPACING_PX);
    }
    expect(() => beltMotionDistancesInSpan(0, 10, 0, 0)).toThrow(
      "finite and positive"
    );
  });

  it("decelerates a blocked route over 180ms without a phase reset", () => {
    const speedPxPerSecond = 100;
    const clock = new BeltRouteMotionClock();
    clock.sample(routeInput(0, speedPxPerSecond));
    const beforeBlocked = clock.sample(routeInput(1, speedPxPerSecond));
    const blockedBoundary = clock.sample(
      routeInput(1, speedPxPerSecond, false)
    );
    const halfway = clock.sample(
      routeInput(
        1 + BELT_BLOCKED_DECELERATION_SECONDS / 2,
        speedPxPerSecond,
        false
      )
    );
    const stopped = clock.sample(
      routeInput(
        1 + BELT_BLOCKED_DECELERATION_SECONDS,
        speedPxPerSecond,
        false
      )
    );
    const held = clock.sample(
      routeInput(2, speedPxPerSecond, false)
    );

    expect(blockedBoundary.travelDistance).toBeCloseTo(
      beforeBlocked.travelDistance
    );
    expect(halfway.speedMultiplier).toBeCloseTo(0.5);
    expect(stopped.speedMultiplier).toBe(0);
    expect(stopped.travelDistance).toBeCloseTo(
      beforeBlocked.travelDistance +
        speedPxPerSecond *
          BELT_BLOCKED_DECELERATION_SECONDS /
          2
    );
    expect(held.travelDistance).toBeCloseTo(stopped.travelDistance);
  });

  it("resumes over 160ms continuously and never moves backward", () => {
    const speedPxPerSecond = 100;
    const clock = new BeltRouteMotionClock();
    clock.sample(routeInput(0, speedPxPerSecond, false));
    const stopped = clock.sample(
      routeInput(1, speedPxPerSecond, false)
    );
    const resumeBoundary = clock.sample(
      routeInput(1, speedPxPerSecond, true)
    );
    const halfway = clock.sample(
      routeInput(
        1 + BELT_RESUME_ACCELERATION_SECONDS / 2,
        speedPxPerSecond,
        true
      )
    );
    const running = clock.sample(
      routeInput(
        1 + BELT_RESUME_ACCELERATION_SECONDS,
        speedPxPerSecond,
        true
      )
    );

    expect(resumeBoundary.travelDistance).toBeCloseTo(
      stopped.travelDistance
    );
    expect(halfway.speedMultiplier).toBeCloseTo(0.5);
    expect(running.speedMultiplier).toBe(1);
    expect(running.travelDistance).toBeCloseTo(
      stopped.travelDistance +
        speedPxPerSecond *
          BELT_RESUME_ACCELERATION_SECONDS /
          2
    );
    expect([
      stopped.travelDistance,
      resumeBoundary.travelDistance,
      halfway.travelDistance,
      running.travelDistance
    ]).toEqual([
      ...[
        stopped.travelDistance,
        resumeBoundary.travelDistance,
        halfway.travelDistance,
        running.travelDistance
      ]
    ].sort((left, right) => left - right));
  });

  it("freezes route phase during pause and reduced motion", () => {
    const clock = new BeltRouteMotionClock();
    clock.sample(routeInput(0, 100));
    const running = clock.sample(routeInput(1, 100));
    const paused = clock.sample({
      ...routeInput(9, 100),
      simulationPaused: true
    });
    const reduced = clock.sample({
      ...routeInput(12, 100),
      reducedMotion: true
    });
    const resumed = clock.sample(routeInput(12, 100));

    expect(paused.travelDistance).toBeCloseTo(running.travelDistance);
    expect(reduced.travelDistance).toBeCloseTo(running.travelDistance);
    expect(resumed.travelDistance).toBeCloseTo(running.travelDistance);
    expect(paused.moving).toBe(false);
    expect(reduced.moving).toBe(false);
  });

  it("classifies the three belt fault states", () => {
    expect(isBeltSurfaceFault("ready")).toBe(false);
    expect(isBeltSurfaceFault("blocked-output")).toBe(true);
    expect(isBeltSurfaceFault("disconnected-output")).toBe(true);
    expect(isBeltSurfaceFault("invalid-input")).toBe(true);
  });
});

function routeInput(
  presentationTimeSeconds: number,
  speedPxPerSecond: number,
  targetRunning = true
): BeltRouteMotionInput {
  return {
    presentationTimeSeconds,
    speedPxPerSecond,
    targetRunning,
    simulationPaused: false,
    reducedMotion: false
  };
}
