import { createHash } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  symlink,
  writeFile
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createServer } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import type {
  SpriteAssetSetDefinition,
  SpriteAuthoringManifest,
  SpriteFrameDefinition,
  ValidatedSpriteSourceSet
} from "../sprite-authoring-v1/sprite-authoring-model";
import { buildSpriteSetForTests } from "../sprite-authoring-v1/build-sprite-set";
import { packSpriteAtlas } from "../sprite-authoring-v1/sprite-atlas-packer";
import {
  createPackedAtlasQa,
  encodePackedAtlasQa,
  type SpriteQaFrameVariantMetadata
} from "../sprite-authoring-v1/sprite-contact-sheet";
import {
  createSpriteCandidateOutput,
  createSpriteHashLedger
} from "../sprite-authoring-v1/sprite-output-manifest";
import {
  decodeSrgbStraightAlphaPng,
  encodeSrgbStraightAlphaPng
} from "../sprite-authoring-v1/sprite-png-codec";
import type { TrimmedSpriteRaster } from "../sprite-authoring-v1/sprite-raster-trim";
import { verifySpriteCandidateBundle } from "../sprite-authoring-v1/verify-sprite-set";

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(temporaryRoots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

describe("sprite-authoring-v1 independent candidate verifier", () => {
  it("verifies a real PNG bundle and returns a read-only candidate summary", async () => {
    const root = await createBundle();
    const summary = await verifySpriteCandidateBundle(root);

    expect(summary).toMatchObject({
      bundleRoot: await realpath(root),
      status: "candidate",
      atlasCount: 2,
      assetSetCount: 1,
      frameCount: 2,
      packedFrameCount: 4,
      pngCount: 8,
      jsonCount: 5
    });
    expect(summary.fileCount).toBe(summary.hashedFileCount + 2);
    expect(summary.qaFiles).toEqual([
      "qa/contact-sheet.png",
      "qa/contact-sheet.json",
      "qa/state-direction-matrix.png",
      "qa/alpha-edge-sheet.png",
      "qa/atlas-map.png",
      "qa/tile-seam-sheet.png"
    ]);
    expect(Object.isFrozen(summary)).toBe(true);
    expect(Object.isFrozen(summary.qaFiles)).toBe(true);
  });

  it("rejects payload tampering and an unledgered extra file", async () => {
    const tampered = await createBundle();
    await writeFile(path.join(tampered, "qa/contact-sheet.json"), "{\"tampered\":true}\n");
    await expect(verifySpriteCandidateBundle(tampered)).rejects.toThrow(/Ledger (byte size|SHA-256) mismatch/);

    const extra = await createBundle();
    await writeFile(path.join(extra, "qa/extra.json"), "{}\n");
    await expect(verifySpriteCandidateBundle(extra)).rejects.toThrow(/file set mismatch/);
  });

  it("rejects symlinks before trusting the ledgers", async () => {
    const root = await createBundle();
    await symlink("../sprite-set-manifest.json", path.join(root, "qa/manifest-link.json"));
    await expect(verifySpriteCandidateBundle(root)).rejects.toThrow(/must not contain symlinks/);
  });

  it("rejects filesystem special files before opening bundle payloads", async () => {
    const root = await createBundle();
    const socketPath = path.join(root, "qa", "injected.sock");
    const server = createServer();
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(socketPath, resolve);
    });
    try {
      await expect(verifySpriteCandidateBundle(root)).rejects.toThrow(/must not contain special files/);
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  });

  it("rejects directories outside the bounded root-plus-qa candidate layout", async () => {
    const root = await createBundle();
    const tooDeep = path.join(root, "qa", "nested", "deeper");
    await mkdir(tooDeep, { recursive: true });
    await writeFile(path.join(tooDeep, "payload.bin"), "bounded");
    await expect(verifySpriteCandidateBundle(root)).rejects.toThrow(/unexpected directory/);
  });

  it("strictly decodes every PNG and parses every JSON, including extra QA pages", async () => {
    const badPng = await createBundle();
    await writeFile(path.join(badPng, "qa/contact-sheet-page-0002.png"), Buffer.from("not-png"));
    await rebuildLedgers(badPng);
    await expect(verifySpriteCandidateBundle(badPng)).rejects.toThrow(/Invalid sRGB straight-alpha RGBA PNG/);

    const badJson = await createBundle();
    await writeFile(path.join(badJson, "qa/contact-sheet.json"), "{broken\n");
    await rebuildLedgers(badJson);
    await expect(verifySpriteCandidateBundle(badJson)).rejects.toThrow(/Invalid JSON/);
  });

  it("rejects canonical placeholder QA JSON and a valid 2x2 placeholder QA image", async () => {
    const placeholderJson = await createBundle();
    await writeFile(path.join(placeholderJson, "qa/contact-sheet.json"), "{}\n");
    await rebuildLedgers(placeholderJson);
    await expect(verifySpriteCandidateBundle(placeholderJson)).rejects.toThrow(/Packed-atlas QA byte mismatch/);

    const placeholderPng = await createBundle();
    await writeFile(
      path.join(placeholderPng, "qa/contact-sheet.png"),
      encodeSrgbStraightAlphaPng(2, 2, opaqueRgba(2, 2, [220, 120, 40, 255]))
    );
    await rebuildLedgers(placeholderPng);
    await expect(verifySpriteCandidateBundle(placeholderPng)).rejects.toThrow(/Packed-atlas QA byte mismatch/);
  });

  it("cross-checks canonical rasterization records against source frames and renderer contracts", async () => {
    const root = await createBundle();
    await editJson(root, "qa/rasterization-records.json", (records) => {
      const first = objectArray(records, "records")[0] as Record<string, unknown>;
      first.renderer = "chromium-svg-srgb";
    });
    await rebuildLedgers(root);
    await expect(verifySpriteCandidateBundle(root)).rejects.toThrow(/Rasterization renderer mismatch/);
  });

  it("rejects tampered clamp extrusion pixels", async () => {
    const root = await createBundle();
    await tamperFirstAtlasExtrusionPixel(root);
    await rebuildLedgers(root);
    await expect(verifySpriteCandidateBundle(root)).rejects.toThrow(/extrusion pixel mismatch/);
  });

  it("rejects tampered wrap extrusion pixels from the real tile fixture", async () => {
    const outputBase = await realpath(
      await mkdtemp(path.join(os.tmpdir(), "epoch-sprite-wrap-verifier-"))
    );
    temporaryRoots.push(outputBase);
    const built = await buildSpriteSetForTests({
      sourceRoot: path.resolve("assets/source/sprites/fixture/sprite-authoring-v1-fixture"),
      testOutputBase: outputBase
    });
    await tamperAtlasExtrusionPixel(built.outputRoot, "wrap");
    await rebuildLedgers(built.outputRoot);
    await expect(verifySpriteCandidateBundle(built.outputRoot)).rejects.toThrow(/wrap extrusion pixel mismatch/);
  });

  it.each([
    ["pivot", (manifest: Record<string, unknown>) => {
      const frame = objectArray(manifest, "frames")[0] as Record<string, unknown>;
      const variant = objectArray(frame, "variants")[0] as Record<string, unknown>;
      const pivot = variant.pivotWithinTrim as Record<string, unknown>;
      pivot.x = Number(pivot.x) + 1;
    }, /pivotWithinTrim/],
    ["untrimmed coverage", (manifest: Record<string, unknown>) => {
      const asset = objectArray(manifest, "assetSets")[0] as Record<string, unknown>;
      asset.trim = false;
    }, /Untrimmed frame/],
    ["inferred outer overlap", (manifest: Record<string, unknown>) => {
      const frames = objectArray(manifest, "frames");
      const first = objectArray(frames[0] as Record<string, unknown>, "variants")[0] as Record<string, unknown>;
      const second = objectArray(frames[1] as Record<string, unknown>, "variants")[0] as Record<string, unknown>;
      const firstRect = first.packedRect as Record<string, unknown>;
      const secondRect = second.packedRect as Record<string, unknown>;
      secondRect.x = Number(firstRect.x) + Number(firstRect.width) + 3;
    }, /outer rectangles overlap/],
    ["inferred outer padding", (manifest: Record<string, unknown>) => {
      const frames = objectArray(manifest, "frames");
      const first = objectArray(frames[0] as Record<string, unknown>, "variants")[0] as Record<string, unknown>;
      const second = objectArray(frames[1] as Record<string, unknown>, "variants")[0] as Record<string, unknown>;
      const firstRect = first.packedRect as Record<string, unknown>;
      const secondRect = second.packedRect as Record<string, unknown>;
      secondRect.x = Number(firstRect.x) + Number(firstRect.width) + 8 + 4 - 1;
    }, /violate atlas padding/]
  ] as const)("rejects tampered %s metadata", async (_label, mutate, expected) => {
    const root = await createBundle();
    await editJson(root, "sprite-set-manifest.json", mutate);
    await rebuildLedgers(root);
    await expect(verifySpriteCandidateBundle(root)).rejects.toThrow(expected);
  });

  it("rejects atlas dimension lies and overlapping packed rectangles", async () => {
    const badSize = await createBundle();
    await editJson(badSize, "sprite-set-manifest.json", (manifest) => {
      const atlas = objectArray(manifest, "atlases")[0] as Record<string, unknown>;
      const size = atlas.size as Record<string, unknown>;
      size.width = Number(size.width) + 1;
    });
    await rebuildLedgers(badSize);
    await expect(verifySpriteCandidateBundle(badSize)).rejects.toThrow(/Atlas PNG size mismatch/);

    const overlap = await createBundle();
    await editJson(overlap, "sprite-set-manifest.json", (manifest) => {
      const frames = objectArray(manifest, "frames");
      const firstVariants = objectArray(frames[0] as Record<string, unknown>, "variants");
      const secondVariants = objectArray(frames[1] as Record<string, unknown>, "variants");
      (secondVariants[0] as Record<string, unknown>).packedRect = structuredClone(
        (firstVariants[0] as Record<string, unknown>).packedRect
      );
    });
    await rebuildLedgers(overlap);
    await expect(verifySpriteCandidateBundle(overlap)).rejects.toThrow(/Packed (?:outer )?rectangles overlap/);
  });

  it("rejects promotion flags, missing mandatory QA, and false build counts", async () => {
    const promoted = await createBundle();
    await editJson(promoted, "sprite-set-manifest.json", (manifest) => {
      (manifest.promotion as Record<string, unknown>).runtimeManifestChanged = true;
    });
    await rebuildLedgers(promoted);
    await expect(verifySpriteCandidateBundle(promoted)).rejects.toThrow(/runtimeManifestChanged must equal false/);

    const missingQa = await createBundle();
    await rm(path.join(missingQa, "qa/tile-seam-sheet.png"));
    await rebuildLedgers(missingQa);
    await expect(verifySpriteCandidateBundle(missingQa)).rejects.toThrow(/Missing sprite bundle file: qa\/tile-seam-sheet.png/);

    const falseCounts = await createBundle();
    await editJson(falseCounts, "build-report.json", (report) => {
      const counts = report.counts as Record<string, unknown>;
      counts.packedFrames = Number(counts.packedFrames) + 1;
    });
    await rebuildLedgers(falseCounts);
    await expect(verifySpriteCandidateBundle(falseCounts)).rejects.toThrow(/Build report count mismatch for packedFrames/);
  });

  it.each([
    ["escape", (ledger: Record<string, unknown>) => {
      const files = objectArray(ledger, "files");
      (files[0] as Record<string, unknown>).path = "../escape.png";
    }, /Invalid sprite bundle path/],
    ["duplicate", (ledger: Record<string, unknown>) => {
      const files = objectArray(ledger, "files");
      files.push(structuredClone(files[0]));
    }, /must contain unique values/],
    ["unsorted", (ledger: Record<string, unknown>) => {
      const files = objectArray(ledger, "files");
      [files[0], files[1]] = [files[1], files[0]];
    }, /Unicode code-point order/],
    ["self-reference", (ledger: Record<string, unknown>) => {
      const files = objectArray(ledger, "files");
      (files[0] as Record<string, unknown>).path = "hashes.json";
    }, /Invalid sprite bundle path/]
  ] as const)("rejects %s in hashes.json", async (_label, mutate, expected) => {
    const root = await createBundle();
    await editJson(root, "hashes.json", mutate);
    await expect(verifySpriteCandidateBundle(root)).rejects.toThrow(expected);
  });

  it("rejects duplicate or non-canonical GNU ledger entries", async () => {
    const duplicate = await createBundle();
    const filename = path.join(duplicate, "hashes.sha256");
    const lines = (await readFile(filename, "utf8")).trimEnd().split("\n");
    await writeFile(filename, `${lines[0]}\n${lines.join("\n")}\n`);
    await expect(verifySpriteCandidateBundle(duplicate)).rejects.toThrow(/entry count mismatch/);

    const unsorted = await createBundle();
    const unsortedPath = path.join(unsorted, "hashes.sha256");
    const reversed = (await readFile(unsortedPath, "utf8")).trimEnd().split("\n").reverse();
    await writeFile(unsortedPath, `${reversed.join("\n")}\n`);
    await expect(verifySpriteCandidateBundle(unsorted)).rejects.toThrow(/Unicode code-point order/);
  });
});

