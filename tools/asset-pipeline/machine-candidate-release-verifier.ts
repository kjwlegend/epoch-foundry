import { readFile, realpath } from "node:fs/promises";
import path from "node:path";
import {
  assertCandidateHash,
  assertReleasePathInside,
  collectGeneratedFiles,
  readGeneratedFile,
  sha256,
  verifyCandidateDeterministicRebuild
} from "./machine-candidate-release-file-set";
import type {
  MachineCandidateReleaseInput,
  MachineCandidateReleaseReport
} from "./machine-candidate-release-model";
import {
  readPngDimensions,
  verifyMachineCandidatePixels
} from "./machine-candidate-pixel-verifier";
import { createMachineCandidateReleaseReport } from "./machine-candidate-release-report";
import { readMachineExportSpec } from "./machine-candidate-spec";
import {
  assertCandidateIds,
  candidateUniqueIds,
  parseCandidateManifest,
  positivePair,
  requireValue,
  verifyCandidateAssetMetadata,
  verifyCandidateFrameGeometry,
  verifyCandidateProvenance
} from "./machine-candidate-release-validation";

const REQUIRED_ATLAS_PADDING = 4;
const REQUIRED_TRANSPARENT_GUARD = 4;

export async function verifyMachineCandidateRelease(
  input: MachineCandidateReleaseInput
): Promise<MachineCandidateReleaseReport> {
  const repoRoot = await realpath(input.repoRoot);
  const sourceRoot = await realpath(input.sourceRoot);
  const generatedRoot = await realpath(input.generatedRoot);
  const licensePath = await realpath(input.licensePath);
  assertReleasePathInside(
    path.join(repoRoot, "assets", "source"),
    sourceRoot,
    "source root"
  );
  assertReleasePathInside(
    path.join(repoRoot, "assets", "generated"),
    generatedRoot,
    "generated root"
  );
  assertReleasePathInside(
    path.join(repoRoot, "assets", "licenses"),
    licensePath,
    "license record"
  );

  const exportSpecPath = path.join(sourceRoot, "export-spec.json");
  const exportSpecBytes = await readFile(exportSpecPath);
  const { spec, sourcePath, sourceBytes } =
    await readMachineExportSpec(sourceRoot);
  const manifestBytes = await readFile(
    path.join(generatedRoot, "manifest.json")
  );
  const manifest = parseCandidateManifest(manifestBytes);
  const licenseBytes = await readFile(licensePath);
  const provenance = verifyCandidateProvenance(
    licenseBytes.toString("utf8"),
    sha256(sourceBytes)
  );

  const declaredSourcePath = path.resolve(
    repoRoot,
    manifest.source
  );
  assertReleasePathInside(
    path.join(repoRoot, "assets", "source"),
    declaredSourcePath,
    "manifest source"
  );
  if (
    (await realpath(declaredSourcePath)) !==
    (await realpath(sourcePath))
  ) {
    throw new Error(
      "Manifest source does not match the export specification"
    );
  }
  assertCandidateHash(
    "source",
    sourceBytes,
    manifest.sourceSha256
  );

  const specIds = candidateUniqueIds(
    spec.assets.map((asset) => asset.id),
    "export specification"
  );
  const manifestIds = candidateUniqueIds(
    manifest.assets.map((asset) => asset.id),
    "manifest assets"
  );
  const frameIds = candidateUniqueIds(
    manifest.atlas.frames.map((frame) => frame.id),
    "atlas frames"
  );
  assertCandidateIds(specIds, manifestIds, "manifest assets");
  assertCandidateIds(specIds, frameIds, "atlas frames");
  if (manifest.schemaVersion !== 1 || manifest.status !== "candidate") {
    throw new Error("Candidate manifest identity is invalid");
  }
  if (manifest.atlas.padding !== REQUIRED_ATLAS_PADDING) {
    throw new Error(
      `Atlas padding must be ${REQUIRED_ATLAS_PADDING}`
    );
  }
  const edgeSafety = manifest.atlas.edgeSafety;
  if (
    !edgeSafety ||
    edgeSafety.strategy !==
      "untrimmed-transparent-guard" ||
    edgeSafety.transparentGuardPixels !==
      REQUIRED_TRANSPARENT_GUARD ||
    edgeSafety.extrusionPixels !== 0 ||
    edgeSafety.mipmaps !== false
  ) {
    throw new Error(
      "Atlas edge safety must declare a 4px transparent guard with mipmaps disabled"
    );
  }

  const atlasSize = positivePair(
    manifest.atlas.outputPixels,
    "atlas output pixels",
    true
  );
  const atlasFile = await readGeneratedFile(
    generatedRoot,
    manifest.atlas.file
  );
  const contactFile = await readGeneratedFile(
    generatedRoot,
    manifest.contactSheet.file
  );
  const edgeFile = await readGeneratedFile(
    generatedRoot,
    manifest.edgeCheck.file
  );
  assertCandidateHash(
    "atlas",
    atlasFile.bytes,
    manifest.atlas.sha256
  );
  assertCandidateHash(
    "contact sheet",
    contactFile.bytes,
    manifest.contactSheet.sha256
  );
  assertCandidateHash(
    "edge sheet",
    edgeFile.bytes,
    manifest.edgeCheck.sha256
  );
  const atlasDimensions = readPngDimensions(
    atlasFile.bytes,
    manifest.atlas.file
  );
  if (
    atlasDimensions.width !== atlasSize[0] ||
    atlasDimensions.height !== atlasSize[1]
  ) {
    throw new Error("Atlas PNG dimensions do not match manifest");
  }

  const frameById = new Map(
    manifest.atlas.frames.map((frame) => [frame.id, frame])
  );
  const manifestAssetById = new Map(
    manifest.assets.map((asset) => [asset.id, asset])
  );
  const frameFiles = [];
  for (const asset of spec.assets) {
    const manifestAsset = requireValue(
      manifestAssetById.get(asset.id),
      `Missing manifest asset ${asset.id}`
    );
    const frame = requireValue(
      frameById.get(asset.id),
      `Missing atlas frame ${asset.id}`
    );
    verifyCandidateAssetMetadata(asset, manifestAsset, frame);
    const file = await readGeneratedFile(
      generatedRoot,
      manifestAsset.file
    );
    assertCandidateHash(
      asset.id,
      file.bytes,
      manifestAsset.sha256
    );
    const dimensions = readPngDimensions(
      file.bytes,
      manifestAsset.file
    );
    if (
      dimensions.width !== frame.width ||
      dimensions.height !== frame.height
    ) {
      throw new Error(
        `${asset.id} PNG dimensions do not match its frame`
      );
    }
    frameFiles.push({ id: asset.id, bytes: file.bytes, frame });
  }
  verifyCandidateFrameGeometry(
    manifest.atlas.frames,
    atlasSize,
    manifest.atlas.padding
  );

  const pixels = await verifyMachineCandidatePixels({
    source: sourceBytes,
    atlas: atlasFile.bytes,
    contactSheet: contactFile.bytes,
    edgeSheet: edgeFile.bytes,
    frames: frameFiles,
    transparentGuardPixels:
      edgeSafety.transparentGuardPixels
  });
  if (pixels.matchedFrames !== spec.assets.length) {
    throw new Error("Not every atlas frame matched its PNG");
  }

  const generatedFiles = await collectGeneratedFiles(
    generatedRoot
  );
  const rebuiltFiles =
    await verifyCandidateDeterministicRebuild({
      sourceRoot,
      expectedFiles: generatedFiles
    });

  return createMachineCandidateReleaseReport({
    sourceSet: input.sourceSet,
    repoRoot,
    exportSpecPath,
    sourcePath,
    generatedRoot,
    licensePath,
    exportSpecBytes,
    sourceBytes,
    licenseBytes,
    frameIds: specIds,
    generatedFiles,
    rebuiltFiles,
    manifest,
    atlasSize,
    matchedFrames: pixels.matchedFrames,
    dimensions: pixels.dimensions,
    transparentGuardPixels:
      pixels.transparentGuardPixels,
    provenance
  });
}
