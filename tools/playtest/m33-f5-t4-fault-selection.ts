import { createHash } from "node:crypto";
import {
  DIRECTION_VECTORS,
  type Direction,
  type GridPosition,
  type Simulation
} from "@fluxloom/sim";
import { t4Route } from "./m33-f5-t4-route";

export interface M33F5T4PrivateFaultPlan {
  readonly sourcePosition: GridPosition;
  readonly faultCommand: {
    readonly type: "building.rotate";
    readonly position: GridPosition;
    readonly from: Direction;
    readonly to: 0 | 2;
  };
  readonly expectedRoot: {
    readonly sourcePosition: GridPosition;
    readonly targetPosition: GridPosition;
    readonly edgeStatus: "disconnected";
    readonly reason: "no-receiver";
  };
  readonly recoveryCommand: {
    readonly type: "building.rotate";
    readonly position: GridPosition;
    readonly to: Direction;
  };
  readonly fullCycleTicks: number;
}

export function selectT4PrivateFault(
  simulation: Simulation,
  roundPrivateSeed: string
): M33F5T4PrivateFaultPlan {
  if (roundPrivateSeed.length < 16) {
    throw new Error(
      "T4 round-private seed must contain at least 16 characters"
    );
  }
  const route = t4Route(simulation);
  const candidates = route.slice(1);
  const digest = createHash("sha256")
    .update(roundPrivateSeed)
    .update(simulation.serializeSave())
    .digest();
  const selected =
    candidates[digest.readUInt32BE(0) % candidates.length];
  if (!selected) throw new Error("T4 has no fault candidate");
  const building = simulation.getBuilding(selected);
  if (!building || building.kind !== "belt") {
    throw new Error("T4 selected fault candidate is not a belt");
  }
  const to = (digest[4] ?? 0) % 2 === 0 ? 0 : 2;
  const vector = DIRECTION_VECTORS[to];
  return {
    sourcePosition: { ...route[0] },
    faultCommand: {
      type: "building.rotate",
      position: { ...selected },
      from: building.direction,
      to
    },
    expectedRoot: {
      sourcePosition: { ...selected },
      targetPosition: {
        x: selected.x + vector.x,
        y: selected.y + vector.y
      },
      edgeStatus: "disconnected",
      reason: "no-receiver"
    },
    recoveryCommand: {
      type: "building.rotate",
      position: { ...selected },
      to: building.direction
    },
    fullCycleTicks: 24
  };
}

