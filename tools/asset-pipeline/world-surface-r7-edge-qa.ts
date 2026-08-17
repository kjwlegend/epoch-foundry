import {
  WORLD_SURFACE_R7,
  cornersFromCaseId,
  horizontalCasesAreLegal,
  verticalCasesAreLegal,
  type R7RgbImage
} from "./world-surface-r7-corner-model";
import {
  r7Luminance,
  r7Mean,
  r7OffsetEnergy,
  r7Ratio,
  r7Round6,
  r7Variance,
  r7Within
} from "./world-surface-r7-qa-statistics";

const MINIMUM_FRAME_LUMINANCE_VARIANCE = Number.EPSILON;
const MINIMUM_CENTER_GRADIENT_ENERGY = Number.EPSILON;

export function measureR7EdgeCompatibility(
  masterFrames: readonly R7RgbImage[],
  logicalFrames: readonly R7RgbImage[]
) {
  return {
    master4x: measureFrameSetEdges(
      masterFrames,
      WORLD_SURFACE_R7.logicalCellSize * WORLD_SURFACE_R7.sourceScale
    ),
    logical1x: measureFrameSetEdges(logicalFrames, WORLD_SURFACE_R7.logicalCellSize)
  };
}

export function measureR7EdgeDistanceEnergy(frames: readonly R7RgbImage[]) {
  const invalidFrameIds = invalidFrames(frames, WORLD_SURFACE_R7.logicalCellSize);
  const outer = createEnergySamples();
  const center = createEnergySamples();
  const centerGradientByFrame: number[] = [];
  if (invalidFrameIds.length === 0) {
    for (const frame of frames) {
      const frameCenterGradients: number[] = [];
      for (let y = 0; y < frame.height; y += 1) {
        for (let x = 0; x < frame.width; x += 1) {
          const distance = Math.min(x, y, frame.width - 1 - x, frame.height - 1 - y);
          const target = distance <= 5 ? outer : distance >= 12 ? center : null;
          if (!target) continue;
          const centerValue = r7Luminance(frame, x, y);
          const right = r7Luminance(frame, neighbor(x, 1, frame.width), y);
          const down = r7Luminance(frame, x, neighbor(y, 1, frame.height));
          const gradient = (Math.abs(centerValue - right) + Math.abs(centerValue - down)) / 2;
          target.gradient.push(gradient);
          target.micro.push(r7OffsetEnergy(frame, x, y, 1));
          target.meso.push(r7OffsetEnergy(frame, x, y, 3));
          target.macro.push(r7OffsetEnergy(frame, x, y, 7));
          if (target === center) frameCenterGradients.push(gradient);
        }
      }
      centerGradientByFrame.push(r7Mean(frameCenterGradients));
    }
  }
  const ratios = {
    gradient: r7Ratio(r7Mean(outer.gradient), r7Mean(center.gradient)),
    micro: r7Ratio(r7Mean(outer.micro), r7Mean(center.micro)),
    meso: r7Ratio(r7Mean(outer.meso), r7Mean(center.meso)),
    macro: r7Ratio(r7Mean(outer.macro), r7Mean(center.macro))
  };
  const minimumCenterGradient = Math.min(...centerGradientByFrame);
  const centerEnergyPassed =
    centerGradientByFrame.length === WORLD_SURFACE_R7.caseCount &&
    minimumCenterGradient >= MINIMUM_CENTER_GRADIENT_ENERGY;
  return {
    frameValidation: {
      expectedSize: [WORLD_SURFACE_R7.logicalCellSize, WORLD_SURFACE_R7.logicalCellSize],
      expectedRgbBytes: WORLD_SURFACE_R7.logicalCellSize ** 2 * 3,
      invalidFrameIds,
      passed: invalidFrameIds.length === 0
    },
    outer: mapMeans(outer),
    center: mapMeans(center),
    centerEnergy: {
      minimumPerFrame: r7Round6(
        Number.isFinite(minimumCenterGradient) ? minimumCenterGradient : 0
      ),
      requiredMinimumExclusive: 0,
      passed: centerEnergyPassed
    },
    ratios: Object.fromEntries(
      Object.entries(ratios).map(([key, value]) => [key, r7Round6(value)])
    ),
    limits: {
      gradient: [0.78, 1.22],
      frequency: [0.7, 1.4]
    },
    passed:
      invalidFrameIds.length === 0 &&
      centerEnergyPassed &&
      r7Within(ratios.gradient, 0.78, 1.22) &&
      r7Within(ratios.micro, 0.7, 1.4) &&
      r7Within(ratios.meso, 0.7, 1.4) &&
      r7Within(ratios.macro, 0.7, 1.4)
  };
}

