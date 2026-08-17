export interface EdgeWarpMode {
  readonly kx: number;
  readonly ky: number;
  readonly amplitude: number;
  readonly phaseRadians: number;
}

export interface EdgeWarpFieldDefinition {
  readonly id: "field-a" | "field-b";
  readonly assetId: string;
  readonly label: string;
  readonly gain: number;
  readonly outputHalfRange: number;
  readonly modes: readonly EdgeWarpMode[];
}

export interface EdgeWarpParameters {
  readonly schemaVersion: 1;
  readonly assetSetId: string;
  readonly logicalPeriod: number;
  readonly sourceScale: number;
  readonly colorModel: "linear-grayscale";
  readonly alpha: false;
  readonly formula: string;
  readonly fields: readonly EdgeWarpFieldDefinition[];
}

export interface EdgeWarpFrame {
  readonly definition: EdgeWarpFieldDefinition;
  readonly size: number;
  readonly pixels: Uint8Array;
}

export interface EdgeWarpRasterMetrics {
  readonly assetId: string;
  readonly size: number;
  readonly mean: number;
  readonly standardDeviation: number;
  readonly minimum: number;
  readonly maximum: number;
  readonly oppositeEdgeMismatchPixels: number;
  readonly oppositeEdgeMaximumDelta: number;
  readonly firstTrendMeanDelta: number;
  readonly firstTrendMaximumDelta: number;
  readonly horizontalGradientEnergy: number;
  readonly verticalGradientEnergy: number;
  readonly gradientEnergyRatio: number;
  readonly halfPeriodAutocorrelation: number;
  readonly quarterPeriodAutocorrelation: number;
}

export interface EdgeWarpSpectrumMetrics {
  readonly assetId: string;
  readonly totalModePower: number;
  readonly axisAlignedPowerFraction: number;
  readonly highestFrequencyMagnitude: number;
  readonly occupiedFrequencyBins: readonly string[];
}
