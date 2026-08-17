import { PNG } from "pngjs";
import { encodeR7SrgbPng } from "./world-surface-r7-png";
import type { R7RgbImage } from "./world-surface-r7-corner-model";

const OFFSETS = [
  ["x56", 56, 0],
  ["y56", 0, 56],
  ["x112", 112, 0],
  ["y112", 0, 112],
  ["x224", 224, 0],
  ["y224", 0, 224]
] as const;

export interface NeutralR9CorrelationValue {
  readonly correlation: number;
  readonly sampleCount: number;
}

export interface NeutralR9WindowCorrelation {
  readonly id: string;
  readonly decodedPng: {
    readonly bitDepth: 8;
    readonly colorType: 2;
    readonly grayscaleConversion: "round(0.2126*R + 0.7152*G + 0.0722*B)";
  };
  readonly rawDecoded8BitGrayscale: {
    readonly sampleStepPixels: 1;
    readonly origin: readonly [0, 0];
    readonly values: Readonly<Record<string, NeutralR9CorrelationValue>>;
    readonly maximumAbsoluteCorrelation: number;
  };
  readonly transformedDiagnostic: {
    readonly name: "isotropic-neighbor-residual";
    readonly formula: "D(x,y)=4*G(x,y)-G(x-1,y)-G(x+1,y)-G(x,y-1)-G(x,y+1)";
    readonly purpose: "disclosed high-pass diagnostic only; never substitutes for the raw gate";
    readonly sampleStepPixels: 2;
    readonly origin: readonly [0, 0];
    readonly values: Readonly<Record<string, NeutralR9CorrelationValue>>;
    readonly maximumAbsoluteCorrelation: number;
  };
}

export function measureNeutralR9DecodedCorrelations(
  id: string,
  image: R7RgbImage
): NeutralR9WindowCorrelation {
  const decoded = PNG.sync.read(encodeR7SrgbPng(image), { checkCRC: true });
  if (decoded.width !== image.width || decoded.height !== image.height) {
    throw new Error(`Neutral R9 decoded composite dimensions changed for ${id}`);
  }
  const grayscale = new Uint8Array(decoded.width * decoded.height);
  for (let index = 0; index < grayscale.length; index += 1) {
    const offset = index * 4;
    grayscale[index] = Math.round(
      (decoded.data[offset] ?? 0) * 0.2126 +
      (decoded.data[offset + 1] ?? 0) * 0.7152 +
      (decoded.data[offset + 2] ?? 0) * 0.0722
    );
  }
  const residual = isotropicNeighborResidual(grayscale, decoded.width, decoded.height);
  const rawValues = correlationsAtDeclaredOffsets(grayscale, decoded.width, decoded.height, 1);
  const transformedValues = correlationsAtDeclaredOffsets(residual, decoded.width, decoded.height, 2);
  return {
    id,
    decodedPng: {
      bitDepth: 8,
      colorType: 2,
      grayscaleConversion: "round(0.2126*R + 0.7152*G + 0.0722*B)"
    },
    rawDecoded8BitGrayscale: {
      sampleStepPixels: 1,
      origin: [0, 0],
      values: rawValues,
      maximumAbsoluteCorrelation: maximumAbsolute(rawValues)
    },
    transformedDiagnostic: {
      name: "isotropic-neighbor-residual",
      formula: "D(x,y)=4*G(x,y)-G(x-1,y)-G(x+1,y)-G(x,y-1)-G(x,y+1)",
      purpose: "disclosed high-pass diagnostic only; never substitutes for the raw gate",
      sampleStepPixels: 2,
      origin: [0, 0],
      values: transformedValues,
      maximumAbsoluteCorrelation: maximumAbsolute(transformedValues)
    }
  };
}

export const NEUTRAL_R9_PEARSON_FORMULA = {
  name: "Pearson product-moment correlation",
  formula: "r=(n*sum(a*b)-sum(a)*sum(b))/sqrt((n*sum(a^2)-sum(a)^2)*(n*sum(b^2)-sum(b)^2))",
  offsetPairing: "a=field(x,y), b=field(x+dx,y+dy); only in-bounds pairs sampled",
  rawGate: "maximum absolute raw decoded 8-bit grayscale correlation across all six windows and six offsets must be strictly < 0.24"
} as const;

function correlationsAtDeclaredOffsets(
  values: ArrayLike<number>,
  width: number,
  height: number,
  step: number
): Record<string, NeutralR9CorrelationValue> {
  return Object.fromEntries(
    OFFSETS.map(([id, dx, dy]) => [id, pearson(values, width, height, dx, dy, step)])
  );
}

function pearson(
  values: ArrayLike<number>,
  width: number,
  height: number,
  dx: number,
  dy: number,
  step: number
): NeutralR9CorrelationValue {
  let count = 0;
  let sumA = 0;
  let sumB = 0;
  let sumAA = 0;
  let sumBB = 0;
  let sumAB = 0;
  for (let y = 0; y < height - dy; y += step) {
    for (let x = 0; x < width - dx; x += step) {
      const a = values[y * width + x] ?? 0;
      const b = values[(y + dy) * width + x + dx] ?? 0;
      count += 1;
      sumA += a;
      sumB += b;
      sumAA += a * a;
      sumBB += b * b;
      sumAB += a * b;
    }
  }
  const numerator = count * sumAB - sumA * sumB;
  const denominator = Math.sqrt(
    Math.max(0, count * sumAA - sumA * sumA) *
    Math.max(0, count * sumBB - sumB * sumB)
  );
  return {
    correlation: round6(numerator / (denominator || 1)),
    sampleCount: count
  };
}

function isotropicNeighborResidual(
  grayscale: Uint8Array,
  width: number,
  height: number
): Int16Array {
  const residual = new Int16Array(grayscale.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const center = grayscale[y * width + x] ?? 0;
      const left = grayscale[y * width + Math.max(0, x - 1)] ?? center;
      const right = grayscale[y * width + Math.min(width - 1, x + 1)] ?? center;
      const up = grayscale[Math.max(0, y - 1) * width + x] ?? center;
      const down = grayscale[Math.min(height - 1, y + 1) * width + x] ?? center;
      residual[y * width + x] = center * 4 - left - right - up - down;
    }
  }
  return residual;
}

function maximumAbsolute(values: Readonly<Record<string, NeutralR9CorrelationValue>>): number {
  return round6(Math.max(...Object.values(values).map((entry) => Math.abs(entry.correlation))));
}

function round6(value: number): number {
  return Number(value.toFixed(6));
}
