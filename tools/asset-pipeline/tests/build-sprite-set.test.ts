import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  readdir,
  rm,
  symlink
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  buildSpriteSetForTests,
  resolveDefaultSpriteOutputRoot,
  resolveProductionSpriteOutputRoot
} from "../sprite-authoring-v1/build-sprite-set";
import { verifySpriteCandidateBundle } from "../sprite-authoring-v1/verify-sprite-set";

const FIXTURE_ROOT = path.resolve(
  "assets/source/sprites/fixture/sprite-authoring-v1-fixture"
);
const RUNTIME_MANIFEST_ROOT = path.resolve("assets/manifests");
const ATLAS_SET_ID = "atlas.sprite.fixture.sprite-authoring-v1-fixture";
const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map((root) => rm(root, { recursive: true, force: true }))
  );
});

describe.sequential("sprite-authoring-v1 top-level build", () => {
  it("builds the real SVG fixture twice with byte-identical complete bundles", async () => {
    const parent = await temporaryRoot();
    const firstBase = await createTestOutputBase(parent, "first");
    const secondBase = await createTestOutputBase(parent, "second");
    const runtimeBefore = await collectFiles(RUNTIME_MANIFEST_ROOT);

    const first = await buildSpriteSetForTests({
      sourceRoot: FIXTURE_ROOT,
      testOutputBase: firstBase
    });
    const second = await buildSpriteSetForTests({
      sourceRoot: FIXTURE_ROOT,
      testOutputBase: secondBase
    });
    const firstRoot = first.outputRoot;
    const secondRoot = second.outputRoot;
    const firstFiles = await collectFiles(firstRoot);
    const secondFiles = await collectFiles(secondRoot);

    expect(first).toMatchObject({
      sourceFrames: 10,
      atlases: 6,
      stagingVerified: true,
      installedVerified: true
    });
    expect(first.chromiumVersion).toMatch(/^\d+\.\d+/);
    expect(second.chromiumVersion).toBe(first.chromiumVersion);
    expectFileMapsEqual(secondFiles, firstFiles);
    expect([...firstFiles.keys()]).toEqual(expect.arrayContaining([...REQUIRED_FILES]));

    const verification = await verifySpriteCandidateBundle(firstRoot);
    expect(verification).toMatchObject({
      status: "candidate",
      atlasCount: 6,
      assetSetCount: 3,
      frameCount: 10,
      packedFrameCount: 20
    });
    const report = jsonFile(firstFiles, "build-report.json") as {
      determinism: {
        timestampsIncluded: boolean;
        randomnessIncluded: boolean;
      };
      promotion: { runtimeManifestChanged: boolean };
    };
    expect(report.determinism).toMatchObject({
      timestampsIncluded: false,
      randomnessIncluded: false
    });
    expect(report.promotion.runtimeManifestChanged).toBe(false);

    const rasterization = jsonFile(firstFiles, "qa/rasterization-records.json") as {
      renderer: {
        playwrightVersion: string;
        chromiumVersion: string;
        chromiumLaunched: boolean;
      };
      records: readonly { renderer: string; frameId: string }[];
    };
    expect(rasterization.renderer).toMatchObject({
      playwrightVersion: expect.stringMatching(/^\d+\.\d+/),
      chromiumVersion: first.chromiumVersion,
      chromiumLaunched: true
    });
    expect(rasterization.records).toHaveLength(10);
    expect(rasterization.records.every(({ renderer }) => renderer === "chromium-svg-srgb"))
      .toBe(true);
    expect(rasterization.records.map(({ frameId }) => frameId))
      .toEqual([...rasterization.records.map(({ frameId }) => frameId)].sort(compareCodePoint));

    expectFileMapsEqual(await collectFiles(RUNTIME_MANIFEST_ROOT), runtimeBefore);
  }, 30_000);

  it("fails a bad source without changing a test-only last-good bundle", async () => {
    const parent = await temporaryRoot();
    const outputBase = await createTestOutputBase(parent, "candidate-base");
    const built = await buildSpriteSetForTests({
      sourceRoot: FIXTURE_ROOT,
      testOutputBase: outputBase
    });
    const outputRoot = built.outputRoot;
    const lastGood = await collectFiles(outputRoot);

    await expect(
      buildSpriteSetForTests({
        sourceRoot: path.resolve("."),
        testOutputBase: outputBase
      })
    ).rejects.toThrow(/escapes its allowed root/);
    expectFileMapsEqual(await collectFiles(outputRoot), lastGood);
    expect((await readdir(parent)).filter((entry) => entry.includes("install-lock")))
      .toEqual([]);
  }, 30_000);

  it("rejects production ancestors, roots, home paths, and the wrong atlas directory", async () => {
    const parent = await temporaryRoot();
    const arbitraryExisting = await createTestOutputBase(parent, "arbitrary-existing");
    const outputBase = path.resolve("assets/generated/atlases");
    const unsafe = [
      path.parse(outputBase).root,
      path.resolve("."),
      outputBase,
      os.homedir(),
      path.join(os.homedir(), ".ssh"),
      arbitraryExisting,
      path.join(outputBase, "atlas.sprite.wrong-directory")
    ];

    for (const candidate of unsafe) {
      await expect(
        resolveProductionSpriteOutputRoot(ATLAS_SET_ID, candidate)
      ).rejects.toThrow(/must exactly match atlasSetId directory/);
    }
  });

  it("rejects symlink leaves and symlink-parent escapes in the test-only boundary", async () => {
    const parent = await temporaryRoot();
    const outside = await createTestOutputBase(parent, "outside");
    const realBase = await createTestOutputBase(parent, "real-base");
    await symlink(outside, path.join(realBase, ATLAS_SET_ID), "dir");
    await expect(
      buildSpriteSetForTests({ sourceRoot: FIXTURE_ROOT, testOutputBase: realBase })
    ).rejects.toThrow(/must be a real directory/);

    const linkedParent = path.join(parent, "linked-parent");
    await symlink(outside, linkedParent, "dir");
    const escapedBase = path.join(linkedParent, "nested");
    await mkdir(path.join(outside, "nested"));
    await expect(
      buildSpriteSetForTests({
        sourceRoot: FIXTURE_ROOT,
        testOutputBase: escapedBase
      })
    ).rejects.toThrow(/must exactly match atlasSetId directory/);
  });

  it("derives and canonically validates the legal production default", async () => {
    expect(resolveDefaultSpriteOutputRoot(ATLAS_SET_ID)).toBe(
      path.resolve("assets/generated/atlases", ATLAS_SET_ID)
    );
    await expect(resolveProductionSpriteOutputRoot(ATLAS_SET_ID)).resolves.toBe(
      path.resolve("assets/generated/atlases", ATLAS_SET_ID)
    );
    expect(() => resolveDefaultSpriteOutputRoot("atlas.sprite.bad/../../escape"))
      .toThrow(/not safe/);
    expect(() => resolveDefaultSpriteOutputRoot("atlas.sprite.bad..escape"))
      .toThrow(/not safe/);
  });
});