async function createBundle(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "epoch-sprite-verifier-"));
  temporaryRoots.push(root);
  const definitions = frameDefinitions();
  const sourceSet = sourceFixture(definitions);
  const rasters = definitions.flatMap((definition, index) => [
    trimmedRaster(definition.frameId, 1, 70 + index),
    trimmedRaster(definition.frameId, 2, 70 + index)
  ]);
  const atlas1 = packSpriteAtlas(rasters.filter((raster) => raster.density === 1), 1);
  const atlas2 = packSpriteAtlas(rasters.filter((raster) => raster.density === 2), 2);
  const frameVariants: SpriteQaFrameVariantMetadata[] = rasters.map((raster) => ({
    frameId: raster.frameId,
    density: raster.density,
    sourceSize: { width: raster.sourceSize[0], height: raster.sourceSize[1] },
    spriteSourceRect: raster.spriteSourceRect,
    pivotWithinTrim: { x: raster.pivotWithinTrim[0], y: raster.pivotWithinTrim[1] }
  }));
  const qaFiles = encodePackedAtlasQa(createPackedAtlasQa({
    manifest: sourceSet.manifest,
    atlases: [atlas1, atlas2],
    frameVariants
  }));
  const output = createSpriteCandidateOutput({
    sourceSet,
    rasters,
    atlases: [
      {
        path: "epoch-machines@1x.png",
        content: encodeSrgbStraightAlphaPng(atlas1.width, atlas1.height, atlas1.rgba),
        atlas: atlas1
      },
      {
        path: "epoch-machines@2x.png",
        content: encodeSrgbStraightAlphaPng(atlas2.width, atlas2.height, atlas2.rgba),
        atlas: atlas2
      }
    ],
    additionalFiles: [
      ...qaFiles,
      {
        path: "qa/rasterization-records.json",
        content: stableJson({
          schemaVersion: 1,
          tool: "sprite-authoring-v1",
          sourceSetId: sourceSet.manifest.sourceSetId,
          atlasSetId: sourceSet.manifest.atlasSetId,
          renderer: {
            playwrightVersion: "1.55.0",
            chromiumVersion: null,
            chromiumLaunched: false
          },
          records: definitions.map((definition) => ({
            frameId: definition.frameId,
            sourceFile: definition.source.file,
            sourceSha256: definition.source.sha256,
            renderer: "pngjs-rgba8-srgb",
            sourceWidth: 32,
            sourceHeight: 32,
            transparentRgbPixelsCleaned: 0
          }))
        })
      }
    ]
  });
  for (const file of output.files) {
    const filename = path.join(root, file.path);
    await mkdir(path.dirname(filename), { recursive: true });
    await writeFile(filename, file.content);
  }
  return root;
}

