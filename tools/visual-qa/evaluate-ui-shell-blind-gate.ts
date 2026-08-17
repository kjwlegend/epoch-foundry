import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  evaluateUiShellBlindGate,
  UI_SHELL_BLIND_WEIGHTS
} from "./ui-shell-blind-gate-model";

const args = parseArgs(process.argv.slice(2));
const roundDir = path.resolve(required(args, "round-dir"));
const candidateSource = required(args, "candidate-source");
if (candidateSource !== "sourceA" && candidateSource !== "sourceB") {
  throw new Error("--candidate-source must be sourceA or sourceB");
}
const aggregate = JSON.parse(
  await readFile(path.join(roundDir, "aggregate-report.json"), "utf8")
) as Parameters<typeof evaluateUiShellBlindGate>[0] & {
  readonly roundId?: string;
  readonly inputHash?: string;
};
const gate = evaluateUiShellBlindGate(aggregate, candidateSource);
const report = {
  schemaVersion: 1,
  roundId: aggregate.roundId ?? path.basename(roundDir),
  aggregateInputHash: aggregate.inputHash ?? null,
  evaluatorPanelType: "independent-agent-preflight",
  humanDecisionSampleCompleted: false,
  weightsLockedBeforeAggregate: true,
  weights: UI_SHELL_BLIND_WEIGHTS,
  ...gate
};

await writeFile(
  path.join(roundDir, "ui-shell-gate-report.json"),
  `${JSON.stringify(report, null, 2)}\n`
);
await writeFile(
  path.join(roundDir, "ui-shell-gate-report.md"),
  `# UI shell blind gate\n\n` +
    `- Agent preflight: **${gate.agentPreflightPassed ? "PASS" : "FAIL"}**\n` +
    `- Candidate forced preference: ${(gate.preferenceRate * 100).toFixed(1)}%\n` +
    `- Weighted lift: ${gate.weightedLift.toFixed(4)} / 5\n` +
    `- No-regression dimensions: ${Object.values(gate.noRegression).every(Boolean) ? "PASS" : "FAIL"}\n` +
    `- Human decision sample completed: **false**\n` +
    `- Runtime approved: **false**\n` +
    `- AAA certified: **false**\n\n` +
    `This four-Agent panel is a preflight gate only. It cannot replace the accepted human decision sample.\n`
);
console.log(JSON.stringify(report, null, 2));

function parseArgs(values: readonly string[]): Map<string, string> {
  const result = new Map<string, string>();
  for (let index = 0; index < values.length; index += 2) {
    const key = values[index];
    const value = values[index + 1];
    if (!key?.startsWith("--") || value === undefined) {
      throw new Error("Arguments use --round-dir and --candidate-source");
    }
    result.set(key.slice(2), value);
  }
  return result;
}

function required(values: ReadonlyMap<string, string>, key: string): string {
  const value = values.get(key);
  if (!value) throw new Error(`Missing --${key}`);
  return value;
}
