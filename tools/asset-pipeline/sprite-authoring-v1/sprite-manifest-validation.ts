import path from "node:path";
import type {
  SpriteAssetSetDefinition,
  SpriteAuthoringManifest,
  SpriteCoverageDefinition,
  SpriteDirection,
  SpriteFamily,
  SpriteFrameDefinition,
  SpriteFrameEventDefinition,
  SpriteKind,
  SpritePlayback,
  SpriteRenderingDefinition
} from "./sprite-authoring-model";
import {
  arrayValue,
  booleanValue,
  compareCodePoint,
  enumValue,
  exactKeys,
  finiteNumberPair,
  integerValue,
  literalValue,
  nonEmptyArrayValue,
  positiveIntegerPair,
  recordValue,
  stringValue,
  uniqueValues
} from "./sprite-manifest-value-guards";
import {
  SPRITE_MAX_ANIMATION_FRAMES,
  SPRITE_MAX_ASSET_SETS,
  SPRITE_MAX_COVERAGE_ROWS,
  SPRITE_MAX_FRAME_EVENTS,
  SPRITE_MAX_FRAMES,
  SPRITE_MAX_LOGICAL_EDGE,
  SPRITE_MAX_SOURCE_SCALE
} from "./sprite-authoring-limits";

const STABLE_ID = /^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)+$/;
const FRAME_ID = /^[a-z][a-z0-9-]*(?:\.[a-z0-9][a-z0-9-]*)+$/;
const KEBAB = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const SHA256 = /^[a-f0-9]{64}$/;
const DIRECTIONS = ["north", "east", "south", "west", "fixed"] as const;
const PLAYBACK = ["hold", "loop", "once", "ping-pong"] as const;
const FAMILIES = [
  "building",
  "transport",
  "item",
  "deposit",
  "tile",
  "ui-icon",
  "vfx"
] as const;
const KINDS = ["world-sprite", "tile", "ui-icon", "vfx"] as const;

export function validateSpriteAuthoringManifestValue(
  value: unknown
): SpriteAuthoringManifest {
  const root = recordValue(value, "sprite manifest");
  exactKeys(root, [
    "schemaVersion",
    "sourceSetId",
    "atlasSetId",
    "status",
    "sourceScale",
    "licenseRef",
    "provenanceRef",
    "rendering",
    "assetSets",
    "frames"
  ], "sprite manifest");

  const sourceSetId = stableId(root.sourceSetId, "sourceSetId", "source.sprite.");
  const atlasSetId = stableId(root.atlasSetId, "atlasSetId", "atlas.sprite.");
  const licenseRef = stableId(root.licenseRef, "licenseRef", "license.");
  const assetSetValues = nonEmptyArrayValue(root.assetSets, "assetSets");
  if (assetSetValues.length > SPRITE_MAX_ASSET_SETS) {
    throw new Error(`assetSets exceeds the V1 limit of ${SPRITE_MAX_ASSET_SETS}`);
  }
  const assetSets = assetSetValues
    .map((entry, index) => parseAssetSet(entry, `assetSets[${index}]`))
    .sort((left, right) => compareCodePoint(left.assetSetId, right.assetSetId));
  uniqueValues(assetSets.map(({ assetSetId }) => assetSetId), "assetSetId values");
  const assetSetsById = new Map(assetSets.map((entry) => [entry.assetSetId, entry]));
  const frameValues = nonEmptyArrayValue(root.frames, "frames");
  if (frameValues.length > SPRITE_MAX_FRAMES) {
    throw new Error(`frames exceeds the V1 limit of ${SPRITE_MAX_FRAMES}`);
  }
  const frames = frameValues
    .map((entry, index) => parseFrame(entry, `frames[${index}]`))
    .sort((left, right) => compareCodePoint(left.frameId, right.frameId));
  uniqueValues(frames.map(({ frameId }) => frameId), "frameId values");
  validateFrameCoverage(assetSetsById, frames);

  const sourceScale = integerValue(root.sourceScale, "sourceScale", 4);
  if (sourceScale % 2 !== 0) {
    throw new Error("sourceScale must be divisible by both output densities [1,2]");
  }
  if (sourceScale > SPRITE_MAX_SOURCE_SCALE) {
    throw new Error(`sourceScale exceeds the V1 limit of ${SPRITE_MAX_SOURCE_SCALE}`);
  }
  return {
    schemaVersion: literalValue(root.schemaVersion, 1, "schemaVersion"),
    sourceSetId,
    atlasSetId,
    status: literalValue(root.status, "source-candidate", "status"),
    sourceScale,
    licenseRef,
    provenanceRef: literalValue(root.provenanceRef, "provenance.md", "provenanceRef"),
    rendering: parseRendering(root.rendering),
    assetSets,
    frames
  };
}

