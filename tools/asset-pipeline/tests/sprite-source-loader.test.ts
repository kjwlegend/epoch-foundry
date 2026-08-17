import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { readValidatedSpriteSourceSet } from "../sprite-authoring-v1/sprite-source-loader";

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map((directory) => rm(directory, { recursive: true, force: true }))
  );
});

describe("sprite-authoring-v1 source isolation", () => {
  it("reads only hashed masters below the declared source set", async () => {
    const fixture = await createFixture();
    const result = await readValidatedSpriteSourceSet({
      sourceBase: fixture.sourceBase,
      sourceRoot: fixture.sourceRoot
    });
    expect(result.frames).toHaveLength(1);
    expect(result.frames[0]?.bytes.equals(fixture.sourceBytes)).toBe(true);
    expect(result.manifestSha256).toMatch(/^[a-f0-9]{64}$/);
  });

  it("rejects source hash drift", async () => {
    const fixture = await createFixture();
    await writeFile(fixture.sourceFile, Buffer.from("changed-source"));
    await expect(
      readValidatedSpriteSourceSet({
        sourceBase: fixture.sourceBase,
        sourceRoot: fixture.sourceRoot
      })
    ).rejects.toThrow(/Source hash mismatch/);
  });

  it("rejects a master symlink that escapes the source set", async () => {
    const fixture = await createFixture();
    const outside = path.join(fixture.temporaryRoot, "outside.svg");
    await writeFile(outside, fixture.sourceBytes);
    await rm(fixture.sourceFile);
    await symlink(outside, fixture.sourceFile);
    await expect(
      readValidatedSpriteSourceSet({
        sourceBase: fixture.sourceBase,
        sourceRoot: fixture.sourceRoot
      })
    ).rejects.toThrow(/escapes its allowed root/);
  });

  it("rejects a source set outside the configured source base", async () => {
    const fixture = await createFixture();
    const unrelatedBase = path.join(fixture.temporaryRoot, "unrelated");
    await mkdir(unrelatedBase);
    await expect(
      readValidatedSpriteSourceSet({
        sourceBase: unrelatedBase,
        sourceRoot: fixture.sourceRoot
      })
    ).rejects.toThrow(/sprite source root escapes/);
  });
});

async function createFixture(): Promise<{
  readonly temporaryRoot: string;
  readonly sourceBase: string;
  readonly sourceRoot: string;
  readonly sourceFile: string;
  readonly sourceBytes: Buffer;
}> {
  const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), "sprite-authoring-v1-"));
  temporaryRoots.push(temporaryRoot);
  const sourceBase = path.join(temporaryRoot, "assets", "source", "sprites");
  const sourceRoot = path.join(sourceBase, "building", "test-core-v1");
  const mastersRoot = path.join(sourceRoot, "masters");
  await mkdir(mastersRoot, { recursive: true });
  const sourceBytes = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="224" height="224"></svg>'
  );
  const sourceFile = path.join(mastersRoot, "extractor.idle.north.master.svg");
  await writeFile(sourceFile, sourceBytes);
  await writeFile(path.join(sourceRoot, "provenance.md"), "# Test provenance\n");
  await writeFile(
    path.join(sourceRoot, "authoring-manifest.json"),
    `${JSON.stringify(manifest(sha256(sourceBytes)), null, 2)}\n`
  );
  return { temporaryRoot, sourceBase, sourceRoot, sourceFile, sourceBytes };
}

function manifest(sourceHash: string): Record<string, unknown> {
  return {
    schemaVersion: 1,
    sourceSetId: "source.sprite.test-core-v1",
    atlasSetId: "atlas.sprite.test-core-v1",
    status: "source-candidate",
    sourceScale: 4,
    licenseRef: "license.internal-test-core-v1",
    provenanceRef: "provenance.md",
    rendering: {
      colorSpace: "sRGB",
      alphaMode: "straight",
      outputDensities: [1, 2],
      maxAtlasEdge: 2048,
      rotation: false,
      paddingLogicalPixels: 4,
      extrusionLogicalPixels: 4,
      mipmaps: false
    },
    assetSets: [
      {
        assetSetId: "asset.building.extractor.test",
        family: "building",
        kind: "world-sprite",
        atlasGroup: "test-machines",
        logicalSize: [56, 56],
        footprint: [1, 1],
        anchor: [0.5, 0.5],
        pivot: [28, 28],
        trim: true,
        edgeMode: "clamp",
        coverage: [
          {
            state: "idle",
            directions: ["north"],
            frameCount: 1,
            playback: "hold",
            reducedMotionFrame: 0
          }
        ]
      }
    ],
    frames: [
      {
        frameId: "asset.building.extractor.test.idle.north.0000",
        assetSetId: "asset.building.extractor.test",
        state: "idle",
        direction: "north",
        index: 0,
        durationMs: 1000,
        source: {
          file: "masters/extractor.idle.north.master.svg",
          sha256: sourceHash
        },
        events: []
      }
    ]
  };
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

