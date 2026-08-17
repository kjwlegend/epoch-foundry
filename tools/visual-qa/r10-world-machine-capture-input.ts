import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  R10_BLIND_PAIR_COUNT,
  R10_CAPTURE_COUNT,
  createR10CapturePlans,
  type R10CapturePlan
} from "./r10-world-machine-capture-config";
import type { R10CaptureRecord } from "./r10-world-machine-capture-browser";
import {
  assertOpaqueR10RoundId,
  type R10BlindPairInput
} from "./r10-world-machine-blind-contract";
import { createVisualSceneFixture } from "./visual-scenarios";

export interface R10CaptureSource {
  readonly root: string;
  readonly roundId: string;
  readonly manifestSha256: string;
  readonly entrypointSha256: string;
  readonly distSha256: string;
  readonly blindPairs: readonly R10CaptureSourcePair[];
}

export interface R10CaptureSourcePair extends R10BlindPairInput {
  readonly capture: R10CaptureRecord;
  readonly absolutePath: string;
}

export interface R10ComparableCapturePair {
  readonly pairKey: string;
  readonly playerTask: string;
  readonly plan: R10CapturePlan;
  readonly first: R10CaptureSourcePair;
  readonly second: R10CaptureSourcePair;
}

export async function readR10CaptureSource(
  sourceRoot: string
): Promise<R10CaptureSource> {
  const root = path.resolve(sourceRoot);
  const manifestPath = path.join(root, "capture-manifest.json");
  const manifestBytes = await readFile(manifestPath);
  const manifest = record(
    JSON.parse(manifestBytes.toString("utf8")),
    "capture manifest"
  );
  invariant(manifest.schemaVersion === 1, "capture schema differs");
  invariant(
    manifest.gate === "world-machine-static-matrix-v1",
    "capture gate differs"
  );
  invariant(manifest.status === "pass", "capture gate did not pass");
  invariant(
    manifest.blindRoundEligible === true,
    "capture is not blind-round eligible"
  );
  const roundId = assertOpaqueR10RoundId(text(manifest.roundId, "roundId"));
  const expectedPlans = createR10CapturePlans();
  invariant(
    JSON.stringify(manifest.plans) === JSON.stringify(expectedPlans),
    "capture plan matrix differs from the frozen R10 contract"
  );
  const captureValues = array(manifest.captures, "captures");
  invariant(
    captureValues.length === R10_CAPTURE_COUNT,
    `capture manifest must contain ${R10_CAPTURE_COUNT} records`
  );
  const captures = captureValues.map((value) =>
    validateCaptureRecord(value, expectedPlans)
  );
  invariant(
    new Set(captures.map(({ id }) => id)).size === captures.length,
    "capture records duplicate an ID"
  );
  const blindCaptures = captures.filter(
    (capture) => capture.pairKey !== null
  );
  invariant(
    blindCaptures.length === R10_BLIND_PAIR_COUNT,
    `capture source must expose ${R10_BLIND_PAIR_COUNT} blind pairs`
  );
  const planById = new Map(expectedPlans.map((plan) => [plan.id, plan]));
  const blindPairs = await Promise.all(
    blindCaptures.map(async (capture) => {
      const plan = planById.get(capture.id);
      invariant(plan?.pairKey, `${capture.id} has no blind plan`);
      const absolutePath = resolveContained(root, capture.file);
      const bytes = await readFile(absolutePath);
      const actualSha256 = sha256(bytes);
      invariant(
        actualSha256 === capture.sha256,
        `${capture.id} PNG hash differs from its manifest`
      );
      const actualPng = readPngDimensions(bytes, capture.id);
      invariant(
        actualPng.width === capture.png.width &&
          actualPng.height === capture.png.height,
        `${capture.id} PNG dimensions differ from its manifest`
      );
      return {
        pairKey: plan.pairKey,
        playerTask: requiredText(plan.playerTask, `${plan.id} task`),
        plan,
        capture,
        absolutePath
      };
    })
  );
  invariant(
    new Set(blindPairs.map(({ pairKey }) => pairKey)).size ===
      blindPairs.length,
    "capture source duplicates a blind pair key"
  );

  const build = record(manifest.build, "capture build");
  return {
    root,
    roundId,
    manifestSha256: sha256(manifestBytes),
    entrypointSha256: text(
      build.entrypointSha256,
      "build.entrypointSha256"
    ),
    distSha256: text(build.distSha256, "build.distSha256"),
    blindPairs
  };
}

export function matchR10CaptureSources(
  first: R10CaptureSource,
  second: R10CaptureSource
): readonly R10ComparableCapturePair[] {
  invariant(first.root !== second.root, "capture sources must differ");
  const secondByKey = new Map(
    second.blindPairs.map((pair) => [pair.pairKey, pair])
  );
  const result = first.blindPairs.map((firstPair) => {
    const secondPair = secondByKey.get(firstPair.pairKey);
    invariant(secondPair, `second source misses ${firstPair.pairKey}`);
    assertComparableRecords(firstPair.capture, secondPair.capture);
    invariant(
      JSON.stringify(firstPair.plan) === JSON.stringify(secondPair.plan),
      `${firstPair.pairKey} plan differs between sources`
    );
    return {
      pairKey: firstPair.pairKey,
      playerTask: firstPair.playerTask,
      plan: firstPair.plan,
      first: firstPair,
      second: secondPair
    };
  });
  invariant(
    result.length === R10_BLIND_PAIR_COUNT,
    "comparable pair count differs"
  );
  return result;
}

