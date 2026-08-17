import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createV5ResourceTopbarRuntimePublication,
  V5_RESOURCE_TOPBAR_PUBLICATION_ATLAS_ROOT,
  V5_RESOURCE_TOPBAR_PUBLICATION_FRAME_DATA_SHA256,
  V5_RESOURCE_TOPBAR_PUBLICATION_MANIFEST_SHA256,
  V5_RESOURCE_TOPBAR_PUBLICATION_MANIFEST_URL
} from "../vite-v5-runtime-publication";

const EXPECTED_ASSET_HASHES = new Map([
  [
    V5_RESOURCE_TOPBAR_PUBLICATION_MANIFEST_URL,
    "6dfffabe5f2e5493696b110f81f47f40665c685e8c1b3b667566dd9c46129351"
  ],
  [
    `/${V5_RESOURCE_TOPBAR_PUBLICATION_ATLAS_ROOT}/frame-data.json`,
    "b7d94ef32e3aa3bd0c47a5dab88a0934439b6e498e2b30fecab8f99604e3f8dc"
  ],
  [
    `/${V5_RESOURCE_TOPBAR_PUBLICATION_ATLAS_ROOT}/body@1x.png`,
    "1b3da89b6d85cc5e8e6df88a12cdd32204ecf3345d06e61c82cc92be3753af6a"
  ],
  [
    `/${V5_RESOURCE_TOPBAR_PUBLICATION_ATLAS_ROOT}/body@2x.png`,
    "79666c4254efed68e55abd908bd68fab873e99cfc1b661cad18e1dc7f94ea0da"
  ]
]);

describe("V5 Fireseed resource topbar publication", () => {
  it("publishes the exact five-icon density pair and frame data", () => {
    const publication = createV5ResourceTopbarRuntimePublication();

    expect(publication.manifest.urlPath).toBe(
      V5_RESOURCE_TOPBAR_PUBLICATION_MANIFEST_URL
    );
    expect(publication.manifest.sha256).toBe(
      V5_RESOURCE_TOPBAR_PUBLICATION_MANIFEST_SHA256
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
  });

  it("gates all canonical icon IDs and true 1x/2x atlas frames", () => {
    const publication = createV5ResourceTopbarRuntimePublication();
    const manifest = JSON.parse(publication.manifest.bytes.toString("utf8"));
    const frameDataAsset = publication.assets.find(
      (asset) => asset.sha256 === V5_RESOURCE_TOPBAR_PUBLICATION_FRAME_DATA_SHA256
    );
    expect(frameDataAsset).toBeDefined();
    const frameData = JSON.parse(frameDataAsset!.bytes.toString("utf8"));
    const expectedIds = [
      "asset.item.wood.icon",
      "asset.item.iron-ore.icon",
      "asset.item.copper-ore.icon",
      "asset.item.coal.icon",
      "asset.item.gold-ore.icon"
    ];

    expect(manifest.runtimeIcons.ag05IconConsumable).toBe(true);
    expect(manifest.runtimeIcons.bodyOnly).toBe(true);
    expect(manifest.runtimeIcons.noLowResolutionUpscale).toBe(true);
    expect(manifest.runtimeIcons.stableFrameOrder).toEqual(expectedIds);
    expect(frameData.frames.map((frame: { stableAssetId: string }) =>
      frame.stableAssetId
    )).toEqual(expectedIds);
    expect(frameData.frames.every((frame: {
      outputs: Record<"1x" | "2x", { size: number[]; densityScale: number }>;
    }) =>
      frame.outputs["1x"].densityScale === 1 &&
      frame.outputs["2x"].densityScale === 2 &&
      frame.outputs["1x"].size.join("x") === "32x32" &&
      frame.outputs["2x"].size.join("x") === "64x64"
    )).toBe(true);
  });
});
