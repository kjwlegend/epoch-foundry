import path from "node:path";
import {
  renderNeutralR8BedMaster,
  renderNeutralR8MicrotileMaster,
  renderNeutralR8MicrotileMasterSheet
} from "./world-surface-neutral-r8-authoring";
import { NEUTRAL_R8 } from "./world-surface-neutral-r8-config";
import {
  assertNeutralR8FrozenCaseMaps,
  assertNeutralR8FrozenImageHashes
} from "./world-surface-neutral-r8-hash-oracle";
import {
  createNeutralR8AuthorQa,
  createNeutralR8ExportSpec,
  createNeutralR8Provenance,
  createNeutralR8Readme
} from "./world-surface-neutral-r8-documents";
import {
  downsampleNeutralR7FourToOne,
  splitNeutralR7LogicalFrames
} from "./world-surface-neutral-r7-images";
import { createNeutralR8ProcessingReport } from "./world-surface-neutral-r8-processing";
import {
  NEUTRAL_R8_WINDOWS,
  createNeutralR8Metrics
} from "./world-surface-neutral-r8-report";
import { measureNeutralR8Reproducibility } from "./world-surface-neutral-r8-reproducibility";
import {
  compareAndRenderR7Overlap,
  cropR7Image,
  renderR7CaseFrequencySheet,
  renderR7EdgeDiagnostic,
  renderR7IdentityContact
} from "./world-surface-r7-evidence";
import {
  grayscaleR7Image,
  renderR7CompositeWindow,
  renderR7MicrotileWindow,
  repeatR7Image,
  type R7Window
} from "./world-surface-r7-mosaic";
import { withR7SourceWriter } from "./world-surface-r7-source-writer";

export const NEUTRAL_R8_CANDIDATE_ROOT = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source/r8-candidates/neutral-loam-r8"
);

