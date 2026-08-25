import { readFileSync } from "node:fs";
import { CONTENT_CATALOG } from "@fluxloom/content";
import { describe, expect, it } from "vitest";
import { loadCurrentBuildCatalogAssets } from
  "../src/application/assets/current-build-catalog-assets";
import {
  CURRENT_AUTOMATION_BUILDING_IDS,
  CURRENT_AUTOMATION_ITEM_IDS,
  CURRENT_AUTOMATION_RESOURCE_NODE_IDS,
  CURRENT_ELECTRIC_BUILDING_IDS,
  CURRENT_ELECTRIC_ITEM_IDS,
  CURRENT_ELECTRIC_RESOURCE_NODE_IDS,
  CURRENT_FRONTIER_BUILDING_IDS,
  CURRENT_PLANETARY_BUILDING_IDS,
  CURRENT_PLANETARY_ITEM_IDS,
  CURRENT_PLANETARY_RESOURCE_NODE_IDS,
  CURRENT_STARSEED_BUILDING_IDS,
  CURRENT_STEAM_BUILDING_IDS,
  CURRENT_STARSEED_ITEM_IDS,
  CURRENT_STARSEED_RESOURCE_NODE_IDS,
  HOLD_ELECTRIC_BUILDING_IDS,
  HOLD_ELECTRIC_ITEM_IDS,
  HOLD_AUTOMATION_BUILDING_IDS,
  HOLD_AUTOMATION_ITEM_IDS,
  HOLD_PLANETARY_BUILDING_IDS,
  HOLD_PLANETARY_ITEM_IDS,
  HOLD_STARSEED_BUILDING_IDS,
  HOLD_STEAM_BUILDING_IDS,
  HOLD_STEAM_ITEM_IDS,
  HOLD_STARSEED_ITEM_IDS,
  loadCurrentPlayerVisualRegistry
} from
  "../src/application/assets/current-player-visual-registry";
import {
  CURRENT_BUILD_CATALOG_BUILDING_IDS,
  CURRENT_RESOURCE_NODE_ASSET_IDS,
  CURRENT_RESOURCE_NODE_ICON_ASSET_IDS,
  CURRENT_SMALL_ICON_ASSET_IDS,
  CURRENT_SPECIALIZED_EXTRACTOR_BUILDING_IDS,
  CURRENT_SPLITTER_BUILDING_IDS,
  CURRENT_WORLD_ITEM_ASSET_IDS,
  bindPublishedHeadquartersVisuals,
  parseAutomationNativeRoleFrameData,
  parseCurrentSplitterPublication,
  parseCurrentSpecializedExtractorPublication,
  V5_CURRENT_PLAYER_VISUALS_REGISTRY_SHA256
} from "../src/presentation/renderer/v5-current-player-visuals";

