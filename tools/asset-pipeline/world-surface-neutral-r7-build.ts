import path from "node:path";
import {
  renderNeutralR7BedMaster,
  renderNeutralR7MicrotileMaster,
  renderNeutralR7MicrotileMasterSheet
} from "./world-surface-neutral-r7-authoring";
import { NEUTRAL_R7 } from "./world-surface-neutral-r7-config";
import {
  createNeutralR7AuthorQa,
  createNeutralR7ExportSpec,
  createNeutralR7Provenance,
  createNeutralR7Readme
} from "./world-surface-neutral-r7-documents";
import {
  downsampleNeutralR7FourToOne,
  splitNeutralR7LogicalFrames
} from "./world-surface-neutral-r7-images";
import {
  NEUTRAL_R7_WINDOWS,
  createNeutralR7Metrics
} from "./world-surface-neutral-r7-report";
import {
  compareAndRenderR7Overlap,
  cropR7Image,
  renderR7CaseFrequencySheet,
  renderR7EdgeDiagnostic,
  renderR7IdentityContact
} from "./world-surface-r7-evidence";
import { assertNeutralR7FrozenMasterHashes } from "./world-surface-r7-hash-regression";
import {
  grayscaleR7Image,
  renderR7CompositeWindow,
  renderR7MicrotileWindow,
  repeatR7Image,
  type R7Window
} from "./world-surface-r7-mosaic";
import { encodeR7SrgbPng } from "./world-surface-r7-png";
import { sha256R7, withR7SourceWriter } from "./world-surface-r7-source-writer";

export const NEUTRAL_R7_CANDIDATE_ROOT = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source/r7-candidates/neutral-loam"
);

export async function buildNeutralR7SourceCandidate() {
  return withR7SourceWriter(
    NEUTRAL_R7_CANDIDATE_ROOT,
    ["masters", "logical", "qa/mosaics", "qa/overlap"],
    async (writer) => {
      const bedMaster = renderNeutralR7BedMaster();
      const sheetMaster = renderNeutralR7MicrotileMasterSheet();
      const bedLogical = downsampleNeutralR7FourToOne(bedMaster);
      const sheetLogical = downsampleNeutralR7FourToOne(sheetMaster);
      const logicalFrames = splitNeutralR7LogicalFrames(sheetLogical);
      const masterFrames = Array.from({ length: 16 }, (_, caseId) =>
        renderNeutralR7MicrotileMaster(caseId)
      );

      await writer.writeImage("masters/world.surface.neutral-loam.bed.r7.master@4x.png", bedMaster);
      await writer.writeImage("masters/world.surface.neutral-loam.microtiles.r7.master-sheet@4x.png", sheetMaster);
      await writer.writeImage("logical/world.surface.neutral-loam.bed.r7@1x.png", bedLogical);
      await writer.writeImage("logical/world.surface.neutral-loam.microtiles.r7.sheet@1x.png", sheetLogical);
      await writer.writeImage("qa/world.surface.neutral-loam.bed.r7.3x3@1x.png", repeatR7Image(bedLogical, 3, 3));

      const composites = [];
      for (const window of NEUTRAL_R7_WINDOWS) {
        console.log(`[neutral-r7] rendering ${window.id}`);
        const composite = renderR7CompositeWindow(
          bedLogical,
          logicalFrames,
          window,
          NEUTRAL_R7.microtileWeight
        );
        composites.push(composite);
        await writer.writeImage(`qa/mosaics/${window.id}--64x64-composite@1x.png`, composite);
      }
      const primary = composites[0];
      if (!primary) throw new Error("Neutral R7 primary composite was not rendered");

      const microtileOnly = renderR7MicrotileWindow(logicalFrames, {
        seed: NEUTRAL_R7.evidenceSeeds[0],
        originCellX: 0,
        originCellY: 0,
        widthCells: 16,
        heightCells: 16
      });
      const detail = cropR7Image(primary, 0, 0, 896, 896);
      await writer.writeImage("qa/world.surface.neutral-loam.microtile-only.seed-4c4f414d.16x16@1x.png", microtileOnly);
      await writer.writeImage("qa/world.surface.neutral-loam.composite.seed-4c4f414d.origin.grayscale.64x64@1x.png", grayscaleR7Image(primary));
      await writer.writeImage("qa/world.surface.neutral-loam.composite.seed-4c4f414d.origin.edge.16x16@1x.png", renderR7EdgeDiagnostic(detail));
      await writer.writeImage("qa/world.surface.neutral-loam.case-frequency.two-seed-three-window@4px-per-cell.png", renderR7CaseFrequencySheet(NEUTRAL_R7_WINDOWS));
      await writer.writeImage("qa/world.surface.neutral-loam.material-identity@1x.png", renderR7IdentityContact(bedLogical, microtileOnly, primary));

      const overlapReports = [];
      for (const seed of NEUTRAL_R7.evidenceSeeds) {
        const firstWindow: R7Window = { seed, originCellX: -13, originCellY: -17, widthCells: 16, heightCells: 16 };
        const secondWindow: R7Window = { seed, originCellX: -5, originCellY: -12, widthCells: 16, heightCells: 16 };
        const first = renderR7CompositeWindow(bedLogical, logicalFrames, firstWindow, NEUTRAL_R7.microtileWeight);
        const second = renderR7CompositeWindow(bedLogical, logicalFrames, secondWindow, NEUTRAL_R7.microtileWeight);
        const overlap = compareAndRenderR7Overlap(first, second, firstWindow, secondWindow);
        const seedId = seed.toString(16).padStart(8, "0");
        await writer.writeImage(`qa/overlap/seed-${seedId}--negative-adjacent-overlap-a-b-diff@1x.png`, overlap.evidence);
        overlapReports.push({
          seed: `0x${seedId}`,
          firstWindow,
          secondWindow,
          overlapCells: [8, 11],
          mismatchPixels: overlap.mismatchPixels,
          passed: overlap.mismatchPixels === 0
        });
      }

      const reproducibility = measureNeutralR7Reproducibility(
        bedMaster,
        sheetMaster,
        bedLogical,
        logicalFrames
      );
      const metrics = createNeutralR7Metrics({
        bedMaster,
        microtileMasterSheet: sheetMaster,
        masterFrames,
        logicalFrames,
        composites,
        overlapReports,
        reproducibility,
        explicitSrgbRgbOpaque: writer.explicitSrgbRgbOpaque
      });
      assertNeutralR7FrozenMasterHashes(writer.imageHashes);
      if (!metrics.automatedPassed) {
        throw new Error("Neutral R7 mandatory mechanical gates failed; last-good remains installed");
      }

      await writer.writeJson("metrics-report.json", metrics);
      await writer.writeJson("export-spec.json", createNeutralR7ExportSpec());
      await writer.writeJson("processing-report.json", createNeutralProcessingReport(writer.imageHashes, reproducibility));
      await writer.writeText("README.md", createNeutralR7Readme());
      await writer.writeText("provenance.md", createNeutralR7Provenance());
      await writer.writeText("AUTHOR-QA.md", createNeutralR7AuthorQa(metrics.automatedPassed));
      await writer.writeHashManifests();
      return {
        candidateRoot: NEUTRAL_R7_CANDIDATE_ROOT,
        sourceOnly: true,
        promotionApproved: false,
        runtimeApproved: false,
        aaaCertified: false,
        automatedPassed: metrics.automatedPassed,
        imageCount: Object.keys(writer.imageHashes).length,
        masterHashes: {
          bed: writer.imageHashes["masters/world.surface.neutral-loam.bed.r7.master@4x.png"],
          microtiles: writer.imageHashes["masters/world.surface.neutral-loam.microtiles.r7.master-sheet@4x.png"]
        }
      };
    }
  );
}

