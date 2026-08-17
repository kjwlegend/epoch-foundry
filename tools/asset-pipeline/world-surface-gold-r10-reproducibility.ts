import {
  renderGoldR10BedMaster,
  renderGoldR10MicrotileMasterSheet
} from "./world-surface-gold-r10-authoring";
import { GOLD_R10 } from "./world-surface-gold-r10-config";
import type { GoldR10SourceAnalysis } from "./world-surface-gold-r10-source-inputs";
import { loadGoldR10SourceAnalysis } from "./world-surface-gold-r10-source-inputs";
import {
  downsampleNeutralR7FourToOne,
  splitNeutralR7LogicalFrames
} from "./world-surface-neutral-r7-images";
import { renderR7CompositeWindow, type R7Window } from "./world-surface-r7-mosaic";
import { encodeR7SrgbPng } from "./world-surface-r7-png";
import { sha256R7 } from "./world-surface-r7-output-files";

export async function measureGoldR10Reproducibility(
  analysis: GoldR10SourceAnalysis,
  firstBed: ReturnType<typeof renderGoldR10BedMaster>,
  firstSheet: ReturnType<typeof renderGoldR10MicrotileMasterSheet>,
  firstLogicalBed: ReturnType<typeof downsampleNeutralR7FourToOne>,
  firstFrames: ReturnType<typeof splitNeutralR7LogicalFrames>
) {
  const secondAnalysis = await loadGoldR10SourceAnalysis();
  const secondBed = renderGoldR10BedMaster(secondAnalysis);
  const secondSheet = renderGoldR10MicrotileMasterSheet(secondAnalysis);
  const secondLogicalBed = downsampleNeutralR7FourToOne(secondBed);
  const secondFrames = splitNeutralR7LogicalFrames(downsampleNeutralR7FourToOne(secondSheet));
  const window: R7Window = {
    seed: GOLD_R10.evidenceSeeds[0],
    originCellX: -19,
    originCellY: 100_000,
    widthCells: 8,
    heightCells: 8
  };
  const first = renderR7CompositeWindow(firstLogicalBed, firstFrames, window, GOLD_R10.microtileWeight);
  const second = renderR7CompositeWindow(secondLogicalBed, secondFrames, window, GOLD_R10.microtileWeight);
  const checks = {
    sourceDescriptor: sha256R7(Buffer.from(JSON.stringify(analysis))) ===
      sha256R7(Buffer.from(JSON.stringify(secondAnalysis))),
    bedMaster: sha256R7(firstBed.rgb) === sha256R7(secondBed.rgb),
    microtileMasterSheet: sha256R7(firstSheet.rgb) === sha256R7(secondSheet.rgb),
    representativeMosaic: sha256R7(first.rgb) === sha256R7(second.rgb),
    representativeEncodedPng: sha256R7(encodeR7SrgbPng(first)) === sha256R7(encodeR7SrgbPng(second))
  };
  return { checks, passed: Object.values(checks).every(Boolean) };
}

