import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createV5SteamCurrentVisualsPublication,
  V5_STEAM_BUILDING_PUBLICATION_MANIFEST_SHA256,
  V5_STEAM_BUILDING_PUBLICATION_MANIFEST_URL,
  V5_STEAM_PROCESSED_ITEM_PUBLICATION_MANIFEST_SHA256,
  V5_STEAM_PROCESSED_ITEM_PUBLICATION_MANIFEST_URL,
  V5_STEAM_RAW_ITEM_PUBLICATION_MANIFEST_SHA256,
  V5_STEAM_RAW_ITEM_PUBLICATION_MANIFEST_URL,
  V5_STEAM_RESOURCE_PUBLICATION_MANIFEST_SHA256,
  V5_STEAM_RESOURCE_PUBLICATION_MANIFEST_URL
} from "../vite-v5-runtime-publication";

describe("Steam CURRENT visual publication", () => {
  it("publishes only the exact resource, 28-item and 14-building CURRENT families", () => {
    const publication = createV5SteamCurrentVisualsPublication();
    const urls = publication.assets.map(({ urlPath }) => urlPath);

    expect(publication.manifests.map(({ urlPath, sha256 }) => ({ urlPath, sha256 })))
      .toEqual([
        {
          urlPath: V5_STEAM_RAW_ITEM_PUBLICATION_MANIFEST_URL,
          sha256: V5_STEAM_RAW_ITEM_PUBLICATION_MANIFEST_SHA256
        },
        {
          urlPath: V5_STEAM_RESOURCE_PUBLICATION_MANIFEST_URL,
          sha256: V5_STEAM_RESOURCE_PUBLICATION_MANIFEST_SHA256
        },
        {
          urlPath: V5_STEAM_PROCESSED_ITEM_PUBLICATION_MANIFEST_URL,
          sha256: V5_STEAM_PROCESSED_ITEM_PUBLICATION_MANIFEST_SHA256
        },
        {
          urlPath: V5_STEAM_BUILDING_PUBLICATION_MANIFEST_URL,
          sha256: V5_STEAM_BUILDING_PUBLICATION_MANIFEST_SHA256
        }
      ]);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toEqual(expect.arrayContaining([
      "/assets/generated/atlases/atlas.sprite.v5-steam-raw-item-identities-v1/compact-icons/body@2x.png",
      "/assets/generated/atlases/atlas.sprite.v5-steam-native-resource-design-v1/contact-shadow/body@2x.png",
      "/assets/generated/atlases/atlas.sprite.v5-steam-material-items-v1/world-items/body@2x.png",
      "/assets/generated/atlases/atlas.sprite.v5-steam-material-items-v1/compact-icons/body@2x.png",
      "/assets/generated/atlases/atlas.sprite.v5-steam-building-identities-v1/world-body/body@2x.png",
      "/assets/generated/atlases/atlas.sprite.v5-steam-building-identities-v1/world-contact-shadow/body@2x.png",
      "/assets/generated/atlases/atlas.sprite.v5-steam-building-identities-v1/world-emissive/body@2x.png",
      "/assets/generated/atlases/atlas.sprite.v5-steam-building-identities-v1/catalog-thumbnails/body@2x.png",
      "/assets/generated/atlases/atlas.sprite.v5-steam-building-identities-v1/compact-icons/body@2x.png"
    ]));
    for (const excluded of [
      "emergency-steam-pack", "guild-foundry-seal", "safety-manifold",
      "smoke-filter", "steam-era-codex", "town-heat-certificate",
      "batch-warehouse", "brine-pump", "pressure-lamp", "safety-station"
    ]) {
      expect(urls.some((url) => url.includes(excluded))).toBe(false);
    }
    for (const asset of publication.assets) {
      expect(createHash("sha256").update(asset.bytes).digest("hex"))
        .toBe(asset.sha256);
      expect(asset.filePath).not.toMatch(/\/private\/tmp|\/var\/folders/);
    }
  });
});