const REQUIRED_FILES = [
  "build-report.json",
  "fixture-item@1x.png",
  "fixture-item@2x.png",
  "fixture-machine@1x.png",
  "fixture-machine@2x.png",
  "fixture-tile@1x.png",
  "fixture-tile@2x.png",
  "hashes.json",
  "hashes.sha256",
  "qa/alpha-edge-sheet.png",
  "qa/atlas-map.png",
  "qa/contact-sheet.json",
  "qa/contact-sheet.png",
  "qa/rasterization-records.json",
  "qa/state-direction-matrix.png",
  "qa/tile-seam-sheet.png",
  "sprite-set-manifest.json"
] as const;

async function temporaryRoot(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "epoch-sprite-builder-"));
  const canonical = await realpath(root);
  temporaryRoots.push(canonical);
  return canonical;
}

async function createTestOutputBase(parent: string, name: string): Promise<string> {
  const base = path.join(parent, name);
  await mkdir(base);
  return base;
}

async function collectFiles(root: string): Promise<Map<string, Buffer>> {
  const files = new Map<string, Buffer>();
  await visit(root, "");
  return new Map([...files.entries()].sort(([left], [right]) => compareCodePoint(left, right)));

  async function visit(directory: string, prefix: string): Promise<void> {
    const entries = (await readdir(directory, { withFileTypes: true }))
      .sort((left, right) => compareCodePoint(left.name, right.name));
    for (const entry of entries) {
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) await visit(absolute, relative);
      else files.set(relative, await readFile(absolute));
    }
  }
}

function expectFileMapsEqual(actual: Map<string, Buffer>, expected: Map<string, Buffer>): void {
  expect([...actual.keys()]).toEqual([...expected.keys()]);
  for (const [file, bytes] of expected) {
    expect(actual.get(file)?.equals(bytes), file).toBe(true);
  }
}

function jsonFile(files: Map<string, Buffer>, file: string): unknown {
  const bytes = files.get(file);
  if (!bytes) throw new Error(`Missing fixture file ${file}`);
  return JSON.parse(bytes.toString("utf8")) as unknown;
}

function compareCodePoint(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
