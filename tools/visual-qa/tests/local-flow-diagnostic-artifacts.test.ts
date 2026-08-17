import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  hashDirectory,
  publishStagedDirectory,
  renderSha256Sums
} from "../local-flow-diagnostic-artifacts";

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map((root) =>
      rm(root, { recursive: true, force: true })
    )
  );
});

describe("local-flow diagnostic artifact publication", () => {
  it("hashes a directory independently of creation order", async () => {
    const first = await temporaryRoot();
    const second = await temporaryRoot();
    await mkdir(path.join(first, "nested"));
    await writeFile(path.join(first, "z.txt"), "last");
    await writeFile(
      path.join(first, "nested", "a.txt"),
      "first"
    );
    await mkdir(path.join(second, "nested"));
    await writeFile(
      path.join(second, "nested", "a.txt"),
      "first"
    );
    await writeFile(path.join(second, "z.txt"), "last");

    expect(await hashDirectory(first)).toBe(
      await hashDirectory(second)
    );
  });

  it("sorts SHA256SUMS by artifact path", () => {
    expect(
      renderSha256Sums([
        { file: "z.png", sha256: "z-hash" },
        { file: "a.png", sha256: "a-hash" }
      ])
    ).toBe("a-hash  a.png\nz-hash  z.png\n");
  });

  it("replaces a completed output only after staging exists", async () => {
    const root = await temporaryRoot();
    const staging = path.join(root, "staging");
    const output = path.join(root, "output");
    await mkdir(staging);
    await mkdir(output);
    await writeFile(path.join(staging, "new.txt"), "new");
    await writeFile(path.join(output, "old.txt"), "old");

    await publishStagedDirectory(staging, output);

    expect(
      await readFile(path.join(output, "new.txt"), "utf8")
    ).toBe("new");
    await expect(
      readFile(path.join(output, "old.txt"), "utf8")
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("restores the prior output when staging publication fails", async () => {
    const root = await temporaryRoot();
    const missingStaging = path.join(root, "missing");
    const output = path.join(root, "output");
    await mkdir(output);
    await writeFile(path.join(output, "old.txt"), "old");

    await expect(
      publishStagedDirectory(missingStaging, output)
    ).rejects.toMatchObject({ code: "ENOENT" });

    expect(
      await readFile(path.join(output, "old.txt"), "utf8")
    ).toBe("old");
  });
});

async function temporaryRoot(): Promise<string> {
  const root = await mkdtemp(
    path.join(os.tmpdir(), "fluxloom-local-flow-")
  );
  temporaryRoots.push(root);
  return root;
}