export async function buildNeutralR8SourceCandidate() {
  return withR7SourceWriter(
    NEUTRAL_R8_CANDIDATE_ROOT,
    ["masters", "logical", "qa/mosaics", "qa/overlap"],
    async (writer) => {
      const bedMaster = renderNeutralR8BedMaster();
      const sheetMaster = renderNeutralR8MicrotileMasterSheet();
      const bedLogical = downsampleNeutralR7FourToOne(bedMaster);
      const sheetLogical = downsampleNeutralR7FourToOne(sheetMaster);
      const logicalFrames = splitNeutralR7LogicalFrames(sheetLogical);
      const masterFrames = Array.from({ length: 16 }, (_, caseId) =>
        renderNeutralR8MicrotileMaster(caseId)
      );

      await writer.writeImage("masters/world.surface.neutral-loam.bed.r8.master@4x.png", bedMaster);
      await writer.writeImage("masters/world.surface.neutral-loam.microtiles.r8.master-sheet@4x.png", sheetMaster);
      await writer.writeImage("logical/world.surface.neutral-loam.bed.r8@1x.png", bedLogical);
      await writer.writeImage("logical/world.surface.neutral-loam.microtiles.r8.sheet@1x.png", sheetLogical);
      await writer.writeImage(
        "qa/world.surface.neutral-loam.bed.r8.3x3@1x.png",
        repeatR7Image(bedLogical, 3, 3)
      );

      const composites = [];
      for (const window of NEUTRAL_R8_WINDOWS) {
        console.log(`[neutral-r8] rendering ${window.id}`);
        const composite = renderR7CompositeWindow(
          bedLogical,
          logicalFrames,
          window,
          NEUTRAL_R8.microtileWeight
        );
        composites.push(composite);
        await writer.writeImage(`qa/mosaics/${window.id}--64x64-composite@1x.png`, composite);
      }
      const primary = composites[0];
      if (!primary) throw new Error("Neutral R8 primary composite was not rendered");

      const microtileOnly = renderR7MicrotileWindow(logicalFrames, {
        seed: NEUTRAL_R8.evidenceSeeds[0],
        originCellX: 0,
        originCellY: 0,
        widthCells: 16,
        heightCells: 16
      });
      const detail = cropR7Image(primary, 0, 0, 896, 896);
      await writer.writeImage(
        "qa/world.surface.neutral-loam.microtile-only.seed-4c4f414d.16x16@1x.png",
        microtileOnly
      );
      await writer.writeImage(
        "qa/world.surface.neutral-loam.composite.seed-4c4f414d.origin.grayscale.64x64@1x.png",
        grayscaleR7Image(primary)
      );
      await writer.writeImage(
        "qa/world.surface.neutral-loam.composite.seed-4c4f414d.origin.edge.16x16@1x.png",
        renderR7EdgeDiagnostic(detail)
      );
      await writer.writeImage(
        "qa/world.surface.neutral-loam.case-frequency.two-seed-three-window@4px-per-cell.png",
        renderR7CaseFrequencySheet(NEUTRAL_R8_WINDOWS)
      );
      await writer.writeImage(
        "qa/world.surface.neutral-loam.material-identity@1x.png",
        renderR7IdentityContact(bedLogical, microtileOnly, primary)
      );

      const overlapReports = await writeOverlapEvidence(writer, bedLogical, logicalFrames);
      const reproducibility = measureNeutralR8Reproducibility(
        bedMaster,
        sheetMaster,
        bedLogical,
        logicalFrames
      );
      const metrics = createNeutralR8Metrics({
        bedMaster,
        microtileMasterSheet: sheetMaster,
        masterFrames,
        logicalFrames,
        composites,
        overlapReports,
        reproducibility,
        explicitSrgbRgbOpaque: writer.explicitSrgbRgbOpaque
      });
      assertNeutralR8FrozenImageHashes(writer.imageHashes);
      assertNeutralR8FrozenCaseMaps(metrics.caseFrequency);
      if (!metrics.automatedPassed) {
        console.error(JSON.stringify({
          automatedGates: metrics.automatedGates,
          edgeDistanceEnergy: metrics.edgeDistanceEnergy,
          periodicityAlarm: metrics.periodicityAlarm,
          autocorrelation: metrics.autocorrelation,
          mosaicSeams: metrics.mosaicSeams
        }, null, 2));
        throw new Error("Neutral R8 mandatory mechanical gates failed; last-good remains installed");
      }

      await writer.writeJson("metrics-report.json", metrics);
      await writer.writeJson("export-spec.json", createNeutralR8ExportSpec());
      await writer.writeJson(
        "processing-report.json",
        createNeutralR8ProcessingReport(writer.imageHashes, reproducibility)
      );
      await writer.writeText("README.md", createNeutralR8Readme());
      await writer.writeText("provenance.md", createNeutralR8Provenance());
      await writer.writeText("AUTHOR-QA.md", createNeutralR8AuthorQa(metrics.automatedPassed));
      await writer.writeHashManifests();
      return {
        candidateRoot: NEUTRAL_R8_CANDIDATE_ROOT,
        sourceOnly: true,
        promotionApproved: false,
        runtimeApproved: false,
        aaaCertified: false,
        automatedPassed: metrics.automatedPassed,
        imageCount: Object.keys(writer.imageHashes).length,
        masterHashes: {
          bed: writer.imageHashes["masters/world.surface.neutral-loam.bed.r8.master@4x.png"],
          microtiles: writer.imageHashes["masters/world.surface.neutral-loam.microtiles.r8.master-sheet@4x.png"]
        }
      };
    }
  );
}

async function writeOverlapEvidence(
  writer: Parameters<Parameters<typeof withR7SourceWriter>[2]>[0],
  bedLogical: ReturnType<typeof downsampleNeutralR7FourToOne>,
  logicalFrames: ReturnType<typeof splitNeutralR7LogicalFrames>
) {
  const reports = [];
  for (const seed of NEUTRAL_R8.evidenceSeeds) {
    const firstWindow: R7Window = {
      seed,
      originCellX: -13,
      originCellY: -17,
      widthCells: 16,
      heightCells: 16
    };
    const secondWindow: R7Window = {
      seed,
      originCellX: -5,
      originCellY: -12,
      widthCells: 16,
      heightCells: 16
    };
    const first = renderR7CompositeWindow(
      bedLogical,
      logicalFrames,
      firstWindow,
      NEUTRAL_R8.microtileWeight
    );
    const second = renderR7CompositeWindow(
      bedLogical,
      logicalFrames,
      secondWindow,
      NEUTRAL_R8.microtileWeight
    );
    const overlap = compareAndRenderR7Overlap(first, second, firstWindow, secondWindow);
    const seedId = seed.toString(16).padStart(8, "0");
    await writer.writeImage(
      `qa/overlap/seed-${seedId}--negative-adjacent-overlap-a-b-diff@1x.png`,
      overlap.evidence
    );
    reports.push({
      seed: `0x${seedId}`,
      firstWindow,
      secondWindow,
      overlapCells: [8, 11],
      mismatchPixels: overlap.mismatchPixels,
      passed: overlap.mismatchPixels === 0
    });
  }
  return reports;
}
