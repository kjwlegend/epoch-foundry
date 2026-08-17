import path from "node:path";
import {
  renderGoldR10BedMaster,
  renderGoldR10MicrotileMaster,
  renderGoldR10MicrotileMasterSheet
} from "./world-surface-gold-r10-authoring";
import { GOLD_R10 } from "./world-surface-gold-r10-config";
import {
  createGoldR10AuthorQa,
  createGoldR10ExportSpec,
  createGoldR10Provenance,
  createGoldR10Readme,
  createGoldR10SourceLineage
} from "./world-surface-gold-r10-documents";
import { createGoldR10ProcessingReport } from "./world-surface-gold-r10-processing";
import { renderGoldR10SixWindowContact } from "./world-surface-gold-r10-evidence";
import {
  assertGoldR10FrozenCaseMaps,
  assertGoldR10FrozenImageHashes
} from "./world-surface-gold-r10-hash-oracle";
import { GOLD_R10_WINDOWS, createGoldR10Metrics } from "./world-surface-gold-r10-report";
import { measureGoldR10Reproducibility } from "./world-surface-gold-r10-reproducibility";
import { loadGoldR10SourceAnalysis } from "./world-surface-gold-r10-source-inputs";
import { measureNeutralR9DecodedCorrelations } from "./world-surface-neutral-r9-correlation";
import { renderNeutralR9SourceSignature } from "./world-surface-neutral-r9-source-evidence";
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

export const GOLD_R10_CANDIDATE_ROOT = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source/r10-candidates/gold-gravel-r10"
);

