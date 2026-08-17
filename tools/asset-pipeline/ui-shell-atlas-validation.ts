import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  readUiShellManifestAssets,
  readUiShellManifestFrame,
  validateUiShellManifestHeader
} from "./ui-shell-atlas-manifest-validation";
import { compareUiShellAssetIds } from "./ui-shell-atlas-order";
import { validateUiShellAtlasPacking } from "./ui-shell-atlas-pixel-validation";
import { decodeUiShellPng } from "./ui-shell-atlas-png";
import { readValidatedUiShellSourceSet, sha256 } from "./ui-shell-atlas-source";
import type { UiShellDensity } from "./ui-shell-atlas-types";
import {
  requiredArray,
  requiredRecord,
  requiredValue,
  requireEqual,
  requireJsonEqual
} from "./ui-shell-atlas-validation-assertions";

export async function validateUiShellGeneratedSet(input: {
  readonly sourceRoot?: string;
  readonly qaRoot?: string;
  readonly outputRoot: string;
  readonly manifestPath: string;
}): Promise<{
  readonly assetCount: number;
  readonly atlasCount: number;
  readonly rendererVersion: string;
  readonly runtimeApproved: false;
}> {
  const sourceSet = await readValidatedUiShellSourceSet(input);
  const manifest = requiredRecord(
    JSON.parse(await readFile(input.manifestPath, "utf8")) as unknown,
    "UI shell atlas manifest"
  );
  validateUiShellManifestHeader(manifest, sourceSet);
  const atlasEntries = requiredArray(manifest.atlases, "manifest atlases");
  if (atlasEntries.length !== 2) throw new Error("Manifest must declare two atlases");
  const atlasPixels = new Map<UiShellDensity, ReturnType<typeof decodeUiShellPng>>();
  const atlasFiles = new Map<UiShellDensity, { readonly name: string; readonly bytes: Buffer }>();
  for (const density of [1, 2] as const) {
    const entry = atlasEntries
      .map((value) => requiredRecord(value, "atlas entry"))
      .find((value) => value.density === density);
    if (!entry) throw new Error(`Missing @${density}x atlas entry`);
    const expectedName = `fullscreen-ui-shell-v1@${density}x.png`;
    const expectedPath = path.resolve(input.outputRoot, expectedName);
    requireEqual(path.resolve(String(entry.file)), expectedPath, `@${density}x atlas path`);
    const bytes = await readFile(expectedPath);
    const png = validateAtlasEntry(entry, bytes, density);
    atlasPixels.set(density, png);
    atlasFiles.set(density, { name: expectedName, bytes });
  }
  const assetEntries = readUiShellManifestAssets(manifest, sourceSet);
  for (const density of [1, 2] as const) {
    const frames = assetEntries.map((entry) =>
      readUiShellManifestFrame(entry, density, sourceSet)
    );
    validateUiShellAtlasPacking(
      requiredValue(atlasPixels.get(density), `@${density}x decoded atlas`),
      frames,
      4 * density,
      4 * density
    );
  }
  await validateLedgerAndReport(
    input.outputRoot,
    atlasFiles,
    sourceSet.spec.sourceRenderer.testedVersion
  );
  return {
    assetCount: assetEntries.length,
    atlasCount: atlasEntries.length,
    rendererVersion: sourceSet.spec.sourceRenderer.testedVersion,
    runtimeApproved: false
  };
}

function validateAtlasEntry(
  entry: Record<string, unknown>,
  bytes: Buffer,
  density: UiShellDensity
): ReturnType<typeof decodeUiShellPng> {
  requireEqual(entry.sha256, sha256(bytes), `@${density}x SHA-256`);
  requireEqual(entry.downloadBytes, bytes.byteLength, `@${density}x download bytes`);
  requireEqual(entry.padding, 4 * density, `@${density}x padding`);
  requireEqual(entry.extrusion, 4 * density, `@${density}x extrusion`);
  requireEqual(entry.rotation, false, `@${density}x rotation`);
  requireEqual(entry.frameCount, 15, `@${density}x frame count`);
  const png = decodeUiShellPng(bytes);
  if (
    png.width > 2048 ||
    png.height > 2048 ||
    !isPowerOfTwo(png.width) ||
    !isPowerOfTwo(png.height)
  ) {
    throw new Error(`@${density}x atlas dimensions violate the pack contract`);
  }
  requireJsonEqual(entry.outputPixels, [png.width, png.height], `@${density}x dimensions`);
  requireEqual(entry.decodedGpuBytes, png.width * png.height * 4, `@${density}x decoded bytes`);
  enforceBudget(density, png.width * png.height * 4, bytes.byteLength);
  return png;
}

async function validateLedgerAndReport(
  outputRoot: string,
  atlases: ReadonlyMap<UiShellDensity, { readonly name: string; readonly bytes: Buffer }>,
  rendererVersion: string
): Promise<void> {
  const reportBytes = await readFile(path.join(outputRoot, "build-report.json"));
  const report = requiredRecord(JSON.parse(reportBytes.toString("utf8")) as unknown, "build report");
  requireEqual(report.status, "static-candidate-u2", "build report status");
  requireEqual(report.runtimeApproved, false, "build report runtimeApproved");
  requireEqual(report.rendererVersion, rendererVersion, "build report renderer");
  requireEqual(report.rasterCount, 30, "build report raster count");
  const expectedLedger = [
    ...[1, 2].map((density) => {
      const atlas = requiredValue(atlases.get(density as UiShellDensity), `@${density}x atlas`);
      return { file: atlas.name, sha256: sha256(atlas.bytes) };
    }),
    { file: "build-report.json", sha256: sha256(reportBytes) }
  ].sort((a, b) => compareUiShellAssetIds(a.file, b.file));
  const ledger = await readFile(path.join(outputRoot, "hashes.sha256"), "utf8");
  const expected = `${expectedLedger.map((entry) => `${entry.sha256}  ${entry.file}`).join("\n")}\n`;
  if (ledger !== expected) throw new Error("Generated hash ledger mismatch");
}

function enforceBudget(density: UiShellDensity, decoded: number, download: number): void {
  const decodedLimit = density === 1 ? 2 * 1024 * 1024 : 8 * 1024 * 1024;
  const downloadLimit = density === 1 ? 0.8 * 1024 * 1024 : 2.5 * 1024 * 1024;
  if (decoded > decodedLimit || download > downloadLimit) {
    throw new Error(`@${density}x atlas exceeds its budget`);
  }
}

function isPowerOfTwo(value: number): boolean {
  return value > 0 && (value & (value - 1)) === 0;
}