function sourceFixture(definitions: readonly SpriteFrameDefinition[]): ValidatedSpriteSourceSet {
  const manifest: SpriteAuthoringManifest = {
    schemaVersion: 1,
    sourceSetId: "source.sprite.verifier-fixture",
    atlasSetId: "atlas.sprite.verifier-fixture",
    status: "source-candidate",
    sourceScale: 4,
    licenseRef: "license.epoch-verifier-fixture",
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
    assetSets: [assetSet()],
    frames: definitions
  };
  return {
    sourceRoot: "/validated/source",
    manifestPath: "/validated/source/authoring-manifest.json",
    manifestSha256: "c".repeat(64),
    manifest,
    frames: definitions.map((definition, index) => ({
      definition,
      absolutePath: `/validated/source/${definition.source.file}`,
      bytes: sourceBytes(index)
    }))
  };
}

function frameDefinitions(): readonly SpriteFrameDefinition[] {
  return [0, 1].map((index) => ({
    frameId: `asset.building.verifier.active.fixed.${String(index).padStart(4, "0")}`,
    assetSetId: "asset.building.verifier",
    state: "active",
    direction: "fixed" as const,
    index,
    durationMs: 100,
    source: {
      file: `masters/active-${index}.png`,
      sha256: sha256(sourceBytes(index))
    },
    events: index === 0 ? [{ eventId: "event.machine.intake", offsetMs: 40 }] : []
  }));
}

