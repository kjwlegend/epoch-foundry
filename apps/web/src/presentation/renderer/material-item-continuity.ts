import {
  DIRECTION_VECTORS,
  directionFromDelta,
  type BuildingSnapshot,
  type Direction,
  type GridPosition
} from "@fluxloom/sim";
import {
  stableBeltItemInputSide
} from "./belt-path-geometry";
import type { BeltTopologySegment } from "./belt-topology";

const UNSEEN_RETENTION_TICKS = 8;

interface ItemRouteMemory {
  observation: MaterialItemAuthorityObservation;
  mergeInputSide: Direction | null;
  lastSeenTick: number;
  transfer: MaterialItemTransferEvidence | null;
  transferProgress: number | null;
}

export interface MaterialItemAuthorityObservation {
  readonly kind: BuildingSnapshot["kind"];
  readonly position: GridPosition;
  readonly direction: Direction;
  readonly progress: number;
}

export interface MaterialItemTransferEvidence {
  readonly kind: "belt-to-machine" | "machine-to-belt";
  readonly tick: number;
  readonly previous: MaterialItemAuthorityObservation;
  readonly current: MaterialItemAuthorityObservation;
}

export interface MaterialItemContinuityResolution {
  readonly mergeInputSide: Direction | null;
  readonly transfer: MaterialItemTransferEvidence | null;
}

/**
 * Presentation-only memory keyed by the simulation's stable item instance ID.
 * It never writes to Sim or saves. Its only authority is choosing the visible
 * branch that connects the previous authoritative cell to the current merge.
 */
export class MaterialItemProjectionHistory {
  private readonly records = new Map<number, ItemRouteMemory>();
  private seed: number | null = null;
  private tick = -1;

  beginFrame(seed: number, tick: number): void {
    if (
      this.seed !== null &&
      (this.seed !== seed || tick < this.tick)
    ) {
      this.records.clear();
    }
    this.seed = seed;
    this.tick = tick;
  }

  resolveProjection(
    itemInstanceId: number,
    observation: MaterialItemAuthorityObservation,
    segment: BeltTopologySegment | null
  ): MaterialItemContinuityResolution {
    const stored = this.records.get(itemInstanceId);
    const previous = stored?.observation ?? null;
    const advancedTick = stored !== undefined && stored.lastSeenTick !== this.tick;
    const consecutive = advancedTick && stored.lastSeenTick + 1 === this.tick;
    const transfer = consecutive && previous
      ? classifyTransfer(previous, observation, this.tick)
      : advancedTick
        ? null
        : stored?.transfer ?? null;
    let mergeInputSide: Direction | null = null;
    if (segment?.pathKind === "merge") {
      const previousSide = previous
        ? directionFromDelta(
            previous.position.x - observation.position.x,
            previous.position.y - observation.position.y
          )
        : null;
      mergeInputSide =
        previousSide !== null &&
        segment.incomingSides.includes(previousSide)
          ? previousSide
          : stored && samePosition(previous?.position, observation.position) &&
              stored.mergeInputSide !== null &&
              segment.incomingSides.includes(stored.mergeInputSide)
            ? stored.mergeInputSide
            : stableBeltItemInputSide(segment);
    }
    this.records.set(itemInstanceId, {
      observation: cloneObservation(observation),
      mergeInputSide,
      lastSeenTick: this.tick,
      transfer,
      transferProgress: advancedTick ? null : stored?.transferProgress ?? null
    });
    return { mergeInputSide, transfer };
  }

  /**
   * Freezes an in-flight visual handoff if pause is asserted even when a
   * caller accidentally advances its wall-clock value. The simulation
   * snapshot remains the sole owner of the transfer itself.
   */
  resolveTransferProgress(
    itemInstanceId: number,
    requestedProgress: number,
    paused: boolean
  ): number {
    const normalized = clamp(requestedProgress, 0, 1);
    const record = this.records.get(itemInstanceId);
    if (!record?.transfer || record.transfer.tick !== this.tick) {
      return normalized;
    }
    if (paused && record.transferProgress !== null) {
      return record.transferProgress;
    }
    record.transferProgress = normalized;
    return normalized;
  }

  finishFrame(): void {
    for (const [itemInstanceId, record] of this.records) {
      if (this.tick - record.lastSeenTick > UNSEEN_RETENTION_TICKS) {
        this.records.delete(itemInstanceId);
      }
    }
  }

  reset(): void {
    this.records.clear();
    this.seed = null;
    this.tick = -1;
  }

  get size(): number {
    return this.records.size;
  }
}

function samePosition(
  first: GridPosition | undefined,
  second: GridPosition
): boolean {
  return first !== undefined &&
    first.x === second.x && first.y === second.y;
}

function classifyTransfer(
  previous: MaterialItemAuthorityObservation,
  current: MaterialItemAuthorityObservation,
  tick: number
): MaterialItemTransferEvidence | null {
  if (
    previous.kind === "belt" &&
    current.kind === "tuner" &&
    current.progress === 0 &&
    advancesTo(previous, current.position) &&
    entersMachineFromBack(previous.position, current)
  ) {
    return {
      kind: "belt-to-machine",
      tick,
      previous: cloneObservation(previous),
      current: cloneObservation(current)
    };
  }
  if (
    (previous.kind === "tuner" || previous.kind === "extractor") &&
    current.kind === "belt" &&
    current.progress === 0 &&
    advancesTo(previous, current.position)
  ) {
    return {
      kind: "machine-to-belt",
      tick,
      previous: cloneObservation(previous),
      current: cloneObservation(current)
    };
  }
  // A splitter has two lateral output ports. The current snapshot does not
  // retain enough pre-transfer branch evidence to author an outer throat, so
  // it deliberately falls back to the authoritative target position.
  return null;
}

function advancesTo(
  source: MaterialItemAuthorityObservation,
  target: GridPosition
): boolean {
  const vector = DIRECTION_VECTORS[source.direction];
  return source.position.x + vector.x === target.x &&
    source.position.y + vector.y === target.y;
}

function entersMachineFromBack(
  source: GridPosition,
  target: MaterialItemAuthorityObservation
): boolean {
  const vector = DIRECTION_VECTORS[target.direction];
  return target.position.x - vector.x === source.x &&
    target.position.y - vector.y === source.y;
}

function cloneObservation(
  observation: MaterialItemAuthorityObservation
): MaterialItemAuthorityObservation {
  return {
    ...observation,
    position: { ...observation.position }
  };
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}
