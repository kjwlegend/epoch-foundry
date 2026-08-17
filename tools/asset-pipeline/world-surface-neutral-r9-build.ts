import path from "node:path";
import {
  renderNeutralR9BedMaster,
  renderNeutralR9MicrotileMaster,
  renderNeutralR9MicrotileMasterSheet
} from "./world-surface-neutral-r9-authoring";
import { NEUTRAL_R9 } from "./world-surface-neutral-r9-config";
import { measureNeutralR9DecodedCorrelations } from "./world-surface-neutral-r9-correlation";
import {
  createNeutralR9AuthorQa,
  createNeutralR9ExportSpec,
  createNeutralR9Provenance,
  createNeutralR9Readme,
  createNeutralR9SourceLineage
} from "./world-surface-neutral-r9-documents";
import {
  assertNeutralR9FrozenCaseMaps,
  assertNeutralR9FrozenImageHashes
} from "./world-surface-neutral-r9-hash-oracle";
import { createNeutralR9ProcessingReport } from "./world-surface-neutral-r9-processing";
import {
  NEUTRAL_R9_WINDOWS,
  createNeutralR9Metrics
} from "./world-surface-neutral-r9-report";
import { measureNeutralR9Reproducibility } from "./world-surface-neutral-r9-reproducibility";
import { renderNeutralR9SourceSignature } from "./world-surface-neutral-r9-source-evidence";
import { loadNeutralR9SourceAnalysis } from "./world-surface-neutral-r9-source-inputs";
import {
  downsampleNeutralR7FourToOne,
  splitNeutralR7LogicalFrames
} from "./world-surface-neutral-r7-images";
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

export const NEUTRAL_R9_CANDIDATE_ROOT = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source/r9-candidates/neutral-loam-r9"
);

export async function buildNeutralR9SourceCandidate() {
  const analysis = await loadNeutralR9SourceAnalysis();
  return withR7SourceWriter(
    NEUTRAL_R9_CANDIDATE_ROOT,
    ["masters", "logical", "qa/mosaics", "qa/overlap", "qa/processing"],
    async (writer) => {
      const bedMaster = renderNeutralR9BedMaster(analysis);
      const sheetMaster = renderNeutralR9MicrotileMasterSheet(analysis);
      const bedLogical = downsampleNeutralR7FourToOne(bedMaster);
      const sheetLogical = downsampleNeutralR7FourToOne(sheetMaster);
      const logicalFrames = splitNeutralR7LogicalFrames(sheetLogical);
      const masterFrames = Array.from({ length: 16 }, (_, caseId) =>
        renderNeutralR9MicrotileMaster(caseId, analysis)
      );

      await writer.writeImage("masters/world.surface.neutral-loam.bed.r9.master@4x.png", bedMaster);
      await writer.writeImage("masters/world.surface.neutral-loam.microtiles.r9.master-sheet@4x.png", sheetMaster);
      await writer.writeImage("logical/world.surface.neutral-loam.bed.r9@1x.png", bedLogical);
      await writer.writeImage("logical/world.surface.neutral-loam.microtiles.r9.sheet@1x.png", sheetLogical);
      await writer.writeImage(
        "qa/world.surface.neutral-loam.bed.r9.3x3@1x.png",
        repeatR7Image(bedLogical, 3, 3)
      );
      await writer.writeImage(
        "qa/processing/world.surface.neutral-loam.r9.source-frequency-signatures.png",
        renderNeutralR9SourceSignature(analysis)
      );

      const composites = [];
      const decodedCorrelations = [];
      for (const window of NEUTRAL_R9_WINDOWS) {
        console.log(`[neutral-r9] rendering ${window.id}`);
        const composite = renderR7CompositeWindow(
          bedLogical,
          logicalFrames,
          window,
          NEUTRAL_R9.microtileWeight
        );
        composites.push(composite);
        decodedCorrelations.push(measureNeutralR9DecodedCorrelations(window.id, composite));
        await writer.writeImage(`qa/mosaics/${window.id}--64x64-composite@1x.png`, composite);
      }
      const primary = composites[0];
      if (!primary) throw new Error("Neutral R9 primary composite was not rendered");
      const microtileOnly = renderR7MicrotileWindow(logicalFrames, {
        seed: NEUTRAL_R9.evidenceSeeds[0],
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
        renderR7CaseFrequencySheet(NEUTRAL_R9_WINDOWS)
      );
      await writer.writeImage(
        "qa/world.surface.neutral-loam.material-identity@1x.png",
        renderR7IdentityContact(bedLogical, microtileOnly, primary)
      );

      const overlapReports = await writeOverlapEvidence(writer, bedLogical, logicalFrames);
      const reproducibility = await measureNeutralR9Reproducibility(
        analysis,
        bedMaster,
        sheetMaster,
        bedLogical,
        logicalFrames
      );
      const metrics = createNeutralR9Metrics({
        analysis,
        bedMaster,
        microtileMasterSheet: sheetMaster,
        masterFrames,
        logicalFrames,
        composites,
        decodedCorrelations,
        overlapReports,
        reproducibility,
        explicitSrgbRgbOpaque: writer.explicitSrgbRgbOpaque
      });
      assertNeutralR9FrozenImageHashes(writer.imageHashes);
      assertNeutralR9FrozenCaseMaps(metrics.caseFrequency);
      if (!metrics.automatedPassed) {
        console.error(JSON.stringify({
          automatedGates: metrics.automatedGates,
          rawPearsonGate: metrics.rawPearsonGate,
          edgeDistanceEnergy: metrics.edgeDistanceEnergy,
          mosaicSeams: metrics.mosaicSeams
        }, null, 2));
        throw new Error("Neutral R9 mandatory gates failed; candidate was not installed");
      }

      await writer.writeJson("metrics-report.json", metrics);
      await writer.writeJson("export-spec.json", createNeutralR9ExportSpec());
      await writer.writeJson("source-lineage.json", createNeutralR9SourceLineage(analysis));
      await writer.writeJson(
        "processing-report.json",
        createNeutralR9ProcessingReport(analysis, writer.imageHashes, reproducibility)
      );
      await writer.writeText("README.md", createNeutralR9Readme());
      await writer.writeText("provenance.md", createNeutralR9Provenance(analysis));
      await writer.writeText(
        "AUTHOR-QA.md",
        createNeutralR9AuthorQa(
          metrics.automatedPassed,
          metrics.rawPearsonGate.maximumAbsoluteRawCorrelation
        )
      );
      await writer.writeHashManifests();
      return {
        candidateRoot: NEUTRAL_R9_CANDIDATE_ROOT,
        sourceOnly: true,
        promotionApproved: false,
        runtimeApproved: false,
        aaaCertified: false,
        automatedPassed: metrics.automatedPassed,
        imageCount: Object.keys(writer.imageHashes).length,
        rawPearsonMaximum: metrics.rawPearsonGate.maximumAbsoluteRawCorrelation,
        masterHashes: {
          bed: writer.imageHashes["masters/world.surface.neutral-loam.bed.r9.master@4x.png"],
          microtiles: writer.imageHashes["masters/world.surface.neutral-loam.microtiles.r9.master-sheet@4x.png"]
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
  for (const seed of NEUTRAL_R9.evidenceSeeds) {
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
    const first = renderR7CompositeWindow(bedLogical, logicalFrames, firstWindow, NEUTRAL_R9.microtileWeight);
    const second = renderR7CompositeWindow(bedLogical, logicalFrames, secondWindow, NEUTRAL_R9.microtileWeight);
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
