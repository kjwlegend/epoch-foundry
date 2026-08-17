import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  writeFile
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  assertSpriteOutputLeaseFree,
  publishSpriteCandidateBundle,
  publishSpriteCandidateBundleForTests,
  type SpriteOutputInstallStep,
  type SpriteOutputTransactionPaths
} from "../sprite-authoring-v1/sprite-output-transaction";

const temporaryRoots: string[] = [];
const INSTALL_STEPS: readonly SpriteOutputInstallStep[] = [
  "before-backup",
  "after-backup",
  "after-install",
  "after-post-install-verify",
  "before-backup-cleanup"
];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map((root) =>
      rm(root, { recursive: true, force: true })
    )
  );
});

describe("sprite candidate bundle output transaction", () => {
  it("writes sorted text and bytes, verifies twice, and uses unique sibling paths", async () => {
    const { parent, outputRoot } = await createOutputRoot();
    const phases: string[] = [];
    const runs: SpriteOutputTransactionPaths[] = [];
    const first = candidateFiles("first");
    const result = await publishSpriteCandidateBundle({
      outputRoot,
      files: first,
      verifyBundle: async (root, phase) => {
        phases.push(phase);
        await expectBundle(root, first);
      },
      onInstallStep: (step, paths) => {
        if (step === "before-backup") runs.push(paths);
      }
    });
    const second = candidateFiles("second");
    await publishSpriteCandidateBundle({
      outputRoot,
      files: second,
      verifyBundle: (root) => expectBundle(root, second),
      onInstallStep: (step, paths) => {
        if (step === "before-backup") runs.push(paths);
      }
    });

    expect(result.files).toEqual([
      "binary/frame.bin",
      "manifest.json",
      "qa/report.txt"
    ]);
    expect(phases).toEqual(["staging", "installed"]);
    expect(runs).toHaveLength(2);
    expect(runs[0]?.stagingRoot).not.toBe(runs[1]?.stagingRoot);
    expect(runs[0]?.backupRoot).not.toBe(runs[1]?.backupRoot);
    for (const paths of runs) {
      expect(path.dirname(paths.stagingRoot)).toBe(parent);
      expect(path.dirname(paths.backupRoot)).toBe(parent);
      expect(paths.leaseRoot).toBe(`${outputRoot}.install-lock`);
    }
    await expectBundle(outputRoot, second);
    await assertSpriteOutputLeaseFree(outputRoot);
    expect(await transactionDebris(parent, outputRoot)).toEqual([]);
  });

  it.each(INSTALL_STEPS)(
    "restores the byte-identical last-good bundle when %s fails",
    async (failingStep) => {
      const { parent, outputRoot } = await createOutputRoot();
      await writeRawBundle(outputRoot, candidateFiles("last-good"));
      const before = await collectFiles(outputRoot);
      await expect(
        publishSpriteCandidateBundle({
          outputRoot,
          files: candidateFiles("candidate"),
          verifyBundle: verifyReadableBundle,
          onInstallStep: (step) => {
            if (step === failingStep) throw new Error(`injected ${step}`);
          }
        })
      ).rejects.toThrow(`injected ${failingStep}`);

      expectFileMapsEqual(await collectFiles(outputRoot), before);
      await assertSpriteOutputLeaseFree(outputRoot);
      expect(await transactionDebris(parent, outputRoot)).toEqual([]);
    }
  );

  it("restores last-good when installed verification detects tampering", async () => {
    const { parent, outputRoot } = await createOutputRoot();
    await writeRawBundle(outputRoot, candidateFiles("last-good"));
    const before = await collectFiles(outputRoot);
    await expect(
      publishSpriteCandidateBundle({
        outputRoot,
        files: candidateFiles("candidate"),
        verifyBundle: async (root) => {
          const marker = await readFile(path.join(root, "qa/report.txt"), "utf8");
          if (marker !== "candidate\n") throw new Error("bundle verification failed");
        },
        onInstallStep: async (step, paths) => {
          if (step === "after-install") {
            await writeFile(path.join(paths.outputRoot, "qa/report.txt"), "tampered\n");
          }
        }
      })
    ).rejects.toThrow("bundle verification failed");

    expectFileMapsEqual(await collectFiles(outputRoot), before);
    await assertSpriteOutputLeaseFree(outputRoot);
    expect(await transactionDebris(parent, outputRoot)).toEqual([]);
  });

  it("preserves the unique last-good backup and lock when candidate removal fails", async () => {
    const { parent, outputRoot } = await createOutputRoot();
    await writeRawBundle(outputRoot, candidateFiles("last-good"));
    const before = await collectFiles(outputRoot);
    let transactionPaths: SpriteOutputTransactionPaths | undefined;
    const removedTargets: string[] = [];

    await expect(
      publishSpriteCandidateBundleForTests(
        {
          outputRoot,
          files: candidateFiles("candidate"),
          verifyBundle: verifyReadableBundle,
          onInstallStep: (step, paths) => {
            transactionPaths = paths;
            if (step === "after-install") throw new Error("trigger rollback");
          }
        },
        {
          rm: async (candidate, options) => {
            const resolved = path.resolve(String(candidate));
            removedTargets.push(resolved);
            if (resolved === outputRoot) {
              throw new Error("injected candidate rm failure");
            }
            await rm(candidate, options);
          }
        }
      )
    ).rejects.toThrow(/transaction and rollback failed/);

    const paths = requiredTransactionPaths(transactionPaths);
    expectFileMapsEqual(await collectFiles(paths.backupRoot), before);
    expect(removedTargets).not.toContain(paths.backupRoot);
    await expect(assertSpriteOutputLeaseFree(outputRoot)).rejects.toThrow(/being installed/);
    expect(await lstat(paths.leaseRoot)).toMatchObject({});
    expect(await transactionDebris(parent, outputRoot)).toEqual(
      expect.arrayContaining([
        path.basename(paths.backupRoot),
        path.basename(paths.leaseRoot)
      ])
    );
  });

  it("never deletes last-good when its restore rename fails", async () => {
    const { parent, outputRoot } = await createOutputRoot();
    await writeRawBundle(outputRoot, candidateFiles("last-good"));
    const before = await collectFiles(outputRoot);
    let transactionPaths: SpriteOutputTransactionPaths | undefined;
    const removedTargets: string[] = [];

    await expect(
      publishSpriteCandidateBundleForTests(
        {
          outputRoot,
          files: candidateFiles("candidate"),
          verifyBundle: verifyReadableBundle,
          onInstallStep: (step, paths) => {
            transactionPaths = paths;
            if (step === "after-install") throw new Error("trigger rollback");
          }
        },
        {
          rename: async (source, destination) => {
            if (!transactionPaths) {
              await rename(source, destination);
              return;
            }
            const paths = requiredTransactionPaths(transactionPaths);
            if (
              path.resolve(String(source)) === paths.backupRoot &&
              path.resolve(String(destination)) === outputRoot
            ) {
              throw new Error("injected backup restore rename failure");
            }
            await rename(source, destination);
          },
          rm: async (candidate, options) => {
            removedTargets.push(path.resolve(String(candidate)));
            await rm(candidate, options);
          }
        }
      )
    ).rejects.toThrow(/transaction and rollback failed/);

    const paths = requiredTransactionPaths(transactionPaths);
    await expect(lstat(outputRoot)).rejects.toMatchObject({ code: "ENOENT" });
    expectFileMapsEqual(await collectFiles(paths.backupRoot), before);
    expect(removedTargets).not.toContain(paths.backupRoot);
    await expect(assertSpriteOutputLeaseFree(outputRoot)).rejects.toThrow(/being installed/);
    expect(await transactionDebris(parent, outputRoot)).toEqual(
      expect.arrayContaining([
        path.basename(paths.backupRoot),
        path.basename(paths.leaseRoot)
      ])
    );
  });

  it("rejects a concurrent writer and keeps managed readers behind the lease", async () => {
    const { parent, outputRoot } = await createOutputRoot();
    let signalStaging!: () => void;
    let releaseStaging!: () => void;
    const stagingReached = new Promise<void>((resolve) => { signalStaging = resolve; });
    const stagingRelease = new Promise<void>((resolve) => { releaseStaging = resolve; });
    const first = publishSpriteCandidateBundle({
      outputRoot,
      files: candidateFiles("first"),
      verifyBundle: async (root, phase) => {
        await verifyReadableBundle(root);
        if (phase === "staging") {
          signalStaging();
          await stagingRelease;
        }
      }
    });
    await stagingReached;
    try {
      await expect(assertSpriteOutputLeaseFree(outputRoot)).rejects.toThrow(
        /being installed/
      );
      await expect(
        publishSpriteCandidateBundle({
          outputRoot,
          files: candidateFiles("second"),
          verifyBundle: verifyReadableBundle
        })
      ).rejects.toThrow(/lease is already held/);
    } finally {
      releaseStaging();
      await first;
    }
    await assertSpriteOutputLeaseFree(outputRoot);
    await expectBundle(outputRoot, candidateFiles("first"));
    expect(await transactionDebris(parent, outputRoot)).toEqual([]);
  });

  it("leaves no partial bundle when a first install fails after rename", async () => {
    const { parent, outputRoot } = await createOutputRoot();
    await expect(
      publishSpriteCandidateBundle({
        outputRoot,
        files: candidateFiles("candidate"),
        verifyBundle: verifyReadableBundle,
        onInstallStep: (step) => {
          if (step === "after-install") throw new Error("first install failed");
        }
      })
    ).rejects.toThrow("first install failed");
    await expect(lstat(outputRoot)).rejects.toMatchObject({ code: "ENOENT" });
    await assertSpriteOutputLeaseFree(outputRoot);
    expect(await transactionDebris(parent, outputRoot)).toEqual([]);
  });

  it("never installs a first bundle that fails staging verification", async () => {
    const { parent, outputRoot } = await createOutputRoot();
    await expect(
      publishSpriteCandidateBundle({
        outputRoot,
        files: candidateFiles("candidate"),
        verifyBundle: (_root, phase) => {
          if (phase === "staging") throw new Error("staging incomplete");
        }
      })
    ).rejects.toThrow("staging incomplete");
    await expect(lstat(outputRoot)).rejects.toMatchObject({ code: "ENOENT" });
    await assertSpriteOutputLeaseFree(outputRoot);
    expect(await transactionDebris(parent, outputRoot)).toEqual([]);
  });

  it.each([
    "/absolute.png",
    "../escape.png",
    "nested/../../escape.png",
    "./frame.png",
    "nested//frame.png",
    "nested\\frame.png",
    "C:\\absolute.png"
  ])("rejects unsafe output path %s before creating transaction debris", async (unsafe) => {
    const { parent, outputRoot } = await createOutputRoot();
    await expect(
      publishSpriteCandidateBundle({
        outputRoot,
        files: new Map([[unsafe, "bad"]]),
        verifyBundle: verifyReadableBundle
      })
    ).rejects.toThrow(/Invalid sprite output path/);
    expect(await transactionDebris(parent, outputRoot)).toEqual([]);
  });

  it("rejects a file-directory path collision before acquiring the lease", async () => {
    const { parent, outputRoot } = await createOutputRoot();
    await expect(
      publishSpriteCandidateBundle({
        outputRoot,
        files: new Map([
          ["qa", "file"],
          ["qa/report.txt", "nested"]
        ]),
        verifyBundle: verifyReadableBundle
      })
    ).rejects.toThrow(/both a file and directory/);
    expect(await transactionDebris(parent, outputRoot)).toEqual([]);
  });
});

