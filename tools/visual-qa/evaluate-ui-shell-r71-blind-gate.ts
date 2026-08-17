import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  aggregateUiShellR71BlindScores,
  uiShellR71AggregateInputHash
} from "./ui-shell-r71-bias-audit";
import {
  evaluateUiShellR71BlindGate,
  UI_SHELL_R71_VIEWPORT_DIMENSIONS
} from "./ui-shell-r71-blind-gate-model";
import {
  UI_SHELL_BLIND_WEIGHTS,
  UI_SHELL_NO_REGRESSION_DIMENSIONS
} from "./ui-shell-blind-gate-model";
import {
  verifyUiShellR71BlindRound,
  verifyUiShellR71PostScoreLedger
} from
  "./verify-ui-shell-r71-blind-round";

export async function evaluateUiShellR71BlindRound(
  roundDirectory: string
): Promise<Record<string, unknown>> {
  const verified = await verifyUiShellR71BlindRound(roundDirectory, "completed");
  const scoreTexts = verified.scoreFiles.map(({ text }) => text);
  const audit = aggregateUiShellR71BlindScores(
    verified.scoreFiles.map(({ submission }) => submission),
    verified.mapping
  );
  const gate = evaluateUiShellR71BlindGate(audit);
  const inputHash = uiShellR71AggregateInputHash(scoreTexts, verified.mappingText);
  const report = {
    schemaVersion: 1,
    kind: "ui-shell-r71-layered-blind-gate",
    roundId: verified.roundId,
    evaluatorPanelType: "independent-agent-preflight",
    aggregateInputHash: inputHash,
    postScoreHashLedger: "private/post-score-hashes.sha256",
    packageVerification: {
      anonymousLeakFree: verified.anonymousLeakFree,
      authorizedRawCopiesExact: verified.authorizedRawCopiesExact,
      immutablePackageHashesVerified: verified.immutablePackageHashesVerified,
      completedScoreSchemasVerified: true,
      scoreFileHashes: verified.scoreFiles.map(({ evaluatorId, sha256 }) => ({
        evaluatorId,
        sha256
      }))
    },
    lockedBeforeAggregate: {
      weights: UI_SHELL_BLIND_WEIGHTS,
      preferenceRateMinimum: 0.65,
      weightedLiftMinimum: 0.3,
      overallNoRegressionDimensions: UI_SHELL_NO_REGRESSION_DIMENSIONS,
      matchedStateNoRegressionDimensions: UI_SHELL_NO_REGRESSION_DIMENSIONS,
      viewportNoRegressionDimensions: UI_SHELL_R71_VIEWPORT_DIMENSIONS
    },
    audit,
    gate
  };
  const root = path.resolve(roundDirectory);
  const outputFiles = [
    "ui-shell-r71-bias-audit.json",
    "ui-shell-r71-blind-gate-report.json",
    "ui-shell-r71-blind-gate-report.md"
  ] as const;
  await Promise.all([
    writeFile(
      path.join(root, outputFiles[0]),
      `${JSON.stringify({ ...audit, aggregateInputHash: inputHash }, null, 2)}\n`
    ),
    writeFile(
      path.join(root, outputFiles[1]),
      `${JSON.stringify(report, null, 2)}\n`
    ),
    writeFile(
      path.join(root, outputFiles[2]),
      markdown(gate, inputHash)
    )
  ]);
  const scoreRelativePaths = verified.scoreFiles.map(({ path: scorePath }) =>
    path.relative(root, scorePath).split(path.sep).join("/")
  );
  await writePostScoreLedger(root, [...scoreRelativePaths, ...outputFiles]);
  await verifyUiShellR71PostScoreLedger(root);
  return report;
}

async function writePostScoreLedger(
  root: string,
  filenames: readonly string[]
): Promise<void> {
  const lines = await Promise.all(
    [...filenames].sort().map(async (filename) => {
      const digest = createHash("sha256")
        .update(await readFile(path.join(root, filename)))
        .digest("hex");
      return `${digest}  ${filename}`;
    })
  );
  await writeFile(
    path.join(root, "private", "post-score-hashes.sha256"),
    `${lines.join("\n")}\n`
  );
}

function markdown(
  gate: ReturnType<typeof evaluateUiShellR71BlindGate>,
  inputHash: string
): string {
  return `# R7.1 layered anonymous visual gate

- Agent preflight: **${gate.agentPreflightPassed ? "PASS" : "FAIL"}**
- Completed panel: exactly 4 evaluators / 48 entries
- Candidate forced preference: ${(gate.preferenceRate * 100).toFixed(1)}%
- Weighted lift: ${gate.weightedLift.toFixed(4)} / 5
- Overall protected dimensions: ${allTrue(gate.overallNoRegression) ? "PASS" : "FAIL"}
- Matched-state protected dimensions: ${allTrue(gate.matchedStateNoRegression) ? "PASS" : "FAIL"}
- Per-viewport protected dimensions: ${Object.values(gate.viewportNoRegression).every(allTrue) ? "PASS" : "FAIL"}
- Aggregate input hash: \`${inputHash}\`
- Human decision sample completed: **false**
- Human approved: **false**
- Runtime approved: **false**
- AAA certified: **false**

This independent Agent panel is a preflight gate only. It cannot replace the accepted human decision sample.
`;
}

function allTrue(value: Readonly<Record<string, boolean>>): boolean {
  return Object.values(value).every(Boolean);
}

function parseArgs(values: readonly string[]): Map<string, string> {
  const result = new Map<string, string>();
  for (let index = 0; index < values.length; index += 2) {
    const key = values[index];
    const value = values[index + 1];
    if (!key?.startsWith("--") || value === undefined) {
      throw new Error("Arguments use --round-dir <path>");
    }
    result.set(key.slice(2), value);
  }
  return result;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const roundDirectory = args.get("round-dir");
  if (!roundDirectory) throw new Error("Missing --round-dir");
  console.log(JSON.stringify(await evaluateUiShellR71BlindRound(roundDirectory), null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
