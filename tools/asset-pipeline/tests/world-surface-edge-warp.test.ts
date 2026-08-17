import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { readEdgeWarpParameters } from "../world-surface-edge-warp-config";
import {
  edgeWarpPixelHash,
  renderEdgeWarpFrame,
  sampleEdgeWarpDerivative
} from "../world-surface-edge-warp-model";
import {
  buildDerivativeSeamMetrics,
  buildEdgeWarpRasterMetrics,
  buildEdgeWarpSpectrumMetrics
} from "../world-surface-edge-warp-metrics";
import type {
  EdgeWarpFrame,
  EdgeWarpParameters
} from "../world-surface-edge-warp-types";
import { encodeLinearGrayscalePng } from "../world-surface-transition-mask-png";

const PARAMETER_PATH = path.resolve(
  "assets/source/sprites/world/world-surface-v1/masks/edge-warp/parameters.json"
);
const EXPECTED_MASTER_PIXEL_SHA256 =
  "bca333980f33c39a80de1a7ad17ea858f2ed9c5247cf8298b713e298d39f1e0e";

describe("world-surface edge-warp fields", () => {
  let parameters: EdgeWarpParameters;

  beforeAll(async () => {
    parameters = await readEdgeWarpParameters(PARAMETER_PATH);
  });

  it("renders the same master bytes and locked hash for the same parameters", () => {
    const first = renderMasters(parameters);
    const second = renderMasters(parameters);
    expect(edgeWarpPixelHash(first)).toBe(EXPECTED_MASTER_PIXEL_SHA256);
    expect(edgeWarpPixelHash(second)).toBe(EXPECTED_MASTER_PIXEL_SHA256);
    expect(first.map(({ pixels }) => pixels)).toEqual(
      second.map(({ pixels }) => pixels)
    );
  });

  it("keeps field A and B materially different rather than mirrored clones", () => {
    const [fieldA, fieldB] = parameters.fields.map((field) =>
      renderEdgeWarpFrame(field, 224)
    );
    expect(requiredFrame(fieldA).pixels).not.toEqual(requiredFrame(fieldB).pixels);
    expect(Math.abs(correlation(requiredFrame(fieldA), requiredFrame(fieldB))))
      .toBeLessThan(0.15);
    const bins = parameters.fields.map((field) =>
      buildEdgeWarpSpectrumMetrics(field).occupiedFrequencyBins.join("|")
    );
    expect(new Set(bins).size).toBe(2);
  });

  it("has byte-exact opposite edges and continuous analytic first derivatives", () => {
    for (const definition of parameters.fields) {
      for (const size of [224, 448, 896]) {
        const metrics = buildEdgeWarpRasterMetrics(
          renderEdgeWarpFrame(definition, size)
        );
        expect(metrics.oppositeEdgeMismatchPixels).toBe(0);
        expect(metrics.oppositeEdgeMaximumDelta).toBe(0);
        expect(metrics.firstTrendMaximumDelta).toBeLessThanOrEqual(2);
      }
      expect(
        buildDerivativeSeamMetrics(definition).maximumAnalyticDerivativeDelta
      ).toBeLessThan(1e-12);
      for (const t of [0, 0.17, 0.5, 0.83, 1]) {
        expect(sampleEdgeWarpDerivative(definition, 0, t, "u")).toBeCloseTo(
          sampleEdgeWarpDerivative(definition, 1, t, "u"),
          12
        );
        expect(sampleEdgeWarpDerivative(definition, t, 0, "v")).toBeCloseTo(
          sampleEdgeWarpDerivative(definition, t, 1, "v"),
          12
        );
      }
    }
  });

  it("avoids axis-only spectrum energy and strongly directional gradients", () => {
    for (const definition of parameters.fields) {
      const spectrum = buildEdgeWarpSpectrumMetrics(definition);
      const raster = buildEdgeWarpRasterMetrics(renderEdgeWarpFrame(definition, 224));
      expect(spectrum.axisAlignedPowerFraction).toBe(0);
      expect(spectrum.highestFrequencyMagnitude).toBeLessThan(6);
      expect(raster.gradientEnergyRatio).toBeGreaterThan(0.75);
      expect(raster.gradientEnergyRatio).toBeLessThan(1.25);
      expect(raster.standardDeviation).toBeGreaterThan(45);
      expect(raster.standardDeviation).toBeLessThan(70);
    }
  });

  it("encodes 896-square 8-bit one-channel linear PNGs without alpha", () => {
    for (const frame of renderMasters(parameters)) {
      const png = encodeLinearGrayscalePng(frame.size, frame.size, frame.pixels);
      expect(png.readUInt32BE(16)).toBe(896);
      expect(png.readUInt32BE(20)).toBe(896);
      expect(png[24]).toBe(8);
      expect(png[25]).toBe(0);
      const chunks = png.toString("latin1");
      expect(chunks).not.toContain("tRNS");
      expect(chunks).not.toContain("sRGB");
      expect(chunks).not.toContain("gAMA");
    }
  });
});

function renderMasters(parameters: EdgeWarpParameters): EdgeWarpFrame[] {
  return parameters.fields.map((field) => renderEdgeWarpFrame(field, 896));
}

function correlation(first: EdgeWarpFrame, second: EdgeWarpFrame): number {
  let firstMean = 0;
  let secondMean = 0;
  for (let index = 0; index < first.pixels.length; index += 1) {
    firstMean += first.pixels[index] ?? 0;
    secondMean += second.pixels[index] ?? 0;
  }
  firstMean /= first.pixels.length;
  secondMean /= second.pixels.length;
  let covariance = 0;
  let firstVariance = 0;
  let secondVariance = 0;
  for (let index = 0; index < first.pixels.length; index += 1) {
    const a = (first.pixels[index] ?? 0) - firstMean;
    const b = (second.pixels[index] ?? 0) - secondMean;
    covariance += a * b;
    firstVariance += a * a;
    secondVariance += b * b;
  }
  return covariance / Math.sqrt(firstVariance * secondVariance);
}

function requiredFrame(frame: EdgeWarpFrame | undefined): EdgeWarpFrame {
  if (!frame) throw new Error("Missing edge-warp test frame");
  return frame;
}
