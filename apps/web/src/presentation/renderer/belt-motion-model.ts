import {
  TICKS_PER_SECOND,
  type BuildingOperatingState
} from "@fluxloom/sim";

export const BELT_TREAD_SPACING_PX = 16;
export const BELT_ROUTE_TRAVEL_PX_PER_CELL = 56;
export const BELT_BLOCKED_DECELERATION_SECONDS = 0.18;
export const BELT_RESUME_ACCELERATION_SECONDS = 0.16;

const MOTION_EPSILON = 1e-9;

export interface BeltRouteMotionInput {
  readonly presentationTimeSeconds: number;
  readonly speedPxPerSecond: number;
  readonly targetRunning: boolean;
  readonly simulationPaused: boolean;
  readonly reducedMotion: boolean;
}

export interface BeltRouteMotionSample {
  readonly travelDistance: number;
  readonly speedMultiplier: number;
  readonly targetRunning: boolean;
  readonly moving: boolean;
}

interface BeltSpeedTransition {
  readonly startMultiplier: number;
  readonly targetMultiplier: number;
  readonly durationSeconds: number;
  elapsedSeconds: number;
}

/**
 * Converts the authoritative per-tick belt progress into presentation speed.
 * Both cargo projection and surface motion therefore describe the same 56 px
 * cell traversal at the fixed simulation cadence.
 */
export function beltSurfaceSpeedPxPerSecond(
  beltProgressPerTick: number,
  travelPxPerCell = BELT_ROUTE_TRAVEL_PX_PER_CELL
): number {
  if (
    !Number.isFinite(beltProgressPerTick) ||
    beltProgressPerTick < 0
  ) {
    throw new Error(
      "Belt progress per tick must be finite and non-negative"
    );
  }
  if (!Number.isFinite(travelPxPerCell) || travelPxPerCell < 0) {
    throw new Error(
      "Belt travel per cell must be finite and non-negative"
    );
  }
  return (
    beltProgressPerTick /
    1000 *
    TICKS_PER_SECOND *
    travelPxPerCell
  );
}

export function isBeltSurfaceFault(
  state: BuildingOperatingState
): boolean {
  return (
    state === "blocked-output" ||
    state === "disconnected-output" ||
    state === "invalid-input"
  );
}

/**
 * Stateful presentation-only route clock. A clock is sampled once per route,
 * never once per belt cell, so every straight, corner and seam consumes one
 * monotonically advancing phase. Pause and reduced motion freeze the clock;
 * faults ease it to rest and recovery eases it back without resetting phase.
 */
export class BeltRouteMotionClock {
  private travelDistance = 0;
  private speedMultiplier = 1;
  private targetRunning = true;
  private lastPresentationTimeSeconds: number | null = null;
  private transition: BeltSpeedTransition | null = null;

  sample(input: BeltRouteMotionInput): BeltRouteMotionSample {
    validateRouteMotionInput(input);
    const targetMultiplier = input.targetRunning ? 1 : 0;

    if (this.lastPresentationTimeSeconds === null) {
      this.travelDistance =
        Math.max(0, input.presentationTimeSeconds) *
        input.speedPxPerSecond;
      this.speedMultiplier = targetMultiplier;
      this.targetRunning = input.targetRunning;
      this.lastPresentationTimeSeconds =
        input.presentationTimeSeconds;
      return this.currentSample(input);
    }

    const elapsedSeconds = Math.max(
      0,
      input.presentationTimeSeconds -
        this.lastPresentationTimeSeconds
    );
    this.lastPresentationTimeSeconds =
      input.presentationTimeSeconds;

    // A newly observed state applies from this sample onward. The elapsed
    // interval belongs to the previously observed state, which avoids a phase
    // jump at the exact blocked/resume boundary.
    if (!input.simulationPaused && !input.reducedMotion) {
      this.advance(elapsedSeconds, input.speedPxPerSecond);
    }

    if (this.targetRunning !== input.targetRunning) {
      this.targetRunning = input.targetRunning;
      this.transition = {
        startMultiplier: this.speedMultiplier,
        targetMultiplier,
        durationSeconds: input.targetRunning
          ? BELT_RESUME_ACCELERATION_SECONDS
          : BELT_BLOCKED_DECELERATION_SECONDS,
        elapsedSeconds: 0
      };
    }

    return this.currentSample(input);
  }

