import {
  mkdir,
  rename,
  rm
} from "node:fs/promises";
import path from "node:path";
import {
  WORLD_SURFACE_MASK_CASE_COUNT,
  WORLD_SURFACE_MASK_MASTER_SIZE,
  WORLD_SURFACE_MASK_VARIANTS,
  WORLD_SURFACE_MASK_VARIANT_PROFILES,
  type WorldSurfaceMaskFrame,
  renderWorldSurfaceMaskFrame,
  worldSurfaceMaskPixelHash
} from "./world-surface-transition-mask-model";
import { encodeLinearGrayscalePng } from "./world-surface-transition-mask-png";
import { worldSurfaceMaskTopologySignature } from "./world-surface-transition-mask-qa";
import {
  hashTree,
  sha256,
  stableJson,
  writeAtomic
} from "./world-surface-transition-mask-files";
import { writeWorldSurfaceTransitionMaskQa } from "./write-world-surface-transition-mask-qa";
import { writeWorldSurfaceMaskSourceHashes } from "./write-world-surface-edge-warp-source-hashes";

const SOURCE_ROOT = path.resolve(
  "assets/source/sprites/world/world-surface-v1/masks"
);
const SOURCE_FRAME_ROOT = path.join(SOURCE_ROOT, "master-frames");
const GENERATED_ROOT = path.resolve(
  "assets/generated/atlases/world-surface-v1/qa/transition-masks"
);
export interface WorldSurfaceMaskBuildResult {
  readonly sourceRoot: string;
  readonly generatedRoot: string;
  readonly frameCount: number;
  readonly masterPixelSha256: string;
  readonly generatedTreeSha256: string;
}

export async function writeWorldSurfaceTransitionMaskAssets(): Promise<WorldSurfaceMaskBuildResult> {
  const masterFrames = renderAllFrames(WORLD_SURFACE_MASK_MASTER_SIZE);
  const masterPngs = new Map<string, Buffer>();
  await mkdir(SOURCE_FRAME_ROOT, { recursive: true });

  for (const frame of masterFrames) {
    const png = encodeLinearGrayscalePng(
      frame.size,
      frame.size,
      frame.pixels
    );
    masterPngs.set(frame.id, png);
    await writeAtomic(
      path.join(SOURCE_FRAME_ROOT, `${frame.id}@4x.png`),
      png
    );
  }

  const masterSvg = renderMasterSvg(masterFrames, masterPngs);
  const masterSvgPath = path.join(
    SOURCE_ROOT,
    "world.surface.transition-mask.master.svg"
  );
  await writeAtomic(masterSvgPath, masterSvg);

  const masterPixelSha256 = worldSurfaceMaskPixelHash(masterFrames);
  const casesPath = path.join(
    SOURCE_ROOT,
    "world.surface.transition-mask-cases.json"
  );
  const cases = {
    schemaVersion: 1,
    assetSetId: "asset-set.world-surface-transition-masks-v1",
    runtimeApproved: false,
    licenseRef: "license.internal-world-surface-transition-masks-v1",
    caseBitOrder: [
      "northWest",
      "northEast",
      "southEast",
      "southWest"
    ],
    saddlePolicy: {
      cases: [5, 10],
      connectedCoverage: "foreground-255"
    },
    variantProfiles: WORLD_SURFACE_MASK_VARIANT_PROFILES,
    masterPixelSha256,
    masterSvgSha256: sha256(Buffer.from(masterSvg)),
    frames: masterFrames.map((frame) => ({
      id: frame.id,
      caseId: frame.caseId,
      variant: frame.variant,
      corners: frame.corners,
      size: [frame.size, frame.size],
      linearCoverage: true,
      source: `master-frames/${frame.id}@4x.png`,
      sourceSha256: sha256(requiredPng(masterPngs, frame.id)),
      topologyAtThreshold128: worldSurfaceMaskTopologySignature(frame)
    }))
  };
  await writeAtomic(casesPath, stableJson(cases));

  const stagingRoot = `${GENERATED_ROOT}.tmp-${process.pid}`;
  await rm(stagingRoot, { recursive: true, force: true });
  try {
    await writeWorldSurfaceTransitionMaskQa(stagingRoot, masterFrames);
    await rm(GENERATED_ROOT, { recursive: true, force: true });
    await mkdir(path.dirname(GENERATED_ROOT), { recursive: true });
    await rename(stagingRoot, GENERATED_ROOT);
  } catch (error) {
    await rm(stagingRoot, { recursive: true, force: true });
    throw error;
  }

  await writeWorldSurfaceMaskSourceHashes();
  const generatedTreeSha256 = await hashTree(GENERATED_ROOT, ["hashes.json"]);
  return {
    sourceRoot: SOURCE_ROOT,
    generatedRoot: GENERATED_ROOT,
    frameCount: masterFrames.length,
    masterPixelSha256,
    generatedTreeSha256
  };
}

function renderAllFrames(size: number): WorldSurfaceMaskFrame[] {
  const frames: WorldSurfaceMaskFrame[] = [];
  for (let caseId = 0; caseId < WORLD_SURFACE_MASK_CASE_COUNT; caseId += 1) {
    for (const variant of WORLD_SURFACE_MASK_VARIANTS) {
      frames.push(renderWorldSurfaceMaskFrame(caseId, variant, size));
    }
  }
  return frames;
}

function renderMasterSvg(
  frames: readonly WorldSurfaceMaskFrame[],
  pngs: ReadonlyMap<string, Buffer>
): string {
  const width = WORLD_SURFACE_MASK_CASE_COUNT * WORLD_SURFACE_MASK_MASTER_SIZE;
  const height = WORLD_SURFACE_MASK_VARIANTS.length * WORLD_SURFACE_MASK_MASTER_SIZE;
  const images = frames.map((frame) => {
    const x = frame.caseId * WORLD_SURFACE_MASK_MASTER_SIZE;
    const y = WORLD_SURFACE_MASK_VARIANTS.indexOf(frame.variant) * WORLD_SURFACE_MASK_MASTER_SIZE;
    const data = requiredPng(pngs, frame.id).toString("base64");
    return `  <image id="${frame.id}" data-runtime-approved="false" x="${x}" y="${y}" width="224" height="224" href="data:image/png;base64,${data}"/>`;
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" color-interpolation="linearRGB">`,
    "  <title>Fluxloom world-surface transition-mask masters v1</title>",
    "  <desc>16 clockwise marching-squares cases by 4 deterministic interior-only variants; linear grayscale; runtimeApproved=false.</desc>",
    ...images,
    "</svg>",
    ""
  ].join("\n");
}

function requiredPng(
  pngs: ReadonlyMap<string, Buffer>,
  id: string
): Buffer {
  const png = pngs.get(id);
  if (!png) throw new Error(`Missing encoded PNG for ${id}`);
  return png;
}