function parseRendering(value: unknown): SpriteRenderingDefinition {
  const rendering = recordValue(value, "rendering");
  exactKeys(rendering, [
    "colorSpace",
    "alphaMode",
    "outputDensities",
    "maxAtlasEdge",
    "rotation",
    "paddingLogicalPixels",
    "extrusionLogicalPixels",
    "mipmaps"
  ], "rendering");
  const densities = arrayValue(rendering.outputDensities, "rendering.outputDensities");
  if (densities.length !== 2 || densities[0] !== 1 || densities[1] !== 2) {
    throw new Error("rendering.outputDensities must equal [1,2]");
  }
  return {
    colorSpace: literalValue(rendering.colorSpace, "sRGB", "rendering.colorSpace"),
    alphaMode: literalValue(rendering.alphaMode, "straight", "rendering.alphaMode"),
    outputDensities: [1, 2],
    maxAtlasEdge: literalValue(rendering.maxAtlasEdge, 2048, "rendering.maxAtlasEdge"),
    rotation: literalValue(rendering.rotation, false, "rendering.rotation"),
    paddingLogicalPixels: literalValue(
      rendering.paddingLogicalPixels,
      4,
      "rendering.paddingLogicalPixels"
    ),
    extrusionLogicalPixels: literalValue(
      rendering.extrusionLogicalPixels,
      4,
      "rendering.extrusionLogicalPixels"
    ),
    mipmaps: literalValue(rendering.mipmaps, false, "rendering.mipmaps")
  };
}

function parseAssetSet(value: unknown, context: string): SpriteAssetSetDefinition {
  const entry = recordValue(value, context);
  exactKeys(entry, [
    "assetSetId",
    "family",
    "kind",
    "atlasGroup",
    "logicalSize",
    "footprint",
    "anchor",
    "pivot",
    "trim",
    "edgeMode",
    "coverage"
  ], context);
  const assetSetId = stableId(entry.assetSetId, `${context}.assetSetId`, "asset.");
  const family = enumValue(entry.family, FAMILIES, `${context}.family`) as SpriteFamily;
  const kind = enumValue(entry.kind, KINDS, `${context}.kind`) as SpriteKind;
  const atlasGroup = kebabValue(entry.atlasGroup, `${context}.atlasGroup`);
  const logicalSize = positiveIntegerPair(entry.logicalSize, `${context}.logicalSize`);
  if (logicalSize.some((value) => value > SPRITE_MAX_LOGICAL_EDGE)) {
    throw new Error(`${context}.logicalSize exceeds the V1 edge limit of ${SPRITE_MAX_LOGICAL_EDGE}`);
  }
  const footprint = positiveIntegerPair(entry.footprint, `${context}.footprint`);
  const anchor = finiteNumberPair(entry.anchor, `${context}.anchor`);
  if (anchor.some((coordinate) => coordinate < 0 || coordinate > 1)) {
    throw new Error(`${context}.anchor values must be between 0 and 1`);
  }
  const pivot = finiteNumberPair(entry.pivot, `${context}.pivot`);
  const expectedPivot = [
    anchor[0] * logicalSize[0],
    anchor[1] * logicalSize[1]
  ] as const;
  if (!nearlyEqual(pivot[0], expectedPivot[0]) || !nearlyEqual(pivot[1], expectedPivot[1])) {
    throw new Error(`${context}.pivot must equal anchor × logicalSize`);
  }
  const trim = booleanValue(entry.trim, `${context}.trim`);
  const edgeMode = enumValue(entry.edgeMode, ["clamp", "wrap"] as const, `${context}.edgeMode`);
  if (edgeMode === "wrap" && (trim || kind !== "tile")) {
    throw new Error(`${context} wrap assets must be untrimmed tiles`);
  }
  if (kind === "tile" && edgeMode !== "wrap") {
    throw new Error(`${context} tile assets must use wrap extrusion`);
  }
  const coverageValues = nonEmptyArrayValue(entry.coverage, `${context}.coverage`);
  if (coverageValues.length > SPRITE_MAX_COVERAGE_ROWS) {
    throw new Error(`${context}.coverage exceeds the V1 limit of ${SPRITE_MAX_COVERAGE_ROWS}`);
  }
  const coverage = coverageValues
    .map((candidate, index) => parseCoverage(candidate, `${context}.coverage[${index}]`))
    .sort((left, right) => compareCoverage(left, right));
  uniqueValues(
    coverage.map(({ state }) => state),
    `${context}.coverage states`
  );
  return {
    assetSetId,
    family,
    kind,
    atlasGroup,
    logicalSize,
    footprint,
    anchor,
    pivot,
    trim,
    edgeMode,
    coverage
  };
}