function assetSet(): SpriteAssetSetDefinition {
  return {
    assetSetId: "asset.building.verifier",
    family: "building",
    kind: "world-sprite",
    atlasGroup: "epoch-machines",
    logicalSize: [8, 8],
    footprint: [1, 1],
    anchor: [0.5, 0.5],
    pivot: [4, 4],
    trim: true,
    edgeMode: "clamp",
    coverage: [{
      state: "active",
      directions: ["fixed"],
      frameCount: 2,
      playback: "loop",
      reducedMotionFrame: 0
    }]
  };
}

function trimmedRaster(frameId: string, density: 1 | 2, channel: number): TrimmedSpriteRaster {
  const width = 6 * density;
  const height = 6 * density;
  const rgba = opaqueRgba(width, height, [channel, 130, 190, 255]);
  return {
    frameId,
    atlasGroup: "epoch-machines",
    density,
    width,
    height,
    edgeMode: "clamp",
    rgba,
    sourceSize: [8 * density, 8 * density],
    spriteSourceRect: { x: density, y: density, width, height },
    pivotWithinTrim: [3 * density, 3 * density]
  };
}

async function rebuildLedgers(root: string): Promise<void> {
  const files = await recursiveFiles(root);
  const content = await Promise.all(files
    .filter((relative) => relative !== "hashes.json" && relative !== "hashes.sha256")
    .map(async (relative) => ({ path: relative, content: await readFile(path.join(root, relative)) })));
  const ledgers = createSpriteHashLedger(content);
  await writeFile(path.join(root, "hashes.json"), ledgers.hashesJson);
  await writeFile(path.join(root, "hashes.sha256"), ledgers.hashesSha256);
}

