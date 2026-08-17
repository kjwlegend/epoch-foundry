import path from "node:path";
import { compareUiShellAssetIds } from "./ui-shell-atlas-order";
import type {
  UiShellAtlasFrame,
  UiShellDensity,
  ValidatedUiShellSourceSet
} from "./ui-shell-atlas-types";
import {
  arraysEqual,
  requiredArray,
  requiredNumberArray,
  requiredRecord,
  requireEqual,
  requireJsonEqual,
  requireOptionalEqual
} from "./ui-shell-atlas-validation-assertions";

export function validateUiShellManifestHeader(
  manifest: Record<string, unknown>,
  sourceSet: ValidatedUiShellSourceSet
): void {
  requireEqual(manifest.schemaVersion, 1, "manifest schemaVersion");
  requireEqual(manifest.assetSetId, "atlas.ui.fullscreen-shell-v1", "assetSetId");
  requireEqual(manifest.version, "1.0.0-candidate.1", "manifest version");
  requireEqual(manifest.status, "static-candidate-u2", "manifest status");
  requireEqual(manifest.runtimeApproved, false, "manifest runtimeApproved");
  requireEqual(manifest.licenseRef, sourceSet.spec.licenseRef, "manifest licenseRef");
  const source = requiredRecord(manifest.source, "manifest source");
  requireEqual(source.sourceSetId, sourceSet.spec.sourceSetId, "sourceSetId");
  requireEqual(source.sourceScale, sourceSet.spec.sourceScale, "source scale");
  requireEqual(source.exportSpecSha256, sourceSet.exportSpecSha256, "export spec SHA-256");
  requireEqual(path.resolve(String(source.exportSpec)), sourceSet.exportSpecPath, "export spec path");
  const renderer = requiredRecord(source.renderer, "manifest renderer");
  requireEqual(renderer.kind, "chromium-svg", "renderer kind");
  requireEqual(
    renderer.pinnedVersion,
    sourceSet.spec.sourceRenderer.testedVersion,
    "pinned renderer"
  );
  requireEqual(
    renderer.actualVersion,
    sourceSet.spec.sourceRenderer.testedVersion,
    "actual renderer"
  );
  validateQaGate(requiredRecord(source.qaGate, "manifest QA gate"), sourceSet);
  validateEncoding(requiredRecord(manifest.encoding, "manifest encoding"));
}

export function readUiShellManifestAssets(
  manifest: Record<string, unknown>,
  sourceSet: ValidatedUiShellSourceSet
): readonly Record<string, unknown>[] {
  const entries = requiredArray(manifest.assets, "manifest assets").map((value) =>
    requiredRecord(value, "manifest asset")
  );
  if (entries.length !== 15) throw new Error("Manifest must contain 15 assets");
  const assetIds = entries.map((entry) => String(entry.assetId));
  if (
    new Set(assetIds).size !== 15 ||
    !arraysEqual(assetIds, [...assetIds].sort(compareUiShellAssetIds))
  ) {
    throw new Error("Manifest assets must be unique and code-point sorted");
  }
  const expectedIds = sourceSet.assets.map(({ definition }) => definition.assetId);
  if (!arraysEqual(assetIds, expectedIds)) {
    throw new Error("Manifest assets differ from the validated source set");
  }
  return entries;
}

export function readUiShellManifestFrame(
  entry: Record<string, unknown>,
  density: UiShellDensity,
  sourceSet: ValidatedUiShellSourceSet
): UiShellAtlasFrame {
  const assetId = String(entry.assetId);
  const source = sourceSet.assets.find((asset) => asset.definition.assetId === assetId);
  if (!source) throw new Error(`Unknown manifest asset ${assetId}`);
  requireEqual(entry.kind, source.definition.kind, `${assetId} kind`);
  requireEqual(entry.role, source.definition.role, `${assetId} role`);
  requireJsonEqual(
    entry.logicalSize,
    [source.definition.logicalWidth, source.definition.logicalHeight],
    `${assetId} logical size`
  );
  requireJsonEqual(entry.anchor, [0, 0], `${assetId} anchor`);
  validateAssetSource(requiredRecord(entry.source, `${assetId} source`), sourceSet, source);
  const densityFrames = requiredRecord(entry.densityFrames, `${assetId} density frames`);
  const densityFrame = requiredRecord(
    densityFrames[`${density}x`],
    `${assetId} @${density}x frame`
  );
  requireEqual(densityFrame.atlasDensity, density, `${assetId} atlas density`);
  const rect = requiredNumberArray(densityFrame.sourceRect, 4, `${assetId} source rect`);
  const frame = {
    assetId,
    x: rect[0] ?? 0,
    y: rect[1] ?? 0,
    width: rect[2] ?? 0,
    height: rect[3] ?? 0
  };
  requireEqual(
    frame.width,
    source.definition.logicalWidth * density,
    `${assetId} frame width`
  );
  requireEqual(
    frame.height,
    source.definition.logicalHeight * density,
    `${assetId} frame height`
  );
  validateAssetPolicy(entry, densityFrame, density, source.definition);
  return frame;
}

