import {
  CONTENT_CATALOG,
  type ContentCatalog
} from "@fluxloom/content";
import type {
  BuildingRuntimeKind,
  Direction,
  GridPosition,
  Simulation
} from "@fluxloom/sim";
import {
  activeBuildingRuntimeKind,
  buildingDefinition
} from "./build-catalog";
import {
  buildingPreviewSpatial,
  emptyPreviewSpatial,
  placementPreviewSpatial
} from "./build-preview-spatial";
import {
  isOperationSelection,
  type BuildPreview,
  type ToolSelection
} from "./build-tool-model";

export function buildPreviewAt(
  simulation: Simulation,
  selection: ToolSelection,
  direction: Direction,
  position: GridPosition,
  catalog: ContentCatalog = CONTENT_CATALOG
): BuildPreview | null {
  if (
    isOperationSelection(selection, "pan") ||
    isOperationSelection(selection, "inspect")
  ) {
    return null;
  }
  const building = simulation.getBuilding(position);
  if (isOperationSelection(selection, "demolish")) {
    return building
      ? {
          mode: "demolish",
          allowed: true,
          reason: null,
          buildingId: building.buildingId,
          runtimeKind: building.kind,
          spatial: buildingPreviewSpatial(
            simulation,
            buildingDefinition(building.buildingId, catalog),
            building
          )
        }
      : {
          mode: "demolish",
          allowed: false,
          reason: "nothing-to-demolish",
          buildingId: null,
          runtimeKind: null,
          spatial: emptyPreviewSpatial(position)
        };
  }
  if (selection.type !== "building") return null;

  const buildingId = selection.buildingId;
  const definition = buildingDefinition(buildingId, catalog);
  const activeRuntimeKind = definition
    ? activeBuildingRuntimeKind(definition)
    : null;
  if (
    definition?.runtimeKind === "belt" &&
    building?.kind === "belt"
  ) {
    const result = simulation.isContentUnlocked(buildingId)
      ? {
          ok: true,
          buildingId,
          runtimeKind: "belt"
        } as const
      : { ok: false, reason: "locked" } as const;
    const spatial = placementPreviewSpatial(
      simulation,
      definition,
      position,
      direction,
      result
    );
    return result.ok
      ? {
          mode: "reorient",
          allowed: true,
          reason: null,
          buildingId: building.buildingId,
          runtimeKind: "belt",
          spatial
        }
      : {
          mode: "place",
          allowed: false,
          reason: result.reason,
          buildingId,
          runtimeKind: "belt",
          spatial
        };
  }

  const result = simulation.checkBuildingPlacement(
    buildingId,
    position,
    direction
  );
  const spatial = placementPreviewSpatial(
    simulation,
    definition,
    position,
    direction,
    result
  );
  return result.ok
    ? {
        mode: "place",
        allowed: true,
        reason: null,
        buildingId,
        runtimeKind: requiredRuntimeKind(buildingId, catalog),
        spatial
      }
    : {
        mode: "place",
        allowed: false,
        reason: result.reason,
        buildingId,
        runtimeKind: activeRuntimeKind,
        spatial
      };
}

function requiredRuntimeKind(
  buildingId: Extract<
    ToolSelection,
    { type: "building" }
  >["buildingId"],
  catalog: ContentCatalog
): BuildingRuntimeKind {
  const definition = buildingDefinition(buildingId, catalog);
  const runtimeKind = definition
    ? activeBuildingRuntimeKind(definition)
    : null;
  if (!runtimeKind) {
    throw new Error(
      `Placeable building definition unavailable: ${buildingId}`
    );
  }
  return runtimeKind;
}
