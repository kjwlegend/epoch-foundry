import path from "node:path";
import {
  verifyUiShellR71AbDeterminism,
  writeUiShellR71AbDeterminismEvidence
} from "./ui-shell-r71-ab-determinism";

const args = parseArgs(process.argv.slice(2));
const formal = required(args, "formal", "first");
const repeat = required(args, "repeat", "second");
const output = required(args, "out");
const result = await verifyUiShellR71AbDeterminism(formal, repeat);
const written = await writeUiShellR71AbDeterminismEvidence(output, result);
console.log(
  JSON.stringify(
    {
      status: result.status,
      comparisonProfile: result.comparisonProfile,
      captures: result.captures,
      pairs: result.pairs,
      formalSourceAuthorized: written.authorization.authorized,
      determinismReport: path.relative(process.cwd(), written.determinismReportPath),
      sourceAuthorization: path.relative(process.cwd(), written.sourceAuthorizationPath),
      hashLedger: path.relative(process.cwd(), written.hashLedgerPath),
      runtimeApproved: false,
      humanApproved: false,
      aaaCertified: false
    },
    null,
    2
  )
);

function parseArgs(values: readonly string[]): Map<string, string> {
  const result = new Map<string, string>();
  for (let index = 0; index < values.length; index += 2) {
    const key = values[index];
    const value = values[index + 1];
    if (!key?.startsWith("--") || value === undefined) {
      throw new Error(
        "Arguments use --formal, --repeat, and --out (--first/--second are accepted aliases)"
      );
    }
    const name = key.slice(2);
    if (![
      "formal",
      "repeat",
      "first",
      "second",
      "out"
    ].includes(name)) {
      throw new Error(`Unknown argument --${name}`);
    }
    if (result.has(name)) throw new Error(`Duplicate argument --${name}`);
    result.set(name, value);
  }
  return result;
}

function required(
  values: ReadonlyMap<string, string>,
  key: string,
  alias?: string
): string {
  const direct = values.get(key);
  const fallback = alias ? values.get(alias) : undefined;
  if (direct && fallback) {
    throw new Error(`Use --${key} or --${alias}, not both`);
  }
  const value = direct ?? fallback;
  if (!value) throw new Error(`Missing --${key}`);
  return value;
}