export async function buildGoldR10SourceCandidate() {
  const analysis = await loadGoldR10SourceAnalysis();
  return withR7SourceWriter(
    GOLD_R10_CANDIDATE_ROOT,
    ["masters", "logical", "qa/mosaics", "qa/overlap", "qa/processing"],
    async (writer) => {
      const bedMaster = renderGoldR10BedMaster(analysis);
      const sheetMaster = renderGoldR10MicrotileMasterSheet(analysis);
      const bedLogical = downsampleNeutralR7FourToOne(bedMaster);
      const sheetLogical = downsampleNeutralR7FourToOne(sheetMaster);
      const logicalFrames = splitNeutralR7LogicalFrames(sheetLogical);
      const masterFrames = Array.from({ length: 16 }, (_, caseId) =>
        renderGoldR10MicrotileMaster(caseId, analysis)
      );

      await writer.writeImage("masters/world.surface.gold-gravel.bed.r10.master@4x.png", bedMaster);
      await writer.writeImage("masters/world.surface.gold-gravel.microtiles.r10.master-sheet@4x.png", sheetMaster);
      await writer.writeImage("logical/world.surface.gold-gravel.bed.r10@1x.png", bedLogical);
      await writer.writeImage("logical/world.surface.gold-gravel.microtiles.r10.sheet@1x.png", sheetLogical);
      await writer.writeImage(
        "qa/world.surface.gold-gravel.bed.r10.3x3@1x.png",
        repeatR7Image(bedLogical, 3, 3)
      );
      await writer.writeImage(
        "qa/processing/world.surface.gold-gravel.r10.source-frequency-signatures.png",
        renderNeutralR9SourceSignature(analysis)
      );

      const composites = [];
      const decodedCorrelations = [];
      for (const window of GOLD_R10_WINDOWS) {
        console.log(`[gold-r10] rendering ${window.id}`);
        const composite = renderR7CompositeWindow(
          bedLogical,
          logicalFrames,
          window,
          GOLD_R10.microtileWeight
        );
        composites.push(composite);
        decodedCorrelations.push(measureNeutralR9DecodedCorrelations(window.id, composite));
        await writer.writeImage(`qa/mosaics/${window.id}--64x64-composite@1x.png`, composite);
      }
      const primary = composites[0];
      if (!primary) throw new Error("Gold R10 primary composite was not rendered");
      await writer.writeImage(
        "qa/world.surface.gold-gravel.six-window.color-grayscale-contact@1x.png",
        renderGoldR10SixWindowContact(composites)
      );
      const microtileOnly = renderR7MicrotileWindow(logicalFrames, {
        seed: GOLD_R10.evidenceSeeds[0],
        originCellX: 0,
        originCellY: 0,
        widthCells: 16,
        heightCells: 16
      });
      const detail = cropR7Image(primary, 0, 0, 896, 896);
      await writer.writeImage(
        "qa/world.surface.gold-gravel.microtile-only.seed-474f4c44.16x16@1x.png",
        microtileOnly
      );
      await writer.writeImage(
        "qa/world.surface.gold-gravel.composite.seed-474f4c44.origin.grayscale.64x64@1x.png",
        grayscaleR7Image(primary)
      );
      await writer.writeImage(
        "qa/world.surface.gold-gravel.composite.seed-474f4c44.origin.edge.16x16@1x.png",
        renderR7EdgeDiagnostic(detail)
      );
      await writer.writeImage(
        "qa/world.surface.gold-gravel.case-frequency.two-seed-three-window@4px-per-cell.png",
        renderR7CaseFrequencySheet(GOLD_R10_WINDOWS)
      );
      await writer.writeImage(
        "qa/world.surface.gold-gravel.material-identity@1x.png",
        renderR7IdentityContact(bedLogical, microtileOnly, primary)
      );

      const overlapReports = await writeOverlapEvidence(writer, bedLogical, logicalFrames);
      const reproducibility = await measureGoldR10Reproducibility(
        analysis,
        bedMaster,
        sheetMaster,
        bedLogical,
        logicalFrames
      );
      const metrics = createGoldR10Metrics({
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
      assertGoldR10FrozenImageHashes(writer.imageHashes);
      assertGoldR10FrozenCaseMaps(metrics.caseFrequency);
      if (!metrics.automatedPassed) {
        console.error(JSON.stringify({
          automatedGates: metrics.automatedGates,
          rawPearsonGate: metrics.rawPearsonGate,
          edgeDistanceEnergy: metrics.edgeDistanceEnergy,
          mosaicSeams: metrics.mosaicSeams
        }, null, 2));
        throw new Error("Gold R10 mandatory gates failed; candidate was not installed");
      }

      await writer.writeJson("metrics-report.json", metrics);
      await writer.writeJson("export-spec.json", {
        ...createGoldR10ExportSpec(),
        mechanicalSourceOnlyPassed: metrics.automatedPassed
      });
      await writer.writeJson("source-lineage.json", createGoldR10SourceLineage(analysis));
      await writer.writeJson(
        "processing-report.json",
        createGoldR10ProcessingReport(analysis, writer.imageHashes, reproducibility)
      );
      await writer.writeText("README.md", createGoldR10Readme());
      await writer.writeText("provenance.md", createGoldR10Provenance(analysis));
      await writer.writeText(
        "AUTHOR-QA.md",
        createGoldR10AuthorQa(metrics.automatedPassed, metrics.rawPearsonGate.maximumAbsoluteRawCorrelation)
      );
      await writer.writeHashManifests();
      return {
        candidateRoot: GOLD_R10_CANDIDATE_ROOT,
        sourceOnly: true,
        mechanicalSourceOnlyPassed: metrics.automatedPassed,
        promotionApproved: false,
        runtimeApproved: false,
        atlasApproved: false,
        aaaCertified: false,
        automatedPassed: metrics.automatedPassed,
        imageCount: Object.keys(writer.imageHashes).length,
        rawPearsonMaximum: metrics.rawPearsonGate.maximumAbsoluteRawCorrelation,
        masterHashes: {
          bed: writer.imageHashes["masters/world.surface.gold-gravel.bed.r10.master@4x.png"],
          microtiles: writer.imageHashes["masters/world.surface.gold-gravel.microtiles.r10.master-sheet@4x.png"]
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
  for (const seed of GOLD_R10.evidenceSeeds) {
    const firstWindow: R7Window = {
      seed, originCellX: -13, originCellY: -17, widthCells: 16, heightCells: 16
    };
    const secondWindow: R7Window = {
      seed, originCellX: -5, originCellY: -12, widthCells: 16, heightCells: 16
    };
    const first = renderR7CompositeWindow(bedLogical, logicalFrames, firstWindow, GOLD_R10.microtileWeight);
    const second = renderR7CompositeWindow(bedLogical, logicalFrames, secondWindow, GOLD_R10.microtileWeight);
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
