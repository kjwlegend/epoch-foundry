import {
  ITEM_PROGRESS_MAX,
  Simulation,
  type ExtractorBuilding,
  type GridPosition,
  type ResourceSourceBehaviorId,
  type SimulationContent
} from "../../src";
import {
  createExtractionCoverageTestContent,
  IRON_ID,
  resourcePlacement,
  SURFACE_ID
} from "./test-extraction-coverage-content";
import { TEST_SIMULATION_CONTENT } from "./test-simulation-content";

export const FAR_EXTRACTOR_ANCHOR = { x: 10, y: 20 };

export function singleExtractorSimulation(
  options: Parameters<typeof singleExtractorContent>[0]
): Simulation {
  const content = singleExtractorContent(options);
  return startedSimulation(
    content,
    options.anchor,
    options.direction ?? 0
  );
}

export function startedSimulation(
  content: SimulationContent,
  anchor: GridPosition,
  direction: 0 | 1 | 2 | 3 = 0
): Simulation {
  const simulation = new Simulation(42, content);
  const placed = simulation.placeBuilding(
    "building.extractor",
    anchor,
    direction
  );
  if (!placed.ok) {
    throw new Error(`Could not place test extractor: ${placed.reason}`);
  }
  return simulation;
}

export function singleExtractorContent(options: {
  readonly anchor: GridPosition;
  readonly direction?: 0 | 1 | 2 | 3;
  readonly intervalTicks: number;
  readonly outputAmount: number;
  readonly behavior?: ResourceSourceBehaviorId;
}): SimulationContent {
  return {
    ...TEST_SIMULATION_CONTENT,
    resourceNodes: TEST_SIMULATION_CONTENT.resourceNodes.map(
      (node) => ({
        ...node,
        behavior: options.behavior ?? node.behavior,
        extractionProfiles: node.extractionProfiles.map(
          (profile) => ({
            ...profile,
            intervalTicks: options.intervalTicks,
            outputAmount: options.outputAmount
          })
        )
      })
    ),
    resourceDistribution: {
      ...TEST_SIMULATION_CONTENT.resourceDistribution,
      exclusionRadius: 100,
      fixedPlacements: [
        resourcePlacement(
          options.anchor,
          "resource-node.material-source"
        )
      ]
    }
  };
}

export function surfaceContent(
  placements: readonly ReturnType<typeof resourcePlacement>[],
  intervalTicks: number,
  outputAmount: number
): SimulationContent {
  const content = createExtractionCoverageTestContent(placements);
  return {
    ...content,
    resourceNodes: content.resourceNodes.map((node) =>
      node.id === IRON_ID
        ? {
            ...node,
            extractionProfiles: node.extractionProfiles.map(
              (profile) =>
                profile.buildingId === SURFACE_ID
                  ? { ...profile, intervalTicks, outputAmount }
                  : profile
            )
          }
        : node
    )
  };
}

export function extractorAt(
  simulation: Simulation,
  position: GridPosition
): ExtractorBuilding {
  const building = simulation.getBuilding(position);
  if (!building || building.kind !== "extractor") {
    throw new Error("Expected extractor");
  }
  return building;
}

export function completedItem(id: number) {
  return {
    id,
    itemId: "item.raw-material",
    progress: ITEM_PROGRESS_MAX
  };
}

export function extractedEvents(simulation: Simulation) {
  return simulation
    .drainEvents()
    .filter(({ event }) => event.type === "item.extracted");
}
