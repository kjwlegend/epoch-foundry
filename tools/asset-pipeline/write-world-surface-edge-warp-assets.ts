import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { readEdgeWarpParameters } from "./world-surface-edge-warp-config";
import {
  edgeWarpPixelHash,
  renderEdgeWarpFrame
} from "./world-surface-edge-warp-model";
import {
  buildDerivativeSeamMetrics,
  buildEdgeWarpRasterMetrics,
  buildEdgeWarpSpectrumMetrics,
  renderSpectrumPixels
} from "./world-surface-edge-warp-metrics";
import {
  composeGrayscaleGrid,
  composeRgbGrid,
  EDGE_WARP_QA_SHAPES,
  renderEdgeWarpPairFrame
} from "./world-surface-edge-warp-pair-qa";
import { encodeSrgbRgbPng } from "./world-surface-tile-b-png";
import { readTileBImage } from "./world-surface-tile-b-process";
import type {
  EdgeWarpFieldDefinition,
  EdgeWarpFrame
} from "./world-surface-edge-warp-types";
import { encodeLinearGrayscalePng } from "./world-surface-transition-mask-png";
import {
  sha256,
  stableJson,
  writeAtomic
} from "./world-surface-transition-mask-files";
import { writeWorldSurfaceMaskSourceHashes } from "./write-world-surface-edge-warp-source-hashes";

const EDGE_ROOT = path.resolve(
  "assets/source/sprites/world/world-surface-v1/masks/edge-warp"
);
const PARAMETER_PATH = path.join(EDGE_ROOT, "parameters.json");
const FIELD_QA_ROOT = path.join(EDGE_ROOT, "qa-source/fields");
const PAIR_QA_ROOT = path.join(EDGE_ROOT, "qa-source/material-pairs");
const MATERIAL_ROOT = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials"
);
const PREVIEW_SIZES = [224, 448] as const;

const MATERIAL_PAIRS = [
  { id: "forest-rootmat", file: "world.surface.forest-rootmat.tile-a.master.png" },
  { id: "iron-shale", file: "world.surface.iron-shale.tile-a.master.png" },
  { id: "copper-clay", file: "world.surface.copper-clay.tile-a.master.png" }
] as const;

export interface EdgeWarpBuildResult {
  readonly sourceRoot: string;
  readonly masterPixelSha256: string;
  readonly fieldCount: number;
  readonly runtimeApproved: false;
}

export async function writeWorldSurfaceEdgeWarpAssets(): Promise<EdgeWarpBuildResult> {
  const parameters = await readEdgeWarpParameters(PARAMETER_PATH);
  const masterSize = parameters.logicalPeriod * parameters.sourceScale;
  const masterFrames = parameters.fields.map((field) =>
    renderEdgeWarpFrame(field, masterSize)
  );
  await mkdir(FIELD_QA_ROOT, { recursive: true });
  await mkdir(PAIR_QA_ROOT, { recursive: true });

  for (const frame of masterFrames) {
    await writeGrayscale(
      path.join(EDGE_ROOT, `${frame.definition.assetId}.master@4x.png`),
      frame
    );
  }
  const previewFrames = await writeFieldQa(parameters.fields);
  const pairMetrics = await writeMaterialPairQa(parameters.fields);
  const masterPixelSha256 = edgeWarpPixelHash(masterFrames);
  const mechanicalReport = {
    schemaVersion: 1,
    assetSetId: parameters.assetSetId,
    runtimeApproved: false,
    decision: "mechanical-pass-does-not-imply-visual-or-runtime-approval",
    masterPixelSha256,
    parameterSha256: sha256(await readFile(PARAMETER_PATH)),
    fieldMetrics: [...previewFrames, ...masterFrames].map(buildEdgeWarpRasterMetrics),
    derivativeSeams: parameters.fields.map((field) => buildDerivativeSeamMetrics(field)),
    spectra: parameters.fields.map(buildEdgeWarpSpectrumMetrics),
    materialPairMetrics: pairMetrics
  };
  await writeAtomic(
    path.join(EDGE_ROOT, "qa-source/mechanical-report.json"),
    stableJson(mechanicalReport)
  );
  await writeWorldSurfaceMaskSourceHashes();
  return {
    sourceRoot: EDGE_ROOT,
    masterPixelSha256,
    fieldCount: masterFrames.length,
    runtimeApproved: false
  };
}

