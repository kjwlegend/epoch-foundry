export interface NeutralB4FourierBandDefinition {
  readonly seed: number;
  readonly modeCount: number;
  readonly minimumFrequency: number;
  readonly maximumFrequency: number;
}

export interface NeutralB4AuthoringRequest {
  readonly width: number;
  readonly height: number;
  readonly logicalSize: number;
  readonly meanRgb: readonly [number, number, number];
  readonly bands: Readonly<
    Record<"meso" | "grain" | "warmChroma" | "mossChroma", NeutralB4FourierBandDefinition>
  >;
  readonly luminanceWeights: {
    readonly meso: number;
    readonly grain: number;
    readonly sourceMicro: number;
  };
  readonly chromaWeights: {
    readonly warmRed: number;
    readonly warmGreen: number;
    readonly warmBlue: number;
    readonly mossRed: number;
    readonly mossGreen: number;
    readonly mossBlue: number;
  };
}

interface FourierMode {
  readonly x: number;
  readonly y: number;
  readonly phase: number;
  readonly amplitude: number;
}

export function authorNeutralB4(request: NeutralB4AuthoringRequest): Uint8Array {
  validateRequest(request);
  const meso = buildFourierBand(request.logicalSize, request.bands.meso);
  const grain = buildFourierBand(request.logicalSize, request.bands.grain);
  const warm = buildFourierBand(request.logicalSize, request.bands.warmChroma);
  const moss = buildFourierBand(request.logicalSize, request.bands.mossChroma);
  const output = new Uint8Array(request.width * request.height * 3);
  const scale = request.width / request.logicalSize;

  for (let y = 0; y < request.height; y += 1) {
    for (let x = 0; x < request.width; x += 1) {
      const logicalX = x / scale;
      const logicalY = y / scale;
      const mesoValue = periodicBilinear(
        meso,
        request.logicalSize,
        logicalX,
        logicalY
      );
      const grainValue = periodicBilinear(
        grain,
        request.logicalSize,
        logicalX,
        logicalY
      );
      const warmValue = periodicBilinear(
        warm,
        request.logicalSize,
        logicalX,
        logicalY
      );
      const mossValue = periodicBilinear(
        moss,
        request.logicalSize,
        logicalX,
        logicalY
      );
      const luminanceDelta =
        mesoValue * request.luminanceWeights.meso +
        grainValue * request.luminanceWeights.grain +
        sourceMicroValue(x, y, request.luminanceWeights.sourceMicro);
      const offset = (y * request.width + x) * 3;
      output[offset] = clampByte(
        request.meanRgb[0] +
          luminanceDelta +
          warmValue * request.chromaWeights.warmRed +
          mossValue * request.chromaWeights.mossRed
      );
      output[offset + 1] = clampByte(
        request.meanRgb[1] +
          luminanceDelta +
          warmValue * request.chromaWeights.warmGreen +
          mossValue * request.chromaWeights.mossGreen
      );
      output[offset + 2] = clampByte(
        request.meanRgb[2] +
          luminanceDelta +
          warmValue * request.chromaWeights.warmBlue +
          mossValue * request.chromaWeights.mossBlue
      );
    }
  }
  return output;
}

function buildFourierBand(
  size: number,
  definition: NeutralB4FourierBandDefinition
): Float64Array {
  const modes = buildModes(definition);
  const output = new Float64Array(size * size);
  for (const mode of modes) {
    const xCos = new Float64Array(size);
    const xSin = new Float64Array(size);
    const yCos = new Float64Array(size);
    const ySin = new Float64Array(size);
    for (let x = 0; x < size; x += 1) {
      const angle = (Math.PI * 2 * mode.x * x) / size + mode.phase;
      xCos[x] = Math.cos(angle);
      xSin[x] = Math.sin(angle);
    }
    for (let y = 0; y < size; y += 1) {
      const angle = (Math.PI * 2 * mode.y * y) / size;
      yCos[y] = Math.cos(angle);
      ySin[y] = Math.sin(angle);
    }
    for (let y = 0; y < size; y += 1) {
      const cosineY = yCos[y] ?? 0;
      const sineY = ySin[y] ?? 0;
      for (let x = 0; x < size; x += 1) {
        const offset = y * size + x;
        output[offset] =
          (output[offset] ?? 0) +
          mode.amplitude *
          ((xCos[x] ?? 0) * cosineY - (xSin[x] ?? 0) * sineY);
      }
    }
  }
  normalizeInPlace(output);
  return output;
}

