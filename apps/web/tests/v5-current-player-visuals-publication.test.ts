import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createV5CurrentPlayerVisualsPublication,
  V5_CURRENT_PLAYER_VISUALS_PUBLICATION_REGISTRY_SHA256,
  V5_CURRENT_PLAYER_VISUALS_PUBLICATION_REGISTRY_URL
} from "../vite-v5-runtime-publication";

describe("current player visual publication", () => {
  it("publishes one registry with current Fireseed through Starseed visual families", () => {
    const publication = createV5CurrentPlayerVisualsPublication();
    expect(publication.registry.urlPath).toBe(
      V5_CURRENT_PLAYER_VISUALS_PUBLICATION_REGISTRY_URL
    );
    expect(publication.registry.sha256).toBe(
      V5_CURRENT_PLAYER_VISUALS_PUBLICATION_REGISTRY_SHA256
    );
    expect(publication.assets).toHaveLength(271);
    expect(new Set(publication.assets.map(({ urlPath }) => urlPath)).size).toBe(271);
    expect(publication.assets.filter(({ contentType }) => contentType === "image/png")).toHaveLength(172);
    expect(publication.assets.map(({ urlPath }) => urlPath)).toEqual(
      expect.arrayContaining([
        "/assets/manifests/v5-current-resource-presentation-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-current-resource-presentation-v1/small-icons/frame-data.json",
        "/assets/generated/atlases/atlas.sprite.v5-current-resource-presentation-v1/small-icons/body@1x.png",
        "/assets/generated/atlases/atlas.sprite.v5-current-resource-presentation-v1/small-icons/body@2x.png"
        ,
        "/assets/manifests/v5-fireseed-three-four-phase-splitters-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-fireseed-three-four-phase-splitters-v1/world/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-fireseed-three-four-phase-splitters-v1/catalog/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-fireseed-three-four-phase-splitters-v1/icons/body@2x.png"
        ,
        "/assets/manifests/v5-frontier-native-resource-design-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-frontier-native-resource-design-v1/world-nodes/frame-data.json",
        "/assets/generated/atlases/atlas.sprite.v5-frontier-native-resource-design-v1/compact-icons/body@2x.png",
        "/assets/manifests/v5-frontier-material-items-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-frontier-material-items-v1/compact-icons/frame-data.json",
        "/assets/generated/atlases/atlas.sprite.v5-frontier-material-items-v1/world-items/body@2x.png",
        "/assets/manifests/v5-frontier-building-identities-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-frontier-building-identities-v1/catalog-thumbnails/frame-data.json",
        "/assets/generated/atlases/atlas.sprite.v5-frontier-building-identities-v1/world-body/body@2x.png",
        "/assets/manifests/v5-steam-raw-item-identities-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-steam-raw-item-identities-v1/world-items/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-steam-raw-item-identities-v1/compact-icons/body@2x.png",
        "/assets/manifests/v5-steam-native-resource-design-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-steam-native-resource-design-v1/body/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-steam-native-resource-design-v1/contact-shadow/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-steam-native-resource-design-v1/compact-icons/body@2x.png",
        "/assets/manifests/v5-steam-material-items-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-steam-material-items-v1/world-items/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-steam-material-items-v1/compact-icons/body@2x.png",
        "/assets/manifests/v5-steam-building-identities-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-steam-building-identities-v1/world-body/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-steam-building-identities-v1/catalog-thumbnails/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-steam-building-identities-v1/compact-icons/body@2x.png",
        "/assets/manifests/v5-fireseed-world-resource-nodes-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-fireseed-world-resource-nodes-v1/frame-data.json",
        "/assets/generated/atlases/atlas.sprite.v5-fireseed-world-resource-nodes-v1/contact-shadow@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-fireseed-world-resource-nodes-v1/compact-icons/body@2x.png",
        "/assets/manifests/v5-electric-native-resource-design-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-electric-native-resource-design-v1/body/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-electric-native-resource-design-v1/contact-shadow/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-electric-native-resource-design-v1/compact-icons/body@2x.png",
        "/assets/manifests/v5-electric-material-items-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-electric-material-items-v1/world-items/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-electric-material-items-v1/compact-icons/body@2x.png",
        "/assets/manifests/v5-electric-building-identities-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-electric-building-identities-v1/world-body/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-electric-building-identities-v1/world-contact-shadow/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-electric-building-identities-v1/catalog-thumbnails/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-electric-building-identities-v1/compact-icons/body@2x.png",
        "/assets/manifests/v5-automation-native-resource-design-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-automation-native-resource-design-v1/body/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-automation-native-resource-design-v1/contact-shadow/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-automation-native-resource-design-v1/compact-icons/body@2x.png",
        "/assets/manifests/v5-automation-material-items-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-automation-material-items-v1/world-items/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-automation-material-items-v1/compact-icons/body@2x.png",
        "/assets/manifests/v5-automation-building-identities-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-automation-building-identities-v1/world-body/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-automation-building-identities-v1/world-contact-shadow/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-automation-building-identities-v1/catalog-thumbnails/body@2x.png",
        "/assets/manifests/v5-planetary-native-resource-nodes-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-planetary-native-resource-nodes-v1/body/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-planetary-native-resource-nodes-v1/contact-shadow/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-planetary-native-resource-nodes-v1/compact-icons/body@2x.png",
        "/assets/manifests/v5-planetary-material-items-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-planetary-material-items-v1/world-items/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-planetary-material-items-v1/compact-icons/body@2x.png",
        "/assets/manifests/v5-planetary-building-identities-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-planetary-building-identities-v1/world-body/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-planetary-building-identities-v1/world-contact-shadow/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-planetary-building-identities-v1/catalog-thumbnails/body@2x.png",
        "/assets/manifests/v5-starseed-native-resource-nodes-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-starseed-native-resource-nodes-v1/body/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-starseed-native-resource-nodes-v1/contact-shadow/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-starseed-native-resource-nodes-v1/compact-icons/body@2x.png",
        "/assets/manifests/v5-starseed-material-items-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-starseed-material-items-v1/world-items/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-starseed-material-items-v1/compact-icons/body@2x.png",
        "/assets/manifests/v5-starseed-building-identities-v1.json",
        "/assets/generated/atlases/atlas.sprite.v5-starseed-building-identities-v1/world-body/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-starseed-building-identities-v1/world-contact-shadow/body@2x.png",
        "/assets/generated/atlases/atlas.sprite.v5-starseed-building-identities-v1/catalog-thumbnails/body@2x.png"
      ])
    );
    for (const asset of publication.assets) {
      expect(createHash("sha256").update(asset.bytes).digest("hex")).toBe(asset.sha256);
      expect(asset.filePath).not.toMatch(/\/private\/tmp|\/var\/folders/);
    }
  });
});
