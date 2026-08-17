import type {
  BuildingDefinitionId,
  ItemId
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import { extractionCueFor } from "../src/presentation/audio/extraction-audio-cues";

describe("current material extraction audio mapping", () => {
  it("defines a stable, distinct cue for every legal extractor/material pair", () => {
    const legalPairs: readonly [
      BuildingDefinitionId,
      ItemId,
      string
    ][] = [
      ["building.extractor", "item.wood", "basic.collect.wood"],
      [
        "building.extractor",
        "item.iron-ore",
        "basic.collect.iron"
      ],
      [
        "building.extractor",
        "item.copper-ore",
        "basic.collect.copper"
      ],
      ["building.extractor", "item.coal", "basic.collect.coal"],
      [
        "building.extractor",
        "item.gold-ore",
        "basic.collect.gold"
      ],
      [
        "building.extractor.forestry",
        "item.wood",
        "forestry.collect.wood"
      ],
      [
        "building.extractor.surface-mine",
        "item.iron-ore",
        "surface-mine.collect.iron"
      ],
      [
        "building.extractor.surface-mine",
        "item.copper-ore",
        "surface-mine.collect.copper"
      ],
      [
        "building.extractor.surface-mine",
        "item.coal",
        "surface-mine.collect.coal"
      ]
    ];

    const cues = legalPairs.map(([buildingId, itemId, suffix]) => {
      const cue = extractionCueFor(buildingId, itemId);
      expect(cue?.id).toBe(`audio.machine.extractor.${suffix}`);
      return cue;
    });

    expect(new Set(cues.map((cue) => cue?.id)).size).toBe(9);
    expect(cues.slice(0, 5).every((cue) => cue?.tones.length === 1))
      .toBe(true);
    expect(cues.slice(5).every((cue) => cue?.tones.length === 2))
      .toBe(true);
  });

  it("fails closed for incompatible and historical pulse mappings", () => {
    expect(
      extractionCueFor(
        "building.extractor.surface-mine",
        "item.wood"
      )
    ).toBeNull();
    expect(
      extractionCueFor(
        "building.phase-tuner",
        "item.raw-pulse"
      )
    ).toBeNull();
    expect(
      extractionCueFor(
        "building.extractor",
        "item.harmonic-pulse"
      )
    ).toBeNull();
  });
});
