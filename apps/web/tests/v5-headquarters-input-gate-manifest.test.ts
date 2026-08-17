import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { Assets, Texture, TextureSource } from "pixi.js";
import { describe, expect, it, vi } from "vitest";
import {
  headquartersInputGateRotationDegrees,
  loadV5HeadquartersInputGateAsset,
  V5_HEADQUARTERS_INPUT_GATE_FRAME_DATA_SHA256,
  V5_HEADQUARTERS_INPUT_GATE_MANIFEST_SHA256
} from "../src/presentation/renderer/v5-headquarters-input-gate-manifest";

describe("V5 headquarters input gate manifest", () => {
  it("pins the immutable manifest and frame-data bytes", () => {
    expect(hashFile("assets/manifests/v5-hq-material-input-gate-v1.json")).toBe(
      V5_HEADQUARTERS_INPUT_GATE_MANIFEST_SHA256
    );
    expect(hashFile(
      "assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1/frame-data.json"
    )).toBe(V5_HEADQUARTERS_INPUT_GATE_FRAME_DATA_SHA256);
  });

  it("maps base north to cardinal clockwise rotations", () => {
    expect([0, 1, 2, 3].map((direction) =>
      headquartersInputGateRotationDegrees(direction as 0 | 1 | 2 | 3)
    )).toEqual([0, 90, 180, 270]);
  });

  it("fails closed before following asset references when manifest bytes drift", async () => {
    const manifest = readFileSync(
      "assets/manifests/v5-hq-material-input-gate-v1.json"
    );
    const drifted = new Uint8Array(manifest.byteLength + 1);
    drifted.set(manifest);
    drifted[drifted.length - 1] = 0x20;
    const fetchImpl = vi.fn(async () => new Response(drifted.buffer));

    await expect(loadV5HeadquartersInputGateAsset({
      density: 1,
      fetchImpl: fetchImpl as unknown as typeof fetch
    })).rejects.toThrow("HQ material input gate manifest hash mismatch");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("loads and crops both densities from the immutable published bytes", async () => {
    const atlas1x = new Texture({
      source: new TextureSource({ width: 64, height: 64 })
    });
    const atlas2x = new Texture({
      source: new TextureSource({ width: 128, height: 128 })
    });
    const loadAtlas = vi.spyOn(Assets, "load")
      .mockResolvedValueOnce(atlas1x as never)
      .mockResolvedValueOnce(atlas2x as never);
    const fetchImpl = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      const path = publishedFileByUrl.get(url);
      if (!path) return new Response(null, { status: 404 });
      return new Response(copyToArrayBuffer(readFileSync(path)));
    });

    const one = await loadV5HeadquartersInputGateAsset({
      density: 1,
      fetchImpl: fetchImpl as unknown as typeof fetch
    });
    const two = await loadV5HeadquartersInputGateAsset({
      density: 2,
      fetchImpl: fetchImpl as unknown as typeof fetch
    });

    expect(one.logicalSize).toEqual([56, 56]);
    expect(two.logicalSize).toEqual([56, 56]);
    expect([one.texture.frame.x, one.texture.frame.y,
      one.texture.frame.width, one.texture.frame.height]).toEqual([
      4, 4, 56, 56
    ]);
    expect([two.texture.frame.x, two.texture.frame.y,
      two.texture.frame.width, two.texture.frame.height]).toEqual([
      8, 8, 112, 112
    ]);
    expect(loadAtlas).toHaveBeenCalledTimes(2);
    expect(fetchImpl.mock.calls.map(([url]) => String(url))).toEqual([
      "/assets/manifests/v5-hq-material-input-gate-v1.json",
      "/assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1/frame-data.json",
      "/assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1/body@1x.png",
      "/assets/manifests/v5-hq-material-input-gate-v1.json",
      "/assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1/frame-data.json",
      "/assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1/body@2x.png"
    ]);

    one.texture.destroy();
    two.texture.destroy();
    atlas1x.destroy(true);
    atlas2x.destroy(true);
    loadAtlas.mockRestore();
  });
});

const publishedFileByUrl = new Map<string, string>([
  [
    "/assets/manifests/v5-hq-material-input-gate-v1.json",
    "assets/manifests/v5-hq-material-input-gate-v1.json"
  ],
  [
    "/assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1/frame-data.json",
    "assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1/frame-data.json"
  ],
  [
    "/assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1/body@1x.png",
    "assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1/body@1x.png"
  ],
  [
    "/assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1/body@2x.png",
    "assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1/body@2x.png"
  ]
]);

function copyToArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}

function hashFile(path: string): string {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}
