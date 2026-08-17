import { createHash } from "node:crypto";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createUiShellR71BlindRound } from
  "../create-ui-shell-r71-blind-round";
import { evaluateUiShellR71BlindRound } from
  "../evaluate-ui-shell-r71-blind-gate";
import { loadUiShellR71FormalSourceAuthorization } from
  "../ui-shell-r71-blind-source";
import {
  verifyUiShellR71BlindRound,
  verifyUiShellR71PostScoreLedger
} from
  "../verify-ui-shell-r71-blind-round";

describe("R7.1 authorized blind package", () => {
  it("copies only authenticated formal bytes and keeps scene metadata private", async () => {
    const fixture = await authorizedFixture();
    try {
      const outputRoot = path.join(fixture.root, "blind");
      const result = await createUiShellR71BlindRound({
        sourceAuthorizationPath: fixture.authorizationPath,
        roundId: "r-opaque-test",
        outputRoot,
        renderComposite: async (left, right, output) => {
          await writeFile(output, Buffer.concat([Buffer.from("PNG"), left, right]));
        }
      });
      expect(result.assignments).toBe(48);
      const verified = await verifyUiShellR71BlindRound(outputRoot, "pristine");
      expect(verified.anonymousLeakFree).toBe(true);
      expect(verified.authorizedRawCopiesExact).toBe(true);
      expect(verified.scoreFiles).toHaveLength(4);

      const publicText = await Promise.all(
        verified.scoreFiles.flatMap(({ evaluatorId }) =>
          ["instructions.md", "manifest.json", "scores.json"].map((filename) =>
            readFile(path.join(outputRoot, "anonymous", evaluatorId, filename), "utf8")
          )
        )
      );
      for (const text of publicText) {
        expect(text).not.toContain("visual-qa=");
        expect(text).not.toContain("matched-state");
        expect(text).not.toContain("behavioral-outcome");
        expect(text).not.toContain("technology-track-no-catalog");
        expect(text).not.toContain("1440x900");
      }
      for (const { path: scorePath } of verified.scoreFiles) {
        const score = JSON.parse(await readFile(scorePath, "utf8")) as {
          entries: Array<Record<string, unknown>>;
        };
        for (const entry of score.entries) {
          const scores = entry.scores as Record<
            "A" | "B",
            Record<string, number>
          >;
          for (const side of ["A", "B"] as const) {
            for (const dimension of Object.keys(scores[side])) {
              scores[side][dimension] = side === "A" ? 3 : 3.5;
            }
          }
          entry.preference = "A";
          entry.confidence = 4;
          entry.firstFocus = "final frame";
          entry.strongestQuality = "clear structure";
          entry.largestProblem = "minor density";
          entry.evidenceLocation = "center panel";
        }
        await writeFile(scorePath, `${JSON.stringify(score, null, 2)}\n`);
      }
      const report = await evaluateUiShellR71BlindRound(outputRoot);
      expect(report.kind).toBe("ui-shell-r71-layered-blind-gate");
      expect(await verifyUiShellR71PostScoreLedger(outputRoot)).toBe(7);
    } finally {
      await rm(fixture.root, { recursive: true, force: true });
    }
  });

  it("fails closed when the authorization decision is not authorized", async () => {
    const fixture = await authorizedFixture();
    try {
      const authorization = JSON.parse(
        await readFile(fixture.authorizationPath, "utf8")
      ) as Record<string, unknown>;
      authorization.authorized = false;
      const authorizationBytes = jsonBytes(authorization);
      await writeFile(fixture.authorizationPath, authorizationBytes);
      await writeEvidenceLedger(fixture.evidenceRoot, authorizationBytes, fixture.reportBytes);
      await expect(
        loadUiShellR71FormalSourceAuthorization(fixture.authorizationPath)
      ).rejects.toThrow("not authorized");
    } finally {
      await rm(fixture.root, { recursive: true, force: true });
    }
  });
});

