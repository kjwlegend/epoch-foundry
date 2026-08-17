import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createV5ChronicleHudRuntimePublication,
  V5_CHRONICLE_HUD_PUBLICATION_ATLAS_ROOT,
  V5_CHRONICLE_HUD_PUBLICATION_FRAME_DATA_SHA256,
  V5_CHRONICLE_HUD_PUBLICATION_MANIFEST_SHA256,
  V5_CHRONICLE_HUD_PUBLICATION_MANIFEST_URL
} from "../vite-v5-runtime-publication";

const EXPECTED_ASSET_HASHES = new Map([
  [
    "/assets/manifests/v5-civilization-chronicle-hud-v1.json",
    "bef1444c4122e644070b923cf84ce322576377ddc70bd39d12b2ea6ea7dc1d29"
  ],
  [
    `/${V5_CHRONICLE_HUD_PUBLICATION_ATLAS_ROOT}/frame-data.json`,
    "955b797d6b9191a41abb9dd1185b2de363e319f1ba210a81ff756d989feb0fcc"
  ],
  [
    `/${V5_CHRONICLE_HUD_PUBLICATION_ATLAS_ROOT}/body@1x.png`,
    "3a9b10b72a9009c09ac7692ef4133e1bddfac6442e00ee5707d3765ae5ceae78"
  ],
  [
    `/${V5_CHRONICLE_HUD_PUBLICATION_ATLAS_ROOT}/body@2x.png`,
    "e4e411b1160ebed7fd1e75960328e7ad764e7bb2f8f734547d93480613574b6a"
  ]
]);

describe("V5 civilization chronicle HUD publication", () => {
  it("publishes one exact manifest, frame-data file and density pair", () => {
    const publication = createV5ChronicleHudRuntimePublication();

    expect(publication.manifest.urlPath).toBe(
      V5_CHRONICLE_HUD_PUBLICATION_MANIFEST_URL
    );
    expect(publication.manifest.sha256).toBe(
      V5_CHRONICLE_HUD_PUBLICATION_MANIFEST_SHA256
    );
    expect(publication.assets).toHaveLength(4);
    expect(new Set(publication.assets.map((asset) => asset.urlPath))).toEqual(
      new Set(EXPECTED_ASSET_HASHES.keys())
    );
    for (const asset of publication.assets) {
      expect(createHash("sha256").update(asset.bytes).digest("hex")).toBe(
        EXPECTED_ASSET_HASHES.get(asset.urlPath)
      );
    }
    expect(publication.assets.map((asset) => asset.contentType)).toEqual([
      "application/json; charset=utf-8",
      "application/json; charset=utf-8",
      "image/png",
      "image/png"
    ]);
  });

  it("gates all 23 frame recipes, nine-slice insets and tint masks", () => {
    const publication = createV5ChronicleHudRuntimePublication();
    const manifest = JSON.parse(publication.manifest.bytes.toString("utf8"));
    const frameDataAsset = publication.assets.find(
      (asset) => asset.sha256 === V5_CHRONICLE_HUD_PUBLICATION_FRAME_DATA_SHA256
    );
    expect(frameDataAsset).toBeDefined();
    const frameData = JSON.parse(frameDataAsset!.bytes.toString("utf8"));

    expect(frameData.stableFrameOrder).toHaveLength(23);
    expect(frameData.frames).toHaveLength(23);
    expect(new Set(frameData.frames.map((frame: { id: string }) => frame.id))).toEqual(
      new Set(frameData.stableFrameOrder)
    );
    expect(
      frameData.frames
        .filter((frame: { tintable: boolean }) => frame.tintable)
        .map((frame: { id: string }) => frame.id)
        .sort()
    ).toEqual(
      frameData.frames
        .filter((frame: { id: string }) => frame.id.startsWith("ui.chronicle.mask."))
        .map((frame: { id: string }) => frame.id)
        .sort()
    );
    expect(
      frameData.frames
        .filter((frame: { composition: string }) => frame.composition === "nine-slice")
        .map((frame: { id: string; sliceInsets: number[] }) => [
          frame.id,
          frame.sliceInsets
        ])
    ).toEqual([
      ["ui.chronicle.frame.panel", [16, 16, 16, 16]],
      ["ui.chronicle.frame.control-cell", [10, 10, 10, 10]],
      ["ui.chronicle.frame.dock", [28, 18, 28, 18]]
    ]);
    expect(Object.values(manifest.recipes).flat()).toEqual(
      expect.arrayContaining(frameData.stableFrameOrder.filter((id: string) =>
        id !== "ui.chronicle.tick.triplet"
      ))
    );
  });
});
