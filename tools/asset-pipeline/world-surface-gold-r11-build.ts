import path from "node:path";
import {
  renderGoldR11BedMaster,
  renderGoldR11MicrotileMaster,
  renderGoldR11MicrotileMasterSheet
} from "./world-surface-gold-r11-authoring";
import { GOLD_R11 } from "./world-surface-gold-r11-config";
import {
  createGoldR11AuthorQa,
  createGoldR11ExportSpec,
  createGoldR11ProcessingReport,
  createGoldR11Provenance,
  createGoldR11Readme,
  createGoldR11SourceLineage
} from "./world-surface-gold-r11-documents";
import {
  GOLD_R11_WINDOWS,
  createGoldR11Metrics,
  measureGoldR11Reproducibility
} from "./world-surface-gold-r11-report";
import {
  assertGoldR11FrozenCaseMaps,
  assertGoldR11FrozenImageHashes
} from "./world-surface-gold-r11-hash-oracle";
import { loadGoldR10SourceAnalysis } from "./world-surface-gold-r10-source-inputs";
import { renderGoldR10SixWindowContact } from "./world-surface-gold-r10-evidence";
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

export const GOLD_R11_CANDIDATE_ROOT = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source/r11-candidates/gold-gravel-r11"
);

export async function buildGoldR11SourceCandidate() {
  const analysis = await loadGoldR10SourceAnalysis();
  return withR7SourceWriter(
    GOLD_R11_CANDIDATE_ROOT,
    ["masters", "logical", "qa/mosaics", "qa/overlap", "qa/processing"],
    async (writer) => {
      const bedMaster = renderGoldR11BedMaster(analysis);
      const sheetMaster = renderGoldR11MicrotileMasterSheet(analysis);
      const bedLogical = downsampleNeutralR7FourToOne(bedMaster);
      const sheetLogical = downsampleNeutralR7FourToOne(sheetMaster);
      const logicalFrames = splitNeutralR7LogicalFrames(sheetLogical);
      const masterFrames = Array.from({ length: 16 }, (_, caseId) =>
        renderGoldR11MicrotileMaster(caseId, analysis)
      );

      await writer.writeImage("masters/world.surface.gold-gravel.bed.r11.master@4x.png", bedMaster);
      await writer.writeImage(
        "masters/world.surface.gold-gravel.microtiles.r11.master-sheet@4x.png",
        sheetMaster
      );
      await writer.writeImage("logical/world.surface.gold-gravel.bed.r11@1x.png", bedLogical);
      await writer.writeImage(
        "logical/world.surface.gold-gravel.microtiles.r11.sheet@1x.png",
        sheetLogical
      );
      await writer.writeImage(
        "qa/world.surface.gold-gravel.bed.r11.3x3@1x.png",
        repeatR7Image(bedLogical, 3, 3)
      );
      await writer.writeImage(
        "qa/processing/world.surface.gold-gravel.r11.source-frequency-signatures.png",
        renderNeutralR9SourceSignature(analysis)
      );

      const composites = [];
      const decodedCorrelations = [];
      for (const window of GOLD_R11_WINDOWS) {
        console.log(`[gold-r11] rendering ${window.id}`);
        const composite = renderR7CompositeWindow(
          bedLogical,
          logicalFrames,
          window,
          GOLD_R11.microtileWeight
        );
        composites.push(composite);
        decodedCorrelations.push(measureNeutralR9DecodedCorrelations(window.id, composite));
        await writer.writeImage(`qa/mosaics/${window.id}--64x64-composite@1x.png`, composite);
      }
      const primary = composites[0];
      if (!primary) throw new Error("Gold R11 primary composite was not rendered");
      await writer.writeImage(
        "qa/world.surface.gold-gravel.six-window.color-grayscale-contact@1x.png",
        renderGoldR10SixWindowContact(composites)
      );
      const microtileOnly = renderR7MicrotileWindow(logicalFrames, {
        seed: GOLD_R11.evidenceSeeds[0],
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
        renderR7CaseFrequencySheet(GOLD_R11_WINDOWS)
      );
      await writer.writeImage(
        "qa/world.surface.gold-gravel.material-identity@1x.png",
        renderR7IdentityContact(bedLogical, microtileOnly, primary)
      );

      const overlapReports = await writeOverlapEvidence(writer, bedLogical, logicalFrames);
      const reproducibility = await measureGoldR11Reproducibility(analysis, bedMaster, sheetMaster);
      const metrics = createGoldR11Metrics({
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
      assertGoldR11FrozenImageHashes(writer.imageHashes);
      assertGoldR11FrozenCaseMaps(metrics.caseFrequency);
      if (!metrics.automatedPassed) {
        console.error(JSON.stringify({
          automatedGates: metrics.automatedGates,
          rawPearsonGate: metrics.rawPearsonGate,
          edgeDistanceEnergy: metrics.edgeDistanceEnergy,
          mosaicSeams: metrics.mosaicSeams
        }, null, 2));
        throw new Error("Gold R11 mandatory gates failed; candidate was not installed");
      }

      const luminanceSpan = metrics.identity.luminance.p95 - metrics.identity.luminance.p05;
      await writer.writeJson("metrics-report.json", metrics);
      await writer.writeJson("export-spec.json", {
        ...createGoldR11ExportSpec(),
        mechanicalSourceOnlyPassed: true
      });
      await writer.writeJson("source-lineage.json", createGoldR11SourceLineage(analysis));
      await writer.writeJson(
        "processing-report.json",
        createGoldR11ProcessingReport(analysis, writer.imageHashes, reproducibility)
      );
      await writer.writeText("README.md", createGoldR11Readme());
      await writer.writeText("provenance.md", createGoldR11Provenance(analysis));
      await writer.writeText("AUTHOR-QA.md", createGoldR11AuthorQa({
        automatedPassed: true,
        rawMaximum: metrics.rawPearsonGate.maximumAbsoluteRawCorrelation,
        luminanceSpan,
        gradientMean: metrics.identity.sampledGradientMean
      }));
      await writer.writeHashManifests();
      return {
        candidateRoot: GOLD_R11_CANDIDATE_ROOT,
        sourceOnly: true,
        mechanicalSourceOnlyPassed: true,
        sourceOnlyPass: false,
        promotionApproved: false,
        runtimeApproved: false,
        atlasApproved: false,
        humanApproved: false,
        aaaCertified: false,
        imageCount: Object.keys(writer.imageHashes).length,
        rawPearsonMaximum: metrics.rawPearsonGate.maximumAbsoluteRawCorrelation,
        luminanceSpan,
        gradientMean: metrics.identity.sampledGradientMean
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
  for (const seed of GOLD_R11.evidenceSeeds) {
    const firstWindow: R7Window = {
      seed, originCellX: -13, originCellY: -17, widthCells: 16, heightCells: 16
    };
    const secondWindow: R7Window = {
      seed, originCellX: -5, originCellY: -12, widthCells: 16, heightCells: 16
    };
    const first = renderR7CompositeWindow(
      bedLogical, logicalFrames, firstWindow, GOLD_R11.microtileWeight
    );
    const second = renderR7CompositeWindow(
      bedLogical, logicalFrames, secondWindow, GOLD_R11.microtileWeight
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
