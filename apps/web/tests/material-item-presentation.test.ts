import { Texture } from "pixi.js";
import { describe, expect, it } from "vitest";
import {
  MATERIAL_ITEM_WORLD_ASSET_IDS,
  MATERIAL_ITEM_WORLD_DESCRIPTORS,
  materialItemTintMaskDataUri,
  materialItemWorldAssetId
} from "../src/presentation/renderer/material-item-assets";
import type {
  LegacyMaterialItemWorldAssetId,
  MaterialItemWorldAssetId
} from "../src/presentation/renderer/material-item-assets";
import {
  MaterialItemMovingLayer,
  movingMaterialItemPosition
} from "../src/presentation/renderer/material-item-layer";
import type { MaterialItemWorldAssetSet } from "../src/presentation/renderer/material-item-loader";

describe("material item presentation candidate", () => {
  it("validates ten independent world Asset IDs from the generated pack", () => {
    expect(MATERIAL_ITEM_WORLD_ASSET_IDS).toHaveLength(10);
    expect(MATERIAL_ITEM_WORLD_DESCRIPTORS).toHaveLength(10);
    expect(new Set(MATERIAL_ITEM_WORLD_DESCRIPTORS.map(({ itemId }) => itemId)).size).toBe(10);
    expect(new Set(MATERIAL_ITEM_WORLD_DESCRIPTORS.map(({ file }) => file)).size).toBe(10);
    for (const descriptor of MATERIAL_ITEM_WORLD_DESCRIPTORS) {
      expect(materialItemWorldAssetId(descriptor.itemId)).toBe(descriptor.assetId);
      expect(descriptor.logicalSize).toEqual([22, 22]);
      expect(descriptor.anchor).toEqual([0.5, 0.5]);
    }
    expect(materialItemWorldAssetId("item.future")).toBeNull();
  });

  it("preserves all stable IDs and generated-file hashes", () => {
    expect(
      MATERIAL_ITEM_WORLD_DESCRIPTORS.map((descriptor) => ({
        assetId: descriptor.assetId,
        sourceSha256: descriptor.sourceSha256,
        outputSha256: descriptor.outputSha256
      }))
    ).toEqual(
      MATERIAL_ITEM_WORLD_ASSET_IDS.map((assetId) => ({
        assetId,
        sourceSha256: EXPECTED_WORLD_HASHES[assetId][0],
        outputSha256: EXPECTED_WORLD_HASHES[assetId][1]
      }))
    );
  });

  it("provides Pixi with white data-URI masks instead of currentColor paint", () => {
    for (const descriptor of MATERIAL_ITEM_WORLD_DESCRIPTORS) {
      expect(descriptor.url).toMatch(
        /^data:image\/svg\+xml;charset=utf-8,/
      );
      expect(descriptor.url).not.toContain("currentColor");
      const decoded = decodeWorldSvg(descriptor.url);
      expect(decoded).not.toContain("currentColor");
      expect(decoded).toContain('fill="none"');
      expect(decoded).toMatch(/(?:fill|stroke)="#ffffff"/);
      expect(
        [...decoded.matchAll(/\b(?:fill|stroke)="([^"]+)"/g)]
          .map((match) => match[1])
          .every((paint) => paint === "none" || paint === "#ffffff")
      ).toBe(true);
    }
  });

  it("rejects SVG markup outside the generated tint-mask contract", () => {
    const root =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">';
    expect(() => materialItemTintMaskDataUri(
      `${root}<script>alert(1)</script></svg>`
    )).toThrow("unsupported SVG element");
    expect(() => materialItemTintMaskDataUri(
      `${root}<path fill="#000000" d="M0 0h1v1Z"/></svg>`
    )).toThrow("unsupported SVG paint");
    expect(() => materialItemTintMaskDataUri(
      `${root}<path fill="currentColor" onclick="alert(1)" d="M0 0h1v1Z"/></svg>`
    )).toThrow("unsupported SVG attribute");
  });

  it("keeps the superseded SVG descriptors out of the approved Runtime set", () => {
    expect(MATERIAL_ITEM_WORLD_DESCRIPTORS.every(({ url }) =>
      !decodeWorldSvg(url).includes("currentColor") &&
      decodeWorldSvg(url).includes("#ffffff")
    )).toBe(true);
  });

  it("positions moving sprites and reports unknown items for programmatic fallback", () => {
    const descriptor = MATERIAL_ITEM_WORLD_DESCRIPTORS[0];
    if (!descriptor) throw new Error("Missing material item fixture");
    const asset = { ...descriptor, texture: Texture.WHITE };
    const set: MaterialItemWorldAssetSet = {
      candidateId: "material-symbols-completion-v1",
      candidate: true,
      runtimeApproved: false,
      assetsByItemId: new Map([[asset.itemId, asset]]),
      assetsById: new Map([[asset.assetId, asset]])
    };
    const layer = new MaterialItemMovingLayer(set);
    const result = layer.draw([
      {
        key: 1,
        itemInstanceId: 1,
        itemId: asset.itemId,
        centerX: 100,
        centerY: 200,
        direction: 1,
        progress: 1
      },
      {
        key: 2,
        itemInstanceId: 2,
        itemId: "item.future",
        centerX: 0,
        centerY: 0,
        direction: 0,
        progress: 0
      }
    ]);
    expect(result.drawn).toBe(1);
    expect(result.fallback.map(({ itemId }) => itemId)).toEqual(["item.future"]);
    expect(layer.container.children).toHaveLength(1);
    expect(layer.container.children[0]?.position.x).toBe(120);
    expect(layer.container.children[0]?.position.y).toBe(200);
    expect(movingMaterialItemPosition(100, 200, 0, 0)).toEqual([100, 220]);
    expect(movingMaterialItemPosition(100, 200, 2, 1)).toEqual([100, 220]);
    expect(movingMaterialItemPosition(100, 200, 3, 0.5)).toEqual([100, 200]);
    layer.destroy();
  });

  it("honors exact projected positions and reuses one sprite per stable key", () => {
    const descriptor = MATERIAL_ITEM_WORLD_DESCRIPTORS[0];
    if (!descriptor) throw new Error("Missing material item fixture");
    const asset = { ...descriptor, texture: Texture.WHITE };
    const set: MaterialItemWorldAssetSet = {
      candidateId: "material-symbols-completion-v1",
      candidate: true,
      runtimeApproved: false,
      assetsByItemId: new Map([[asset.itemId, asset]]),
      assetsById: new Map([[asset.assetId, asset]])
    };
    const layer = new MaterialItemMovingLayer(set);
    const baseCommand = {
      key: "belt:4,8",
      itemInstanceId: 7,
      itemId: asset.itemId,
      centerX: 999,
      centerY: 999,
      direction: 3 as const,
      progress: 0
    };

    layer.draw([{ ...baseCommand, position: [7.5, -3.25] }]);
    const firstSprite = layer.container.children[0];
    expect(firstSprite?.position.x).toBe(7.5);
    expect(firstSprite?.position.y).toBe(-3.25);

    layer.draw([{ ...baseCommand, progress: 1, position: [12, 18] }]);
    expect(layer.container.children).toHaveLength(1);
    expect(layer.container.children[0]).toBe(firstSprite);
    expect(firstSprite?.position.x).toBe(12);
    expect(firstSprite?.position.y).toBe(18);
    layer.destroy();
  });

  it("rejects duplicate keys instead of creating overlapping sprites", () => {
    const descriptor = MATERIAL_ITEM_WORLD_DESCRIPTORS[0];
    if (!descriptor) throw new Error("Missing material item fixture");
    const asset = { ...descriptor, texture: Texture.WHITE };
    const set: MaterialItemWorldAssetSet = {
      candidateId: "material-symbols-completion-v1",
      candidate: true,
      runtimeApproved: false,
      assetsByItemId: new Map([[asset.itemId, asset]]),
      assetsById: new Map([[asset.assetId, asset]])
    };
    const layer = new MaterialItemMovingLayer(set);
    const command = {
      key: 4,
      itemInstanceId: 4,
      itemId: asset.itemId,
      centerX: 0,
      centerY: 0,
      direction: 0 as const,
      progress: 0.5
    };

    expect(() => layer.draw([command, command])).toThrow(
      "Duplicate moving material item key: 4"
    );
    expect(layer.container.children).toHaveLength(1);
    layer.destroy();
  });
});

