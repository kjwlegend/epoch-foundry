import { WORLD_SURFACE_R7, type R7RgbImage } from "./world-surface-r7-corner-model";
import {
  r7ChromaDelta,
  r7Luminance,
  r7Mean,
  r7Percentile,
  r7Ratio,
  r7Round6
} from "./world-surface-r7-qa-statistics";

export function measureR7MosaicSeams(image: R7RgbImage) {
  const cell = WORLD_SURFACE_R7.logicalCellSize;
  const horizontalInterior: number[] = [];
  const horizontalSeams: number[] = [];
  const verticalInterior: number[] = [];
  const verticalSeams: number[] = [];
  const horizontalChromaInterior: number[] = [];
  const horizontalChromaSeams: number[] = [];
  const verticalChromaInterior: number[] = [];
  const verticalChromaSeams: number[] = [];
  for (let y = 0; y < image.height; y += 4) {
    for (let x = 4; x < image.width; x += 4) {
      const target = x % cell === 0 ? horizontalSeams : horizontalInterior;
      const chromaTarget = x % cell === 0
        ? horizontalChromaSeams
        : horizontalChromaInterior;
      target.push(Math.abs(r7Luminance(image, x, y) - r7Luminance(image, x - 1, y)));
      chromaTarget.push(r7ChromaDelta(image, x, y, x - 1, y));
    }
  }
  for (let y = 4; y < image.height; y += 4) {
    for (let x = 0; x < image.width; x += 4) {
      const target = y % cell === 0 ? verticalSeams : verticalInterior;
      const chromaTarget = y % cell === 0 ? verticalChromaSeams : verticalChromaInterior;
      target.push(Math.abs(r7Luminance(image, x, y) - r7Luminance(image, x, y - 1)));
      chromaTarget.push(r7ChromaDelta(image, x, y, x, y - 1));
    }
  }
  const horizontalLumaP95 = r7Percentile(horizontalInterior, 0.95);
  const verticalLumaP95 = r7Percentile(verticalInterior, 0.95);
  const horizontalChromaP95 = r7Percentile(horizontalChromaInterior, 0.95);
  const verticalChromaP95 = r7Percentile(verticalChromaInterior, 0.95);
  const result = {
    horizontal: {
      luminance: summarizeSeam(horizontalSeams, horizontalLumaP95),
      chroma: summarizeSeam(horizontalChromaSeams, horizontalChromaP95),
      maximumAbnormalRun: maximumBoundaryRun(image, "vertical", horizontalLumaP95)
    },
    vertical: {
      luminance: summarizeSeam(verticalSeams, verticalLumaP95),
      chroma: summarizeSeam(verticalChromaSeams, verticalChromaP95),
      maximumAbnormalRun: maximumBoundaryRun(image, "horizontal", verticalLumaP95)
    }
  };
  return {
    ...result,
    passed:
      result.horizontal.luminance.passed &&
      result.horizontal.chroma.passed &&
      result.vertical.luminance.passed &&
      result.vertical.chroma.passed &&
      result.horizontal.maximumAbnormalRun <= 2 &&
      result.vertical.maximumAbnormalRun <= 2
  };
}

export function measureR7CellLuminanceAutocorrelation(
  image: R7RgbImage,
  widthCells: number,
  heightCells: number
) {
  const cell = WORLD_SURFACE_R7.logicalCellSize;
  const means = new Float64Array(widthCells * heightCells);
  for (let cellY = 0; cellY < heightCells; cellY += 1) {
    for (let cellX = 0; cellX < widthCells; cellX += 1) {
      let total = 0;
      for (let y = 0; y < cell; y += 4) {
        for (let x = 0; x < cell; x += 4) {
          total += r7Luminance(image, cellX * cell + x, cellY * cell + y);
        }
      }
      means[cellY * widthCells + cellX] = total / 196;
    }
  }
  return {
    x56: r7Round6(correlation(means, widthCells, heightCells, 1, 0)),
    y56: r7Round6(correlation(means, widthCells, heightCells, 0, 1)),
    x112: r7Round6(correlation(means, widthCells, heightCells, 2, 0)),
    y112: r7Round6(correlation(means, widthCells, heightCells, 0, 2)),
    x224: r7Round6(correlation(means, widthCells, heightCells, 4, 0)),
    y224: r7Round6(correlation(means, widthCells, heightCells, 0, 4))
  };
}

