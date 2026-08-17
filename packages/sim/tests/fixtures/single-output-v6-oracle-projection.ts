import { createHash } from "node:crypto";
import type {
  DomainEventEnvelope,
  GridPosition,
  Simulation
} from "../../src";

export interface OutputEdgeProbe {
  readonly id: string;
  readonly position: GridPosition;
}

export function projectSingleOutputCheckpoint(
  simulation: Simulation,
  probes: readonly OutputEdgeProbe[],
  events: readonly DomainEventEnvelope[]
) {
  const save = simulation.toSave();
  const snapshot = simulation.snapshot();
  return {
    seed: save.seed,
    tick: save.tick,
    fractionalTicks: save.fractionalTicks,
    delivered: save.delivered,
    deliveredByItem: save.deliveredByItem,
    deliveryRecords: save.deliveryRecords,
    nextItemId: save.nextItemId,
    buildings: save.buildings,
    runtime: save.buildingRuntime,
    progression: save.progression,
    diagnostics: snapshot.buildings.map(
      ({ buildingId, position, diagnostic }) => ({
        buildingId,
        position,
        diagnostic
      })
    ),
    events,
    outputEdges: probes.map(({ id, position }) => ({
      id,
      position,
      inspection: simulation.inspectOutputEdge(position)
    }))
  };
}

export function sha256Canonical(value: unknown): string {
  return createHash("sha256")
    .update(canonicalJson(value))
    .digest("hex");
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalValue(value));
}

function canonicalValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalValue);
  }
  if (value === null || typeof value !== "object") {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value as Readonly<Record<string, unknown>>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, nested]) => [key, canonicalValue(nested)])
  );
}
