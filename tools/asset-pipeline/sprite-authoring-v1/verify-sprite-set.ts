import { verifySpriteAtlasContract } from "./sprite-atlas-contract-verifier";
import {
  readVerifiedSpriteBundleFiles,
  requiredBundleFile
} from "./sprite-bundle-file-verifier";
import { parseAndVerifySpriteBuildReport } from "./sprite-build-report-verifier";
import { parseSpriteCandidateManifest } from "./sprite-candidate-manifest-parser";
import {
  REQUIRED_SPRITE_QA_FILES,
  verifyPackedAtlasQaBundle
} from "./sprite-qa-bundle-verifier";
import { verifySpriteRasterizationRecords } from "./sprite-rasterization-record-verifier";

export interface VerifiedSpriteSetSummary {
  readonly bundleRoot: string;
  readonly status: "candidate";
  readonly fileCount: number;
  readonly hashedFileCount: number;
  readonly atlasCount: number;
  readonly assetSetCount: number;
  readonly frameCount: number;
  readonly packedFrameCount: number;
  readonly pngCount: number;
  readonly jsonCount: number;
  readonly qaFiles: readonly string[];
  readonly hashesJsonSha256: string;
  readonly hashesSha256Sha256: string;
}

/**
 * Independently verifies a staged or installed candidate sprite bundle. All
 * file, output-contract, atlas-pixel, rasterization and rebuilt-QA checks are
 * read-only; this entry point only wires the bounded verifier modules.
 */
export async function verifySpriteCandidateBundle(
  bundleRoot: string
): Promise<VerifiedSpriteSetSummary> {
  const bundle = await readVerifiedSpriteBundleFiles(bundleRoot);
  for (const filename of REQUIRED_SPRITE_QA_FILES) {
    requiredBundleFile(bundle.filesByPath, filename);
  }
  requiredBundleFile(bundle.filesByPath, "qa/rasterization-records.json");
  const manifest = parseSpriteCandidateManifest(
    requiredBundleFile(bundle.filesByPath, "sprite-set-manifest.json").bytes
  );
  parseAndVerifySpriteBuildReport(
    requiredBundleFile(bundle.filesByPath, "build-report.json").bytes,
    manifest,
    bundle.ledger
  );
  const atlasContract = verifySpriteAtlasContract(
    manifest,
    bundle.ledger,
    bundle.filesByPath
  );
  const sourceScale = verifySpriteRasterizationRecords(
    requiredBundleFile(bundle.filesByPath, "qa/rasterization-records.json").bytes,
    manifest
  );
  verifyPackedAtlasQaBundle(
    bundle.filesByPath,
    manifest,
    atlasContract,
    sourceScale
  );

  return Object.freeze({
    bundleRoot: bundle.canonicalRoot,
    status: "candidate" as const,
    fileCount: bundle.files.length,
    hashedFileCount: bundle.ledger.files.length,
    atlasCount: manifest.atlases.length,
    assetSetCount: manifest.assetSets.length,
    frameCount: manifest.frames.length,
    packedFrameCount: manifest.frames.length * 2,
    pngCount: bundle.pngCount,
    jsonCount: bundle.jsonCount,
    qaFiles: Object.freeze([...REQUIRED_SPRITE_QA_FILES]),
    hashesJsonSha256: bundle.hashesJsonSha256,
    hashesSha256Sha256: bundle.hashesSha256Sha256
  });
}

/** Compatibility name matching the technical-contract filename. */
export const verifySpriteSetCandidateBundle = verifySpriteCandidateBundle;
