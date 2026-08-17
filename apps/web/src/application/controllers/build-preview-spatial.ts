import type { BuildingDefinition } from "@fluxloom/content";
import {
  resolveBuildingSpatialLayout,
  type BuildingState,
  type Direction,
  type GridPosition,
  type PlacementResult,
  type Simulation
} from "@fluxloom/sim";
import type { BuildPreviewSpatial } from "./build-tool-model";

export function placementPreviewSpatial(
  simulation: Simulation,
  definition: BuildingDefinition | null,
  anchor: GridPosition,
  direction: Direction,
  result: PlacementResult
): BuildPreviewSpatial {
  const layout = definition
    ? resolveBuildingSpatialLayout(definition, anchor, direction)
    : null;
  const footprint =
    layout?.ok === true
      ? clonePositions(layout.layout.footprint)
      : [{ ...anchor }];
  const resolvedAnchor =
    layout?.ok === true ? layout.layout.anchor : anchor;

  return {
    anchor: { ...resolvedAnchor },
    footprint,
    sourcePositions: sourcePositionsForPlacement(
      simulation,
      definition,
      footprint,
      resolvedAnchor,
      result
    ),
    portTargets:
      definition && layout?.ok === true
        ? clonePortTargets(
            simulation.inspectPlacementPorts(
              definition.id,
              resolvedAnchor,
              direction
            ) ?? []
          )
        : [],
    outputTarget:
      layout?.ok === true && layout.layout.outputTarget
        ? { ...layout.layout.outputTarget }
        : null,
    conflictPosition: placementConflict(result)
  };
}

export function buildingPreviewSpatial(
  simulation: Simulation,
  definition: BuildingDefinition | null,
  building: BuildingState
): BuildPreviewSpatial {
  const layout = definition
    ? resolveBuildingSpatialLayout(
        definition,
        building.position,
        building.direction
      )
    : null;

  return {
    anchor: { ...building.position },
    footprint:
      layout?.ok === true
        ? clonePositions(layout.layout.footprint)
        : [{ ...building.position }],
    sourcePositions:
      building.kind === "extractor"
        ? clonePositions(
            building.sourceStates.map(({ position }) => position)
          )
        : [],
    portTargets:
      definition && layout?.ok === true
        ? clonePortTargets(
            simulation.inspectPlacementPorts(
              definition.id,
              building.position,
              building.direction
            ) ?? []
          )
        : [],
    outputTarget:
      layout?.ok === true && layout.layout.outputTarget
        ? { ...layout.layout.outputTarget }
        : null,
    conflictPosition: null
  };
}

export function emptyPreviewSpatial(
  position: GridPosition
): BuildPreviewSpatial {
  return {
    anchor: { ...position },
    footprint: [{ ...position }],
    sourcePositions: [],
    portTargets: [],
    outputTarget: null,
    conflictPosition: null
  };
}

function sourcePositionsForPlacement(
  simulation: Simulation,
  definition: BuildingDefinition | null,
  footprint: readonly GridPosition[],
  anchor: GridPosition,
  result: PlacementResult
): readonly GridPosition[] {
  if (
    !result.ok &&
    "details" in result &&
    "actualSources" in result.details
  ) {
    return clonePositions(
      result.details.actualSources.map(({ position }) => position)
    );
  }
  if (
    definition?.runtimeKind !== "extractor" ||
    !definition.extractionCoverage
  ) {
    return [];
  }
  const candidateCells =
    definition.extractionCoverage.sourceCells === "anchor"
      ? [anchor]
      : footprint;
  return clonePositions(
    candidateCells.filter(
      (position) => simulation.getResourceNode(position) !== null
    )
  );
}

function placementConflict(
  result: PlacementResult
): GridPosition | null {
  if (
    !result.ok &&
    "details" in result &&
    "position" in result.details
  ) {
    return { ...result.details.position };
  }
  return null;
}

function clonePositions(
  positions: readonly GridPosition[]
): GridPosition[] {
  return positions.map((position) => ({ ...position }));
}

function clonePortTargets(
  ports: NonNullable<
    ReturnType<Simulation["inspectPlacementPorts"]>
  >
) {
  return ports.map((port) => ({
    ...port,
    position: { ...port.position },
    neighbor: {
      ...port.neighbor,
      position: { ...port.neighbor.position }
    }
  }));
}
