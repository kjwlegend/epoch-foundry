import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildUiShellAtlas } from "../build-ui-shell-atlas";
import { validateUiShellGeneratedSet } from "../ui-shell-atlas-validation";

describe("UI shell atlas deterministic integration", () => {
  let temporaryRoot = "";
  let firstFiles = new Map<string, Buffer>();
  let outputRoot = "";
  let manifestPath = "";

  beforeAll(async () => {
    temporaryRoot = await mkdtemp(path.join(os.tmpdir(), "fluxloom-ui-shell-atlas-"));
    outputRoot = path.join(temporaryRoot, "generated", "fullscreen-ui-shell-v1");
    manifestPath = path.join(temporaryRoot, "manifests", "fullscreen-ui-shell-v1.json");
    await buildUiShellAtlas({ outputRoot, manifestPath });
    firstFiles = await collectFiles(temporaryRoot);
    await buildUiShellAtlas({ outputRoot, manifestPath });
  }, 30_000);

  afterAll(async () => {
    if (temporaryRoot) await rm(temporaryRoot, { recursive: true, force: true });
  });

  it("produces a byte-identical complete file set on consecutive builds", async () => {
    const secondFiles = await collectFiles(temporaryRoot);
    expect([...secondFiles.keys()]).toEqual([...firstFiles.keys()]);
    for (const [name, first] of firstFiles) {
      expect(secondFiles.get(name)?.equals(first), name).toBe(true);
    }
  });

  it("validates hashes, metadata, alpha, extrusion, padding, and budgets", async () => {
    await expect(
      validateUiShellGeneratedSet({ outputRoot, manifestPath })
    ).resolves.toEqual({
      assetCount: 15,
      atlasCount: 2,
      rendererVersion: "149.0.7827.55",
      runtimeApproved: false
    });
  });
});

async function collectFiles(root: string): Promise<Map<string, Buffer>> {
  const result = new Map<string, Buffer>();
  await visit(root, "");
  return result;

  async function visit(directory: string, prefix: string): Promise<void> {
    const entries = await readdir(directory, { withFileTypes: true });
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const relative = prefix ? path.posix.join(prefix, entry.name) : entry.name;
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) await visit(absolute, relative);
      else if (entry.isFile()) result.set(relative, await readFile(absolute));
    }
  }
}
