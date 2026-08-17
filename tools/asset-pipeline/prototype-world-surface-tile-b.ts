import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import { generateWorldSurfaceTileB } from "./generate-world-surface-tile-b";
import { encodeSrgbRgbPng } from "./world-surface-tile-b-png";
import { readTileBImage } from "./world-surface-tile-b-process";
import {
  compareTileBOppositeEdges,
  compareTileBPrototypeEdges,
  downsampleTileBMasterFourToRgb,
  renderTileBABInterleave
} from "./world-surface-tile-b-prototype-qa";

const REPOSITORY_ROOT = process.cwd();
const ROUND_ID = "r-world-surface-tile-b-prototype-20260802";
const SOURCE_PATH = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/world.surface.iron-shale.tile-a.master.png"
);
const OUTPUT_ROOT = path.resolve("artifacts/visual-qa", ROUND_ID);

const stagingRoot = `${OUTPUT_ROOT}.tmp-${process.pid}`;
await rm(stagingRoot, { recursive: true, force: true });
await mkdir(stagingRoot, { recursive: true });

try {
  const tileBPath = path.join(
    stagingRoot,
    "world.surface.iron-shale.tile-b.prototype.master.png"
  );
  const periodizedPath = path.join(
    stagingRoot,
    "world.surface.iron-shale.tile-b.gmic-periodized.png"
  );
  const result = await generateWorldSurfaceTileB({
    sourcePath: SOURCE_PATH,
    outputPath: tileBPath,
    keepPeriodizedIntermediatePath: periodizedPath,
    seed: "fluxloom:world.surface.iron-shale:tile-b:v1",
    synthesis: {
      scales: 2,
      patchSize: 7,
      blendingSize: 5,
      precision: 1
    },
    blend: {
      edgeLockPixels: 56,
      fullSynthesisInsetPixels: 224
    }
  });
  const [tileA, tileB, periodized] = await Promise.all([
    readTileBImage(SOURCE_PATH),
    readTileBImage(tileBPath),
    readTileBImage(periodizedPath)
  ]);
  const tileAPreview = downsampleTileBMasterFourToRgb(tileA);
  const tileBPreview = downsampleTileBMasterFourToRgb(tileB);
  await writeFile(
    path.join(stagingRoot, "world.surface.iron-shale.tile-a.reference@1x.png"),
    encodeSrgbRgbPng(224, 224, tileAPreview)
  );
  await writeFile(
    path.join(stagingRoot, "world.surface.iron-shale.tile-b.prototype@1x.png"),
    encodeSrgbRgbPng(224, 224, tileBPreview)
  );
  await writeFile(
    path.join(stagingRoot, "world.surface.iron-shale.tile-a-b.4x4-interleave@1x.png"),
    encodeSrgbRgbPng(
      896,
      896,
      renderTileBABInterleave(tileAPreview, tileBPreview, 224)
    )
  );

  const report = {
    schemaVersion: 1,
    roundId: ROUND_ID,
    candidateStatus: "non-runtime-prototype",
    runtimeApproved: false,
    source: relativePath(SOURCE_PATH),
    output: "world.surface.iron-shale.tile-b.prototype.master.png",
    periodizedIntermediate:
      "world.surface.iron-shale.tile-b.gmic-periodized.png",
    generation: {
      ...result,
      sourcePath: relativePath(SOURCE_PATH),
      outputPath: "world.surface.iron-shale.tile-b.prototype.master.png"
    },
    periodizedOppositeEdges: compareTileBOppositeEdges(periodized),
    tileAOppositeEdges: compareTileBOppositeEdges(tileA),
    interleaveAdjacency: {
      aEastToBWest: compareTileBPrototypeEdges(tileA, "east", tileB, "west"),
      bEastToAWest: compareTileBPrototypeEdges(tileB, "east", tileA, "west"),
      aSouthToBNorth: compareTileBPrototypeEdges(tileA, "south", tileB, "north"),
      bSouthToANorth: compareTileBPrototypeEdges(tileB, "south", tileA, "north")
    },
    maskSafety:
      "Center blend uses a scalar array with no alpha channel; ImageMagick graya masks are not composited.",
    visualGate: "failed",
    visualReview: {
      reviewedOn: "2026-08-02",
      evidence: [
        "world.surface.iron-shale.tile-a.reference@1x.png",
        "world.surface.iron-shale.tile-b.prototype@1x.png",
        "world.surface.iron-shale.tile-a-b.4x4-interleave@1x.png"
      ],
      observations: [
        "No dominant black, white, or hard straight seam is visible in the 1x interleave at normal inspection scale.",
        "Tile-B retains the iron-shale palette and diagonal grain family while changing the central clump distribution.",
        "At 1x, the A/B material difference is too weak to count as a useful second variant despite the numerical center delta.",
        "Tile-A's distinctive diagonal shale fragments still repeat on a checker-period rhythm across the 4x4 sheet, so this prototype does not break the single-period signature.",
        "Exact cross-adjacency still fails because the current Tile-A opposite edges differ."
      ],
      failedGates: [
        "materially-different-tile-b",
        "single-period-signature-breakup",
        "exact-a-b-cross-adjacency"
      ],
      decision:
        "Keep the deterministic generator, reject this iron Tile-B visual candidate, and prefer a separately authored source texture followed by edge compatibility if match-patch cannot produce a materially different center."
    },
    knownRisks: [
      "Tile-A itself does not have byte-identical opposite edges, so A/B cross-adjacency can retain the source seam even though each Tile-B side exactly matches the corresponding Tile-A side.",
      "G'MIC match-patch can move directional shale features or change local frequency in the center.",
      "The broad deterministic blend can expose a low-frequency ring before material-frequency and grayscale review."
    ]
  };
  await writeFile(
    path.join(stagingRoot, "metrics-report.json"),
    stableJson(report)
  );
  await writeFile(
    path.join(stagingRoot, "toolchain.txt"),
    [
      result.tools.gmic,
      result.tools.imageMagick,
      `ENVIRONMENT=${JSON.stringify(result.commands.environment)}`,
      `GMIC_COMMAND=${result.commands.gmic.join(" ")}`,
      `DECODE_COMMAND=${result.commands.decode.join(" ")}`,
      "MASK_IMPLEMENTATION=scalar-array-no-alpha",
      "RUNTIME_APPROVED=false",
      ""
    ].join("\n")
  );
  await writeFile(
    path.join(stagingRoot, "README.md"),
    "# Iron-shale Tile-B non-runtime prototype\n\n" +
      "This artifact exercises the deterministic Tile-B tool only. It does " +
      "not modify or approve the current Tile-A, and it must not be loaded by " +
      "the game. The 4x4 sheet alternates A/B at 1x for visual seam and " +
      "frequency review. Exact corresponding-edge checks pass; cross-tile " +
      "seams inherited from Tile-A remain fail-closed in metrics-report.json. " +
      "Visual review failed this candidate: A/B are insufficiently different " +
      "at 1x and the diagonal shale signature still repeats by tile period.\n"
  );
  await writeFile(
    path.join(stagingRoot, "hashes.json"),
    stableJson({
      schemaVersion: 1,
      runtimeApproved: false,
      files: await fileHashes(stagingRoot)
    })
  );
  await rm(OUTPUT_ROOT, { recursive: true, force: true });
  await mkdir(path.dirname(OUTPUT_ROOT), { recursive: true });
  await rename(stagingRoot, OUTPUT_ROOT);
  console.log(
    stableJson({
      outputRoot: OUTPUT_ROOT,
      outputSha256: result.outputSha256,
      centerMeanAbsoluteDelta: result.metrics.centerMeanAbsoluteDelta,
      matchingSourceEdges: result.metrics.matchingSourceEdges,
      runtimeApproved: false
    })
  );
} catch (error) {
  await rm(stagingRoot, { recursive: true, force: true });
  throw error;
}

async function fileHashes(root: string): Promise<readonly object[]> {
  const paths = (await readdir(root, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name !== "hashes.json")
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();
  return Promise.all(
    paths.map(async (filePath) => ({
      path: path.relative(root, filePath),
      sha256: sha256(await readFile(filePath))
    }))
  );
}

function relativePath(filePath: string): string {
  return path.relative(REPOSITORY_ROOT, filePath);
}

function sha256(value: Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

function stableJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
