import {
  readdir,
  readFile,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import {
  aggregateBlindScores,
  blindAggregateInputHash,
  type PrivatePairMapping
} from "./score-aggregation";
import { isPristineScoreSubmission } from "./blind-test-model";

const args = parseArgs(process.argv.slice(2));
const roundDir = path.resolve(required(args, "round-dir"));
const mappingPath = path.join(
  roundDir,
  "private",
  "pair-mapping.json"
);
const anonymousRoot = path.join(roundDir, "anonymous");
const mapping = JSON.parse(
  await readFile(mappingPath, "utf8")
) as PrivatePairMapping;
const evaluatorDirectories = (await readdir(anonymousRoot, {
  withFileTypes: true
}))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const scoreFiles = evaluatorDirectories.map((evaluatorId) =>
  path.join(anonymousRoot, evaluatorId, "scores.json")
);
const allScoreTexts = await Promise.all(
  scoreFiles.map((file) => readFile(file, "utf8"))
);
const scoreTexts = allScoreTexts.filter(
  (text) =>
    !isPristineScoreSubmission(JSON.parse(text) as unknown)
);
if (scoreTexts.length === 0) {
  throw new Error("Blind round has no completed submissions");
}
const aggregate = aggregateBlindScores(
  scoreTexts.map((text) => JSON.parse(text) as unknown),
  mapping
);
const inputHash = blindAggregateInputHash(scoreTexts, mapping);
const report = {
  ...aggregate,
  skippedPristineTemplates:
    allScoreTexts.length - scoreTexts.length,
  inputHash
};

await writeFile(
  path.join(roundDir, "aggregate-report.json"),
  `${JSON.stringify(report, null, 2)}\n`
);
await writeFile(
  path.join(roundDir, "aggregate-report.md"),
  markdownReport(report)
);
console.log(JSON.stringify(report, null, 2));

function markdownReport(
  report: ReturnType<typeof aggregateBlindScores> & {
    readonly skippedPristineTemplates: number;
    readonly inputHash: string;
  }
): string {
  const forced =
    report.preference.sourceA + report.preference.sourceB;
  const sourceAPercent =
    forced === 0
      ? 0
      : Math.round(
          (report.preference.sourceA / forced) * 1_000
        ) / 10;
  return `# Blind visual comparison aggregate

- Round: \`${report.roundId}\`
- Evaluators: ${report.evaluators}
- Skipped pristine templates: ${report.skippedPristineTemplates}
- Completed pairs: ${report.entries}
- Source A preference: ${report.preference.sourceA} (${sourceAPercent}% of forced choices)
- Source B preference: ${report.preference.sourceB}
- Ties: ${report.preference.tie}
- Left / right preference: ${report.preference.left} / ${report.preference.right}
- Locked input hash: \`${report.inputHash}\`

## Mean scores

\`\`\`json
${JSON.stringify(report.meanScores, null, 2)}
\`\`\`
`;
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

function required(
  args: ReadonlyMap<string, string>,
  key: string
): string {
  const value = args.get(key);
  if (!value) throw new Error(`Missing --${key}`);
  return value;
}
