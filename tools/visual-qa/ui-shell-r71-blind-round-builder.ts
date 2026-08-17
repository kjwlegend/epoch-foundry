import { createHash } from "node:crypto";
import {
  copyFile,
  mkdir,
  readFile,
  rename,
  rm,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import { anonymousContentDigest } from "./blind-pairing";
import {
  BLIND_SCORE_DIMENSIONS,
  createScoreEntry,
  type BlindScoreSubmission
} from "./blind-test-model";
import { createBlindCompositeRenderer } from "./blind-composite-renderer";
import {
  createUiShellR71BlindPairing,
  type UiShellR71BlindAssignment
} from "./ui-shell-r71-blind-pairing";
import { loadUiShellR71FormalSourceAuthorization } from
  "./ui-shell-r71-blind-source";
import { verifyUiShellR71BlindRound } from
  "./verify-ui-shell-r71-blind-round";

export interface CreateUiShellR71BlindRoundOptions {
  readonly sourceAuthorizationPath: string;
  readonly roundId: string;
  readonly outputRoot: string;
  readonly renderComposite?: (
    leftBytes: Buffer,
    rightBytes: Buffer,
    outputPath: string
  ) => Promise<void>;
}

export interface UiShellR71BlindRoundResult {
  readonly roundId: string;
  readonly outputRoot: string;
  readonly evaluators: 4;
  readonly pairsPerEvaluator: 12;
  readonly assignments: 48;
  readonly sourceAuthorizationSha256: string;
  readonly immutableLedger: string;
  readonly runtimeApproved: false;
  readonly humanApproved: false;
  readonly aaaCertified: false;
}

const NEUTRAL_INSTRUCTIONS = `# Anonymous visual comparison

Review all 12 pairs in the listed order. Some pairs show genuinely different final outcomes produced by the same player action. Judge the final frame, not the number of visible components.

For each pair, score A and B on every listed dimension from 0 to 5 in half-step increments, choose A, B, or tie, provide confidence from 1 to 5, and fill all four narrative fields. Do not read any other evaluator package.
`;

export async function createUiShellR71BlindRound(
  options: CreateUiShellR71BlindRoundOptions
): Promise<UiShellR71BlindRoundResult> {
  invariant(/^r-[a-z0-9-]+$/u.test(options.roundId), "R7.1 blind round ID must be opaque and start with r-");
  const sources = await loadUiShellR71FormalSourceAuthorization(
    options.sourceAuthorizationPath
  );
  const outputRoot = path.resolve(options.outputRoot);
  invariant(
    !isWithin(outputRoot, sources.authorizationPath),
    "source authorization must remain outside the blind package"
  );
  const stagingRoot = `${outputRoot}.staging-${process.pid}`;
  await rm(stagingRoot, { recursive: true, force: true });
  await mkdir(path.join(stagingRoot, "anonymous"), { recursive: true });
  await mkdir(path.join(stagingRoot, "private"), { recursive: true });

  const pairing = createUiShellR71BlindPairing(options.roundId, sources.pairs);
  const privateAssignments: PrivateAssignment[] = [];
  const browserRenderer = options.renderComposite
    ? null
    : await createBlindCompositeRenderer();
  const renderComposite =
    options.renderComposite ??
    ((left, right, output) => browserRenderer!.render(left, right, output));

  try {
    for (const evaluatorId of pairing.evaluatorIds) {
      const evaluatorRoot = path.join(stagingRoot, "anonymous", evaluatorId);
      await mkdir(evaluatorRoot, { recursive: true });
      const assignments = pairing.assignments
        .filter((entry) => entry.evaluatorId === evaluatorId)
        .sort((first, second) => first.order - second.order);
      const publicPairs: PublicPair[] = [];
      for (const assignment of assignments) {
        const written = await writeAssignment(
          options.roundId,
          evaluatorRoot,
          assignment,
          renderComposite
        );
        publicPairs.push(written.publicPair);
        privateAssignments.push(written.privateAssignment);
      }
      const publicManifest = {
        schemaVersion: 1,
        roundId: options.roundId,
        evaluatorId,
        instructions: "instructions.md",
        scoreContract: {
          dimensions: BLIND_SCORE_DIMENSIONS,
          scoreRange: [0, 5],
          halfStepsAllowed: true,
          preferenceValues: ["A", "B", "tie"],
          confidenceRange: [1, 5],
          requiredNarrativeFields: [
            "firstFocus",
            "strongestQuality",
            "largestProblem",
            "evidenceLocation"
          ]
        },
        pairs: publicPairs
      };
      const scores: BlindScoreSubmission = {
        schemaVersion: 1,
        roundId: options.roundId,
        evaluatorId,
        entries: publicPairs.map(({ pairId }) => createScoreEntry(pairId))
      };
      await Promise.all([
        writeFile(path.join(evaluatorRoot, "instructions.md"), NEUTRAL_INSTRUCTIONS),
        writeJson(path.join(evaluatorRoot, "manifest.json"), publicManifest),
        writeJson(path.join(evaluatorRoot, "scores.json"), scores)
      ]);
    }

    await writeJson(path.join(stagingRoot, "private", "pair-mapping.json"), {
      schemaVersion: 1,
      kind: "ui-shell-r71-private-pair-mapping",
      roundId: options.roundId,
      sourceAuthorization: {
        path: sources.authorizationPath,
        sha256: sources.authorizationSha256,
        status: "authorized"
      },
      sourceMeaning: {
        sourceA: "atlas-v2-baseline",
        sourceB: "atlas-v2-r71-safe-frame-candidate"
      },
      evaluators: 4,
      pairsPerEvaluator: 12,
      assignments: privateAssignments,
      runtimeApproved: false,
      humanApproved: false,
      aaaCertified: false
    });
    const immutableLedger = await writeImmutableLedger(stagingRoot);
    await verifyUiShellR71BlindRound(stagingRoot, "pristine");
    await rm(outputRoot, { recursive: true, force: true });
    await mkdir(path.dirname(outputRoot), { recursive: true });
    await rename(stagingRoot, outputRoot);
    return {
      roundId: options.roundId,
      outputRoot,
      evaluators: 4,
      pairsPerEvaluator: 12,
      assignments: 48,
      sourceAuthorizationSha256: sources.authorizationSha256,
      immutableLedger: path.join(outputRoot, path.relative(stagingRoot, immutableLedger)),
      runtimeApproved: false,
      humanApproved: false,
      aaaCertified: false
    };
  } catch (error) {
    await rm(stagingRoot, { recursive: true, force: true });
    throw error;
  } finally {
    await browserRenderer?.close();
  }
}

interface PublicPair {
  readonly pairId: string;
  readonly A: string;
  readonly B: string;
  readonly composite: string;
}

interface PrivateAssignment {
  readonly evaluatorId: string;
  readonly order: number;
  readonly pairId: string;
  readonly authorizedPairId: string;
  readonly viewport: string;
  readonly intent: string;
  readonly stratum: "matched-state" | "behavioral-outcome";
  readonly left: "source-a" | "source-b";
  readonly A: { readonly file: string; readonly sourcePath: string; readonly sha256: string };
  readonly B: { readonly file: string; readonly sourcePath: string; readonly sha256: string };
}

async function writeAssignment(
  roundId: string,
  evaluatorRoot: string,
  assignment: UiShellR71BlindAssignment<
    Awaited<ReturnType<typeof loadUiShellR71FormalSourceAuthorization>>["pairs"][number]
  >,
  renderComposite: (left: Buffer, right: Buffer, output: string) => Promise<void>
): Promise<{ readonly publicPair: PublicPair; readonly privateAssignment: PrivateAssignment }> {
  const leftSource = assignment.left === "candidate" ? assignment.pair.candidate : assignment.pair.baseline;
  const rightSource = assignment.left === "candidate" ? assignment.pair.baseline : assignment.pair.candidate;
  const [leftBytes, rightBytes] = await Promise.all([
    readFile(leftSource.path),
    readFile(rightSource.path)
  ]);
  invariant(sha256(leftBytes) === leftSource.sha256, `${assignment.publicPairId}: left source changed`);
  invariant(sha256(rightBytes) === rightSource.sha256, `${assignment.publicPairId}: right source changed`);
  const A = `${assignment.publicPairId}-A-${anonymousContentDigest(
    { roundId, evaluatorId: assignment.evaluatorId, pairId: assignment.publicPairId, side: "A" },
    leftBytes
  )}.png`;
  const B = `${assignment.publicPairId}-B-${anonymousContentDigest(
    { roundId, evaluatorId: assignment.evaluatorId, pairId: assignment.publicPairId, side: "B" },
    rightBytes
  )}.png`;
  const composite = `${assignment.publicPairId}-side-by-side.png`;
  await Promise.all([
    copyFile(leftSource.path, path.join(evaluatorRoot, A)),
    copyFile(rightSource.path, path.join(evaluatorRoot, B))
  ]);
  await renderComposite(leftBytes, rightBytes, path.join(evaluatorRoot, composite));
  return {
    publicPair: { pairId: assignment.publicPairId, A, B, composite },
    privateAssignment: {
      evaluatorId: assignment.evaluatorId,
      order: assignment.order,
      pairId: assignment.publicPairId,
      authorizedPairId: assignment.pair.pairId,
      viewport: assignment.pair.viewport,
      intent: assignment.pair.intent,
      stratum: assignment.pair.stratum,
      left: assignment.left === "candidate" ? "source-b" : "source-a",
      A: { file: A, sourcePath: leftSource.path, sha256: leftSource.sha256 },
      B: { file: B, sourcePath: rightSource.path, sha256: rightSource.sha256 }
    }
  };
}

async function writeImmutableLedger(root: string): Promise<string> {
  const ledgerPath = path.join(root, "private", "immutable-hashes.sha256");
  const files = (await listFiles(root)).filter(
    (filename) =>
      filename !== "private/immutable-hashes.sha256" && !filename.endsWith("/scores.json")
  );
  const lines = await Promise.all(
    files.map(async (filename) => `${sha256(await readFile(path.join(root, filename)))}  ${filename}`)
  );
  await writeFile(ledgerPath, `${lines.sort().join("\n")}\n`);
  return ledgerPath;
}

async function listFiles(root: string, relative = ""): Promise<string[]> {
  const { readdir } = await import("node:fs/promises");
  const entries = await readdir(path.join(root, relative), { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const child = relative ? `${relative}/${entry.name}` : entry.name;
    return entry.isDirectory() ? listFiles(root, child) : [child];
  }));
  return nested.flat().sort();
}

function isWithin(parent: string, child: string): boolean {
  const relative = path.relative(parent, child);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

async function writeJson(filename: string, value: unknown): Promise<void> {
  await writeFile(filename, `${JSON.stringify(value, null, 2)}\n`);
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