function measureNeutralR7Reproducibility(
  firstBed: ReturnType<typeof renderNeutralR7BedMaster>,
  firstSheet: ReturnType<typeof renderNeutralR7MicrotileMasterSheet>,
  firstLogicalBed: ReturnType<typeof downsampleNeutralR7FourToOne>,
  firstFrames: ReturnType<typeof splitNeutralR7LogicalFrames>
) {
  const secondBed = renderNeutralR7BedMaster();
  const secondSheet = renderNeutralR7MicrotileMasterSheet();
  const secondLogicalBed = downsampleNeutralR7FourToOne(secondBed);
  const secondFrames = splitNeutralR7LogicalFrames(downsampleNeutralR7FourToOne(secondSheet));
  const window: R7Window = { seed: 0x4c4f414d, originCellX: -19, originCellY: 100_000, widthCells: 8, heightCells: 8 };
  const first = renderR7CompositeWindow(firstLogicalBed, firstFrames, window, NEUTRAL_R7.microtileWeight);
  const second = renderR7CompositeWindow(secondLogicalBed, secondFrames, window, NEUTRAL_R7.microtileWeight);
  const checks = {
    bedMaster: sha256R7(firstBed.rgb) === sha256R7(secondBed.rgb),
    microtileMasterSheet: sha256R7(firstSheet.rgb) === sha256R7(secondSheet.rgb),
    representativeMosaic: sha256R7(first.rgb) === sha256R7(second.rgb),
    representativeEncodedPng: sha256R7(encodeR7SrgbPng(first)) === sha256R7(encodeR7SrgbPng(second))
  };
  return { checks, passed: Object.values(checks).every(Boolean) };
}

function createNeutralProcessingReport(
  imageHashes: Readonly<Record<string, string>>,
  reproducibility: ReturnType<typeof measureNeutralR7Reproducibility>
) {
  return {
    schemaVersion: 1,
    candidateId: NEUTRAL_R7.candidateId,
    createdAt: "2026-08-02",
    sourceOnly: true,
    promotionApproved: false,
    runtimeApproved: false,
    aaaCertified: false,
    generator: "tools/asset-pipeline/build-world-surface-neutral-r7.ts",
    sharedArchitecture: [
      "world-surface-r7-corner-model.ts",
      "world-surface-r7-png.ts",
      "world-surface-r7-mosaic.ts",
      "world-surface-r7-evidence.ts",
      "world-surface-r7-qa.ts"
    ],
    authoring: "tools/asset-pipeline/world-surface-neutral-r7-authoring.ts",
    nodeVersion: process.version,
    inputs: {
      externalRasterInputs: 0,
      gameAssetInputs: 0,
      imageGenerationCalls: 0,
      oldNeutralB1ToB4PixelInputs: 0,
      forestExpressivePixelInputs: 0
    },
    generationVersion: 7,
    materialSeed: `0x${NEUTRAL_R7.materialSeed.toString(16)}`,
    evidenceSeeds: NEUTRAL_R7.evidenceSeeds.map((seed) => `0x${seed.toString(16)}`),
    windows: NEUTRAL_R7_WINDOWS,
    imageHashes,
    reproducibility
  };
}