async function authorizedFixture() {
  const root = await mkdtemp(path.join(os.tmpdir(), "fluxloom-r71-blind-"));
  const formalRoot = path.join(root, "formal");
  const evidenceRoot = path.join(root, "evidence");
  await Promise.all([mkdir(formalRoot), mkdir(evidenceRoot)]);
  const intents = [
    "technology-track-no-catalog",
    "long-catalog",
    "short-single-building-catalog",
    "inspector-only",
    "inspector-then-long-catalog",
    "inspector-then-short-catalog"
  ];
  const pairs: Array<Record<string, unknown>> = [];
  for (const viewport of ["1440x900", "1920x1080"]) {
    for (const [index, intent] of intents.entries()) {
      const pairId = `${viewport}--${intent}`;
      const stratum = index < 4 ? "matched-state" : "behavioral-outcome";
      const baseline = await source(
        formalRoot,
        pairId,
        viewport,
        intent,
        stratum,
        "baseline"
      );
      const candidate = await source(
        formalRoot,
        pairId,
        viewport,
        intent,
        stratum,
        "candidate"
      );
      pairs.push({
        pairId,
        viewport,
        intent,
        stratum,
        baseline,
        candidate,
        sourcePixelsDiffer: true
      });
    }
  }
  const report = {
    schemaVersion: 1,
    kind: "ui-shell-r71-ab-determinism-report",
    status: "PASS",
    comparisonProfile: "r7-r71-world-safe-formal-v1",
    comparisonBoundary: "atlas-v2-baseline-vs-r71-safe-frame",
    captures: 24,
    pairs: 12,
    sourceAuthorizationReady: true,
    exactPngHashesMatch: true,
    canonicalPolicySatisfied: true,
    authorizedPairs: pairs,
    runtimeApproved: false,
    humanApproved: false,
    aaaCertified: false
  };
  const reportBytes = jsonBytes(report);
  await writeFile(path.join(evidenceRoot, "determinism-report.json"), reportBytes);
  const authorization = {
    schemaVersion: 1,
    kind: "ui-shell-r71-ab-formal-source-authorization",
    status: "authorized",
    authorized: true,
    formalSourceUnique: true,
    comparisonProfile: "r7-r71-world-safe-formal-v1",
    comparisonBoundary: "atlas-v2-baseline-vs-r71-safe-frame",
    canonicalPolicy: {
      context: "context-01",
      selection: "precommitted-context-01",
      comparison: "all-context-warm-final-and-cross-round-raw-exact",
      tolerance: "none",
      postProcessing: "forbidden"
    },
    formalRound: {
      roundId: "r-formal",
      role: "formal-source",
      root: formalRoot,
      manifestSha256: "0".repeat(64),
      ledgerSha256: "1".repeat(64)
    },
    repeatRound: {
      roundId: "r-repeat",
      role: "independent-repeat-verification",
      root: path.join(root, "repeat"),
      manifestSha256: "2".repeat(64),
      ledgerSha256: "3".repeat(64)
    },
    captures: 24,
    pairs,
    sources: pairs.flatMap((pair) => [pair.baseline, pair.candidate]),
    determinismReport: {
      path: "determinism-report.json",
      sha256: sha256(reportBytes)
    },
    eligibleForAnonymousPackaging: true,
    preferenceDecision: "not-collected",
    runtimeApproved: false,
    humanApproved: false,
    aaaCertified: false
  };
  const authorizationBytes = jsonBytes(authorization);
  const authorizationPath = path.join(evidenceRoot, "formal-source-authorization.json");
  await writeFile(authorizationPath, authorizationBytes);
  await writeEvidenceLedger(evidenceRoot, authorizationBytes, reportBytes);
  return { root, evidenceRoot, authorizationPath, reportBytes };
}

async function source(
  formalRoot: string,
  pairId: string,
  viewport: string,
  intent: string,
  stratum: string,
  mode: "baseline" | "candidate"
) {
  const filename = `${pairId}--${mode}.png`;
  const bytes = createHash("sha256")
    .update(`${mode}-pixels-${pairId}`)
    .digest();
  const sourcePath = path.join(formalRoot, filename);
  await writeFile(sourcePath, bytes);
  return {
    pairId,
    viewport,
    intent,
    stratum,
    mode,
    role: mode === "baseline"
      ? "atlas-v2-baseline"
      : "atlas-v2-r71-safe-frame-candidate",
    query: mode === "baseline"
      ? "/?visual-qa=1&ui-shell=atlas-v2"
      : "/?visual-qa=1&ui-shell=atlas-v2&ui-shell-r7=safe-frame",
    path: sourcePath,
    relativePath: filename,
    sha256: sha256(bytes),
    repeatExact: true
  };
}

async function writeEvidenceLedger(
  evidenceRoot: string,
  authorizationBytes: Buffer,
  reportBytes: Buffer
) {
  await writeFile(
    path.join(evidenceRoot, "hashes.sha256"),
    [
      `${sha256(reportBytes)}  determinism-report.json`,
      `${sha256(authorizationBytes)}  formal-source-authorization.json`
    ].sort().join("\n") + "\n"
  );
}

function jsonBytes(value: unknown): Buffer {
  return Buffer.from(`${JSON.stringify(value, null, 2)}\n`);
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
