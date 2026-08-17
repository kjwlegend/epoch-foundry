export type CardinalDirection = "north" | "east" | "south" | "west";

export interface SourceFamily {
  readonly familyId: string;
  readonly directory: string;
  readonly expectedCount: number;
}

export interface OverlayProfile {
  readonly id: string;
  readonly buildingId: string;
  readonly bitmapStates: readonly ["idle"];
  readonly stateFallback: "programmatic-overlay";
  readonly programmaticStates: readonly string[];
}

export interface ReplacementConflict {
  readonly frameKey: string;
  readonly activation: "declared-not-activated";
  readonly previousCandidateFiles: readonly string[];
}

export const ATLAS_ID = "atlas.buildings.material-machines-completion-v1";
export const OUTPUT_DIRECTORY =
  "assets/generated/atlases/material-machines-completion-v1";
export const LOGICAL_SIZE = [56, 56] as const;
export const ANCHOR = [0.5, 0.5] as const;
export const COLUMNS = 5;
export const ROWS = 5;
export const SLOT_SIZE = 64;
export const EXTRUSION = 2;

export const SOURCE_FAMILIES: readonly SourceFamily[] = [
  {
    familyId: "material-machines-v1.basic-research",
    directory:
      "assets/source/sprites/buildings/material-machines-v1/basic-research/completion",
    expectedCount: 5
  },
  {
    familyId: "material-machines-v1.specialist-extractors",
    directory:
      "assets/source/sprites/buildings/material-machines-v1/specialist-extractors/frames",
    expectedCount: 12
  },
  {
    familyId: "material-machines-v1.converter-splitter",
    directory:
      "assets/source/sprites/buildings/material-machines-v1/converter-splitter/completion",
    expectedCount: 8
  }
];

export const OVERLAY_PROFILES: readonly OverlayProfile[] = [
  profile("building.extractor.basic", [
    "placement-valid", "placement-invalid", "collecting", "output-blocked",
    "wrong-resource", "selected", "demolish-preview"
  ]),
  profile("building.extractor.forestry", [
    "placement-valid", "placement-invalid", "regrowing", "collecting",
    "output-blocked", "selected", "demolish-preview"
  ]),
  profile("building.extractor.surface-mine", [
    "placement-valid", "placement-invalid", "collecting", "output-blocked",
    "wrong-resource", "selected", "demolish-preview"
  ]),
  profile("building.extractor.deep-mine", [
    "locked", "placement-valid", "placement-invalid", "collecting",
    "output-blocked", "selected", "demolish-preview"
  ]),
  profile("building.facility.research-core", [
    "accepting", "rejecting-wrong-item", "rejecting-surplus",
    "research-complete", "selected"
  ]),
  profile("building.processor.material-converter", [
    "placement-valid", "placement-invalid", "starved", "processing",
    "output-blocked", "wrong-input", "selected", "demolish-preview"
  ]),
  profile("building.logistics.precision-splitter", [
    "placement-valid", "placement-invalid", "waiting-input", "moving",
    "next-left", "next-right", "left-degraded", "right-degraded",
    "both-disconnected", "output-blocked", "wrong-input", "selected",
    "demolish-preview"
  ])
];

export const REPLACEMENT_CONFLICTS: readonly ReplacementConflict[] = [
  ...(["north", "east", "south", "west"] as const).map((direction) => ({
    frameKey: `building.extractor.basic.idle.${direction}`,
    activation: "declared-not-activated" as const,
    previousCandidateFiles: [
      `assets/generated/machines/extractor-turntable-v0/runtime-candidate/building.extractor.basic.idle.${direction}.png`,
      `assets/generated/machines/extractor-turntable-v1/runtime-candidate/building.extractor.basic.idle.${direction}.png`,
      `assets/generated/machines/extractor-turntable-v2/runtime-candidate/building.extractor.basic.idle.${direction}.png`,
      ...(direction === "east"
        ? ["assets/generated/machines/premium-2-5d-v0/runtime-candidate/building.extractor.basic.idle.east.png"]
        : [])
    ]
  })),
  {
    frameKey: "building.facility.research-core.idle",
    activation: "declared-not-activated",
    previousCandidateFiles: [
      "assets/generated/machines/premium-2-5d-v0/runtime-candidate/building.facility.research-core.idle.png"
    ]
  },
  {
    frameKey: "building.processor.material-converter.idle.east",
    activation: "declared-not-activated",
    previousCandidateFiles: [
      "assets/generated/machines/premium-2-5d-v0/runtime-candidate/building.processor.material-converter.idle.east.png"
    ]
  }
];

export function normalizeFrameIdentity(sourceFrameId: string): {
  readonly frameKey: string;
  readonly buildingId: string;
  readonly assetSetId: string;
  readonly state: "idle";
  readonly direction: CardinalDirection | "fixed-north";
  readonly sourceAliasApplied: boolean;
} {
  const frameKey = sourceFrameId.startsWith("asset.")
    ? sourceFrameId.slice("asset.".length)
    : sourceFrameId;
  const idleIndex = frameKey.indexOf(".idle");
  if (idleIndex < 0) throw new Error(`${sourceFrameId}: frame must contain .idle`);
  const buildingId = frameKey.slice(0, idleIndex);
  const suffix = frameKey.slice(idleIndex + ".idle".length);
  const direction = suffix === ""
    ? "fixed-north"
    : suffix.startsWith(".") && isDirection(suffix.slice(1))
      ? suffix.slice(1) as CardinalDirection
      : null;
  if (!direction) throw new Error(`${sourceFrameId}: invalid direction suffix`);
  if (!OVERLAY_PROFILES.some((profileValue) => profileValue.buildingId === buildingId)) {
    throw new Error(`${sourceFrameId}: no overlay profile for ${buildingId}`);
  }
  return {
    frameKey,
    buildingId,
    assetSetId: `asset.${buildingId}`,
    state: "idle",
    direction,
    sourceAliasApplied: frameKey !== sourceFrameId
  };
}

export function overlayProfileId(buildingId: string): string {
  const result = OVERLAY_PROFILES.find((profileValue) => profileValue.buildingId === buildingId);
  if (!result) throw new Error(`Missing overlay profile for ${buildingId}`);
  return result.id;
}

function profile(
  buildingId: string,
  programmaticStates: readonly string[]
): OverlayProfile {
  return {
    id: `overlay.${buildingId.slice("building.".length)}`,
    buildingId,
    bitmapStates: ["idle"],
    stateFallback: "programmatic-overlay",
    programmaticStates
  };
}

function isDirection(value: string): value is CardinalDirection {
  return value === "north" || value === "east" || value === "south" || value === "west";
}
