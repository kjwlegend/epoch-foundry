import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { main } from "../verify-extractor-turntable-v2-release";

describe("extractor turntable v2 release integrity gate", () => {
  it(
    "verifies provenance, RGBA frames, hashes, and deterministic output",
    async () => {
      const output: string[] = [];
      const exitCode = await main([], (value) => output.push(value));
      expect(exitCode).toBe(0);
      expect(output).toHaveLength(1);
      const report = JSON.parse(output[0] ?? "{}") as {
        readonly status?: string;
        readonly frames?: { readonly count?: number };
        readonly pixelConsistency?: {
          readonly passed?: boolean;
          readonly matchedFrames?: number;
        };
        readonly edgeSafety?: {
          readonly passed?: boolean;
          readonly strategy?: string;
          readonly transparentGuardPixels?: number;
          readonly mipmaps?: boolean;
        };
        readonly deterministicRebuild?: {
          readonly passed?: boolean;
          readonly fileCount?: number;
        };
        readonly provenance?: { readonly passed?: boolean };
      };
      expect(report.status).toBe("passed");
      expect(report.frames?.count).toBe(4);
      expect(report.pixelConsistency).toMatchObject({
        passed: true,
        matchedFrames: 4
      });
      expect(report.edgeSafety).toMatchObject({
        passed: true,
        strategy: "untrimmed-transparent-guard",
        transparentGuardPixels: 4,
        mipmaps: false
      });
      expect(report.deterministicRebuild).toMatchObject({
        passed: true,
        fileCount: 8
      });
      expect(report.provenance?.passed).toBe(true);
    },
    120_000
  );

  it("returns non-zero machine-readable JSON on failure", async () => {
    const missingRoot = await mkdtemp(
      path.join(os.tmpdir(), "fluxloom-missing-release-")
    );
    const output: string[] = [];
    try {
      const exitCode = await main(
        ["--repo-root", missingRoot],
        (value) => output.push(value)
      );
      expect(exitCode).toBe(1);
      expect(output).toHaveLength(1);
      expect(JSON.parse(output[0] ?? "{}")).toMatchObject({
        schemaVersion: 1,
        status: "failed",
        sourceSet: "extractor-turntable-v2",
        error: {
          code: "machine-candidate-release-integrity-failed"
        }
      });
    } finally {
      await rm(missingRoot, { recursive: true, force: true });
    }
  });
});
