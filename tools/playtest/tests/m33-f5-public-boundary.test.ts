import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createM33F5FixturePack } from "../m33-f5-fixture-pack";
import { assertM33F5PublicBoundary } from "../m33-f5-public-boundary";

const TEST_PRIVATE_VALUES = [
  "round-private-seed-alpha",
  "round-private-seed-bravo"
] as const;

describe("M3.3 F5 public/private oracle boundary", () => {
  it("keeps private fields, answers, and test seeds out of public artifacts", async () => {
    const pack = createM33F5FixturePack();
    const publicArtifacts = [
      ["manifest.json", pack.manifestJson],
      ...pack.artifacts.map(
        ({ filename, serialized }) =>
          [filename, serialized] as const
      ),
      ...(await publicMarkdown())
    ] as const;

    for (const [label, text] of publicArtifacts) {
      expect(() =>
        assertM33F5PublicBoundary(
          label,
          text,
          TEST_PRIVATE_VALUES
        )
      ).not.toThrow();
    }
    expect(
      pack.artifacts.some(({ filename }) =>
        /oracle|private/i.test(filename)
      )
    ).toBe(false);
  });

  it("fails closed when a public payload contains an oracle field", () => {
    expect(() =>
      assertM33F5PublicBoundary(
        "synthetic-public-manifest",
        '{"faultCommand":{"position":{"x":1,"y":0}}}'
      )
    ).toThrow(/private oracle field/);
  });
});

async function publicMarkdown(): Promise<
  readonly (readonly [string, string])[]
> {
  const repositoryRoot = fileURLToPath(
    new URL("../../../", import.meta.url)
  );
  const docs = join(repositoryRoot, "docs");
  const relativeFiles = (
    await readdir(docs, { recursive: true })
  ).filter((path) => path.endsWith(".md"));
  const files = [
    ...relativeFiles.map((path) => join(docs, path)),
    join(repositoryRoot, "tools/playtest/README.md")
  ];
  return Promise.all(
    files.map(async (path) => [
      path,
      await readFile(path, "utf8")
    ])
  );
}
