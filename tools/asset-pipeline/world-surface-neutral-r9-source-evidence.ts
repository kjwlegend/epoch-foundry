import { clampByte, type R7RgbImage } from "./world-surface-r7-corner-model";
import type { NeutralR9SourceAnalysis } from "./world-surface-neutral-r9-source-inputs";

export function renderNeutralR9SourceSignature(
  analysis: NeutralR9SourceAnalysis
): R7RgbImage {
  const panelWidth = 240;
  const height = 240;
  const width = panelWidth * analysis.descriptors.length;
  const rgb = new Uint8Array(width * height * 3).fill(24);
  for (let panel = 0; panel < analysis.descriptors.length; panel += 1) {
    const descriptor = analysis.descriptors[panel]!;
    const originX = panel * panelWidth;
    fill(rgb, width, originX + 8, 8, panelWidth - 16, height - 16, [55, 50, 43]);
    const energies = [
      descriptor.deLitFrequencyEnergy.coarse12To28px,
      descriptor.deLitFrequencyEnergy.meso4To12px,
      descriptor.deLitFrequencyEnergy.high1px,
      descriptor.morphology.localGradientP75,
      descriptor.morphology.deLitAbsoluteP75
    ];
    for (let index = 0; index < energies.length; index += 1) {
      const barHeight = Math.min(180, Math.round((energies[index] ?? 0) * 9));
      const colors = [
        [117, 93, 66],
        [145, 114, 76],
        [164, 136, 96],
        [104, 121, 103],
        [128, 111, 91]
      ] as const;
      fill(
        rgb,
        width,
        originX + 22 + index * 40,
        height - 24 - barHeight,
        24,
        barHeight,
        colors[index] ?? [128, 128, 128]
      );
    }
    const slope = Math.hypot(
      descriptor.fittedLightingPlane.slopeX,
      descriptor.fittedLightingPlane.slopeY
    );
    const marker = clampByte(slope * 3);
    fill(rgb, width, originX + 8, 8, panelWidth - 16, 4, [marker, 65, 58]);
  }
  return { width, height, rgb };
}

function fill(
  rgb: Uint8Array,
  width: number,
  x: number,
  y: number,
  rectWidth: number,
  rectHeight: number,
  color: readonly [number, number, number]
): void {
  for (let py = y; py < y + rectHeight; py += 1) {
    for (let px = x; px < x + rectWidth; px += 1) {
      const offset = (py * width + px) * 3;
      rgb[offset] = color[0];
      rgb[offset + 1] = color[1];
      rgb[offset + 2] = color[2];
    }
  }
}
