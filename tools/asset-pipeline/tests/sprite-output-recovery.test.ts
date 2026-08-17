import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  markSpriteOutputLeaseStaleForTests,
  publishSpriteCandidateBundle,
  publishSpriteCandidateBundleCrashForTests,
  recoverStaleSpriteOutputLease,
  type SpriteOutputCrashPoint,
  type SpriteOutputJournalPhase
} from "../sprite-authoring-v1/sprite-output-transaction";

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map((root) => rm(root, { recursive: true, force: true }))
  );
});

describe("sprite output stale-crash recovery", () => {
  it.each([
    "before-backup-rename",
    "after-backup-rename-before-journal",
    "after-backup-rename",
    "before-install-rename",
    "after-install-rename-before-journal",
    "after-install-rename"
  ] as const)("rolls back safely across %s", async (phase) => {
    const { parent, outputRoot } = await createOutputRoot();
    await writeRawBundle(outputRoot, candidateFiles("last-good"));
    const before = await collectFiles(outputRoot);
    await crashAndMarkStale(outputRoot, phase);

    const result = await recoverStaleSpriteOutputLease({
      outputRoot,
      verifyBundle: verifyReadableBundle
    });

    expect(result).toMatchObject({ status: "recovered" });
    expectFileMapsEqual(await collectFiles(outputRoot), before);
    expect(await transactionDebris(parent, outputRoot)).toEqual([]);
  });

  it.each([
    "before-backup-cleanup",
    "after-backup-cleanup-before-journal",
    "after-backup-cleanup"
  ] as const)("keeps the verified candidate across %s", async (phase) => {
    const { parent, outputRoot } = await createOutputRoot();
    await writeRawBundle(outputRoot, candidateFiles("last-good"));
    await crashAndMarkStale(outputRoot, phase);

    await expect(
      recoverStaleSpriteOutputLease({ outputRoot, verifyBundle: verifyReadableBundle })
    ).resolves.toMatchObject({ status: "recovered", action: "kept-output" });
    await expectBundle(outputRoot, candidateFiles("candidate"));
    expect(await transactionDebris(parent, outputRoot)).toEqual([]);
  });

  it.each([
    "before-install-rename",
    "after-install-rename-before-journal",
    "after-install-rename"
  ] as const)("completes a verified first install across %s", async (phase) => {
    const { parent, outputRoot } = await createOutputRoot();
    await crashAndMarkStale(outputRoot, phase);

    await expect(
      recoverStaleSpriteOutputLease({ outputRoot, verifyBundle: verifyReadableBundle })
    ).resolves.toMatchObject({ status: "recovered" });
    await expectBundle(outputRoot, candidateFiles("candidate"));
    expect(await transactionDebris(parent, outputRoot)).toEqual([]);
  });

  it("automatically recovers a stale journal before the next acquire", async () => {
    const { parent, outputRoot } = await createOutputRoot();
    await writeRawBundle(outputRoot, candidateFiles("last-good"));
    await crashAndMarkStale(outputRoot, "after-backup-rename");

    await publishSpriteCandidateBundle({
      outputRoot,
      files: candidateFiles("next-candidate"),
      verifyBundle: verifyReadableBundle
    });

    await expectBundle(outputRoot, candidateFiles("next-candidate"));
    expect(await transactionDebris(parent, outputRoot)).toEqual([]);
  });

  it("fails closed on a corrupt or path-tampered journal", async () => {
    const corrupt = await createOutputRoot();
    const corruptJournal = await crashAndMarkStale(
      corrupt.outputRoot,
      "after-backup-rename",
      true
    );
    await writeFile(
      path.join(`${corrupt.outputRoot}.install-lock`, "journal.json"),
      "{broken\n"
    );
    await expect(
      recoverStaleSpriteOutputLease({
        outputRoot: corrupt.outputRoot,
        verifyBundle: verifyReadableBundle
      })
    ).rejects.toThrow(/Invalid sprite output lease journal/);
    expect(await lstat(corruptJournal.backupRoot)).toMatchObject({});
    expect(await lstat(`${corrupt.outputRoot}.install-lock`)).toMatchObject({});

    const tampered = await createOutputRoot();
    await crashAndMarkStale(tampered.outputRoot, "after-backup-rename", true);
    const journalPath = path.join(`${tampered.outputRoot}.install-lock`, "journal.json");
    const journal = JSON.parse(await readFile(journalPath, "utf8")) as Record<string, unknown>;
    journal.backupRoot = path.join(tampered.parent, ".candidate.backup-wrong-token");
    await writeFile(journalPath, `${JSON.stringify(journal, null, 2)}\n`);
    await expect(
      recoverStaleSpriteOutputLease({
        outputRoot: tampered.outputRoot,
        verifyBundle: verifyReadableBundle
      })
    ).rejects.toThrow(/journal paths or ownership are invalid/);
    expect(await lstat(`${tampered.outputRoot}.install-lock`)).toMatchObject({});
  });

  it("refuses explicit recovery while the recorded process is alive", async () => {
    const { parent, outputRoot } = await createOutputRoot();
    let stagingReached!: () => void;
    let releaseStaging!: () => void;
    const reached = new Promise<void>((resolve) => { stagingReached = resolve; });
    const release = new Promise<void>((resolve) => { releaseStaging = resolve; });
    const publish = publishSpriteCandidateBundle({
      outputRoot,
      files: candidateFiles("candidate"),
      verifyBundle: async (root, phase) => {
        await verifyReadableBundle(root);
        if (phase === "staging") {
          stagingReached();
          await release;
        }
      }
    });
    await reached;
    try {
      await expect(
        recoverStaleSpriteOutputLease({ outputRoot, verifyBundle: verifyReadableBundle })
      ).rejects.toThrow(/already held by live pid/);
      expect(await lstat(`${outputRoot}.install-lock`)).toMatchObject({});
    } finally {
      releaseStaging();
      await publish;
    }
    expect(await transactionDebris(parent, outputRoot)).toEqual([]);
  });
});

