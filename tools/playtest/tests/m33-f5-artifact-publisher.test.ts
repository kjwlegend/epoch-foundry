import {
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  assertM33F5ArtifactFileSet,
  publishM33F5FixturePack,
  validateM33F5PublishedDirectory
} from "../m33-f5-artifact-publisher";
import { createM33F5FixturePack } from "../m33-f5-fixture-pack";

const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true })
    )
  );
});

describe("M3.3 F5 atomic fixture publisher", () => {
  it("validates staging and replaces stale output as one directory", async () => {
    const root = await mkdtemp(
      join(tmpdir(), "fluxloom-m33-f5-")
    );
    temporaryDirectories.push(root);
    const output = join(root, "m3-3-f5");
    const pack = createM33F5FixturePack();

    await publishM33F5FixturePack(pack, output);
    await writeFile(join(output, "stale.save.json"), "stale");
    await publishM33F5FixturePack(pack, output);
    await validateM33F5PublishedDirectory(pack, output);

    const filenames = await readdir(output);
    expect(filenames).not.toContain("stale.save.json");
    expect(await readFile(join(output, "manifest.json"), "utf8")).toBe(
      pack.manifestJson
    );
  });

  it("rejects any unmanifested artifact", () => {
    const pack = createM33F5FixturePack();
    const filenames = [
      ...pack.artifacts.map(({ filename }) => filename),
      "manifest.json",
      "manifest.sha256",
      "unexpected.json"
    ];

    expect(() =>
      assertM33F5ArtifactFileSet(pack, filenames)
    ).toThrow(/artifact set mismatch/);
  });
});
