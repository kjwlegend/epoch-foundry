import type {
  BuildingDefinitionId,
  ItemId
} from "@fluxloom/sim";
import {
  defineCue,
  tone,
  type AudioCue
} from "./audio-cue-model";

interface MaterialToneProfile {
  readonly slug: string;
  readonly frequencyHz: number;
  readonly wave: OscillatorType;
}

const MATERIAL_TONES: Readonly<
  Partial<Record<ItemId, MaterialToneProfile>>
> = {
  "item.wood": {
    slug: "wood",
    frequencyHz: 246,
    wave: "triangle"
  },
  "item.iron-ore": {
    slug: "iron",
    frequencyHz: 315,
    wave: "square"
  },
  "item.copper-ore": {
    slug: "copper",
    frequencyHz: 405,
    wave: "sine"
  },
  "item.coal": {
    slug: "coal",
    frequencyHz: 164,
    wave: "sawtooth"
  },
  "item.gold-ore": {
    slug: "gold",
    frequencyHz: 523,
    wave: "sine"
  }
};

const EXTRACTOR_COMPATIBILITY: Readonly<
  Partial<Record<BuildingDefinitionId, readonly ItemId[]>>
> = {
  "building.extractor": [
    "item.wood",
    "item.iron-ore",
    "item.copper-ore",
    "item.coal",
    "item.gold-ore"
  ],
  "building.extractor.forestry": ["item.wood"],
  "building.extractor.surface-mine": [
    "item.iron-ore",
    "item.copper-ore",
    "item.coal"
  ]
};

export function extractionCueFor(
  buildingId: BuildingDefinitionId,
  itemId: ItemId
): AudioCue | null {
  const compatibleItems = EXTRACTOR_COMPATIBILITY[buildingId];
  const material = MATERIAL_TONES[itemId];
  if (!compatibleItems?.includes(itemId) || !material) return null;

  if (buildingId === "building.extractor") {
    return defineCue(
      `audio.machine.extractor.basic.collect.${material.slug}`,
      "extraction",
      120,
      [
        tone(
          material.frequencyHz * 1.08,
          material.frequencyHz,
          76,
          material.wave,
          0.48
        )
      ]
    );
  }
  if (buildingId === "building.extractor.forestry") {
    return defineCue(
      "audio.machine.extractor.forestry.collect.wood",
      "extraction",
      120,
      [
        tone(218, 174, 112, "triangle", 0.5),
        tone(276, 232, 70, "triangle", 0.28, 42)
      ]
    );
  }
  if (buildingId === "building.extractor.surface-mine") {
    return defineCue(
      `audio.machine.extractor.surface-mine.collect.${material.slug}`,
      "extraction",
      120,
      [
        tone(
          material.frequencyHz * 0.58,
          material.frequencyHz * 0.48,
          104,
          "triangle",
          0.28
        ),
        tone(
          material.frequencyHz * 1.04,
          material.frequencyHz * 0.9,
          74,
          material.wave,
          0.42,
          18
        )
      ]
    );
  }
  return null;
}
