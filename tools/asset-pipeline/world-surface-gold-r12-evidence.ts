import {
  renderGoldR12BedMaster,
  renderGoldR12MicrotileMasterSheet
} from "./world-surface-gold-r12-authoring";
import { GOLD_R12 } from "./world-surface-gold-r12-config";
import {
  collectGoldR12ScatterCandidates,
  renderGoldR12CompositeWindow
} from "./world-surface-gold-r12-scatter";
import {
  createGoldR12StampDefinitions,
  renderGoldR12StampSheet
} from "./world-surface-gold-r12-stamps";
import {
  downsampleNeutralR7FourToOne,
  splitNeutralR7LogicalFrames
} from "./world-surface-neutral-r7-images";
import { compareAndRenderR7Overlap } from "./world-surface-r7-evidence";
import type { R7Window } from "./world-surface-r7-mosaic";
import { encodeR7SrgbPng } from "./world-surface-r7-png";
import { sha256R7, type R7SourceWriter } from "./world-surface-r7-source-writer";

export async function writeGoldR12OverlapEvidence(
  writer: R7SourceWriter,
  bed: ReturnType<typeof downsampleNeutralR7FourToOne>,
  frames: ReturnType<typeof splitNeutralR7LogicalFrames>,
  stamps: ReturnType<typeof createGoldR12StampDefinitions>
) {
  const reports = [];
  for (const seed of GOLD_R12.evidenceSeeds) {
    const firstWindow: R7Window = {
      seed, originCellX: -13, originCellY: -17, widthCells: 16, heightCells: 16
    };
    const secondWindow: R7Window = {
      seed, originCellX: -5, originCellY: -12, widthCells: 16, heightCells: 16
    };
    const first = renderGoldR12CompositeWindow(bed, frames, firstWindow, stamps);
    const second = renderGoldR12CompositeWindow(bed, frames, secondWindow, stamps);
    const overlap = compareAndRenderR7Overlap(first, second, firstWindow, secondWindow);
    const seedId = seed.toString(16).padStart(8, "0");
    await writer.writeImage(
      `qa/overlap/seed-${seedId}--negative-adjacent-overlap-a-b-diff@1x.png`, overlap.evidence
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

export function measureGoldR12Reproducibility(
  bedMaster: ReturnType<typeof renderGoldR12BedMaster>,
  sheetMaster: ReturnType<typeof renderGoldR12MicrotileMasterSheet>,
  stampSheet: ReturnType<typeof renderGoldR12StampSheet>,
  bedLogical: ReturnType<typeof downsampleNeutralR7FourToOne>,
  frames: ReturnType<typeof splitNeutralR7LogicalFrames>,
  stamps: ReturnType<typeof createGoldR12StampDefinitions>
) {
  const secondBed = renderGoldR12BedMaster();
  const secondSheet = renderGoldR12MicrotileMasterSheet();
  const secondStamps = createGoldR12StampDefinitions();
  const secondStampSheet = renderGoldR12StampSheet(secondStamps);
  const window = {
    seed: GOLD_R12.evidenceSeeds[0], originCellX: -19, originCellY: 100_000,
    widthCells: 8, heightCells: 8
  };
  const first = renderGoldR12CompositeWindow(bedLogical, frames, window, stamps);
  const second = renderGoldR12CompositeWindow(
    downsampleNeutralR7FourToOne(secondBed),
    splitNeutralR7LogicalFrames(downsampleNeutralR7FourToOne(secondSheet)),
    window,
    secondStamps
  );
  const neighborhoodA = collectGoldR12ScatterCandidates(window.seed, -1100, -900, 1300, 1700);
  const neighborhoodB = collectGoldR12ScatterCandidates(window.seed, -1100, -900, 1300, 1700);
  const differentSeed = collectGoldR12ScatterCandidates(0x52494654, -1100, -900, 1300, 1700);
  const checks = {
    bedMaster: sha256R7(bedMaster.rgb) === sha256R7(secondBed.rgb),
    microtileMasterSheet: sha256R7(sheetMaster.rgb) === sha256R7(secondSheet.rgb),
    stampSheet: sha256R7(stampSheet.rgb) === sha256R7(secondStampSheet.rgb),
    stampManifest: JSON.stringify(stamps) === JSON.stringify(secondStamps),
    neighborhoodOrderIndependent: JSON.stringify(neighborhoodA) === JSON.stringify(neighborhoodB),
    differentSeedChangesScatter: JSON.stringify(neighborhoodA) !== JSON.stringify(differentSeed),
    representativeMosaic: sha256R7(first.rgb) === sha256R7(second.rgb),
    representativeEncodedPng:
      sha256R7(encodeR7SrgbPng(first)) === sha256R7(encodeR7SrgbPng(second))
  };
  return { checks, passed: Object.values(checks).every(Boolean) };
}
