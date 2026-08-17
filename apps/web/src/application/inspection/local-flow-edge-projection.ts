import {
  DIRECTION_VECTORS,
  HUB_POSITION,
  type BuildingSnapshot,
  type GridPosition,
  type OutputEdgeInspection,
  type OutputEdgeTarget,
  type Simulation
} from "@fluxloom/sim";
import type {
  LocalFlowConnection,
  LocalFlowEntity,
  LocalFlowSlot
} from "./local-flow-model";
import { currentBuildingOutput } from "../building-output-item";

export type LocalFlowSimulation = Pick<
  Simulation,
  "buildingSnapshot" | "inspectOutputEdge"
>;

export interface ProjectedEdge {
  readonly inspection: OutputEdgeInspection | null;
  readonly targetSlot: LocalFlowSlot;
  readonly targetBuilding: BuildingSnapshot | null;
  readonly connection: LocalFlowConnection;
}

const UNKNOWN_CONNECTION: LocalFlowConnection = {
  status: "unknown",
  itemId: null,
  reason: null
};

const TERMINAL_CONNECTION: LocalFlowConnection = {
  status: "terminal",
  itemId: null,
  reason: null
};

export function projectEdge(
  simulation: LocalFlowSimulation,
  source: BuildingSnapshot
): ProjectedEdge {
  const inspection = simulation.inspectOutputEdge(
    source.position
  );
  if (!inspection) {
    const target = adjacentTarget(simulation, source);
    return {
      inspection: null,
      ...target,
      connection: UNKNOWN_CONNECTION
    };
  }
  return {
    inspection,
    ...projectTarget(simulation, inspection.target),
    connection: connectionFromInspection(inspection)
  };
}

export function projectNextEdge(
  simulation: LocalFlowSimulation,
  slot: LocalFlowSlot,
  building: BuildingSnapshot | null
): ProjectedEdge {
  if (slot.entity.kind === "hub") {
    return {
      inspection: null,
      targetSlot: entitySlot(null, { kind: "terminal" }),
      targetBuilding: null,
      connection: TERMINAL_CONNECTION
    };
  }
  if (slot.entity.kind !== "building" || !building) {
    return {
      inspection: null,
      targetSlot: entitySlot(null, { kind: "unknown" }),
      targetBuilding: null,
      connection: UNKNOWN_CONNECTION
    };
  }
  return projectEdge(simulation, building);
}

export function buildingSlot(
  building: BuildingSnapshot
): LocalFlowSlot {
  const output = currentBuildingOutput(building);
  return entitySlot(building.position, {
    kind: "building",
    buildingId: building.buildingId,
    runtimeKind: building.kind,
    operatingState: building.diagnostic.state,
    itemId: output?.itemId ?? null,
    direction: building.direction
  });
}

function projectTarget(
  simulation: LocalFlowSimulation,
  target: OutputEdgeTarget
): Pick<ProjectedEdge, "targetSlot" | "targetBuilding"> {
  if (target.kind === "hub") {
    return {
      targetSlot: entitySlot(target.position, { kind: "hub" }),
      targetBuilding: null
    };
  }
  if (target.kind === "empty") {
    return {
      targetSlot: entitySlot(target.position, {
        kind: "empty"
      }),
      targetBuilding: null
    };
  }
  const building = simulation.buildingSnapshot(
    target.position
  );
  return building
    ? {
        targetSlot: buildingSlot(building),
        targetBuilding: building
      }
    : {
        targetSlot: entitySlot(target.position, {
          kind: "unknown"
        }),
        targetBuilding: null
      };
}

function adjacentTarget(
  simulation: LocalFlowSimulation,
  source: BuildingSnapshot
): Pick<ProjectedEdge, "targetSlot" | "targetBuilding"> {
  const vector = DIRECTION_VECTORS[source.direction];
  const position = {
    x: source.position.x + vector.x,
    y: source.position.y + vector.y
  };
  if (samePosition(position, HUB_POSITION)) {
    return {
      targetSlot: entitySlot(position, { kind: "hub" }),
      targetBuilding: null
    };
  }
  const building = simulation.buildingSnapshot(position);
  return building
    ? {
        targetSlot: buildingSlot(building),
        targetBuilding: building
      }
    : {
        targetSlot: entitySlot(position, {
          kind: "unknown"
        }),
        targetBuilding: null
      };
}

function entitySlot(
  position: GridPosition | null,
  entity: LocalFlowEntity
): LocalFlowSlot {
  return {
    position: position ? { ...position } : null,
    entity
  };
}

function connectionFromInspection(
  inspection: OutputEdgeInspection
): LocalFlowConnection {
  if (inspection.status === "accepting") {
    return {
      status: "accepting",
      itemId: inspection.itemId,
      reason: null
    };
  }
  if (inspection.status === "rejected") {
    return {
      status: "rejected",
      itemId: inspection.itemId,
      reason: inspection.reason
    };
  }
  if (inspection.status === "disconnected") {
    return {
      status: "disconnected",
      itemId: inspection.itemId,
      reason: inspection.reason
    };
  }
  return {
    status: "unknown",
    itemId: null,
    reason: inspection.reason
  };
}

function samePosition(
  first: GridPosition,
  second: GridPosition
): boolean {
  return first.x === second.x && first.y === second.y;
}
