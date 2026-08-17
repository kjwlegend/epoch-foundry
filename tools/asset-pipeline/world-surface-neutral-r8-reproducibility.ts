import {
  renderNeutralR8BedMaster,
  renderNeutralR8MicrotileMasterSheet
} from "./world-surface-neutral-r8-authoring";
import { NEUTRAL_R8 } from "./world-surface-neutral-r8-config";
import {
  downsampleNeutralR7FourToOne,
  splitNeutralR7LogicalFrames
} from "./world-surface-neutral-r7-images";
import { renderR7CompositeWindow, type R7Window } from "./world-surface-r7-mosaic";
import { encodeR7SrgbPng } from "./world-surface-r7-png";
import { sha256R7 } from "./world-surface-r7-source-writer";

export function measureNeutralR8Reproducibility(
  firstBed: ReturnType<typeof renderNeutralR8BedMaster>,
  firstSheet: ReturnType<typeof renderNeutralR8MicrotileMasterSheet>,
  firstLogicalBed: ReturnType<typeof downsampleNeutralR7FourToOne>,
  firstFrames: ReturnType<typeof splitNeutralR7LogicalFrames>
) {
  const secondBed = renderNeutralR8BedMaster();
  const secondSheet = renderNeutralR8MicrotileMasterSheet();
  const secondLogicalBed = downsampleNeutralR7FourToOne(secondBed);
  const secondFrames = splitNeutralR7LogicalFrames(
    downsampleNeutralR7FourToOne(secondSheet)
  );
  const window: R7Window = {
    seed: NEUTRAL_R8.evidenceSeeds[0],
    originCellX: -19,
    originCellY: 100_000,
    widthCells: 8,
    heightCells: 8
  };
  const first = renderR7CompositeWindow(
    firstLogicalBed,
    firstFrames,
    window,
    NEUTRAL_R8.microtileWeight
  );
  const second = renderR7CompositeWindow(
    secondLogicalBed,
    secondFrames,
    window,
    NEUTRAL_R8.microtileWeight
  );
  const checks = {
    bedMaster: sha256R7(firstBed.rgb) === sha256R7(secondBed.rgb),
    microtileMasterSheet: sha256R7(firstSheet.rgb) === sha256R7(secondSheet.rgb),
    representativeMosaic: sha256R7(first.rgb) === sha256R7(second.rgb),
    representativeEncodedPng:
      sha256R7(encodeR7SrgbPng(first)) === sha256R7(encodeR7SrgbPng(second))
  };
  return { checks, passed: Object.values(checks).every(Boolean) };
}
