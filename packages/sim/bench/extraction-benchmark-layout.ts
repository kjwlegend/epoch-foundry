import {
  DIRECTION_VECTORS,
  compileSimulationContent,
  evaluateExtractionCoverage,
  requireSimBuildingDefinition,
  resolveBuildingSpatialLayout,
  type BuildingDefinitionId,
  type Direction,
  type ExtractionSourceBinding,
  type GridPosition,
  type SimulationContent
} from "../src";
import { EXTRACTION_BENCHMARK_SEED } from "./extraction-benchmark-content";

export interface ExtractionPlacementRequest {
  readonly buildingId: BuildingDefinitionId;
  readonly resourceNodeId: `resource-node.${string}`;
  readonly sourceCount: 1 | 2;
  readonly count: number;
  readonly minRadius: number;
  readonly maxRadius: number;
}

export interface SelectedExtractionPlacement {
  readonly buildingId: BuildingDefinitionId;
  readonly position: GridPosition;
  readonly direction: Direction;
  readonly sources: readonly ExtractionSourceBinding[];
  readonly primaryReceiverPosition: GridPosition;
  readonly sinkReceiverPosition: GridPosition;
}

interface PlacementReservation {
  readonly occupied: Set<string>;
  readonly outputs: Set<string>;
}

export function selectExtractionPlacements(
  content: SimulationContent,
  requests: readonly ExtractionPlacementRequest[]
): readonly SelectedExtractionPlacement[] {
  const compiledContent = compileSimulationContent(content);
  const reservation: PlacementReservation = {
    occupied: new Set<string>(["0,0"]),
    outputs: new Set<string>()
  };
  const selected: SelectedExtractionPlacement[] = [];

  for (const request of requests) {
    const definition = requireSimBuildingDefinition(
      compiledContent,
      request.buildingId,
      "extraction-benchmark"
    );
    let accepted = 0;
    let candidateOrdinal = 0;
    for (
      let y = -request.maxRadius;
      y <= request.maxRadius && accepted < request.count;
      y += 1
    ) {
      for (
        let x = -request.maxRadius;
        x <= request.maxRadius && accepted < request.count;
        x += 1
      ) {
        const radius = Math.max(Math.abs(x), Math.abs(y));
        if (
          radius < request.minRadius ||
          radius > request.maxRadius
        ) {
          continue;
        }
        const direction = (candidateOrdinal % 4) as Direction;
        candidateOrdinal += 1;
        const layout = resolveBuildingSpatialLayout(
          definition,
          { x, y },
          direction
        );
        const primaryReceiverPosition =
          layout.ok ? layout.layout.outputTarget : null;
        const vector = DIRECTION_VECTORS[direction];
        const sinkReceiverPosition = primaryReceiverPosition
          ? {
              x: primaryReceiverPosition.x + vector.x,
              y: primaryReceiverPosition.y + vector.y
            }
          : null;
        if (
          !layout.ok ||
          !primaryReceiverPosition ||
          !sinkReceiverPosition ||
          conflictsWithReservation(
            layout.layout,
            [sinkReceiverPosition],
            reservation
          )
        ) {
          continue;
        }
        const coverage = evaluateExtractionCoverage(
          definition,
          layout.layout,
          EXTRACTION_BENCHMARK_SEED,
          content,
          compiledContent
        );
        if (
          !coverage.ok ||
          coverage.sources.length !== request.sourceCount ||
          coverage.sources.some(
            (source) =>
              source.resourceNodeId !== request.resourceNodeId
          )
        ) {
          continue;
        }
        reserveLayout(
          layout.layout,
          [sinkReceiverPosition],
          reservation
        );
        selected.push({
          buildingId: request.buildingId,
          position: { x, y },
          direction,
          sources: coverage.sources.map((source) => ({
            position: { ...source.position },
            resourceNodeId: source.resourceNodeId
          })),
          primaryReceiverPosition: {
            ...primaryReceiverPosition
          },
          sinkReceiverPosition: { ...sinkReceiverPosition }
        });
        accepted += 1;
      }
    }
    if (accepted !== request.count) {
      throw new Error(
        `Only found ${accepted}/${request.count} legal ${request.buildingId} placements for ${request.resourceNodeId} with ${request.sourceCount} source(s)`
      );
    }
  }
  return selected;
}

function conflictsWithReservation(
  layout: {
    readonly footprint: readonly GridPosition[];
    readonly outputTarget: GridPosition | null;
  },
  additionalReserved: readonly GridPosition[],
  reservation: PlacementReservation
): boolean {
  const footprint = new Set(
    layout.footprint.map(positionKey)
  );
  if (
    layout.footprint.some((position) => {
      const key = positionKey(position);
      return (
        reservation.occupied.has(key) ||
        reservation.outputs.has(key)
      );
    })
  ) {
    return true;
  }
  const transportCells = [
    ...(layout.outputTarget ? [layout.outputTarget] : []),
    ...additionalReserved
  ];
  return transportCells.some(
    (position) =>
      footprint.has(positionKey(position)) ||
      reservation.occupied.has(positionKey(position)) ||
      reservation.outputs.has(positionKey(position))
  );
}

function reserveLayout(
  layout: {
    readonly footprint: readonly GridPosition[];
    readonly outputTarget: GridPosition | null;
  },
  additionalReserved: readonly GridPosition[],
  reservation: PlacementReservation
): void {
  for (const position of layout.footprint) {
    reservation.occupied.add(positionKey(position));
  }
  if (layout.outputTarget) {
    reservation.outputs.add(positionKey(layout.outputTarget));
  }
  for (const position of additionalReserved) {
    reservation.outputs.add(positionKey(position));
  }
}

function positionKey(position: GridPosition): string {
  return `${position.x},${position.y}`;
}