function validateCaptureRecord(
  value: unknown,
  expectedPlans: readonly R10CapturePlan[]
): R10CaptureRecord {
  const capture = record(value, "capture record");
  const id = text(capture.id, "capture.id");
  const plan = expectedPlans.find((candidate) => candidate.id === id);
  invariant(plan, `unknown capture ID ${id}`);
  invariant(capture.sceneId === plan.sceneId, `${id} scene differs`);
  invariant(capture.seed === plan.seed, `${id} seed differs`);
  invariant(capture.zoom === plan.zoom, `${id} zoom differs`);
  invariant(
    capture.deviceScaleFactor === plan.deviceScaleFactor,
    `${id} DPR differs`
  );
  invariant(
    capture.visionProfile === plan.visionProfile,
    `${id} vision profile differs`
  );
  invariant(capture.pairKey === plan.pairKey, `${id} pair key differs`);
  const fixture = createVisualSceneFixture(plan.sceneId, {
    seed: plan.seed
  });
  invariant(capture.tick === fixture.tick, `${id} tick differs`);
  const png = record(capture.png, `${id} PNG`);
  invariant(
    png.width === 1_440 * plan.deviceScaleFactor &&
      png.height === 900 * plan.deviceScaleFactor,
    `${id} PNG dimensions violate the capture plan`
  );
  const fixtureRecord = record(capture.fixture, `${id} fixture`);
  invariant(
    fixtureRecord.saveSha256 ===
      sha256(Buffer.from(fixture.serialized, "utf8")) &&
      fixtureRecord.buildingCount === fixture.buildingCount &&
      fixtureRecord.itemCount === fixture.itemCount,
    `${id} fixture identity differs`
  );
  const camera = record(capture.camera, `${id} camera`);
  invariant(camera.zoom === plan.zoom, `${id} camera zoom differs`);
  invariant(
    typeof camera.worldX === "number" &&
      Number.isFinite(camera.worldX) &&
      typeof camera.worldY === "number" &&
      Number.isFinite(camera.worldY),
    `${id} camera transform is invalid`
  );
  const errors = record(capture.runtimeErrors, `${id} errors`);
  invariant(
    array(errors.page, `${id} page errors`).length === 0 &&
      array(errors.console, `${id} console errors`).length === 0 &&
      array(errors.request, `${id} request errors`).length === 0,
    `${id} contains runtime errors`
  );
  const art = record(capture.art, `${id} art`);
  invariant(!art.fallback, `${id} used fallback art`);
  text(capture.file, `${id} file`);
  text(capture.sha256, `${id} sha256`);
  return capture as unknown as R10CaptureRecord;
}

function assertComparableRecords(
  first: R10CaptureRecord,
  second: R10CaptureRecord
): void {
  const comparable = (capture: R10CaptureRecord) => ({
    pairKey: capture.pairKey,
    sceneId: capture.sceneId,
    seed: capture.seed,
    tick: capture.tick,
    zoom: capture.zoom,
    deviceScaleFactor: capture.deviceScaleFactor,
    visionProfile: capture.visionProfile,
    png: capture.png,
    fixture: capture.fixture,
    camera: capture.camera,
    ui: capture.ui,
    fontStatus: capture.fontStatus
  });
  invariant(
    JSON.stringify(comparable(first)) ===
      JSON.stringify(comparable(second)),
    `${first.pairKey ?? first.id} capture conditions differ between sources`
  );
}

function resolveContained(root: string, relativePath: string): string {
  const absolutePath = path.resolve(root, relativePath);
  invariant(
    absolutePath.startsWith(`${root}${path.sep}`),
    "capture file escapes its evidence root"
  );
  return absolutePath;
}

function record(
  value: unknown,
  label: string
): Record<string, unknown> {
  invariant(
    typeof value === "object" && value !== null,
    `${label} must be an object`
  );
  return value as Record<string, unknown>;
}

function array(value: unknown, label: string): unknown[] {
  invariant(Array.isArray(value), `${label} must be an array`);
  return value;
}

function text(value: unknown, label: string): string {
  invariant(typeof value === "string" && value.length > 0, `${label} invalid`);
  return value;
}

function requiredText(value: string | null, label: string): string {
  invariant(value !== null && value.length > 0, `${label} invalid`);
  return value;
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function readPngDimensions(
  bytes: Buffer,
  label: string
): { width: number; height: number } {
  invariant(
    bytes.length >= 24 &&
      bytes.subarray(1, 4).toString("ascii") === "PNG",
    `${label} is not a PNG`
  );
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20)
  };
}

function invariant(
  condition: unknown,
  message: string
): asserts condition {
  if (!condition) throw new Error(message);
}