function validateQaGate(
  gate: Record<string, unknown>,
  sourceSet: ValidatedUiShellSourceSet
): void {
  requireEqual(gate.roundId, "r-ui-shell-source-v4-20260802", "source QA round");
  requireEqual(gate.decision, "source-ready-u1", "source QA decision");
  requireEqual(path.resolve(String(gate.report)), sourceSet.qaReportPath, "source QA report path");
  requireEqual(gate.reportSha256, sourceSet.qaReportSha256, "source QA report hash");
  requireEqual(
    path.resolve(String(gate.decisions)),
    sourceSet.qaDecisionsPath,
    "source QA decisions path"
  );
  requireEqual(gate.decisionsSha256, sourceSet.qaDecisionsSha256, "source QA decisions hash");
}

function validateEncoding(encoding: Record<string, unknown>): void {
  requireEqual(encoding.format, "png", "encoding format");
  requireEqual(encoding.colorSpace, "sRGB", "encoding color space");
  requireEqual(encoding.alphaMode, "straight", "encoding alpha mode");
  requireEqual(encoding.transparentRgb, "zeroed-after-each-downsample", "alpha clean policy");
  requireEqual(encoding.rotation, false, "packer rotation");
  const packer = requiredRecord(encoding.packer, "manifest packer");
  requireEqual(packer.name, "fluxloom-fixed-id-shelf", "packer name");
  requireEqual(packer.version, 1, "packer version");
  requireEqual(packer.sort, "asset-id-ascending", "packer sort");
}

function validateAssetSource(
  entry: Record<string, unknown>,
  sourceSet: ValidatedUiShellSourceSet,
  source: ValidatedUiShellSourceSet["assets"][number]
): void {
  const assetId = source.definition.assetId;
  requireEqual(
    path.resolve(String(entry.file)),
    path.resolve(sourceSet.sourceRoot, source.source.file),
    `${assetId} source path`
  );
  requireEqual(entry.sha256, source.source.sha256, `${assetId} source hash`);
  requireEqual(entry.sourceScale, sourceSet.spec.sourceScale, `${assetId} source scale`);
  requireJsonEqual(
    entry.sourcePixels,
    [source.source.sourceWidth, source.source.sourceHeight],
    `${assetId} source dimensions`
  );
}

function validateAssetPolicy(
  entry: Record<string, unknown>,
  densityFrame: Record<string, unknown>,
  density: UiShellDensity,
  definition: ValidatedUiShellSourceSet["assets"][number]["definition"]
): void {
  const policy = requiredRecord(entry.policy, `${definition.assetId} policy`);
  if (definition.kind !== "frame") {
    requireEqual(policy.scalingPolicy, definition.scalingPolicy, `${definition.assetId} scaling policy`);
    requireOptionalEqual(
      policy.coverageLimitPercent,
      definition.kind === "fill" ? definition.coverageLimitPercent : undefined,
      `${definition.assetId} coverage limit`
    );
    return;
  }
  requireEqual(policy.centerMode, definition.centerMode, `${definition.assetId} center mode`);
  requireJsonEqual(policy.slice, definition.slice, `${definition.assetId} logical slice`);
  requireJsonEqual(policy.safePadding, definition.safePadding, `${definition.assetId} logical safe padding`);
  requireJsonEqual(
    policy.minimumSize,
    [definition.minimumWidth, definition.minimumHeight],
    `${definition.assetId} minimum size`
  );
  requireOptionalEqual(policy.maximumHeight, definition.maximumHeight, `${definition.assetId} maximum height`);
  requireOptionalEqual(policy.edgeAffinity, definition.edgeAffinity, `${definition.assetId} edge affinity`);
  requireOptionalEqual(
    policy.mirrorForOppositeEdge,
    definition.mirrorForOppositeEdge,
    `${definition.assetId} mirror policy`
  );
  requireJsonEqual(densityFrame.slicePixels, scaleInsets(definition.slice, density), `${definition.assetId} slice pixels`);
  requireJsonEqual(
    densityFrame.safePaddingPixels,
    scaleInsets(definition.safePadding, density),
    `${definition.assetId} safe padding pixels`
  );
}

function scaleInsets(
  value: { readonly top: number; readonly right: number; readonly bottom: number; readonly left: number },
  density: number
): Record<string, number> {
  return {
    top: value.top * density,
    right: value.right * density,
    bottom: value.bottom * density,
    left: value.left * density
  };
}
