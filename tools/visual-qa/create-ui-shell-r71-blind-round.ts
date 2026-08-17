import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  createUiShellR71BlindRound
} from "./ui-shell-r71-blind-round-builder";

export {
  createUiShellR71BlindRound,
  type CreateUiShellR71BlindRoundOptions,
  type UiShellR71BlindRoundResult
} from "./ui-shell-r71-blind-round-builder";

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const result = await createUiShellR71BlindRound({
    sourceAuthorizationPath: required(args, "source-authorization"),
    roundId: required(args, "round"),
    outputRoot: path.resolve(required(args, "out"))
  });
  console.log(JSON.stringify(result, null, 2));
}

function parseArgs(values: readonly string[]): Map<string, string> {
  const result = new Map<string, string>();
  for (let index = 0; index < values.length; index += 2) {
    const key = values[index];
    const value = values[index + 1];
    if (!key?.startsWith("--") || value === undefined) {
      throw new Error(
        "Arguments use --source-authorization, --round, and --out"
      );
    }
    result.set(key.slice(2), value);
  }
  return result;
}

function required(args: ReadonlyMap<string, string>, key: string): string {
  const value = args.get(key);
  if (!value) throw new Error(`Missing --${key}`);
  return value;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
