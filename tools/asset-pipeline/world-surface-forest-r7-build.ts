import {
  downsampleR7FourToOne,
  renderForestR7BedMaster,
  renderForestR7MicrotileMaster,
  renderForestR7MicrotileMasterSheet,
  splitForestR7LogicalFrames
} from "./world-surface-forest-r7-authoring";
import { FOREST_R7_CANDIDATE_ROOT } from "./world-surface-forest-r7-build-config";
import {
  createForestR7AuthorQa,
  createForestR7ExportSpec,
  createForestR7Provenance,
  createForestR7Readme
} from "./world-surface-forest-r7-documents";
import { writeForestR7Evidence } from "./world-surface-forest-r7-evidence-build";
import {
  assertForestR7FrozenCaseMaps,
  assertForestR7FrozenImageHashes
} from "./world-surface-r7-hash-regression";
import {
  createForestR7Metrics,
  createForestR7ProcessingReport,
  measureForestR7Reproducibility
} from "./world-surface-forest-r7-report";
import { withR7SourceWriter } from "./world-surface-r7-source-writer";

export async function buildForestR7SourceCandidate() {
  return withR7SourceWriter(
    FOREST_R7_CANDIDATE_ROOT,
    ["masters", "logical", "qa/mosaics", "qa/overlap"],
    async (writer) => {
      const bedMaster = renderForestR7BedMaster();
      const microtileMasterSheet = renderForestR7MicrotileMasterSheet();
      const bedLogical = downsampleR7FourToOne(bedMaster);
      const microtileLogicalSheet = downsampleR7FourToOne(microtileMasterSheet);
      const microtiles = splitForestR7LogicalFrames(microtileLogicalSheet);
      const masterFrames = Array.from({ length: 16 }, (_, caseId) =>
        renderForestR7MicrotileMaster(caseId)
      );

      await writer.writeImage(
        "masters/world.surface.forest-rootmat.bed.r7.master@4x.png",
        bedMaster
      );
      await writer.writeImage(
        "masters/world.surface.forest-rootmat.microtiles.r7.master-sheet@4x.png",
        microtileMasterSheet
      );
      await writer.writeImage(
        "logical/world.surface.forest-rootmat.bed.r7@1x.png",
        bedLogical
      );
      await writer.writeImage(
        "logical/world.surface.forest-rootmat.microtiles.r7.sheet@1x.png",
        microtileLogicalSheet
      );
      const evidence = await writeForestR7Evidence(writer, bedLogical, microtiles);
      const reproducibility = measureForestR7Reproducibility(
        bedMaster,
        microtileMasterSheet,
        bedLogical,
        microtiles
      );
      const metrics = createForestR7Metrics({
        bedMaster,
        microtileMasterSheet,
        masterFrames,
        logicalFrames: microtiles,
        primaryComposite: evidence.primaryComposite,
        overlapReports: evidence.overlapReports,
        autocorrelation: evidence.autocorrelation,
        reproducibility,
        explicitSrgbRgbOpaque: writer.explicitSrgbRgbOpaque
      });

      assertForestR7FrozenImageHashes(writer.imageHashes);
      assertForestR7FrozenCaseMaps(metrics.caseFrequency);
      if (!metrics.automatedPassed) {
        throw new Error("Forest R7 mandatory mechanical gates failed; last-good remains installed");
      }

      await writer.writeJson("metrics-report.json", metrics);
      await writer.writeJson("export-spec.json", createForestR7ExportSpec());
      await writer.writeJson(
        "processing-report.json",
        createForestR7ProcessingReport({ imageHashes: writer.imageHashes, reproducibility })
      );
      await writer.writeText("README.md", createForestR7Readme());
      await writer.writeText("provenance.md", createForestR7Provenance());
      await writer.writeText(
        "AUTHOR-QA.md",
        createForestR7AuthorQa(metrics as unknown as Record<string, unknown>)
      );
      await writer.writeHashManifests();
      return {
        candidateRoot: FOREST_R7_CANDIDATE_ROOT,
        sourceOnly: true,
        promotionApproved: false,
        runtimeApproved: false,
        aaaCertified: false,
        automatedPassed: metrics.automatedPassed,
        imageCount: Object.keys(writer.imageHashes).length,
        masterHashes: {
          bed: writer.imageHashes[
            "masters/world.surface.forest-rootmat.bed.r7.master@4x.png"
          ],
          microtiles:
            writer.imageHashes[
              "masters/world.surface.forest-rootmat.microtiles.r7.master-sheet@4x.png"
            ]
        }
      };
    }
  );
}
