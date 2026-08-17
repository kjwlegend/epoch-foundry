import {
  renderNeutralR9BedMaster,
  renderNeutralR9MicrotileMasterSheet
} from "./world-surface-neutral-r9-authoring";
import { NEUTRAL_R9 } from "./world-surface-neutral-r9-config";
import {
  downsampleNeutralR7FourToOne,
  splitNeutralR7LogicalFrames
} from "./world-surface-neutral-r7-images";
import { renderR7CompositeWindow, type R7Window } from "./world-surface-r7-mosaic";
import { encodeR7SrgbPng } from "./world-surface-r7-png";
import { sha256R7 } from "./world-surface-r7-output-files";
import type { NeutralR9SourceAnalysis } from "./world-surface-neutral-r9-source-inputs";
import { loadNeutralR9SourceAnalysis } from "./world-surface-neutral-r9-source-inputs";

export async function measureNeutralR9Reproducibility(
  analysis: NeutralR9SourceAnalysis,
  firstBed: ReturnType<typeof renderNeutralR9BedMaster>,
  firstSheet: ReturnType<typeof renderNeutralR9MicrotileMasterSheet>,
  firstLogicalBed: ReturnType<typeof downsampleNeutralR7FourToOne>,
  firstFrames: ReturnType<typeof splitNeutralR7LogicalFrames>
) {
  const secondAnalysis = await loadNeutralR9SourceAnalysis();
  const secondBed = renderNeutralR9BedMaster(secondAnalysis);
  const secondSheet = renderNeutralR9MicrotileMasterSheet(secondAnalysis);
  const secondLogicalBed = downsampleNeutralR7FourToOne(secondBed);
  const secondFrames = splitNeutralR7LogicalFrames(downsampleNeutralR7FourToOne(secondSheet));
  const window: R7Window = {
    seed: NEUTRAL_R9.evidenceSeeds[0],
    originCellX: -19,
    originCellY: 100_000,
    widthCells: 8,
    heightCells: 8
  };
  const first = renderR7CompositeWindow(firstLogicalBed, firstFrames, window, NEUTRAL_R9.microtileWeight);
  const second = renderR7CompositeWindow(secondLogicalBed, secondFrames, window, NEUTRAL_R9.microtileWeight);
  const checks = {
    sourceDescriptor:
      sha256R7(Buffer.from(JSON.stringify(analysis))) ===
      sha256R7(Buffer.from(JSON.stringify(secondAnalysis))),
    bedMaster: sha256R7(firstBed.rgb) === sha256R7(secondBed.rgb),
    microtileMasterSheet: sha256R7(firstSheet.rgb) === sha256R7(secondSheet.rgb),
    representativeMosaic: sha256R7(first.rgb) === sha256R7(second.rgb),
    representativeEncodedPng: sha256R7(encodeR7SrgbPng(first)) === sha256R7(encodeR7SrgbPng(second))
  };
  return { checks, passed: Object.values(checks).every(Boolean) };
}
