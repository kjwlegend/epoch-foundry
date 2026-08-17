export interface TileBImageData {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8Array;
  readonly colorSpace: "sRGB";
  readonly sourceChannels: string;
  readonly sourceDepth: 8;
}

export interface TileBSynthesisSettings {
  readonly scales: number;
  readonly patchSize: number;
  readonly blendingSize: number;
  readonly precision: number;
}

export interface TileBBlendSettings {
  readonly edgeLockPixels: number;
  readonly fullSynthesisInsetPixels: number;
  readonly frequencyCompensation?: number;
}

export interface TileBGenerationRequest {
  readonly sourcePath: string;
  readonly outputPath: string;
  readonly seed: string | number;
  readonly synthesis?: Partial<TileBSynthesisSettings>;
  readonly blend?: Partial<TileBBlendSettings>;
  readonly keepPeriodizedIntermediatePath?: string;
}

export interface TileBEdgeMetric {
  readonly mismatchChannels: number;
  readonly maximumAbsoluteDelta: number;
}

export interface TileBGenerationMetrics {
  readonly globalMeanAbsoluteDelta: number;
  readonly centerMeanAbsoluteDelta: number;
  readonly centerChangedPixelRatio: number;
  readonly outputMeanRgb: readonly [number, number, number];
  readonly sourceMeanRgb: readonly [number, number, number];
  readonly matchingSourceEdges: {
    readonly north: TileBEdgeMetric;
    readonly east: TileBEdgeMetric;
    readonly south: TileBEdgeMetric;
    readonly west: TileBEdgeMetric;
  };
}

export interface TileBToolVersions {
  readonly gmic: string;
  readonly imageMagick: string;
}

export interface TileBGenerationResult {
  readonly schemaVersion: 1;
  readonly sourcePath: string;
  readonly outputPath: string;
  readonly sourceSha256: string;
  readonly outputSha256: string;
  readonly periodizedIntermediateSha256: string;
  readonly seedInput: string;
  readonly gmicSeed: number;
  readonly width: number;
  readonly height: number;
  readonly colorSpace: "sRGB";
  readonly bitDepth: 8;
  readonly outputChannels: "rgb";
  readonly alpha: "none-opaque";
  readonly synthesis: TileBSynthesisSettings;
  readonly blend: TileBBlendSettings;
  readonly commands: {
    readonly gmic: readonly string[];
    readonly decode: readonly string[];
    readonly environment: {
      readonly HOME: "<TEMP_TOOL_HOME>";
      readonly OMP_NUM_THREADS: "1";
      readonly GMIC_THREADS: "1";
      readonly LC_ALL: "C";
    };
  };
  readonly tools: TileBToolVersions;
  readonly metrics: TileBGenerationMetrics;
  readonly maskImplementation: "scalar-array-no-alpha";
  readonly runtimeApproved: false;
}