async function writeFieldQa(
  definitions: readonly EdgeWarpFieldDefinition[]
): Promise<readonly EdgeWarpFrame[]> {
  const previews: EdgeWarpFrame[] = [];
  for (const definition of definitions) {
    for (const size of PREVIEW_SIZES) {
      const frame = renderEdgeWarpFrame(definition, size);
      previews.push(frame);
      const scale = size / 224;
      await writeGrayscale(
        path.join(FIELD_QA_ROOT, `${definition.assetId}.preview@${scale}x.png`),
        frame
      );
      const tiled = tileGrayscale(frame.pixels, frame.size, 3);
      await writeAtomic(
        path.join(FIELD_QA_ROOT, `${definition.assetId}.tile-3x3@${scale}x.png`),
        encodeLinearGrayscalePng(frame.size * 3, frame.size * 3, tiled)
      );
    }
    const spectrum = renderSpectrumPixels(definition);
    await writeAtomic(
      path.join(FIELD_QA_ROOT, `${definition.assetId}.spectrum.png`),
      encodeLinearGrayscalePng(spectrum.size, spectrum.size, spectrum.pixels)
    );
  }
  return previews;
}

async function writeMaterialPairQa(
  definitions: readonly EdgeWarpFieldDefinition[]
): Promise<readonly object[]> {
  const fieldA = requiredField(definitions, "field-a");
  const fieldB = requiredField(definitions, "field-b");
  const neutral = await readTileBImage(path.join(
    MATERIAL_ROOT,
    "world.surface.neutral-loam.tile-a.master.png"
  ));
  const rows: Uint8Array[] = [];
  const blobCells: Uint8Array[] = [];
  const coverageCells: Uint8Array[] = [];
  const metrics: object[] = [];
  for (const material of MATERIAL_PAIRS) {
    const foreground = await readTileBImage(path.join(MATERIAL_ROOT, material.file));
    const frames = EDGE_WARP_QA_SHAPES.map((shape) =>
      renderEdgeWarpPairFrame(shape, 224, neutral, foreground, fieldA, fieldB)
    );
    const row = composeRgbGrid(frames.map(({ rgb }) => rgb), 224, 224, 4);
    rows.push(row.rgb);
    blobCells.push(frames[0]?.rgb ?? new Uint8Array(224 * 224 * 3));
    if (coverageCells.length === 0) {
      coverageCells.push(...frames.map(({ coverage }) => coverage));
    }
    metrics.push(...frames.map(({ shape, coverageFraction, softEdgeFraction }) => ({
      material: material.id,
      shape,
      coverageFraction,
      softEdgeFraction
    })));
    await writeAtomic(
      path.join(PAIR_QA_ROOT, `neutral-to-${material.id}.shape-row@1x.png`),
      encodeSrgbRgbPng(row.width, row.height, row.rgb)
    );
  }
  const matrix = composeRgbGrid(rows, 896, 224, 1);
  await writeAtomic(
    path.join(PAIR_QA_ROOT, "three-pair-shape-matrix@1x.png"),
    encodeSrgbRgbPng(matrix.width, matrix.height, matrix.rgb)
  );
  const blobRow = composeRgbGrid(blobCells, 224, 224, 3);
  await writeAtomic(
    path.join(PAIR_QA_ROOT, "three-pair-organic-blob@1x.png"),
    encodeSrgbRgbPng(blobRow.width, blobRow.height, blobRow.rgb)
  );
  const coverageRow = composeGrayscaleGrid(coverageCells, 224, 224, 4);
  await writeAtomic(
    path.join(PAIR_QA_ROOT, "shape-coverage-matrix@1x.png"),
    encodeLinearGrayscalePng(coverageRow.width, coverageRow.height, coverageRow.pixels)
  );
  return metrics;
}

function tileGrayscale(
  source: Uint8Array,
  size: number,
  count: number
): Uint8Array {
  const outputSize = size * count;
  const output = new Uint8Array(outputSize * outputSize);
  for (let y = 0; y < outputSize; y += 1) {
    for (let x = 0; x < outputSize; x += 1) {
      output[y * outputSize + x] = source[(y % size) * size + x % size] ?? 0;
    }
  }
  return output;
}

async function writeGrayscale(filePath: string, frame: EdgeWarpFrame): Promise<void> {
  await writeAtomic(
    filePath,
    encodeLinearGrayscalePng(frame.size, frame.size, frame.pixels)
  );
}

function requiredField(
  definitions: readonly EdgeWarpFieldDefinition[],
  id: EdgeWarpFieldDefinition["id"]
): EdgeWarpFieldDefinition {
  const definition = definitions.find((candidate) => candidate.id === id);
  if (!definition) throw new Error(`Missing edge-warp ${id}`);
  return definition;
}