const EXPECTED_WORLD_HASHES: Record<
  LegacyMaterialItemWorldAssetId,
  readonly [sourceSha256: string, outputSha256: string]
> = {
  "asset.item.wood.world": [
    "4dfd4f1feb2ce29622f63c68e0230336821351750564761bf62f94ae7afd98ca",
    "549ac0fe1ff6e2a93ec7b4dd04e1565cf41514b0a1a6e6cb4cf56068f994a9a3"
  ],
  "asset.item.iron-ore.world": [
    "8148d269662f0055812e03002dd6684bee1efac3484592c2bb38138a6cdfd038",
    "9b7875c8a68ea24fc5b0d9d143301a08a10a1ade8a304cefc31cfeb8782ca86c"
  ],
  "asset.item.copper-ore.world": [
    "38acf7fde7bc35f7c46c141edd9d7d6c5509ec0f5b1923c02aeedf8fa40860ab",
    "17d6bd7be178e5a4bfdcd0fffd66e4c78a0500a319de0fa6082be21b18beaaca"
  ],
  "asset.item.coal.world": [
    "4cd3ab7693cf020c94ebb3939f59ca1c167a6ab17394b3dff4db08d01ae1a5f8",
    "7c6f4c68e2d7b78808bfcd704036602fa1e7a4cd840c1cec8ebfba4613a37c08"
  ],
  "asset.item.gold-ore.world": [
    "742ff2a2b47ae562c3155f3fac6e7adb45c0254e3cc3318ff0c17c8e54346879",
    "efcb5c3582058023f902102082550f5dee75890d3637369f163c70ace5eb5a41"
  ],
  "asset.item.iron-plate.world": [
    "ff98a6cee1cfc79151afa465255537b95b7693b54312c7a319b4a5ddf564590f",
    "09d48764a984b35190030ec549fe83dd7f960ede30fdfcc64102bce500effc77"
  ],
  "asset.item.copper-coil.world": [
    "e21dac256b899769deb1938cc8d2be070b44d659a31d05fffc5e646dc8def844",
    "e46435af961ccb1357e80ae9dffd9287d49b87ff22a20552f8e05e5a52d60ed8"
  ],
  "asset.item.wood-plank.world": [
    "c9f4f51b03544775399a0a53c1d68ba7a3df96da0413fb0fdf63e393cd08bfff",
    "7b9654823b667bef5ce5dbabaf76c47e0e43f4ceb67d523101130ff316e2326f"
  ],
  "asset.item.carbon-fuel.world": [
    "4350ac0ff4f7dfa3e6abdc6f6115743496e1131c0575bf95a937e7d9471a8b44",
    "654dd3fe0725407e851556e8c521364dd7aa6b68a17eeeda5ecbfe8d949f38b0"
  ],
  "asset.item.gold-contact.world": [
    "04f7babdf0d40ecec089b9d12a237537d87d8222586f73e6f01e5d0f3b1e4b88",
    "017ff5df60a9fe14e93de7c4ab2478a9d7c9fcb68823c8e8b2f67d529c061da8"
  ]
};

function decodeWorldSvg(url: string): string {
  const prefix = "data:image/svg+xml;charset=utf-8,";
  if (!url.startsWith(prefix)) {
    throw new Error("Expected a material-item SVG data URI");
  }
  return decodeURIComponent(url.slice(prefix.length));
}