interface CrashJournal {
  readonly phase: SpriteOutputJournalPhase;
  readonly stagingRoot: string;
  readonly backupRoot: string;
}

async function crashAndMarkStale(
  outputRoot: string,
  phase: SpriteOutputCrashPoint,
  writeLastGood = false
): Promise<CrashJournal> {
  if (writeLastGood) await writeRawBundle(outputRoot, candidateFiles("last-good"));
  await expect(
    publishSpriteCandidateBundleCrashForTests(
      {
        outputRoot,
        files: candidateFiles("candidate"),
        verifyBundle: verifyReadableBundle
      },
      phase
    )
  ).rejects.toThrow(`Simulated sprite output process crash at ${phase}`);
  const leaseRoot = `${outputRoot}.install-lock`;
  const entries = await readdir(leaseRoot);
  expect(entries.some((entry) => entry.includes(".tmp-"))).toBe(false);
  const journal = JSON.parse(
    await readFile(path.join(leaseRoot, "journal.json"), "utf8")
  ) as CrashJournal;
  expect(journal.phase).toBe(expectedJournalPhase(phase));
  await markSpriteOutputLeaseStaleForTests(outputRoot);
  return journal;
}

function expectedJournalPhase(point: SpriteOutputCrashPoint): SpriteOutputJournalPhase {
  if (point === "after-backup-rename-before-journal") return "before-backup-rename";
  if (point === "after-install-rename-before-journal") return "before-install-rename";
  if (point === "after-backup-cleanup-before-journal") return "before-backup-cleanup";
  return point;
}

function candidateFiles(marker: string) {
  return new Map<string, string | Uint8Array>([
    ["qa/report.txt", `${marker}\n`],
    ["manifest.json", `{"marker":"${marker}"}\n`],
    ["binary/frame.bin", Uint8Array.from([0, 17, 129, 255])]
  ]);
}

async function createOutputRoot() {
  const parent = await mkdtemp(path.join(os.tmpdir(), "epoch-sprite-recovery-"));
  temporaryRoots.push(parent);
  return { parent, outputRoot: path.join(parent, "candidate") };
}

async function writeRawBundle(
  root: string,
  files: ReadonlyMap<string, string | Uint8Array>
): Promise<void> {
  for (const [relative, content] of files) {
    const filename = path.join(root, relative);
    await mkdir(path.dirname(filename), { recursive: true });
    await writeFile(filename, content);
  }
}

async function verifyReadableBundle(root: string): Promise<void> {
  const files = await collectFiles(root);
  if (files.size !== 3 || !files.has("manifest.json")) {
    throw new Error("bundle is incomplete");
  }
}

async function expectBundle(
  root: string,
  expected: ReadonlyMap<string, string | Uint8Array>
): Promise<void> {
  expectFileMapsEqual(await collectFiles(root), expectedBytes(expected));
}

async function collectFiles(root: string): Promise<Map<string, Buffer>> {
  const files = new Map<string, Buffer>();
  await visit(root, "");
  return files;

  async function visit(directory: string, prefix: string): Promise<void> {
    const entries = (await readdir(directory, { withFileTypes: true }))
      .sort((left, right) => left.name < right.name ? -1 : left.name > right.name ? 1 : 0);
    for (const entry of entries) {
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) await visit(absolute, relative);
      else files.set(relative, await readFile(absolute));
    }
  }
}

function expectedBytes(input: ReadonlyMap<string, string | Uint8Array>) {
  return new Map(
    [...input.entries()]
      .map(([relative, content]) => [
        relative,
        typeof content === "string" ? Buffer.from(content) : Buffer.from(content)
      ] as const)
      .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
  );
}

function expectFileMapsEqual(actual: Map<string, Buffer>, expected: Map<string, Buffer>): void {
  expect([...actual.keys()]).toEqual([...expected.keys()]);
  for (const [relative, bytes] of expected) {
    expect(actual.get(relative)?.equals(bytes), relative).toBe(true);
  }
}

async function transactionDebris(parent: string, outputRoot: string) {
  const basename = path.basename(outputRoot);
  return (await readdir(parent)).filter((entry) =>
    entry.startsWith(`.${basename}.staging-`) ||
    entry.startsWith(`.${basename}.backup-`) ||
    entry === `${basename}.install-lock`
  );
}