function candidateFiles(marker: string) {
  return new Map<string, string | Uint8Array>([
    ["qa/report.txt", `${marker}\n`],
    ["manifest.json", `{"marker":"${marker}"}\n`],
    ["binary/frame.bin", Uint8Array.from([0, 17, 129, 255])]
  ]);
}

async function createOutputRoot() {
  const parent = await mkdtemp(path.join(os.tmpdir(), "epoch-sprite-output-"));
  temporaryRoots.push(parent);
  return { parent, outputRoot: path.join(parent, "candidate") };
}

async function writeRawBundle(
  root: string,
  files: ReadonlyMap<string, string | Uint8Array>
) {
  for (const [relative, content] of files) {
    const filename = path.join(root, relative);
    await mkdir(path.dirname(filename), { recursive: true });
    await writeFile(filename, content);
  }
}

async function expectBundle(
  root: string,
  expected: ReadonlyMap<string, string | Uint8Array>
) {
  expectFileMapsEqual(await collectFiles(root), expectedBytes(expected));
}

async function verifyReadableBundle(root: string) {
  const files = await collectFiles(root);
  if (files.size !== 3 || !files.has("manifest.json")) {
    throw new Error("bundle is incomplete");
  }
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

function expectFileMapsEqual(actual: Map<string, Buffer>, expected: Map<string, Buffer>) {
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

function requiredTransactionPaths(
  paths: SpriteOutputTransactionPaths | undefined
): SpriteOutputTransactionPaths {
  if (!paths) throw new Error("Expected transaction paths to be captured");
  return paths;
}
