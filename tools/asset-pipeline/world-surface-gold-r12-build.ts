import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  renderGoldR12BedMaster,
  renderGoldR12MicrotileMaster,
  renderGoldR12MicrotileMasterSheet
} from "./world-surface-gold-r12-authoring";
import { GOLD_R12 } from "./world-surface-gold-r12-config";
import {
  createGoldR12AuthorQa,
  createGoldR12ExportSpec,
  createGoldR12ProcessingReport,
  createGoldR12Provenance,
  createGoldR12Readme,
  createGoldR12StampManifest
} from "./world-surface-gold-r12-documents";
import {
  measureGoldR12ConstellationSimilarity,
  measureGoldR12ExactBlockDuplicates
} from "./world-surface-gold-r12-repetition";
import {
  assertGoldR12FrozenCaseMaps,
  assertGoldR12FrozenImageHashes
} from "./world-surface-gold-r12-hash-oracle";
import { GOLD_R12_WINDOWS, createGoldR12Metrics } from "./world-surface-gold-r12-report";
import {
  renderGoldR12CompositeWindow,
  renderGoldR12ScatterOnlyWindow
} from "./world-surface-gold-r12-scatter";
import {
  createGoldR12StampDefinitions,
  renderGoldR12StampSheet
} from "./world-surface-gold-r12-stamps";
import { renderGoldR10SixWindowContact } from "./world-surface-gold-r10-evidence";
import { measureNeutralR9DecodedCorrelations } from "./world-surface-neutral-r9-correlation";
import {
  downsampleNeutralR7FourToOne,
  splitNeutralR7LogicalFrames
} from "./world-surface-neutral-r7-images";
import {
  cropR7Image,
  renderR7CaseFrequencySheet,
  renderR7EdgeDiagnostic,
  renderR7IdentityContact
} from "./world-surface-r7-evidence";
import {
  grayscaleR7Image,
  renderR7MicrotileWindow,
  repeatR7Image
} from "./world-surface-r7-mosaic";
import { withR7SourceWriter } from "./world-surface-r7-source-writer";
import {
  measureGoldR12Reproducibility,
  writeGoldR12OverlapEvidence
} from "./world-surface-gold-r12-evidence";

export const GOLD_R12_CANDIDATE_ROOT = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source/r12-candidates/gold-gravel-r12"
);

