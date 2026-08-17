import type { R7RgbImage } from "./world-surface-r7-corner-model";
import { r7Luminance, r7Mean, r7Ratio, r7Round6 } from "./world-surface-r7-qa-statistics";

export function measureNeutralR9IdentityStructure(frames: readonly R7RgbImage[]) {
  const interior: number[] = [];
  const compatibilityBand: number[] = [];
  const horizontal: number[] = [];
  const vertical: number[] = [];
  for (const frame of frames) {
    for (let y = 0; y < frame.height - 1; y += 1) {
      for (let x = 0; x < frame.width - 1; x += 1) {
        const value = r7Luminance(frame, x, y);
        const dx = Math.abs(r7Luminance(frame, x + 1, y) - value);
        const dy = Math.abs(r7Luminance(frame, x, y + 1) - value);
        const distance = Math.min(x, y, frame.width - 1 - x, frame.height - 1 - y);
        (distance >= 6 ? interior : compatibilityBand).push((dx + dy) / 2);
        if (distance >= 6) {
          horizontal.push(dx);
          vertical.push(dy);
        }
      }
    }
  }
  const interiorMean = r7Mean(interior);
  const boundaryMean = r7Mean(compatibilityBand);
  const interiorTotal = interior.reduce((sum, value) => sum + value, 0);
  const boundaryTotal = compatibilityBand.reduce((sum, value) => sum + value, 0);
  const horizontalMean = r7Mean(horizontal);
  const verticalMean = r7Mean(vertical);
  return {
    role: "informational structure evidence; independent grayscale identity remains visual",
    interiorDistanceMinimumLogicalPixels: 6,
    interiorGradientMean: r7Round6(interiorMean),
    compatibilityBandGradientMean: r7Round6(boundaryMean),
    interiorToCompatibilityBandDensity: r7Round6(r7Ratio(interiorMean, boundaryMean)),
    interiorShareOfMeasuredGradientEnergy: r7Round6(
      interiorTotal / (interiorTotal + boundaryTotal || 1)
    ),
    interiorAxisEnergy: {
      horizontal: r7Round6(horizontalMean),
      vertical: r7Round6(verticalMean),
      ratio: r7Round6(r7Ratio(horizontalMean, verticalMean))
    }
  };
}