function parseCoverage(value: unknown, context: string): SpriteCoverageDefinition {
  const entry = recordValue(value, context);
  exactKeys(entry, [
    "state",
    "directions",
    "frameCount",
    "playback",
    "reducedMotionFrame"
  ], context);
  const state = kebabValue(entry.state, `${context}.state`);
  const directions = nonEmptyArrayValue(entry.directions, `${context}.directions`)
    .map((direction, index) =>
      enumValue(direction, DIRECTIONS, `${context}.directions[${index}]`)
    )
    .sort(compareCodePoint) as SpriteDirection[];
  uniqueValues(directions, `${context}.directions`);
  if (directions.includes("fixed") && directions.length !== 1) {
    throw new Error(`${context}.directions cannot mix fixed with cardinal directions`);
  }
  const frameCount = integerValue(entry.frameCount, `${context}.frameCount`, 1);
  if (frameCount > SPRITE_MAX_ANIMATION_FRAMES) {
    throw new Error(`${context}.frameCount exceeds the V1 limit of ${SPRITE_MAX_ANIMATION_FRAMES}`);
  }
  const playback = enumValue(entry.playback, PLAYBACK, `${context}.playback`) as SpritePlayback;
  if (playback === "hold" && frameCount !== 1) {
    throw new Error(`${context} hold playback requires exactly one frame`);
  }
  const reducedMotionFrame = integerValue(
    entry.reducedMotionFrame,
    `${context}.reducedMotionFrame`,
    0
  );
  if (reducedMotionFrame >= frameCount) {
    throw new Error(`${context}.reducedMotionFrame must be within frameCount`);
  }
  return { state, directions, frameCount, playback, reducedMotionFrame };
}

function parseFrame(value: unknown, context: string): SpriteFrameDefinition {
  const entry = recordValue(value, context);
  exactKeys(entry, [
    "frameId",
    "assetSetId",
    "state",
    "direction",
    "index",
    "durationMs",
    "source",
    "events"
  ], context);
  const frameId = stringValue(entry.frameId, `${context}.frameId`);
  if (!FRAME_ID.test(frameId)) throw new Error(`${context}.frameId is invalid`);
  const assetSetId = stableId(entry.assetSetId, `${context}.assetSetId`, "asset.");
  const state = kebabValue(entry.state, `${context}.state`);
  const direction = enumValue(entry.direction, DIRECTIONS, `${context}.direction`);
  const index = integerValue(entry.index, `${context}.index`, 0);
  const durationMs = integerValue(entry.durationMs, `${context}.durationMs`, 1);
  const sourceRecord = recordValue(entry.source, `${context}.source`);
  exactKeys(sourceRecord, ["file", "sha256"], `${context}.source`);
  const source = {
    file: sourcePath(sourceRecord.file, `${context}.source.file`),
    sha256: sha256Value(sourceRecord.sha256, `${context}.source.sha256`)
  };
  const eventValues = arrayValue(entry.events, `${context}.events`);
  if (eventValues.length > SPRITE_MAX_FRAME_EVENTS) {
    throw new Error(`${context}.events exceeds the V1 limit of ${SPRITE_MAX_FRAME_EVENTS}`);
  }
  const events = eventValues
    .map((event, eventIndex) =>
      parseEvent(event, durationMs, `${context}.events[${eventIndex}]`)
    )
    .sort((left, right) => left.offsetMs - right.offsetMs || compareCodePoint(left.eventId, right.eventId));
  uniqueValues(events.map(({ eventId }) => eventId), `${context}.event IDs`);
  return { frameId, assetSetId, state, direction, index, durationMs, source, events };
}