function measureFrameSetEdges(frames: readonly R7RgbImage[], expectedSize: number) {
  const invalidFrameIds = invalidFrames(frames, expectedSize);
  const variances = invalidFrameIds.length === 0
    ? frames.map(frameLuminanceVariance)
    : [];
  const minimumVariance = Math.min(...variances);
  const variancePassed =
    variances.length === WORLD_SURFACE_R7.caseCount &&
    minimumVariance >= MINIMUM_FRAME_LUMINANCE_VARIANCE;
  let horizontalLegalPairs = 0;
  let verticalLegalPairs = 0;
  let horizontalMismatchPixels = 0;
  let verticalMismatchPixels = 0;
  if (invalidFrameIds.length === 0) {
    for (let first = 0; first < WORLD_SURFACE_R7.caseCount; first += 1) {
      for (let second = 0; second < WORLD_SURFACE_R7.caseCount; second += 1) {
        if (horizontalCasesAreLegal(first, second)) {
          horizontalLegalPairs += 1;
          horizontalMismatchPixels += edgeMismatch(
            frames[first]!,
            "east",
            frames[second]!,
            "west"
          );
        }
        if (verticalCasesAreLegal(first, second)) {
          verticalLegalPairs += 1;
          verticalMismatchPixels += edgeMismatch(
            frames[first]!,
            "south",
            frames[second]!,
            "north"
          );
        }
      }
    }
  }
  const cornerResult = invalidFrameIds.length === 0
    ? measureCorners(frames)
    : { mismatchPixels: 0, bitSignatureCollisions: ["invalid-frame-set"] };
  return {
    frameValidation: {
      expectedSize: [expectedSize, expectedSize],
      expectedRgbBytes: expectedSize * expectedSize * 3,
      invalidFrameIds,
      minimumLuminanceVariance: r7Round6(
        Number.isFinite(minimumVariance) ? minimumVariance : 0
      ),
      requiredMinimumExclusive: 0,
      variancePassed,
      passed: invalidFrameIds.length === 0 && variancePassed
    },
    horizontalLegalPairs,
    verticalLegalPairs,
    horizontalMismatchPixels,
    verticalMismatchPixels,
    cornerMismatchPixels: cornerResult.mismatchPixels,
    cornerBitSignatureCollisions: cornerResult.bitSignatureCollisions,
    passed:
      invalidFrameIds.length === 0 &&
      variancePassed &&
      horizontalLegalPairs === 64 &&
      verticalLegalPairs === 64 &&
      horizontalMismatchPixels === 0 &&
      verticalMismatchPixels === 0 &&
      cornerResult.mismatchPixels === 0 &&
      cornerResult.bitSignatureCollisions.length === 0
  };
}

function invalidFrames(frames: readonly R7RgbImage[], expectedSize: number): number[] {
  if (frames.length !== WORLD_SURFACE_R7.caseCount) {
    return Array.from({ length: WORLD_SURFACE_R7.caseCount }, (_, index) => index);
  }
  return frames.flatMap((frame, index) =>
    frame.width !== expectedSize ||
    frame.height !== expectedSize ||
    frame.rgb.length !== expectedSize * expectedSize * 3
      ? [index]
      : []
  );
}

function frameLuminanceVariance(frame: R7RgbImage): number {
  const values: number[] = [];
  for (let y = 0; y < frame.height; y += 1) {
    for (let x = 0; x < frame.width; x += 1) values.push(r7Luminance(frame, x, y));
  }
  return r7Variance(values);
}

function measureCorners(frames: readonly R7RgbImage[]): {
  readonly mismatchPixels: number;
  readonly bitSignatureCollisions: string[];
} {
  let mismatchPixels = 0;
  const bitSignatureCollisions: string[] = [];
  for (const corner of ["nw", "ne", "se", "sw"] as const) {
    const signatures = new Map<number, Uint8Array>();
    for (const bit of [0, 1]) {
      const matching = frames
        .map((frame, caseId) => ({ frame, bit: cornersFromCaseId(caseId)[corner] }))
        .filter((entry) => entry.bit === bit)
        .map((entry) => cornerBytes(entry.frame, corner));
      const first = matching[0]!;
      signatures.set(bit, first);
      for (const sample of matching.slice(1)) {
        if (!Buffer.from(first).equals(Buffer.from(sample))) mismatchPixels += 1;
      }
    }
    if (Buffer.from(signatures.get(0)!).equals(Buffer.from(signatures.get(1)!))) {
      bitSignatureCollisions.push(corner);
    }
  }
  return { mismatchPixels, bitSignatureCollisions };
}

function edgeMismatch(
  first: R7RgbImage,
  firstSide: "east" | "south",
  second: R7RgbImage,
  secondSide: "west" | "north"
): number {
  const length = firstSide === "east" ? first.height : first.width;
  let mismatch = 0;
  for (let index = 0; index < length; index += 1) {
    const firstX = firstSide === "east" ? first.width - 1 : index;
    const firstY = firstSide === "south" ? first.height - 1 : index;
    const secondX = secondSide === "west" ? 0 : index;
    const secondY = secondSide === "north" ? 0 : index;
    const firstOffset = (firstY * first.width + firstX) * 3;
    const secondOffset = (secondY * second.width + secondX) * 3;
    if (
      first.rgb[firstOffset] !== second.rgb[secondOffset] ||
      first.rgb[firstOffset + 1] !== second.rgb[secondOffset + 1] ||
      first.rgb[firstOffset + 2] !== second.rgb[secondOffset + 2]
    ) mismatch += 1;
  }
  return mismatch;
}

function cornerBytes(
  image: R7RgbImage,
  corner: "nw" | "ne" | "se" | "sw"
): Uint8Array {
  const x = corner === "ne" || corner === "se" ? image.width - 1 : 0;
  const y = corner === "sw" || corner === "se" ? image.height - 1 : 0;
  const offset = (y * image.width + x) * 3;
  return image.rgb.slice(offset, offset + 3);
}

function createEnergySamples() {
  return { gradient: [] as number[], micro: [] as number[], meso: [] as number[], macro: [] as number[] };
}

function mapMeans(input: Record<string, number[]>): Record<string, number> {
  return Object.fromEntries(
    Object.entries(input).map(([key, values]) => [key, r7Round6(r7Mean(values))])
  );
}

function neighbor(value: number, offset: number, limit: number): number {
  return value + offset < limit ? value + offset : Math.max(0, value - offset);
}
