import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { PairAssignment } from "./blind-pairing";

export interface BlindRoundConfig {
  readonly sourceADir: string;
  readonly sourceBDir: string;
  readonly roundId: string;
  readonly participants: number;
  readonly variant: string;
  readonly outputRoot: string;
  readonly sourceAMeaning: string | null;
  readonly sourceBMeaning: string | null;
}

export function parseBlindRoundConfig(
  values: readonly string[]
): BlindRoundConfig {
  const args = parseArgs(values);
  const sourceAMeaning = args.get("source-a-meaning") ?? null;
  const sourceBMeaning = args.get("source-b-meaning") ?? null;
  if ((sourceAMeaning === null) !== (sourceBMeaning === null)) {
    throw new Error(
      "Use --source-a-meaning and --source-b-meaning together"
    );
  }
  const roundId = required(args, "round");
  return {
    sourceADir: required(args, "a"),
    sourceBDir: required(args, "b"),
    roundId,
    participants: positiveInteger(
      args.get("participants") ?? "12",
      "participants"
    ),
    variant: args.get("variant") ?? "desktop-zoom-100",
    outputRoot: path.resolve(
      args.get("out") ??
        path.join("artifacts", "visual-qa", roundId, "blind")
    ),
    sourceAMeaning,
    sourceBMeaning
  };
}

export async function matchedBlindPngFiles(
  directoryA: string,
  directoryB: string,
  variant: string
): Promise<string[]> {
  const [filesA, filesB] = await Promise.all([
    readdir(directoryA),
    readdir(directoryB)
  ]);
  const setB = new Set(filesB);
  return filesA
    .filter(
      (filename) =>
        filename.endsWith(`--${variant}.png`) &&
        setB.has(filename)
    )
    .sort();
}

export async function assertBlindSourcesEligible(
  directoryA: string,
  directoryB: string
): Promise<void> {
  const parentA = path.dirname(path.resolve(directoryA));
  const parentB = path.dirname(path.resolve(directoryB));
  if (parentA !== parentB) return;
  const manifestPath = path.join(parentA, "capture-manifest.json");
  let parsed: unknown;
  try {
    parsed = JSON.parse(await readFile(manifestPath, "utf8"));
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return;
    }
    throw new Error(`Cannot read source manifest ${manifestPath}`, {
      cause: error
    });
  }
  if (
    typeof parsed === "object" &&
    parsed !== null &&
    "blindRoundEligible" in parsed &&
    parsed.blindRoundEligible === false
  ) {
    throw new Error(
      `Source manifest rejects blind scoring: ${manifestPath}`
    );
  }
}

export function flipBlindPairAssignment(
  assignment: PairAssignment
): PairAssignment {
  return {
    ...assignment,
    leftSource: assignment.rightSource,
    rightSource: assignment.leftSource,
    leftOriginal:
      assignment.leftOriginal === "source-a"
        ? "source-b"
        : "source-a"
  };
}

function parseArgs(values: readonly string[]): Map<string, string> {
  const result = new Map<string, string>();
  for (let index = 0; index < values.length; index += 2) {
    const key = values[index];
    const value = values[index + 1];
    if (!key?.startsWith("--") || value === undefined) {
      throw new Error(
        "Arguments use --a, --b, --round, --participants, --variant, --out, --source-a-meaning, --source-b-meaning"
      );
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

function positiveInteger(value: string, label: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${label} must be a positive integer`);
  }
  return parsed;
}
