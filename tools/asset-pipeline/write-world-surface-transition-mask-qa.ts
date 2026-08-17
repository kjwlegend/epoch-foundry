import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  WORLD_SURFACE_MASK_CASE_COUNT,
  WORLD_SURFACE_MASK_MASTER_SIZE,
  WORLD_SURFACE_MASK_PREVIEW_SIZES,
  WORLD_SURFACE_MASK_VARIANTS,
  type WorldSurfaceMaskFrame,
  renderWorldSurfaceMaskFrame,
  worldSurfaceMaskPixelHash
} from "./world-surface-transition-mask-model";
import { encodeLinearGrayscalePng } from "./world-surface-transition-mask-png";
import {
  buildWorldSurfaceMaskEdgeReport,
  worldSurfaceMaskTopologySignature
} from "./world-surface-transition-mask-qa";
import {
  WORLD_SURFACE_MASK_SEAM_PATTERNS,
  renderWorldSurfaceMaskContactSheet,
  renderWorldSurfaceMaskSeamSheet
} from "./render-world-surface-transition-mask-contact-sheet";
import {
  listFileHashes,
  stableJson
} from "./world-surface-transition-mask-files";

export async function writeWorldSurfaceTransitionMaskQa(
  outputRoot: string,
  masterFrames: readonly WorldSurfaceMaskFrame[]
): Promise<void> {
  await mkdir(outputRoot, { recursive: true });
  await writePreviewFrames(outputRoot);
  await writeVisualSheets(outputRoot);
  await writeFile(
    path.join(outputRoot, "seam-sheet-plan.json"),
    stableJson({
      schemaVersion: 1,
      runtimeApproved: false,
      cellGrid: [4, 4],
      patterns: WORLD_SURFACE_MASK_SEAM_PATTERNS
    })
  );
  await writeFile(
    path.join(outputRoot, "edge-pixel-report.json"),
    stableJson(
      buildWorldSurfaceMaskEdgeReport([
        ...WORLD_SURFACE_MASK_PREVIEW_SIZES,
        WORLD_SURFACE_MASK_MASTER_SIZE
      ])
    )
  );
  await writeFile(
    path.join(outputRoot, "topology-report.json"),
    stableJson(buildTopologyReport(masterFrames))
  );
  await writeFile(
    path.join(outputRoot, "README.md"),
    "# Transition-mask static QA\n\n" +
      "These are deterministic source previews, not a runtime atlas. " +
      "`runtimeApproved` is false. Exact edge and topology reports do not " +
      "replace independent material-composite, filtering, DPR, aliasing, " +
      "road-like-boundary, accessibility, or blind-comparison review.\n"
  );
  const hashes = await listFileHashes(outputRoot);
  await writeFile(
    path.join(outputRoot, "hashes.json"),
    stableJson({
      schemaVersion: 1,
      runtimeApproved: false,
      masterPixelSha256: worldSurfaceMaskPixelHash(masterFrames),
      files: hashes
    })
  );
}

async function writePreviewFrames(outputRoot: string): Promise<void> {
  for (const size of WORLD_SURFACE_MASK_PREVIEW_SIZES) {
    const scale = size / 56;
    const previewRoot = path.join(outputRoot, `previews@${scale}x`);
    await mkdir(previewRoot, { recursive: true });
    for (const frame of renderAllFrames(size)) {
      await writeFile(
        path.join(previewRoot, `${frame.id}@${scale}x.png`),
        encodeLinearGrayscalePng(size, size, frame.pixels)
      );
    }
  }
}

async function writeVisualSheets(outputRoot: string): Promise<void> {
  for (const size of WORLD_SURFACE_MASK_PREVIEW_SIZES) {
    const scale = size / 56;
    const sheets = [
      {
        name: `transition-mask-contact-sheet@${scale}x.png`,
        image: renderWorldSurfaceMaskContactSheet(size)
      },
      {
        name: `transition-mask-seam-sheet@${scale}x.png`,
        image: renderWorldSurfaceMaskSeamSheet(size)
      }
    ];
    for (const sheet of sheets) {
      await writeFile(
        path.join(outputRoot, sheet.name),
        encodeLinearGrayscalePng(
          sheet.image.width,
          sheet.image.height,
          sheet.image.pixels
        )
      );
    }
  }
}

function buildTopologyReport(
  frames: readonly WorldSurfaceMaskFrame[]
): object {
  const byCase = new Map<number, Set<string>>();
  const frameRows = frames.map((frame) => {
    const signature = worldSurfaceMaskTopologySignature(frame);
    const key = `${signature.foregroundComponents}:${signature.backgroundComponents}`;
    const signatures = byCase.get(frame.caseId) ?? new Set<string>();
    signatures.add(key);
    byCase.set(frame.caseId, signatures);
    return { id: frame.id, ...signature };
  });
  const unstableCases = [...byCase.entries()]
    .filter(([, signatures]) => signatures.size !== 1)
    .map(([caseId]) => caseId);
  if (unstableCases.length > 0) {
    throw new Error(
      `Mask variants changed binary topology for cases: ${unstableCases.join(", ")}`
    );
  }
  return {
    schemaVersion: 1,
    threshold: 128,
    exactAcrossVariants: true,
    unstableCases,
    saddlePolicy: {
      case05: "foreground connected; background split",
      case10: "foreground connected; background split"
    },
    frames: frameRows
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
