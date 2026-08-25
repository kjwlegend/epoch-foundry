import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  V5_PALISADE_FENCE_RUNTIME_MANIFEST_SHA256,
  verifyV5PalisadeFenceSvgHash
} from "../src/presentation/renderer/v5-palisade-fence-runtime-manifest";

const MANIFEST_PATH =
  "assets/manifests/v5-fireseed-palisade-fence-svg-v1.json";

describe("V5 palisade fence SVG runtime manifest", () => {
  it("publishes all 16 exact four-neighbour masks without raster fallback", () => {
    const manifestBytes = readFileSync(MANIFEST_PATH);
    expect(createHash("sha256").update(manifestBytes).digest("hex")).toBe(
      V5_PALISADE_FENCE_RUNTIME_MANIFEST_SHA256
    );
    const manifest = JSON.parse(manifestBytes.toString("utf8")) as {
      readonly status: string;
      readonly runtimeIntegration: boolean;
      readonly visualSource: string;
      readonly rasterAtlasFallback: boolean;
      readonly designContract: {
        readonly boundaryOverlapPixels: number;
        readonly renderSize: readonly [number, number];
        readonly centerJointCoversAllTurns: boolean;
      };
      readonly stableAssets: readonly {
        readonly edgeMask: string;
        readonly connectionMask: number;
        readonly file: string;
        readonly sha256: string;
        readonly renderSize: readonly [number, number];
      }[];
    };
    expect(manifest).toMatchObject({
      status: "runtime-approved",
      runtimeIntegration: true,
      visualSource: "original-clean-room-svg",
      rasterAtlasFallback: false,
      designContract: {
        boundaryOverlapPixels: 2,
        renderSize: [60, 60],
        centerJointCoversAllTurns: true
      }
    });
    expect(manifest.stableAssets).toHaveLength(16);
    expect(
      [...manifest.stableAssets]
        .map(({ connectionMask }) => connectionMask)
        .sort((a, b) => a - b)
    ).toEqual(Array.from({ length: 16 }, (_, index) => index));

    for (const asset of manifest.stableAssets) {
      expect(asset.renderSize).toEqual([60, 60]);
      const svg = readFileSync(asset.file, "utf8");
      expect(createHash("sha256").update(svg).digest("hex")).toBe(asset.sha256);
      expect(svg).toContain('viewBox="0 0 56 56"');
      expect(svg).not.toMatch(/<image\b|<script\b|data:image\//i);
      expect(svg).toContain('<rect x="17" y="17" width="22" height="22"');
      for (const edge of asset.edgeMask === "none" ? [] : asset.edgeMask) {
        expect(svg).toContain({
          n: 'y="-2"',
          e: 'width="32"',
          s: 'y="26"',
          w: 'x="-2"'
        }[edge as "n" | "e" | "s" | "w"]);
      }
    }
  });

  it("fails closed when a fence SVG hash is wrong", async () => {
    await expect(verifyV5PalisadeFenceSvgHash(
      new TextEncoder().encode("wrong SVG bytes"),
      "00".repeat(32),
      "palisade-fence-ne.svg"
    )).rejects.toThrow(
      "palisade fence SVG hash mismatch: palisade-fence-ne.svg"
    );
  });
});
