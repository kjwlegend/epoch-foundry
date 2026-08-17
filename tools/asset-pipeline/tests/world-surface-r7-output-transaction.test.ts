import { mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { verifyR7HashManifests } from "../world-surface-r7-output-files";
import { assertR7OutputLeaseFree } from "../world-surface-r7-output-lease";
import {
  R7SourceWriter,
  withR7SourceWriter,
  type R7InstallStep,
  type R7SourceWriterOptions
} from "../world-surface-r7-source-writer";

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map((root) => rm(root, { recursive: true, force: true }))
  );
});

describe("R7 rollback-safe exclusive output transaction", () => {
  it("uses unique sibling staging and rejects a competing writer", async () => {
    const { candidateRoot } = await createFixtureRoot();
    const first = new R7SourceWriter(candidateRoot, { runId: "writer-a" });
    const second = new R7SourceWriter(candidateRoot, { runId: "writer-b" });
    expect(first.stagingRoot).not.toBe(second.stagingRoot);
    expect(path.dirname(first.stagingRoot)).toBe(path.dirname(candidateRoot));
    await first.prepare(["images"]);
    await expect(second.prepare(["images"])).rejects.toThrow(/lease is already held/);
    await expect(assertR7OutputLeaseFree(candidateRoot)).rejects.toThrow(/being installed/);
    await first.abort();
    await assertR7OutputLeaseFree(candidateRoot);
  });

  for (const step of [
    "before-backup",
    "after-backup",
    "after-install",
    "after-post-install-verify",
    "before-backup-cleanup"
  ] as const) {
    it(`restores last-good when ${step} fails`, async () => {
      const { parent, candidateRoot } = await createFixtureRoot();
      await installProbe(candidateRoot, "last-good", 41, { runId: `seed-${step}` });
      await expect(
        installProbe(candidateRoot, "new-candidate", 99, {
          runId: `failure-${step}`,
          onInstallStep: async (currentStep) => {
            if (currentStep !== step) return;
            if (step === "after-backup") {
              await expect(pathExists(candidateRoot)).resolves.toBe(false);
              await expect(assertR7OutputLeaseFree(candidateRoot)).rejects.toThrow(
                /being installed/
              );
            }
            throw new Error(`injected ${step} failure`);
          }
        })
      ).rejects.toThrow(`injected ${step} failure`);
      expect(await readFile(path.join(candidateRoot, "marker.txt"), "utf8")).toBe(
        "last-good\n"
      );
      await verifyR7HashManifests(candidateRoot);
      await assertR7OutputLeaseFree(candidateRoot);
      expect(await transactionDebris(parent, candidateRoot)).toEqual([]);
    });
  }

  it("restores last-good when post-install ledger verification detects tampering", async () => {
    const { candidateRoot } = await createFixtureRoot();
    await installProbe(candidateRoot, "last-good", 17, { runId: "seed-tamper" });
    await expect(
      installProbe(candidateRoot, "tampered-new", 88, {
        runId: "tampered-install",
        onInstallStep: async (step, paths) => {
          if (step === "after-install") {
            await writeFile(path.join(paths.candidateRoot, "marker.txt"), "tampered\n");
          }
        }
      })
    ).rejects.toThrow(/hashes.json mismatch/);
    expect(await readFile(path.join(candidateRoot, "marker.txt"), "utf8")).toBe(
      "last-good\n"
    );
    await verifyR7HashManifests(candidateRoot);
  });

  it("does not install staging when a mandatory gate throws before finalize", async () => {
    const { candidateRoot } = await createFixtureRoot();
    await installProbe(candidateRoot, "last-good", 11, { runId: "seed-gate" });
    await expect(
      withR7SourceWriter(
        candidateRoot,
        ["images"],
        async (writer) => {
          await writeProbeFiles(writer, "failed-gate", 201);
          await writer.writeHashManifests();
          throw new Error("mandatory mechanical gate failed");
        },
        { runId: "failed-gate" }
      )
    ).rejects.toThrow(/mandatory mechanical gate failed/);
    expect(await readFile(path.join(candidateRoot, "marker.txt"), "utf8")).toBe(
      "last-good\n"
    );
    await verifyR7HashManifests(candidateRoot);
  });

  it("keeps managed readers behind the lease gap and exposes only a complete new set", async () => {
    const { candidateRoot } = await createFixtureRoot();
    await installProbe(candidateRoot, "last-good", 7, { runId: "seed-reader" });
    const observed: R7InstallStep[] = [];
    await installProbe(candidateRoot, "complete-new", 8, {
      runId: "reader-observation",
      onInstallStep: async (step, paths) => {
        observed.push(step);
        if (step === "after-backup") {
          expect(await pathExists(paths.candidateRoot)).toBe(false);
          await expect(assertR7OutputLeaseFree(paths.candidateRoot)).rejects.toThrow(
            /being installed/
          );
        }
        if (step === "after-install") {
          await verifyR7HashManifests(paths.candidateRoot);
          expect(await readFile(path.join(paths.candidateRoot, "marker.txt"), "utf8")).toBe(
            "complete-new\n"
          );
        }
      }
    });
    expect(observed).toEqual([
      "before-backup",
      "after-backup",
      "after-install",
      "after-post-install-verify",
      "before-backup-cleanup"
    ]);
    await verifyR7HashManifests(candidateRoot);
    await assertR7OutputLeaseFree(candidateRoot);
  });
});

async function createFixtureRoot() {
  const parent = await mkdtemp(path.join(tmpdir(), "fluxloom-r7-output-"));
  temporaryRoots.push(parent);
  return { parent, candidateRoot: path.join(parent, "candidate") };
}

async function installProbe(
  candidateRoot: string,
  marker: string,
  value: number,
  options: R7SourceWriterOptions
): Promise<void> {
  await withR7SourceWriter(
    candidateRoot,
    ["images"],
    async (writer) => {
      await writeProbeFiles(writer, marker, value);
      await writer.writeHashManifests();
    },
    options
  );
}

async function writeProbeFiles(writer: R7SourceWriter, marker: string, value: number) {
  await writer.writeImage("images/probe.png", {
    width: 2,
    height: 2,
    rgb: new Uint8Array(12).fill(value)
  });
  await writer.writeText("marker.txt", `${marker}\n`);
}

async function transactionDebris(parent: string, candidateRoot: string): Promise<string[]> {
  const prefix = path.basename(candidateRoot);
  return (await readdir(parent)).filter(
    (entry) =>
      entry.startsWith(`${prefix}.staging-`) ||
      entry.startsWith(`${prefix}.backup-`) ||
      entry === `${prefix}.install-lock`
  );
}

async function pathExists(filename: string): Promise<boolean> {
  try {
    await stat(filename);
    return true;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return false;
    throw error;
  }
}
