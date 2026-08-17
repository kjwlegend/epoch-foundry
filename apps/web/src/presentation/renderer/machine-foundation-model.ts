import type {
  BuildingDefinitionId,
  BuildingSnapshot,
  GridPosition
} from "@fluxloom/sim";
import { CELL_SIZE } from "../camera/world-camera";
import {
  buildingSpatialRenderModel,
  type BuildingRenderCatalog,
  type BuildingSpatialRenderModel
} from "./building-spatial-render-model";

export const CONNECTED_BELT_FOUNDATION_WIDTH = 37;
export const ORDINARY_MACHINE_FOUNDATION_DIAMETER = 68;
export const MACHINE_PORT_CLEARANCE_HALF_WIDTH = 8;

export type MachineFoundationRole =
  | "extraction"
  | "processing"
  | "distribution";

export interface MachineFoundationPort {
  readonly portId: string;
  readonly kind: "input" | "output";
  readonly centerX: number;
  readonly centerY: number;
  readonly outwardX: -1 | 0 | 1;
  readonly outwardY: -1 | 0 | 1;
  readonly clearanceHalfWidth: number;
}

export interface MachineFoundationModel {
  readonly buildingId: BuildingDefinitionId;
  readonly role: MachineFoundationRole;
  readonly centerX: number;
  readonly centerY: number;
  readonly direction: BuildingSnapshot["direction"];
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly overhang: number;
  readonly ports: readonly MachineFoundationPort[];
}

export interface MachinePortHardwareSegment {
  readonly fromX: number;
  readonly fromY: number;
  readonly toX: number;
  readonly toY: number;
}

type MachineBuildingSnapshot = Exclude<
  BuildingSnapshot,
  { readonly kind: "belt" }
>;

/**
 * Projects a visual-only machine plinth from the real footprint and port
 * targets. No asset mode enters this model, so atlas and procedural bodies use
 * the same grounding and connection hardware.
 */
export function projectMachineFoundations(
  buildings: readonly BuildingSnapshot[],
  catalog: BuildingRenderCatalog
): readonly MachineFoundationModel[] {
  const unique = new Map<string, MachineBuildingSnapshot>();
  for (const building of buildings) {
    if (building.kind === "belt") continue;
    const key = [
      building.position.x,
      building.position.y,
      building.buildingId,
      building.direction
    ].join(":");
    if (!unique.has(key)) unique.set(key, building);
  }

  return [...unique.values()]
    .sort(compareBuildings)
    .map((building) =>
      foundationFromSpatialModel(
        buildingSpatialRenderModel(building, catalog),
        foundationRole(building)
      )
    );
}

export function machinePortHardwareSegments(
  port: MachineFoundationPort
): readonly MachinePortHardwareSegment[] {
  const tangentX = -port.outwardY;
  const tangentY = port.outwardX;
  const flank = port.clearanceHalfWidth + 3;
  return [-1, 1].map((side) => ({
    fromX:
      port.centerX + tangentX * flank * side - port.outwardX * 7,
    fromY:
      port.centerY + tangentY * flank * side - port.outwardY * 7,
    toX:
      port.centerX + tangentX * flank * side + port.outwardX * 5,
    toY:
      port.centerY + tangentY * flank * side + port.outwardY * 5
  }));
}

function foundationFromSpatialModel(
  spatial: BuildingSpatialRenderModel,
  role: MachineFoundationRole
): MachineFoundationModel {
  const bounds = footprintBounds(spatial.footprint);
  const overhang = spatial.footprint.length === 1 ? 6 : 3;
  return {
    buildingId: spatial.buildingId,
    role,
    centerX: (bounds.minimumX + bounds.maximumX) * CELL_SIZE / 2,
    centerY: (bounds.minimumY + bounds.maximumY) * CELL_SIZE / 2,
    direction: spatial.direction,
    left: bounds.minimumX * CELL_SIZE - CELL_SIZE / 2 - overhang,
    top: bounds.minimumY * CELL_SIZE - CELL_SIZE / 2 - overhang,
    width:
      (bounds.maximumX - bounds.minimumX + 1) * CELL_SIZE +
      overhang * 2,
    height:
      (bounds.maximumY - bounds.minimumY + 1) * CELL_SIZE +
      overhang * 2,
    overhang,
    ports: spatial.portTargets.map((port) => {
      const source = nearestFootprintCell(
        spatial.footprint,
        port.position,
        `${spatial.buildingId}:${port.portId}`
      );
      const outwardX = port.position.x - source.x;
      const outwardY = port.position.y - source.y;
      return {
        portId: port.portId,
        kind: port.kind,
        centerX: (source.x + outwardX / 2) * CELL_SIZE,
        centerY: (source.y + outwardY / 2) * CELL_SIZE,
        outwardX: cardinalComponent(outwardX),
        outwardY: cardinalComponent(outwardY),
        clearanceHalfWidth: MACHINE_PORT_CLEARANCE_HALF_WIDTH
      };
    })
  };
}

function foundationRole(
  building: MachineBuildingSnapshot
): MachineFoundationRole {
  if (building.kind === "tuner") return "processing";
  if (building.kind === "splitter") return "distribution";
  return "extraction";
}

function footprintBounds(footprint: readonly GridPosition[]): {
  readonly minimumX: number;
  readonly maximumX: number;
  readonly minimumY: number;
  readonly maximumY: number;
} {
  const first = footprint[0];
  if (!first) throw new Error("Machine foundation requires a footprint");
  let minimumX = first.x;
  let maximumX = first.x;
  let minimumY = first.y;
  let maximumY = first.y;
  for (const position of footprint.slice(1)) {
    minimumX = Math.min(minimumX, position.x);
    maximumX = Math.max(maximumX, position.x);
    minimumY = Math.min(minimumY, position.y);
    maximumY = Math.max(maximumY, position.y);
  }
  return { minimumX, maximumX, minimumY, maximumY };
}

function nearestFootprintCell(
  footprint: readonly GridPosition[],
  target: GridPosition,
  label: string
): GridPosition {
  const ranked = [...footprint].sort(
    (left, right) =>
      manhattan(left, target) - manhattan(right, target) ||
      left.y - right.y ||
      left.x - right.x
  );
  const nearest = ranked[0];
  if (!nearest || manhattan(nearest, target) !== 1) {
    throw new Error(`${label} must resolve beside its machine footprint`);
  }
  return nearest;
}

function manhattan(left: GridPosition, right: GridPosition): number {
  return Math.abs(left.x - right.x) + Math.abs(left.y - right.y);
}

function cardinalComponent(value: number): -1 | 0 | 1 {
  if (value === -1 || value === 0 || value === 1) return value;
  throw new Error(`Machine port offset ${value} is not cardinal`);
}

function compareBuildings(
  left: MachineBuildingSnapshot,
  right: MachineBuildingSnapshot
): number {
  return (
    left.position.y - right.position.y ||
    left.position.x - right.position.x ||
    left.buildingId.localeCompare(right.buildingId) ||
    left.direction - right.direction
  );
}