export function measureR7ImageIdentity(image: R7RgbImage) {
  const luminances: number[] = [];
  let gradientTotal = 0;
  let gradientSamples = 0;
  for (let y = 0; y < image.height; y += 4) {
    for (let x = 0; x < image.width; x += 4) {
      const value = r7Luminance(image, x, y);
      luminances.push(value);
      if (x + 4 < image.width && y + 4 < image.height) {
        gradientTotal += Math.hypot(
          r7Luminance(image, x + 4, y) - value,
          r7Luminance(image, x, y + 4) - value
        );
        gradientSamples += 1;
      }
    }
  }
  return {
    luminance: {
      p05: r7Round6(r7Percentile(luminances, 0.05)),
      p50: r7Round6(r7Percentile(luminances, 0.5)),
      p95: r7Round6(r7Percentile(luminances, 0.95))
    },
    sampledGradientMean: r7Round6(gradientTotal / gradientSamples)
  };
}

function maximumBoundaryRun(
  image: R7RgbImage,
  orientation: "vertical" | "horizontal",
  threshold: number
): number {
  const cell = WORLD_SURFACE_R7.logicalCellSize;
  let maximum = 0;
  const fixedLimit = orientation === "vertical" ? image.width : image.height;
  const scanLimit = orientation === "vertical" ? image.height : image.width;
  for (let fixed = cell; fixed < fixedLimit; fixed += cell) {
    let run = 0;
    for (let scan = 0; scan < scanLimit; scan += 1) {
      const firstX = orientation === "vertical" ? fixed - 1 : scan;
      const firstY = orientation === "vertical" ? scan : fixed - 1;
      const secondX = orientation === "vertical" ? fixed : scan;
      const secondY = orientation === "vertical" ? scan : fixed;
      const abnormal = Math.abs(
        r7Luminance(image, firstX, firstY) -
          r7Luminance(image, secondX, secondY)
      ) > threshold;
      run = abnormal ? run + 1 : 0;
      maximum = Math.max(maximum, run);
    }
  }
  return maximum;
}

function summarizeSeam(values: number[], interiorP95: number) {
  const seamP95 = r7Percentile(values, 0.95);
  return {
    mean: r7Round6(r7Mean(values)),
    p95: r7Round6(seamP95),
    interiorP95: r7Round6(interiorP95),
    ratioToInteriorP95: r7Round6(r7Ratio(seamP95, interiorP95)),
    passed: seamP95 <= interiorP95
  };
}

function correlation(
  values: Float64Array,
  width: number,
  height: number,
  dx: number,
  dy: number
): number {
  const left: number[] = [];
  const right: number[] = [];
  for (let y = 0; y < height - dy; y += 1) {
    for (let x = 0; x < width - dx; x += 1) {
      left.push(values[y * width + x] ?? 0);
      right.push(values[(y + dy) * width + x + dx] ?? 0);
    }
  }
  const leftMean = r7Mean(left);
  const rightMean = r7Mean(right);
  let numerator = 0;
  let leftVariance = 0;
  let rightVariance = 0;
  for (let index = 0; index < left.length; index += 1) {
    const a = (left[index] ?? 0) - leftMean;
    const b = (right[index] ?? 0) - rightMean;
    numerator += a * b;
    leftVariance += a * a;
    rightVariance += b * b;
  }
  return numerator / Math.sqrt(leftVariance * rightVariance || 1);
}
