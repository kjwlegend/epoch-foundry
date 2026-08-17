import {
  HUB_POSITION,
  resolveBuildingSpatialLayout,
  type BuildingDefinitionId,
  type BuildingSnapshot,
  type GridPosition
} from "@fluxloom/sim";
import {
  CELL_SIZE,
  type VisibleCells
} from "../camera/world-camera";
import {
  createBeltPathGeometry,
  type BeltPathBranch
} from "./belt-path-geometry";
import {
  beltTopologyAt,
  type BeltTopologySegment
} from "./belt-topology";
import {
  buildingSpatialRenderModel,
  type BuildingRenderCatalog
} from "./building-spatial-render-model";

export interface FootprintContactModel {
  readonly kind: "footprint";
  readonly buildingId: BuildingDefinitionId;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly ambient: ContactRectModel;
  readonly core: ContactRectModel;
}

export interface ContactRectModel {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly radius: number;
}

export interface HubContactModel {
  readonly kind: "hub";
  readonly buildingId: "building.hub";
  readonly centerX: number;
  readonly centerY: number;
  readonly ambient: ContactEllipseModel;
  readonly core: ContactEllipseModel;
}

export interface ContactEllipseModel {
  readonly centerX: number;
  readonly centerY: number;
  readonly radiusX: number;
  readonly radiusY: number;
}

export interface BeltContactModel {
  readonly kind: "belt";
  readonly centerX: number;
  readonly centerY: number;
  readonly branches: readonly BeltPathBranch[];
  readonly ambientOffsetX: number;
  readonly ambientOffsetY: number;
  readonly ambientWidth: number;
  readonly coreOffsetX: number;
  readonly coreOffsetY: number;
  readonly coreWidth: number;
}

export type StructureContactModel =
  | FootprintContactModel
  | HubContactModel
  | BeltContactModel;

export function projectStructureContacts(
  buildings: readonly BuildingSnapshot[],
  catalog: BuildingRenderCatalog,
  beltTopology: ReadonlyMap<
    string,
    BeltTopologySegment
  >,
  visible: VisibleCells
): readonly StructureContactModel[] {
  const contacts: StructureContactModel[] = [];
  const hubDefinition = catalog.buildings.find(
    ({ id }) => id === "building.hub"
  );
  if (hubDefinition) {
    const hubLayout = resolveBuildingSpatialLayout(
      hubDefinition,
      HUB_POSITION,
      0
    );
    if (
      hubLayout.ok &&
      footprintIntersectsVisible(
        hubLayout.layout.footprint,
        visible,
        1
      )
    ) {
      contacts.push(hubContact());
    }
  }

  for (const building of canonicalBuildings(buildings)) {
    if (building.kind === "belt") {
      const segment = beltTopologyAt(
        beltTopology,
        building.position
      );
      if (!segment) continue;
      contacts.push({
        kind: "belt",
        centerX: building.position.x * CELL_SIZE,
        centerY: building.position.y * CELL_SIZE,
        branches: createBeltPathGeometry(segment).branches,
        ambientOffsetX: 5,
        ambientOffsetY: 8,
        ambientWidth: 37,
        coreOffsetX: 1.5,
        coreOffsetY: 3,
        coreWidth: 29
      });
      continue;
    }
    contacts.push(
      footprintContact(
        building.buildingId,
        buildingSpatialRenderModel(building, catalog).footprint
      )
    );
  }
  return contacts;
}

function hubContact(): HubContactModel {
  const centerX = HUB_POSITION.x * CELL_SIZE;
  const centerY = HUB_POSITION.y * CELL_SIZE;
  return {
    kind: "hub",
    buildingId: "building.hub",
    centerX,
    centerY,
    ambient: {
      centerX: centerX + 7,
      centerY: centerY + 13,
      radiusX: 55,
      radiusY: 42
    },
    core: {
      centerX: centerX + 4,
      centerY: centerY + 9,
      radiusX: 47,
      radiusY: 34
    }
  };
}

function canonicalBuildings(
  buildings: readonly BuildingSnapshot[]
): BuildingSnapshot[] {
  const byAnchorAndDefinition = new Map<string, BuildingSnapshot>();
  for (const building of buildings) {
    const key = [
      building.position.x,
      building.position.y,
      building.buildingId,
      building.kind
    ].join(":");
    if (!byAnchorAndDefinition.has(key)) {
      byAnchorAndDefinition.set(key, building);
    }
  }
  return [...byAnchorAndDefinition.values()].sort(
    (left, right) =>
      compareInteger(left.position.y, right.position.y) ||
      compareInteger(left.position.x, right.position.x) ||
      left.buildingId.localeCompare(right.buildingId) ||
      left.kind.localeCompare(right.kind) ||
      left.direction - right.direction
  );
}

function compareInteger(left: number, right: number): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function footprintIntersectsVisible(
  footprint: readonly GridPosition[],
  visible: VisibleCells,
  margin: number
): boolean {
  return footprint.some(
    ({ x, y }) =>
      x >= visible.minX - margin &&
      x <= visible.maxX + margin &&
      y >= visible.minY - margin &&
      y <= visible.maxY + margin
  );
}

function footprintContact(
  buildingId: BuildingDefinitionId,
  footprint: readonly GridPosition[]
): FootprintContactModel {
  const first = footprint[0];
  if (!first) {
    throw new Error(
      `Cannot project empty contact footprint for ${buildingId}`
    );
  }
  let minX = first.x;
  let maxX = first.x;
  let minY = first.y;
  let maxY = first.y;
  for (const position of footprint.slice(1)) {
    minX = Math.min(minX, position.x);
    maxX = Math.max(maxX, position.x);
    minY = Math.min(minY, position.y);
    maxY = Math.max(maxY, position.y);
  }
  const inset = 25;
  return {
    kind: "footprint",
    buildingId,
    left: minX * CELL_SIZE - inset,
    top: minY * CELL_SIZE - inset,
    width: (maxX - minX) * CELL_SIZE + inset * 2,
    height: (maxY - minY) * CELL_SIZE + inset * 2,
    ambient: {
      left: minX * CELL_SIZE - inset + 7,
      top: minY * CELL_SIZE - inset + 11,
      width: (maxX - minX) * CELL_SIZE + inset * 2,
      height: (maxY - minY) * CELL_SIZE + inset * 2,
      radius: 15
    },
    core: {
      left: minX * CELL_SIZE - inset + 5,
      top: minY * CELL_SIZE - inset + 5,
      width: (maxX - minX) * CELL_SIZE + inset * 2 - 10,
      height: (maxY - minY) * CELL_SIZE + inset * 2 - 10,
      radius: 10
    }
  };
}
