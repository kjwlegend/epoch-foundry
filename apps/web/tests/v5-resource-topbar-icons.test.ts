import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  parseAutomationFrameData,
  parseAutomationIconManifest,
  parseV5ResourceTopbarRegistry,
  V5_RESOURCE_TOPBAR_MANIFEST_SHA256,
  V5_AUTOMATION_ITEM_ICON_MANIFEST_SHA256,
  V5_STEAM_PROCESSED_ITEM_ICON_MANIFEST_SHA256,
  V5_STEAM_RAW_ITEM_ICON_MANIFEST_SHA256
} from "../src/ui/v5/v5-resource-topbar-icons";

describe("resource topbar current-player registry", () => {
  it("shares the active registry hash and routes CURRENT Steam through Automation icons", () => {
    const registryBytes = readFileSync(
      "assets/manifests/v5-current-player-visuals-v1.json"
    );
    const registry = parseV5ResourceTopbarRegistry(
      JSON.parse(registryBytes.toString("utf8"))
    );

    expect(V5_RESOURCE_TOPBAR_MANIFEST_SHA256)
      .toBe("c90c8d418bcc10a03bacdf787ac6d93bd3f2740b48656236bde744eed47d3de2");
    expect(registry.steamRawItems).toEqual({
      path: "assets/manifests/v5-steam-raw-item-identities-v1.json",
      sha256: V5_STEAM_RAW_ITEM_ICON_MANIFEST_SHA256
    });
    expect(registry.steamProcessedItems).toEqual({
      path: "assets/manifests/v5-steam-material-items-v1.json",
      sha256: V5_STEAM_PROCESSED_ITEM_ICON_MANIFEST_SHA256
    });
    expect(registry.electricItems).toEqual({
      path: "assets/manifests/v5-electric-material-items-v1.json",
      sha256: "0d822b4d5e5b40bfe4f147c78bfa0292f5043acfc6d69a98dc9339c372fcd646"
    });
    expect(registry.automationItems).toEqual({
      path: "assets/manifests/v5-automation-material-items-v1.json",
      sha256: V5_AUTOMATION_ITEM_ICON_MANIFEST_SHA256
    });
  });

  it("accepts Automation compact icons from per-frame logical-size metadata", () => {
    const manifest = parseAutomationIconManifest(JSON.parse(readFileSync(
      "assets/manifests/v5-automation-material-items-v1.json",
      "utf8"
    )));
    const frameData = parseAutomationFrameData(JSON.parse(readFileSync(
      "assets/generated/atlases/atlas.sprite.v5-automation-material-items-v1/compact-icons/frame-data.json",
      "utf8"
    )), manifest);

    expect(frameData.logicalIconSize).toEqual([48, 48]);
    expect(frameData.frames.size).toBe(25);
    expect(frameData.frames.get("asset.item.automation.rare-earth-ore.icon")
      ?.rectByDensity[1][2]).toBe(48);
    expect(frameData.frames.get("asset.item.automation.rare-earth-ore.icon")
      ?.rectByDensity[2][2]).toBe(96);
  });
});
