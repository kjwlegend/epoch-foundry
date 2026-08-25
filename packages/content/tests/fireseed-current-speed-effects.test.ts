import { describe, expect, it } from "vitest";
import {
  FIRESEED_CURRENT_SPEED_EFFECTS,
  FIRESEED_CURRENT_SPEED_EFFECTS_CATALOG_VERSION,
  FIRESEED_CURRENT_SPEED_EFFECTS_V1_SHA256,
  MVP_SIMULATION_TECHNOLOGY_OPTIONS,
  TECHNOLOGY_RESEARCH_CATALOG
} from "../src";

describe("Fireseed CURRENT speed effects", () => {
  it("publishes the accepted temporary extraction and belt bindings", () => {
    expect(FIRESEED_CURRENT_SPEED_EFFECTS_V1_SHA256).toBe(
      "7950db58e25faa6ba789e8e42746d19a8b4fa1e5fce413ba41c2e47d3f362fb9"
    );
    expect(FIRESEED_CURRENT_SPEED_EFFECTS_CATALOG_VERSION).toBe(
      "technology-path.current-executable.seven-era-taxonomy-v3-fireseed-cost-progression-speed-effects-outpost-early-v2"
    );
    expect(TECHNOLOGY_RESEARCH_CATALOG.version).toBe(
      FIRESEED_CURRENT_SPEED_EFFECTS_CATALOG_VERSION
    );
    expect(FIRESEED_CURRENT_SPEED_EFFECTS).toEqual([
      {
        technologyId: "technology.fireseed.gather.05-resource-marking",
        sourceCapabilityId: "capability.fireseed.gather.05",
        derivedCapabilityId:
          "capability.gathering.extraction-speed.level-01",
        kind: "extraction-speed",
        multiplierPermille: 1_250
      },
      {
        technologyId:
          "technology.fireseed.build.02-single-line-transport",
        sourceCapabilityId: "capability.fireseed.build.02",
        derivedCapabilityId:
          "capability.logistics.belt-speed.level-01",
        kind: "belt-speed",
        multiplierPermille: 1_250
      }
    ]);
    expect(MVP_SIMULATION_TECHNOLOGY_OPTIONS.rateEffects).toBe(
      FIRESEED_CURRENT_SPEED_EFFECTS
    );
  });
});
