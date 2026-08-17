import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { lockWorldSurfaceTileBOppositeEdges } from "./lock-world-surface-tile-b-opposite-edges";
import { authorNeutralB4 } from "./world-surface-neutral-b4-authoring";
import {
  neutralB4Config,
  neutralB4Paths
} from "./world-surface-neutral-b4-config";
import { encodeSrgbRgbPng } from "./world-surface-tile-b-png";
import { readTileBImage } from "./world-surface-tile-b-process";

await Promise.all([
  mkdir(path.dirname(neutralB4Paths.sourceParameters), { recursive: true }),
  mkdir(path.dirname(neutralB4Paths.authoredMaster), { recursive: true }),
  mkdir(neutralB4Paths.toolHome, { recursive: true })
]);

const referenceBytes = await readFile(neutralB4Config.familyPaletteReferencePath);
const referenceSha256 = sha256(referenceBytes);
if (referenceSha256 !== neutralB4Config.familyPaletteReferenceSha256) {
  throw new Error(
    `Neutral B4 palette reference changed: ${referenceSha256}`
  );
}
const reference = await readTileBImage(
  neutralB4Config.familyPaletteReferencePath
);
const meanRgb = channelMeans(reference.rgba, reference.width * reference.height);
const authoringRequest = {
  width: neutralB4Config.width,
  height: neutralB4Config.height,
  logicalSize: neutralB4Config.logicalSize,
  meanRgb,
  bands: neutralB4Config.bands,
  luminanceWeights: neutralB4Config.luminanceWeights,
  chromaWeights: neutralB4Config.chromaWeights
} as const;

const firstGeneration = authorNeutralB4(authoringRequest);
const secondGeneration = authorNeutralB4(authoringRequest);
const generationBytesIdentical = Buffer.from(firstGeneration).equals(
  Buffer.from(secondGeneration)
);
if (!generationBytesIdentical) {
  throw new Error("Neutral B4 repeated in-process authoring was not deterministic");
}

const authoredPng = encodeSrgbRgbPng(
  neutralB4Config.width,
  neutralB4Config.height,
  firstGeneration
);
await Promise.all([
  writeFile(neutralB4Paths.authoredMaster, authoredPng),
  writeFile(
    neutralB4Paths.sourceParameters,
    stableJson({
      schemaVersion: 1,
      candidateId: neutralB4Config.candidateId,
      authoringVersion: neutralB4Config.authoringVersion,
      masterSize: [neutralB4Config.width, neutralB4Config.height],
      logicalSize: [neutralB4Config.logicalSize, neutralB4Config.logicalSize],
      familyPaletteAnchor: {
        path: relative(neutralB4Config.familyPaletteReferencePath),
        sha256: referenceSha256,
        usage: "global RGB means only",
        meanRgb
      },
      bands: neutralB4Config.bands,
      luminanceWeights: neutralB4Config.luminanceWeights,
      chromaWeights: neutralB4Config.chromaWeights,
      algorithm: {
        prng: "Mulberry32 for Fourier modes; fixed uint32 hash for zero-mean 4x4 source micrograin",
        fieldConstruction:
          "independent periodic Fourier bands on the 224px logical torus; only integer modes inside declared annuli; periodic bilinear 4x reconstruction",
        lowFrequencyPolicy:
          "all logical Fourier modes have magnitude >=18 cycles per 224px tile; DC and low-frequency modes are absent by construction",
        quantization: "round-clamp-0-255",
        spatialInputPixelsUsed: false,
        tileAUsed: false,
        tileAEdgeBorrowingUsed: false,
        baselineNormalizationUsed: false
      },
      edgeContract: neutralB4Config.edgeContract,
      runtimeApproved: false,
      promotionApproved: false
    })
  )
]);

const edgeLock = await lockWorldSurfaceTileBOppositeEdges({
  authoredTileBPath: neutralB4Paths.authoredMaster,
  outputPath: neutralB4Paths.finalMaster
});
const finalBytes = await readFile(neutralB4Paths.finalMaster);
const processingReport = {
  schemaVersion: 1,
  candidateId: neutralB4Config.candidateId,
  candidateStatus: "isolated-source-only-author-candidate",
  runtimeApproved: false,
  promotionApproved: false,
  aaaApproved: false,
  authoringVersion: neutralB4Config.authoringVersion,
  input: {
    path: relative(neutralB4Config.familyPaletteReferencePath),
    sha256: referenceSha256,
    use: "global family palette mean only; no spatial pixel arrangement inherited"
  },
  determinism: {
    repeatedInProcessGenerations: 2,
    rawRgbBytesIdentical: generationBytesIdentical,
    rawRgbSha256: sha256(firstGeneration),
    encodedAuthoredSha256: sha256(authoredPng)
  },
  spatialFrequencyBoundary: {
    minimumLogicalFrequencyCyclesPerTile: Math.min(
      ...Object.values(neutralB4Config.bands).map((band) => band.minimumFrequency)
    ),
    maximumLogicalWavelengthPixels:
      neutralB4Config.logicalSize /
      Math.min(
        ...Object.values(neutralB4Config.bands).map((band) => band.minimumFrequency)
      ),
    fullTileBroadFieldIncluded: false
  },
  edgeLock: {
    lockedOuterPixels: edgeLock.lockedOuterPixels,
    exactOppositeEdges: edgeLock.exactOppositeEdges,
    authoredSha256: edgeLock.authoredSha256,
    outputSha256: edgeLock.outputSha256
  },
  outputs: [
    {
      path: relative(neutralB4Paths.sourceParameters),
      sha256: sha256(await readFile(neutralB4Paths.sourceParameters))
    },
    {
      path: relative(neutralB4Paths.authoredMaster),
      sha256: sha256(authoredPng)
    },
    {
      path: relative(neutralB4Paths.finalMaster),
      sha256: sha256(finalBytes)
    }
  ]
};
await writeFile(
  path.join(neutralB4Config.candidateRoot, "processing-report.json"),
  stableJson(processingReport)
);

console.log(
  stableJson({
    candidateRoot: relative(neutralB4Config.candidateRoot),
    authoredSha256: sha256(authoredPng),
    finalSha256: sha256(finalBytes),
    repeatedGenerationBytesIdentical: generationBytesIdentical,
    runtimeApproved: false,
    promotionApproved: false
  })
);

function channelMeans(
  rgba: Uint8Array,
  pixelCount: number
): readonly [number, number, number] {
  const totals = [0, 0, 0];
  for (let pixel = 0; pixel < pixelCount; pixel += 1) {
    totals[0] = (totals[0] ?? 0) + (rgba[pixel * 4] ?? 0);
    totals[1] = (totals[1] ?? 0) + (rgba[pixel * 4 + 1] ?? 0);
    totals[2] = (totals[2] ?? 0) + (rgba[pixel * 4 + 2] ?? 0);
  }
  return totals.map((total) => Number((total / pixelCount).toFixed(6))) as [
    number,
    number,
    number
  ];
}

function sha256(value: Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

function relative(filePath: string): string {
  return path.relative(process.cwd(), filePath);
}

function stableJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