async function recursiveFiles(root: string, current = root): Promise<string[]> {
  const entries = await readdir(current, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const filename = path.join(current, entry.name);
    if (entry.isDirectory()) return recursiveFiles(root, filename);
    return [path.relative(root, filename).split(path.sep).join("/")];
  }));
  return nested.flat();
}

async function editJson(
  root: string,
  relative: string,
  mutate: (value: Record<string, unknown>) => void
): Promise<void> {
  const filename = path.join(root, relative);
  const value = JSON.parse(await readFile(filename, "utf8")) as Record<string, unknown>;
  mutate(value);
  await writeFile(filename, `${JSON.stringify(value, null, 2)}\n`);
}

async function tamperFirstAtlasExtrusionPixel(root: string): Promise<void> {
  await tamperAtlasExtrusionPixel(root, "clamp");
}

async function tamperAtlasExtrusionPixel(
  root: string,
  edgeMode: "clamp" | "wrap"
): Promise<void> {
  const manifestPath = path.join(root, "sprite-set-manifest.json");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as Record<string, unknown>;
  const assets = objectArray(manifest, "assetSets") as Record<string, unknown>[];
  const asset = assets.find((candidate) => candidate.edgeMode === edgeMode);
  if (!asset) throw new Error(`Missing ${edgeMode} fixture asset`);
  const frame = (objectArray(manifest, "frames") as Record<string, unknown>[])
    .find((candidate) => candidate.assetSetId === asset.assetSetId);
  if (!frame) throw new Error(`Missing ${edgeMode} fixture frame`);
  const variant = (objectArray(frame, "variants") as Record<string, unknown>[])
    .find((candidate) => candidate.density === 1);
  if (!variant) throw new Error(`Missing ${edgeMode} fixture 1x variant`);
  const atlas = (objectArray(manifest, "atlases") as Record<string, unknown>[])
    .find((candidate) => candidate.file === variant.atlasFile);
  if (!atlas) throw new Error(`Missing ${edgeMode} fixture atlas`);
  const atlasFile = String(atlas.file);
  const rect = variant.packedRect as Record<string, unknown>;
  const filename = path.join(root, atlasFile);
  const decoded = decodeSrgbStraightAlphaPng(await readFile(filename));
  const x = Number(rect.x) - 1;
  const y = Number(rect.y);
  const offset = (y * decoded.width + x) * 4;
  decoded.rgba[offset] = ((decoded.rgba[offset] ?? 0) + 1) % 256;
  const encoded = encodeSrgbStraightAlphaPng(decoded.width, decoded.height, decoded.rgba);
  await writeFile(filename, encoded);
  atlas.sha256 = sha256(encoded);
  await writeFile(manifestPath, stableJson(manifest));
}

function objectArray(value: Record<string, unknown>, key: string): unknown[] {
  const result = value[key];
  if (!Array.isArray(result)) throw new Error(`${key} is not an array`);
  return result;
}

function opaqueRgba(width: number, height: number, color: readonly [number, number, number, number]): Uint8Array {
  const rgba = new Uint8Array(width * height * 4);
  for (let offset = 0; offset < rgba.length; offset += 4) rgba.set(color, offset);
  return rgba;
}

function sourceBytes(index: number): Buffer { return Buffer.from(`source-${index}`, "utf8"); }
function sha256(bytes: Uint8Array): string { return createHash("sha256").update(bytes).digest("hex"); }
function stableJson(value: unknown): string { return `${JSON.stringify(value, null, 2)}\n`; }