export async function buildGoldR12SourceCandidate() {
  const licenseRecordPresent = await verifyLicenseRecord();
  return withR7SourceWriter(
    GOLD_R12_CANDIDATE_ROOT,
    ["masters", "logical", "qa/mosaics", "qa/overlap", "qa/repetition"],
    async (writer) => {
      const bedMaster = renderGoldR12BedMaster();
      const sheetMaster = renderGoldR12MicrotileMasterSheet();
      const bedLogical = downsampleNeutralR7FourToOne(bedMaster);
      const sheetLogical = downsampleNeutralR7FourToOne(sheetMaster);
      const logicalFrames = splitNeutralR7LogicalFrames(sheetLogical);
      const masterFrames = Array.from({ length: 16 }, (_, caseId) =>
        renderGoldR12MicrotileMaster(caseId)
      );
      const stamps = createGoldR12StampDefinitions();
      const stampSheet = renderGoldR12StampSheet(stamps);

      await writer.writeImage("masters/world.surface.gold-gravel.bed.r12.master@4x.png", bedMaster);
      await writer.writeImage(
        "masters/world.surface.gold-gravel.microtiles.r12.master-sheet@4x.png", sheetMaster
      );
      await writer.writeImage(
        "masters/world.surface.gold-gravel.scatter-stamps.r12.sheet@1x.png", stampSheet
      );
      await writer.writeImage("logical/world.surface.gold-gravel.bed.r12@1x.png", bedLogical);
      await writer.writeImage(
        "logical/world.surface.gold-gravel.microtiles.r12.sheet@1x.png", sheetLogical
      );
      await writer.writeImage(
        "qa/world.surface.gold-gravel.bed.r12.3x3@1x.png", repeatR7Image(bedLogical, 3, 3)
      );

      const composites = [];
      const decodedCorrelations = [];
      for (const window of GOLD_R12_WINDOWS) {
        console.log(`[gold-r12] rendering ${window.id}`);
        const composite = renderGoldR12CompositeWindow(bedLogical, logicalFrames, window, stamps);
        composites.push(composite);
        decodedCorrelations.push(measureNeutralR9DecodedCorrelations(window.id, composite));
        await writer.writeImage(`qa/mosaics/${window.id}--64x64-composite@1x.png`, composite);
      }
      const primary = composites[0];
      if (!primary) throw new Error("Gold R12 primary composite was not rendered");
      const diagnosticWindow = {
        seed: GOLD_R12.evidenceSeeds[0], originCellX: 0, originCellY: 0,
        widthCells: 16, heightCells: 16
      };
      const microtileOnly = renderR7MicrotileWindow(logicalFrames, diagnosticWindow);
      const scatterOnly = renderGoldR12ScatterOnlyWindow(diagnosticWindow, stamps);
      const detail = cropR7Image(primary, 0, 0, 896, 896);
      await writer.writeImage(
        "qa/world.surface.gold-gravel.six-window.color-grayscale-contact@1x.png",
        renderGoldR10SixWindowContact(composites)
      );
      await writer.writeImage(
        "qa/world.surface.gold-gravel.scatter-only.seed-474f4c44.16x16@1x.png", scatterOnly
      );
      await writer.writeImage(
        "qa/world.surface.gold-gravel.microtile-only.seed-474f4c44.16x16@1x.png", microtileOnly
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
        renderR7CaseFrequencySheet(GOLD_R12_WINDOWS)
      );
      await writer.writeImage(
        "qa/world.surface.gold-gravel.material-identity@1x.png",
        renderR7IdentityContact(bedLogical, microtileOnly, primary)
      );

      const overlapReports = await writeGoldR12OverlapEvidence(
        writer, bedLogical, logicalFrames, stamps
      );
      const duplicateBlocks = measureGoldR12ExactBlockDuplicates(
        composites.map((image, index) => ({ id: GOLD_R12_WINDOWS[index]!.id, image }))
      );
      const constellation = measureGoldR12ConstellationSimilarity(
        composites.map((image, index) => ({ id: GOLD_R12_WINDOWS[index]!.id, image }))
      );
      await writer.writeJson("qa/repetition/exact-56-block-report.json", duplicateBlocks);
      await writer.writeJson("qa/repetition/constellation-40-72-report.json", constellation);

      const reproducibility = measureGoldR12Reproducibility(
        bedMaster, sheetMaster, stampSheet, bedLogical, logicalFrames, stamps
      );
      const metrics = createGoldR12Metrics({
        bedMaster,
        microtileMasterSheet: sheetMaster,
        masterFrames,
        logicalFrames,
        composites,
        decodedCorrelations,
        overlapReports,
        repetitions: { duplicateBlocks, constellation },
        stamps,
        reproducibility,
        explicitSrgbRgbOpaque: writer.explicitSrgbRgbOpaque,
        licenseRecordPresent,
        bedLogical,
        microtileOnly
      });
      assertGoldR12FrozenImageHashes(writer.imageHashes);
      assertGoldR12FrozenCaseMaps(metrics.caseFrequency);
      if (!metrics.automatedPassed) {
        console.error(JSON.stringify({ automatedGates: metrics.automatedGates }, null, 2));
        throw new Error("Gold R12 mandatory gates failed; candidate was not installed");
      }

      await writer.writeJson("metrics-report.json", metrics);
      await writer.writeJson("scatter-stamp-manifest.json", createGoldR12StampManifest(stamps));
      await writer.writeJson("export-spec.json", {
        ...createGoldR12ExportSpec(), authorMechanicalPassed: true
      });
      await writer.writeJson(
        "processing-report.json", createGoldR12ProcessingReport(writer.imageHashes, reproducibility)
      );
      await writer.writeText("README.md", createGoldR12Readme());
      await writer.writeText("provenance.md", createGoldR12Provenance());
      await writer.writeText("AUTHOR-QA.md", createGoldR12AuthorQa({
        passed: true,
        rawMaximum: metrics.rawPearsonGate.maximumAbsoluteRawCorrelation,
        exactDuplicates: duplicateBlocks.exactDuplicateCount,
        constellationMaximum: constellation.maximumSimilarity
      }));
      await writer.writeHashManifests();
      return {
        candidateRoot: GOLD_R12_CANDIDATE_ROOT,
        sourceOnly: true,
        authorMechanicalPassed: true,
        sourceOnlyPass: false,
        promotionApproved: false,
        runtimeApproved: false,
        atlasApproved: false,
        humanApproved: false,
        aaaCertified: false,
        imageCount: Object.keys(writer.imageHashes).length,
        stampCount: stamps.length,
        rawPearsonMaximum: metrics.rawPearsonGate.maximumAbsoluteRawCorrelation,
        exactDuplicateBlocks: duplicateBlocks.exactDuplicateCount,
        constellationMaximum: constellation.maximumSimilarity
      };
    }
  );
}

async function verifyLicenseRecord(): Promise<boolean> {
  const record = await readFile("assets/licenses/internal/world-surface-v1.md", "utf8");
  return record.includes("license.internal-world-surface-v1") &&
    record.includes("External pixels, vectors, meshes, screenshots, or texture samples: none");
}