describe("current player visual registry coverage", () => {
  it("binds only the contract-approved Fireseed headquarters revision", () => {
    const frameData = {
      buildingId: "building.hub",
      stableAssetId: "asset.building.facility.research-core",
      footprint: [3, 3],
      logicalSize: [168, 168],
      anchor: [0.5, 0.5],
      densities: {
        "1x": { densityScale: 1, atlasRect: { x: 4, y: 180, w: 168, h: 168 } },
        "2x": { densityScale: 2, atlasRect: { x: 8, y: 360, w: 336, h: 336 } }
      }
    } as const;
    const textureFrame = {
      logicalSize: [168, 168],
      anchor: [0.5, 0.5]
    } as const;
    const visual = {
      buildingId: "building.hub",
      assetId: "asset.building.facility.research-core",
      footprint: [3, 3],
      body: textureFrame,
      contactShadow: textureFrame,
      emissive: textureFrame
    } as never;
    const registry = {
      buildingManifestPath:
        "assets/manifests/v5-fireseed-building-identities-v1.json"
    } as Parameters<typeof bindPublishedHeadquartersVisuals>[0];
    const manifest = {
      frameData: {
        path: "assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/frame-data.json",
        sha256: "fc4834aad6d318d7a7e5c817084e2f55b668cc4a91d120244de7b3263a7679b9"
      }
    } as Parameters<typeof bindPublishedHeadquartersVisuals>[1];

    const bindings = bindPublishedHeadquartersVisuals(
      registry,
      manifest,
      [frameData],
      new Map([["building.hub", visual]])
    );
    expect([...bindings.keys()]).toEqual(["era.fireseed"]);
    expect(bindings.get("era.fireseed")).toBe(visual);
    expect(bindings.has("era.frontier")).toBe(false);
    expect(() => bindPublishedHeadquartersVisuals(
      registry,
      {
        ...manifest,
        frameData: { ...manifest.frameData, sha256: "0".repeat(64) }
      },
      [frameData],
      new Map([["building.hub", visual]])
    )).toThrow("headquarters presentation publication drift for era.fireseed");
  });

  it("routes Steam through Starseed through the single current-player registry", async () => {
    const fetchImpl = (async (input: RequestInfo | URL) => {
      const pathname = new URL(String(input), "http://localhost").pathname;
      try {
        return new Response(readFileSync(pathname.slice(1)), { status: 200 });
      } catch {
        return new Response(null, { status: 404 });
      }
    }) as typeof fetch;

    await expect(loadCurrentPlayerVisualRegistry(
      "/assets/manifests/v5-current-player-visuals-v1.json",
      fetchImpl
    )).resolves.toMatchObject({
      steamRawItemManifestPath:
        "assets/manifests/v5-steam-raw-item-identities-v1.json",
      steamProcessedItemManifestPath:
        "assets/manifests/v5-steam-material-items-v1.json",
      steamBuildingManifestPath:
        "assets/manifests/v5-steam-building-identities-v1.json",
      steamResourceManifestPath:
        "assets/manifests/v5-steam-native-resource-design-v1.json",
      steamCoalResourceManifestPath:
        "assets/manifests/v5-fireseed-world-resource-nodes-v1.json",
      electricResourceManifestPath:
        "assets/manifests/v5-electric-native-resource-design-v1.json",
      electricItemManifestPath:
        "assets/manifests/v5-electric-material-items-v1.json",
      electricBuildingManifestPath:
        "assets/manifests/v5-electric-building-identities-v1.json",
      automationResourceManifestPath:
        "assets/manifests/v5-automation-native-resource-design-v1.json",
      automationItemManifestPath:
        "assets/manifests/v5-automation-material-items-v1.json",
      automationBuildingManifestPath:
        "assets/manifests/v5-automation-building-identities-v1.json",
      planetaryResourceManifestPath:
        "assets/manifests/v5-planetary-native-resource-nodes-v1.json",
      planetaryItemManifestPath:
        "assets/manifests/v5-planetary-material-items-v1.json",
      planetaryBuildingManifestPath:
        "assets/manifests/v5-planetary-building-identities-v1.json",
      starseedResourceManifestPath:
        "assets/manifests/v5-starseed-native-resource-nodes-v1.json",
      starseedItemManifestPath:
        "assets/manifests/v5-starseed-material-items-v1.json",
      starseedBuildingManifestPath:
        "assets/manifests/v5-starseed-building-identities-v1.json"
    });
  });

  it("covers every current node, item icon and buildable catalog identity", () => {
    expect(V5_CURRENT_PLAYER_VISUALS_REGISTRY_SHA256).toMatch(/^[a-f0-9]{64}$/);
    expect(CURRENT_RESOURCE_NODE_ASSET_IDS).toEqual([
      "asset.world.resource-node.forest",
      "asset.world.resource-node.fireseed.fiber-grass",
      "asset.world.resource-node.fireseed.river-clay",
      "asset.world.resource-node.fireseed.flint",
      "asset.world.resource-node.fireseed.moss-gel",
      "asset.world.resource-node.fireseed.salt-crystal",
      "asset.world.resource-node.iron-surface",
      "asset.world.resource-node.frontier.limestone",
      "asset.world.resource-node.frontier.quartz-sand",
      "asset.world.resource-node.frontier.sulfur-clay",
      "asset.world.resource-node.frontier.hardwood",
      "asset.world.resource-node.frontier.mineral-fiber",
      "asset.world.resource-node.coal-layer",
      "asset.world.resource-node.steam.tar-sand",
      "asset.world.resource-node.steam.graphite",
      "asset.world.resource-node.steam.sulfur-crystal",
      "asset.world.resource-node.steam.hot-spring-brine",
      "asset.world.resource-node.steam.iron-rich-clay",
      "asset.world.resource-node.copper-vein",
      ...CURRENT_ELECTRIC_RESOURCE_NODE_IDS.map(
        (nodeId) => `asset.world.${nodeId}`
      ),
      "asset.world.resource-node.gold-surface",
      ...CURRENT_AUTOMATION_RESOURCE_NODE_IDS.map(
        (nodeId) => `asset.world.${nodeId}.body`
      ),
      ...CURRENT_PLANETARY_RESOURCE_NODE_IDS.map(
        (nodeId) => `asset.world.${nodeId}.body`
      ),
      ...CURRENT_STARSEED_RESOURCE_NODE_IDS.map(
        (nodeId) => `asset.world.${nodeId}.body`
      )
    ]);
    expect(new Set(CURRENT_RESOURCE_NODE_ASSET_IDS).size).toBe(42);
    expect(CURRENT_RESOURCE_NODE_ICON_ASSET_IDS.slice(0, 24)).toEqual(
      CURRENT_RESOURCE_NODE_ASSET_IDS.slice(0, 24)
        .map((assetId) => `${assetId}.compact-icon`)
    );
    expect(CURRENT_RESOURCE_NODE_ICON_ASSET_IDS.slice(24)).toEqual([
      "asset.world.resource-node.gold-surface.compact-icon",
      ...CURRENT_AUTOMATION_RESOURCE_NODE_IDS.map(
        (nodeId) => `asset.world.${nodeId}.compact-icon`
      ),
      ...CURRENT_PLANETARY_RESOURCE_NODE_IDS.map(
        (nodeId) => `asset.world.${nodeId}.compact-icon`
      ),
      ...CURRENT_STARSEED_RESOURCE_NODE_IDS.map(
        (nodeId) => `asset.world.${nodeId}.compact-icon`
      )
    ]);
    expect(CURRENT_SMALL_ICON_ASSET_IDS).toEqual([
      "asset.item.wood.icon",
      "asset.item.fireseed.fiber-grass.icon",
      "asset.item.fireseed.river-clay.icon",
      "asset.item.fireseed.flint.icon",
      "asset.item.fireseed.moss-gel.icon",
      "asset.item.fireseed.salt-crystal.icon",
      "asset.item.iron-ore.icon",
      "asset.item.frontier.limestone.icon",
      "asset.item.frontier.quartz-sand.icon",
      "asset.item.frontier.sulfur-clay.icon",
      "asset.item.frontier.hardwood.icon",
      "asset.item.frontier.mineral-fiber.icon",
      ...[
        "iron-plate", "quicklime", "glass-blank", "sulfur-compound",
        "hardwood-plank", "woven-mineral-cloth", "structural-frame",
        "mechanical-part", "glass-tube", "bearing-set", "fastener-set",
        "reinforced-panel", "pump-core", "gear-train", "pressure-seal",
        "survey-lens", "buffer-cassette", "outpost-service-kit",
        "settlement-beam", "service-conduit", "water-tank", "roadbed-slab",
        "repair-crate", "frontier-charter", "land-survey-map",
        "workshop-permit", "field-medicine-kit", "settlement-archive"
      ].map((slug) => `asset.item.frontier.${slug}.icon`),
      "asset.item.steam.tar-sand.icon",
      "asset.item.steam.graphite.icon",
      "asset.item.steam.sulfur-crystal.icon",
      "asset.item.steam.hot-spring-brine.icon",
      "asset.item.steam.iron-rich-clay.icon",
      ...[
        "coke", "carbon-fuel", "enzyme-catalyst", "bio-carbon", "steam-oil",
        "refractory-brick", "pressure-vessel", "boiler-tube", "piston-ring",
        "steam-valve", "thermal-bearing", "insulation-felt", "steam-engine-core",
        "heat-exchanger", "turbine-blade", "pump-governor", "pressure-gauge",
        "catalytic-bed", "boiler-module", "rail-coupler", "batch-drum",
        "steam-process-manual"
      ].map((slug) => `asset.item.steam.${slug}.icon`),
      ...CURRENT_ELECTRIC_ITEM_IDS.map((itemId) => `asset.${itemId}.icon`),
      ...CURRENT_AUTOMATION_ITEM_IDS.map((itemId) => `asset.${itemId}.icon`),
      ...CURRENT_PLANETARY_ITEM_IDS.map((itemId) => `asset.${itemId}.icon`),
      ...CURRENT_STARSEED_ITEM_IDS.map((itemId) => `asset.${itemId}.icon`)
    ]);
    expect(new Set([
      ...CURRENT_WORLD_ITEM_ASSET_IDS,
      "asset.item.copper-ore.world",
      "asset.item.coal.world",
      "asset.item.gold-ore.world",
      "asset.item.wood-plank.world"
    ])).toEqual(new Set(
      CONTENT_CATALOG.items.map(({ worldAssetId }) => worldAssetId)
        .filter((assetId): assetId is NonNullable<typeof assetId> => assetId !== null)
    ));
    expect(new Set([
      ...CURRENT_SMALL_ICON_ASSET_IDS,
      "asset.item.copper-ore.icon",
      "asset.item.coal.icon",
      "asset.item.gold-ore.icon",
      "asset.item.wood-plank.icon"
    ])).toEqual(new Set(
      CONTENT_CATALOG.items.map(({ iconAssetId }) => iconAssetId)
        .filter((assetId): assetId is NonNullable<typeof assetId> => assetId !== null)
    ));
    expect(CURRENT_BUILD_CATALOG_BUILDING_IDS).toEqual([
      "building.extractor",
      "building.extractor.forestry",
      "building.extractor.deep-mine",
      ...CURRENT_SPECIALIZED_EXTRACTOR_BUILDING_IDS,
      "building.belt",
      ...CURRENT_SPLITTER_BUILDING_IDS,
      "building.processor.material-converter",
      "building.fireseed.torch",
      "building.fireseed.campfire",
      "building.fireseed.scouting-outpost",
      "building.fireseed.palisade-fence",
      ...CURRENT_FRONTIER_BUILDING_IDS,
      ...CURRENT_STEAM_BUILDING_IDS,
      ...CURRENT_ELECTRIC_BUILDING_IDS,
      ...CURRENT_AUTOMATION_BUILDING_IDS,
      ...CURRENT_PLANETARY_BUILDING_IDS,
      ...CURRENT_STARSEED_BUILDING_IDS
    ]);
    for (const holdId of [
      ...HOLD_STEAM_ITEM_IDS,
      ...HOLD_STEAM_BUILDING_IDS,
      ...HOLD_ELECTRIC_ITEM_IDS,
      ...HOLD_ELECTRIC_BUILDING_IDS,
      ...HOLD_AUTOMATION_ITEM_IDS,
      ...HOLD_AUTOMATION_BUILDING_IDS,
      ...HOLD_PLANETARY_ITEM_IDS,
      ...HOLD_PLANETARY_BUILDING_IDS,
      ...HOLD_STARSEED_ITEM_IDS,
      ...HOLD_STARSEED_BUILDING_IDS
    ]) {
      expect(CURRENT_SMALL_ICON_ASSET_IDS).not.toContain(
        holdId.replace(/^item\./, "asset.item.") + ".icon"
      );
      expect(CURRENT_BUILD_CATALOG_BUILDING_IDS).not.toContain(holdId);
    }
  });

  it("binds every specialized extractor role through the public asset registry", () => {
    const root =
      "assets/generated/atlases/atlas.sprite.v5-fireseed-specialized-extractors-v1";
    const frames = parseCurrentSpecializedExtractorPublication(
      readFileSync(`${root}/asset-registry.json`),
      readFileSync(`${root}/frame-data.json`)
    );

    expect(frames.map((frame) => ({
      buildingId: frame.buildingId,
      assetSetId: frame.assetSetId,
      footprint: frame.footprint,
      body: frame.body.stableAssetId,
      shadow: frame.contactShadow.stableAssetId,
      catalog: frame.catalog.catalogAssetId,
      icon: frame.compactIcon.stableAssetId
    }))).toEqual([
      ["river-clay", [1, 1]],
      ["flint", [1, 2]],
      ["moss-gel", [1, 2]],
      ["salt-crystal", [2, 2]]
    ].map(([suffix, footprint]) => {
      const buildingId = `building.fireseed.extractor-${suffix}`;
      const assetSetId = `asset.building.fireseed.extractor-${suffix}`;
      return {
        buildingId,
        assetSetId,
        footprint,
        body: assetSetId,
        shadow: `${assetSetId}.contact-shadow`,
        catalog: `${assetSetId}.catalog-thumbnail`,
        icon: `${assetSetId}.compact-icon`
      };
    }));
  });

  it("binds both splitters with fixed published identities and no precision alias", () => {
    const root =
      "assets/generated/atlases/atlas.sprite.v5-fireseed-three-four-phase-splitters-v1";
    const frames = parseCurrentSplitterPublication(
      readFileSync(`${root}/asset-registry.json`),
      readFileSync(`${root}/frame-data.json`)
    );

    expect(frames.map((frame) => ({
      buildingId: frame.buildingId,
      assetSetId: frame.assetSetId,
      footprint: frame.footprint,
      body: frame.body.stableAssetId,
      shadow: frame.contactShadow.stableAssetId,
      catalog: frame.catalog.catalogAssetId,
      icon: frame.compactIcon.stableAssetId
    }))).toEqual([
      ["three-phase-splitter", [1, 1]],
      ["four-phase-splitter", [2, 1]]
    ].map(([suffix, footprint]) => {
      const buildingId = `building.logistics.${suffix}`;
      const assetSetId = `asset.building.logistics.${suffix}`;
      return {
        buildingId,
        assetSetId,
        footprint,
        body: assetSetId,
        shadow: `${assetSetId}.contact-shadow`,
        catalog: `${assetSetId}.catalog-thumbnail`,
        icon: `${assetSetId}.compact-icon`
      };
    }));
    expect(CURRENT_BUILD_CATALOG_BUILDING_IDS).not.toContain(
      "building.logistics.precision-splitter"
    );
    expect(CURRENT_BUILD_CATALOG_BUILDING_IDS).not.toContain(
      "building.precision-splitter"
    );
  });

  it("accepts the exact Automation and Starseed frame publications at both densities", () => {
    const resourceRoot =
      "assets/generated/atlases/atlas.sprite.v5-automation-native-resource-design-v1";
    const itemRoot =
      "assets/generated/atlases/atlas.sprite.v5-automation-material-items-v1";
    const starseedResourceRoot =
      "assets/generated/atlases/atlas.sprite.v5-starseed-native-resource-nodes-v1";
    const starseedItemRoot =
      "assets/generated/atlases/atlas.sprite.v5-starseed-material-items-v1";
    const cases = [
      {
        root: resourceRoot,
        role: "body",
        ids: CURRENT_AUTOMATION_RESOURCE_NODE_IDS.map(
          (nodeId) => `asset.world.${nodeId}.body`
        ),
        canonicalKey: "resourceNodeId" as const
      },
      {
        root: resourceRoot,
        role: "contact-shadow",
        ids: CURRENT_AUTOMATION_RESOURCE_NODE_IDS.map(
          (nodeId) => `asset.world.${nodeId}.contact-shadow`
        ),
        canonicalKey: "resourceNodeId" as const
      },
      {
        root: resourceRoot,
        role: "compact-icons",
        ids: CURRENT_AUTOMATION_RESOURCE_NODE_IDS.map(
          (nodeId) => `asset.world.${nodeId}.compact-icon`
        ),
        canonicalKey: "resourceNodeId" as const
      },
      {
        root: itemRoot,
        role: "world-items",
        ids: CURRENT_AUTOMATION_ITEM_IDS.map((itemId) => `asset.${itemId}.world`),
        canonicalKey: "itemId" as const
      },
      {
        root: itemRoot,
        role: "compact-icons",
        ids: CURRENT_AUTOMATION_ITEM_IDS.map((itemId) => `asset.${itemId}.icon`),
        canonicalKey: "itemId" as const
      },
      {
        root: starseedResourceRoot,
        role: "body",
        ids: CURRENT_STARSEED_RESOURCE_NODE_IDS.map(
          (nodeId) => `asset.world.${nodeId}.body`
        ),
        canonicalKey: "resourceNodeId" as const
      },
      {
        root: starseedResourceRoot,
        role: "contact-shadow",
        ids: CURRENT_STARSEED_RESOURCE_NODE_IDS.map(
          (nodeId) => `asset.world.${nodeId}.contact-shadow`
        ),
        canonicalKey: "resourceNodeId" as const
      },
      {
        root: starseedResourceRoot,
        role: "compact-icons",
        ids: CURRENT_STARSEED_RESOURCE_NODE_IDS.map(
          (nodeId) => `asset.world.${nodeId}.compact-icon`
        ),
        canonicalKey: "resourceNodeId" as const
      },
      {
        root: starseedItemRoot,
        role: "world-items",
        ids: CURRENT_STARSEED_ITEM_IDS.map((itemId) => `asset.${itemId}.world`),
        canonicalKey: "itemId" as const
      },
      {
        root: starseedItemRoot,
        role: "compact-icons",
        ids: CURRENT_STARSEED_ITEM_IDS.map((itemId) => `asset.${itemId}.icon`),
        canonicalKey: "itemId" as const
      }
    ];

    for (const entry of cases) {
      const manifestId = entry.root.includes("starseed-native-resource")
        ? "v5-starseed-native-resource-nodes-v1"
        : entry.root.includes("starseed-material")
          ? "v5-starseed-material-items-v1"
          : entry.root.includes("native-resource")
            ? "v5-automation-native-resource-design-v1"
            : "v5-automation-material-items-v1";
      const bytes = readFileSync(`${entry.root}/${entry.role}/frame-data.json`);
      for (const density of [1, 2] as const) {
        const publication = parseAutomationNativeRoleFrameData(
          bytes,
          manifestId,
          entry.role,
          entry.ids,
          entry.canonicalKey,
          density
        );
        expect(publication.frames).toHaveLength(entry.ids.length);
        const logicalSize = entry.role === "compact-icons"
          ? 48
          : entry.role === "world-items"
            ? 32
            : 56;
        expect(publication.frames[0]?.outputs[`${density}x`].logicalSize).toEqual(
          [logicalSize, logicalSize]
        );
        expect(publication.frames[0]?.outputs[`${density}x`].atlasRect.w).toBe(
          logicalSize * density
        );
      }
    }
  });

  it("loads every catalog thumbnail through the neutral application authority", async () => {
    const fetchImpl = (async (input: RequestInfo | URL) => {
      const pathname = new URL(String(input), "http://localhost").pathname;
      try {
        return new Response(readFileSync(pathname.slice(1)), { status: 200 });
      } catch {
        return new Response(null, { status: 404 });
      }
    }) as typeof fetch;
    const assets = await loadCurrentBuildCatalogAssets({
      registryUrl: "/assets/manifests/v5-current-player-visuals-v1.json",
      fetchImpl,
      density: 2
    });

    expect(assets.framesByContentAssetSetId.size).toBe(
      CURRENT_BUILD_CATALOG_BUILDING_IDS.length
    );
    for (const assetSetId of [
      "asset.building.logistics.three-phase-splitter",
      "asset.building.logistics.four-phase-splitter"
    ]) {
      const frame = assets.framesByContentAssetSetId.get(assetSetId);
      expect(frame?.catalogAssetId).toBe(`${assetSetId}.catalog-thumbnail`);
      expect(frame?.atlasUrl).toMatch(/^blob:/);
      expect(frame?.rectByDensity[2][2]).toBe(288);
    }
    for (const assetSetId of [
      "asset.building.frontier.frontier-quarry",
      "asset.building.frontier.precision-bench"
    ]) {
      const frame = assets.framesByContentAssetSetId.get(assetSetId);
      expect(frame?.catalogAssetId).toBe(`${assetSetId}.catalog-thumbnail`);
      expect(frame?.atlasUrl).toMatch(/^blob:/);
      expect(frame?.rectByDensity[2][2]).toBe(256);
    }
    for (const assetSetId of [
      "asset.building.steam.heavy-extractor",
      "asset.building.steam.turbine-shop"
    ]) {
      const frame = assets.framesByContentAssetSetId.get(assetSetId);
      expect(frame?.catalogAssetId).toBe(`${assetSetId}.catalog-thumbnail`);
      expect(frame?.atlasUrl).toMatch(/^blob:/);
      expect(frame?.rectByDensity[2][2]).toBe(256);
    }
    for (const assetSetId of [
      "asset.building.electric.wire-mill",
      "asset.building.electric.electrification-hall"
    ]) {
      const frame = assets.framesByContentAssetSetId.get(assetSetId);
      expect(frame?.catalogAssetId).toBe(`${assetSetId}.catalog-thumbnail`);
      expect(frame?.atlasUrl).toMatch(/^blob:/);
      expect(frame?.rectByDensity[2][2]).toBe(256);
    }
    for (const assetSetId of [
      "asset.building.automation.precision-refiner",
      "asset.building.automation.autonomy-command"
    ]) {
      const frame = assets.framesByContentAssetSetId.get(assetSetId);
      expect(frame?.catalogAssetId).toBe(`${assetSetId}.catalog-thumbnail`);
      expect(frame?.atlasUrl).toMatch(/^blob:/);
      expect(frame?.rectByDensity[2][2]).toBe(256);
    }
    for (const assetSetId of [
      "asset.building.planetary.biosampler",
      "asset.building.planetary.orbital-yard"
    ]) {
      const frame = assets.framesByContentAssetSetId.get(assetSetId);
      expect(frame?.catalogAssetId).toBe(`${assetSetId}.catalog-thumbnail`);
      expect(frame?.atlasUrl).toMatch(/^blob:/);
      expect(frame?.rectByDensity[2][2]).toBe(192);
    }
    for (const assetSetId of [
      "asset.building.starseed.regolith-harvester",
      "asset.building.starseed.launch-manifold"
    ]) {
      const frame = assets.framesByContentAssetSetId.get(assetSetId);
      expect(frame?.catalogAssetId).toBe(`${assetSetId}.catalog-thumbnail`);
      expect(frame?.atlasUrl).toMatch(/^blob:/);
      expect(frame?.rectByDensity[2][2]).toBe(192);
    }
    expect(
      assets.framesByContentAssetSetId.has(
        "asset.building.frontier.settlement-depot"
      )
    ).toBe(false);
    for (const buildingId of HOLD_STEAM_BUILDING_IDS) {
      expect(assets.framesByContentAssetSetId.has(
        buildingId.replace(/^building\./, "asset.building.")
      )).toBe(false);
    }
    for (const buildingId of HOLD_ELECTRIC_BUILDING_IDS) {
      expect(assets.framesByContentAssetSetId.has(
        buildingId.replace(/^building\./, "asset.building.")
      )).toBe(false);
    }
    for (const buildingId of HOLD_AUTOMATION_BUILDING_IDS) {
      expect(assets.framesByContentAssetSetId.has(
        buildingId.replace(/^building\./, "asset.building.")
      )).toBe(false);
    }
    for (const buildingId of HOLD_PLANETARY_BUILDING_IDS) {
      expect(assets.framesByContentAssetSetId.has(
        buildingId.replace(/^building\./, "asset.building.")
      )).toBe(false);
    }
    for (const buildingId of HOLD_STARSEED_BUILDING_IDS) {
      expect(assets.framesByContentAssetSetId.has(
        buildingId.replace(/^building\./, "asset.building.")
      )).toBe(false);
    }
  });
});
