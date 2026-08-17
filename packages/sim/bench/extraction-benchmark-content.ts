import { SIMULATION_CONTENT } from "@fluxloom/content";
import type {
  ResourceDistributionDefinition,
  SimulationContent
} from "../src";

export const EXTRACTION_BENCHMARK_SEED = 0x5e_ed_10_00;

const EXTRACTION_BENCHMARK_DISTRIBUTION:
  ResourceDistributionDefinition = {
    version: 3,
    exclusionRadius: 3,
    densityModulo: 1,
    fixedPlacements: [],
    generatedResourceNodeIds: [],
    radialBands: [
      {
        minRadius: 20,
        maxRadius: 500,
        densityModulo: 2,
        resourceNodeIds: [
          "resource-node.forest",
          "resource-node.iron-surface",
          "resource-node.coal-layer",
          "resource-node.gold-surface"
        ]
      }
    ]
  };

/**
 * Benchmark-only projection: production building rules and extraction
 * profiles are retained, while a deterministic radial band makes it possible
 * to preselect 10k legal source bindings without a 10k fixed-placement scan.
 */
export const EXTRACTION_BENCHMARK_CONTENT: SimulationContent = {
  ...SIMULATION_CONTENT,
  contentVersion: `${SIMULATION_CONTENT.contentVersion}.bench-extraction`,
  rulesetVersion: `${SIMULATION_CONTENT.rulesetVersion}.bench-extraction`,
  resourceDistribution: EXTRACTION_BENCHMARK_DISTRIBUTION
};