function parseEvent(
  value: unknown,
  durationMs: number,
  context: string
): SpriteFrameEventDefinition {
  const entry = recordValue(value, context);
  exactKeys(entry, ["eventId", "offsetMs"], context);
  const eventId = stableId(entry.eventId, `${context}.eventId`, "event.");
  const offsetMs = integerValue(entry.offsetMs, `${context}.offsetMs`, 0);
  if (offsetMs >= durationMs) {
    throw new Error(`${context}.offsetMs must be smaller than frame duration`);
  }
  return { eventId, offsetMs };
}

function validateFrameCoverage(
  assetSets: ReadonlyMap<string, SpriteAssetSetDefinition>,
  frames: readonly SpriteFrameDefinition[]
): void {
  const actualKeys = new Set<string>();
  for (const frame of frames) {
    const assetSet = assetSets.get(frame.assetSetId);
    if (!assetSet) throw new Error(`Frame ${frame.frameId} references unknown assetSetId`);
    const expectedFrameId = [
      frame.assetSetId,
      frame.state,
      frame.direction,
      String(frame.index).padStart(4, "0")
    ].join(".");
    if (frame.frameId !== expectedFrameId) {
      throw new Error(`Frame ${frame.frameId} must equal ${expectedFrameId}`);
    }
    const key = frameKey(frame.assetSetId, frame.state, frame.direction, frame.index);
    if (actualKeys.has(key)) throw new Error(`Duplicate frame matrix cell ${key}`);
    actualKeys.add(key);
  }

  const expectedKeys = new Set<string>();
  for (const assetSet of assetSets.values()) {
    for (const coverage of assetSet.coverage) {
      for (const direction of coverage.directions) {
        for (let index = 0; index < coverage.frameCount; index += 1) {
          expectedKeys.add(frameKey(assetSet.assetSetId, coverage.state, direction, index));
        }
      }
    }
  }
  const missing = [...expectedKeys].filter((key) => !actualKeys.has(key)).sort(compareCodePoint);
  const extra = [...actualKeys].filter((key) => !expectedKeys.has(key)).sort(compareCodePoint);
  if (missing.length > 0 || extra.length > 0) {
    throw new Error(
      `Frame coverage mismatch; missing=[${missing.join(",")}] extra=[${extra.join(",")}]`
    );
  }
}

function stableId(value: unknown, context: string, prefix: string): string {
  const result = stringValue(value, context);
  if (!STABLE_ID.test(result) || !result.startsWith(prefix)) {
    throw new Error(`${context} must be a stable namespaced ID beginning with ${prefix}`);
  }
  return result;
}

function kebabValue(value: unknown, context: string): string {
  const result = stringValue(value, context);
  if (!KEBAB.test(result)) throw new Error(`${context} must use kebab-case`);
  return result;
}

function sha256Value(value: unknown, context: string): string {
  const result = stringValue(value, context);
  if (!SHA256.test(result)) throw new Error(`${context} must be a lowercase SHA-256`);
  return result;
}

function sourcePath(value: unknown, context: string): string {
  const result = stringValue(value, context);
  if (
    result.includes("\\") ||
    result.includes("\0") ||
    path.posix.isAbsolute(result) ||
    path.posix.normalize(result) !== result ||
    !result.startsWith("masters/") ||
    result === "masters/" ||
    !/\.(?:png|svg)$/.test(result)
  ) {
    throw new Error(`${context} must be a normalized PNG/SVG path below masters/`);
  }
  return result;
}

function frameKey(
  assetSetId: string,
  state: string,
  direction: SpriteDirection,
  index: number
): string {
  return `${assetSetId}|${state}|${direction}|${index}`;
}

function compareCoverage(left: SpriteCoverageDefinition, right: SpriteCoverageDefinition): number {
  return compareCodePoint(left.state, right.state);
}

function nearlyEqual(left: number, right: number): boolean {
  return Math.abs(left - right) <= 1e-7;
}