function buildModes(definition: NeutralB4FourierBandDefinition): FourierMode[] {
  const random = mulberry32(definition.seed);
  const modes: FourierMode[] = [];
  const used = new Set<string>();
  while (modes.length < definition.modeCount) {
    const x = Math.floor(random() * (definition.maximumFrequency * 2 + 1)) - definition.maximumFrequency;
    const y = Math.floor(random() * (definition.maximumFrequency * 2 + 1)) - definition.maximumFrequency;
    const magnitude = Math.hypot(x, y);
    if (
      magnitude < definition.minimumFrequency ||
      magnitude > definition.maximumFrequency ||
      (x === 0 && y === 0)
    ) {
      continue;
    }
    const canonical = x < 0 || (x === 0 && y < 0) ? `${-x},${-y}` : `${x},${y}`;
    if (used.has(canonical)) continue;
    used.add(canonical);
    modes.push({
      x,
      y,
      phase: random() * Math.PI * 2,
      amplitude: Math.sqrt(definition.minimumFrequency / magnitude)
    });
  }
  return modes;
}

function periodicBilinear(
  field: Float64Array,
  size: number,
  x: number,
  y: number
): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = modulo(x0 + 1, size);
  const y1 = modulo(y0 + 1, size);
  const tx = x - x0;
  const ty = y - y0;
  const top = (field[modulo(y0, size) * size + modulo(x0, size)] ?? 0) * (1 - tx) +
    (field[modulo(y0, size) * size + x1] ?? 0) * tx;
  const bottom = (field[y1 * size + modulo(x0, size)] ?? 0) * (1 - tx) +
    (field[y1 * size + x1] ?? 0) * tx;
  return top * (1 - ty) + bottom * ty;
}

function sourceMicroValue(x: number, y: number, amplitude: number): number {
  const blockX = Math.floor(x / 4);
  const blockY = Math.floor(y / 4);
  const values = new Float64Array(16);
  let mean = 0;
  for (let index = 0; index < values.length; index += 1) {
    const value = hashUnit(blockX, blockY, index) - 0.5;
    values[index] = value;
    mean += value;
  }
  mean /= values.length;
  return ((values[(y % 4) * 4 + (x % 4)] ?? 0) - mean) * amplitude * 2;
}

function hashUnit(x: number, y: number, index: number): number {
  let value = (x * 0x1f123bb5) ^ (y * 0x5f356495) ^ (index * 0x6c8e9cf5) ^ 0x4b31a2d7;
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
  return ((value ^ (value >>> 16)) >>> 0) / 0x100000000;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 0x100000000;
  };
}

function normalizeInPlace(values: Float64Array): void {
  const mean = values.reduce((total, value) => total + value, 0) / values.length;
  let squared = 0;
  for (const value of values) squared += (value - mean) ** 2;
  const standardDeviation = Math.sqrt(squared / values.length);
  if (!(standardDeviation > 0)) throw new Error("Neutral B4 Fourier band is constant");
  for (let index = 0; index < values.length; index += 1) {
    values[index] = ((values[index] ?? mean) - mean) / standardDeviation;
  }
}

function validateRequest(request: NeutralB4AuthoringRequest): void {
  if (
    request.width !== 896 ||
    request.height !== 896 ||
    request.logicalSize !== 224 ||
    request.width / request.logicalSize !== 4
  ) {
    throw new Error("Neutral B4 authoring requires the accepted 896/224 scale contract");
  }
  for (const [id, band] of Object.entries(request.bands)) {
    if (
      !Number.isInteger(band.minimumFrequency) ||
      !Number.isInteger(band.maximumFrequency) ||
      band.minimumFrequency < 18 ||
      band.maximumFrequency > 96 ||
      band.maximumFrequency <= band.minimumFrequency ||
      !Number.isInteger(band.modeCount) ||
      band.modeCount < 64
    ) {
      throw new Error(`Neutral B4 ${id} violates the stationary annular spectrum`);
    }
  }
}

function modulo(value: number, period: number): number {
  return ((value % period) + period) % period;
}

function clampByte(value: number): number {
  return Math.round(Math.max(0, Math.min(255, value)));
}