  clone(): BeltRouteMotionClock {
    const copy = new BeltRouteMotionClock();
    copy.travelDistance = this.travelDistance;
    copy.speedMultiplier = this.speedMultiplier;
    copy.targetRunning = this.targetRunning;
    copy.lastPresentationTimeSeconds =
      this.lastPresentationTimeSeconds;
    copy.transition = this.transition
      ? { ...this.transition }
      : null;
    return copy;
  }

  private advance(
    elapsedSeconds: number,
    speedPxPerSecond: number
  ): void {
    let remainingSeconds = elapsedSeconds;
    while (remainingSeconds > MOTION_EPSILON) {
      const transition = this.transition;
      if (!transition) {
        this.travelDistance +=
          remainingSeconds *
          speedPxPerSecond *
          this.speedMultiplier;
        return;
      }

      const transitionRemaining = Math.max(
        0,
        transition.durationSeconds - transition.elapsedSeconds
      );
      if (transitionRemaining <= MOTION_EPSILON) {
        this.speedMultiplier = transition.targetMultiplier;
        this.transition = null;
        continue;
      }

      const stepSeconds = Math.min(
        remainingSeconds,
        transitionRemaining
      );
      const initialMultiplier = this.speedMultiplier;
      transition.elapsedSeconds += stepSeconds;
      this.speedMultiplier = interpolateTransition(transition);
      this.travelDistance +=
        stepSeconds *
        speedPxPerSecond *
        (initialMultiplier + this.speedMultiplier) /
        2;
      remainingSeconds -= stepSeconds;

      if (
        transition.elapsedSeconds >=
        transition.durationSeconds - MOTION_EPSILON
      ) {
        this.speedMultiplier = transition.targetMultiplier;
        this.transition = null;
      }
    }
  }

  private currentSample(
    input: BeltRouteMotionInput
  ): BeltRouteMotionSample {
    return {
      travelDistance: this.travelDistance,
      speedMultiplier: this.speedMultiplier,
      targetRunning: this.targetRunning,
      moving:
        !input.simulationPaused &&
        !input.reducedMotion &&
        this.speedMultiplier > MOTION_EPSILON
    };
  }
}

/**
 * Returns local arc distances for every tread intersecting a route span.
 * Marker count follows physical length; it is never reset to a fixed count per
 * cell. Adjacent branches with the same route distance share one cadence.
 */
export function beltMotionDistancesInSpan(
  routeDistanceAtStart: number,
  branchLength: number,
  travelDistance: number,
  spacing = BELT_TREAD_SPACING_PX
): readonly number[] {
  if (!Number.isFinite(spacing) || spacing <= 0) {
    throw new Error("Belt motion spacing must be finite and positive");
  }
  if (
    !Number.isFinite(routeDistanceAtStart) ||
    !Number.isFinite(branchLength) ||
    branchLength <= 0
  ) {
    return [];
  }
  const phase = wrap(travelDistance, spacing);
  const routeEnd = routeDistanceAtStart + branchLength;
  let routeDistance =
    Math.ceil((routeDistanceAtStart - phase) / spacing) * spacing + phase;
  if (routeDistance < routeDistanceAtStart - 1e-7) {
    routeDistance += spacing;
  }
  const result: number[] = [];
  // Half-open spans prevent one tread being drawn twice at a shared seam.
  while (routeDistance < routeEnd - 1e-7) {
    result.push(clamp(routeDistance - routeDistanceAtStart, 0, branchLength));
    routeDistance += spacing;
  }
  return result;
}

function validateRouteMotionInput(input: BeltRouteMotionInput): void {
  if (!Number.isFinite(input.presentationTimeSeconds)) {
    throw new Error("Belt presentation time must be finite");
  }
  if (
    !Number.isFinite(input.speedPxPerSecond) ||
    input.speedPxPerSecond < 0
  ) {
    throw new Error(
      "Belt surface speed must be finite and non-negative"
    );
  }
}

function interpolateTransition(
  transition: BeltSpeedTransition
): number {
  const progress = clamp(
    transition.elapsedSeconds / transition.durationSeconds,
    0,
    1
  );
  return (
    transition.startMultiplier +
    (transition.targetMultiplier - transition.startMultiplier) *
      progress
  );
}

function wrap(value: number, modulus: number): number {
  if (!Number.isFinite(value)) return 0;
  return ((value % modulus) + modulus) % modulus;
}

function clamp(
  value: number,
  minimum: number,
  maximum: number
): number {
  return Math.min(Math.max(value, minimum), maximum);
}
