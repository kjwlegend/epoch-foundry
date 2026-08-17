import {
  CURRENT_AUTOMATION_BUILDING_IDS,
  CURRENT_ELECTRIC_BUILDING_IDS,
  CURRENT_FRONTIER_BUILDING_IDS,
  CURRENT_PLANETARY_BUILDING_IDS,
  CURRENT_PLAYER_VISUAL_FAMILY_HASHES,
  CURRENT_SPECIALIZED_EXTRACTOR_BUILDING_IDS,
  CURRENT_SPLITTER_BUILDING_IDS,
  CURRENT_STARSEED_BUILDING_IDS,
  CURRENT_STEAM_BUILDING_IDS,
  HOLD_ELECTRIC_BUILDING_IDS,
  HOLD_AUTOMATION_BUILDING_IDS,
  HOLD_PLANETARY_BUILDING_IDS,
  HOLD_STARSEED_BUILDING_IDS,
  HOLD_STEAM_BUILDING_IDS,
  REMOVED_PRECISION_SPLITTER_IDS,
  currentPlayerVisualAssetPath,
  currentPlayerVisualDensity,
  currentPlayerVisualHash,
  fetchCurrentPlayerVisualAsset,
  isCurrentPlayerVisualPair,
  isCurrentPlayerVisualRect,
  isCurrentPlayerVisualRecord,
  loadCurrentPlayerVisualRegistry,
  parseCurrentPlayerVisualJson,
  resolveCurrentPlayerVisualAssetUrl,
  type CurrentPlayerVisualLoadOptions,
  type CurrentVisualDensity
} from "./current-player-visual-registry";

const BUILDING_MANIFEST_ID = "v5-fireseed-building-identities-v1";
const LIGHTING_MANIFEST_ID = "v5-fireseed-standalone-lighting-buildings-v1";
const SPECIALIZED_MANIFEST_ID = "v5-fireseed-specialized-extractors-v1";
const SPLITTER_MANIFEST_ID = "v5-fireseed-three-four-phase-splitters-v1";
const FRONTIER_BUILDING_MANIFEST_ID = "v5-frontier-building-identities-v1";
const STEAM_BUILDING_MANIFEST_ID = "v5-steam-building-identities-v1";
const ELECTRIC_BUILDING_MANIFEST_ID = "v5-electric-building-identities-v1";
const AUTOMATION_BUILDING_MANIFEST_ID =
  "v5-automation-building-identities-v1";
const PLANETARY_BUILDING_MANIFEST_ID =
  "v5-planetary-building-identities-v1";
const STARSEED_BUILDING_MANIFEST_ID =
  "v5-starseed-building-identities-v1";

const CORE_BUILDINGS = [
  ["building.extractor", "asset.building.extractor.basic", "asset.building.extractor.basic"],
  ["building.extractor.forestry", "asset.building.extractor.forestry", "asset.building.extractor.forestry"],
  ["building.extractor.deep-mine", "asset.building.extractor.deep-mine", "asset.building.extractor.deep-mine"],
  ["building.belt", "asset.building.transport-belt", "asset.ui.build-catalog.building.belt.card-art"],
  ["building.processor.material-converter", "asset.building.processor.material-converter", "asset.building.processor.material-converter"],
  ["building.fireseed.scouting-outpost", "asset.building.fireseed.scouting-outpost", "asset.building.fireseed.scouting-outpost"],
  ["building.fireseed.palisade-fence", "asset.building.fireseed.palisade-fence", "asset.building.fireseed.palisade-fence"]
] as const;

const LIGHTING_BUILDINGS = [
  ["building.fireseed.torch", "asset.building.fireseed.torch"],
  ["building.fireseed.campfire", "asset.building.fireseed.campfire"]
] as const;

const SPECIALIZED_ASSET_SET_IDS = [
  "asset.building.fireseed.extractor-river-clay",
  "asset.building.fireseed.extractor-flint",
  "asset.building.fireseed.extractor-moss-gel",
  "asset.building.fireseed.extractor-salt-crystal"
] as const;

const SPLITTER_ASSET_SET_IDS = [
  "asset.building.logistics.three-phase-splitter",
  "asset.building.logistics.four-phase-splitter"
] as const;

const SPECIALIZED_FOOTPRINTS = [[1, 1], [1, 2], [1, 2], [2, 2]] as const;
const SPLITTER_FOOTPRINTS = [[1, 1], [2, 1]] as const;

const EXPECTED_FRAME_COUNT =
  CORE_BUILDINGS.length + LIGHTING_BUILDINGS.length +
  CURRENT_SPECIALIZED_EXTRACTOR_BUILDING_IDS.length + CURRENT_SPLITTER_BUILDING_IDS.length +
  CURRENT_FRONTIER_BUILDING_IDS.length + CURRENT_STEAM_BUILDING_IDS.length +
  CURRENT_ELECTRIC_BUILDING_IDS.length + CURRENT_AUTOMATION_BUILDING_IDS.length +
  CURRENT_PLANETARY_BUILDING_IDS.length + CURRENT_STARSEED_BUILDING_IDS.length;

export interface CurrentBuildCatalogFrame {
  readonly buildingId: string;
  readonly contentAssetSetId: string;
  readonly catalogAssetId: string;
  readonly rectByDensity: Readonly<
    Record<CurrentVisualDensity, readonly [number, number, number, number]>
  >;
  readonly atlasUrl?: string;
  readonly atlasSize?: readonly [number, number];
}

export interface CurrentBuildCatalogAssets {
  readonly density: CurrentVisualDensity;
  readonly registryId: "v5-current-player-visuals-v1";
  readonly atlasUrl: string;
  readonly atlasSize: readonly [number, number];
  readonly framesByContentAssetSetId: ReadonlyMap<string, CurrentBuildCatalogFrame>;
}

export interface CurrentPublishedRoleFrame {
  readonly stableAssetId: string;
  readonly canonicalId: string;
  readonly outputs: Readonly<Record<"1x" | "2x", {
    readonly densityScale: number;
    readonly logicalSize: readonly [number, number];
    readonly atlasRect: {
      readonly x: number;
      readonly y: number;
      readonly w: number;
      readonly h: number;
    };
    readonly anchor: readonly [number, number];
  }>>;
}

export interface CurrentPublishedBuildingFrame {
  readonly buildingId: string;
  readonly assetSetId: string;
  readonly footprint: readonly [number, number];
  readonly body: CurrentPublishedRoleFrame;
  readonly contactShadow: CurrentPublishedRoleFrame;
  readonly catalog: CurrentBuildCatalogFrame;
  readonly compactIcon: CurrentPublishedRoleFrame;
}

interface FileReference {
  readonly path: string;
  readonly sha256: string;
}

interface AtlasReference extends FileReference {
  readonly size: readonly [number, number];
}

interface CatalogManifest {
  readonly frameData: FileReference;
  readonly assetRegistry?: FileReference;
  readonly atlas: AtlasReference;
}

interface FrontierCatalogRecord {
  readonly buildingId: string;
  readonly assetSetId: string;
  readonly catalogAssetId: string;
  readonly productStatus: "CURRENT-EXECUTABLE" | "HOLD";
}

interface FrontierCatalogManifest {
  readonly frameData: FileReference;
  readonly records: readonly FrontierCatalogRecord[];
}

let currentBuildCatalogPromise: Promise<CurrentBuildCatalogAssets> | null = null;

export function loadCurrentBuildCatalogAssets(
  options: CurrentPlayerVisualLoadOptions = {}
): Promise<CurrentBuildCatalogAssets> {
  if (hasCustomOptions(options)) return loadBuildCatalogAssets(options);
  if (!currentBuildCatalogPromise) {
    currentBuildCatalogPromise = loadBuildCatalogAssets(options);
  }
  return currentBuildCatalogPromise;
}

async function loadBuildCatalogAssets(
  options: CurrentPlayerVisualLoadOptions
): Promise<CurrentBuildCatalogAssets> {
  const registryUrl = options.registryUrl ??
    "/assets/manifests/v5-current-player-visuals-v1.json";
  const fetchImpl = options.fetchImpl ?? fetch;
  const density = options.density ?? currentPlayerVisualDensity();
  const registry = await loadCurrentPlayerVisualRegistry(registryUrl, fetchImpl);
  const [coreBytes, lightingBytes, specializedBytes, splitterBytes,
    frontierBytes, steamBytes, electricBytes, automationBytes,
    planetaryBytes, starseedBytes] = await Promise.all([
    fetchManifest(registry.buildingManifestPath,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.buildingIdentities,
      registryUrl, fetchImpl, "building identity manifest"),
    fetchManifest(registry.lightingBuildingManifestPath,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.lightingBuildings,
      registryUrl, fetchImpl, "standalone lighting building manifest"),
    fetchManifest(registry.specializedExtractorManifestPath,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.specializedExtractors,
      registryUrl, fetchImpl, "specialized extractor manifest"),
    fetchManifest(registry.splitterManifestPath,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.splitters,
      registryUrl, fetchImpl, "three/four-phase splitter manifest"),
    fetchManifest(registry.frontierBuildingManifestPath,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.frontierBuildings,
      registryUrl, fetchImpl, "Frontier building manifest"),
    fetchManifest(registry.steamBuildingManifestPath,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.steamBuildings,
      registryUrl, fetchImpl, "Steam building manifest"),
    fetchManifest(registry.electricBuildingManifestPath,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.electricBuildings,
      registryUrl, fetchImpl, "Electric building manifest")
    ,fetchManifest(registry.automationBuildingManifestPath,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.automationBuildings,
      registryUrl, fetchImpl, "Automation building manifest")
    ,fetchManifest(registry.planetaryBuildingManifestPath,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.planetaryBuildings,
      registryUrl, fetchImpl, "Planetary building manifest")
    ,fetchManifest(registry.starseedBuildingManifestPath,
      CURRENT_PLAYER_VISUAL_FAMILY_HASHES.starseedBuildings,
      registryUrl, fetchImpl, "Starseed building manifest")
  ]);
  const core = parseCoreManifest(coreBytes, density);
  const lighting = parseLightingManifest(lightingBytes);
  const specialized = parseRoleManifest(
    specializedBytes, density, SPECIALIZED_MANIFEST_ID,
    CURRENT_SPECIALIZED_EXTRACTOR_BUILDING_IDS, SPECIALIZED_ASSET_SET_IDS,
    density === 1 ? [640, 160] : [1280, 320]
  );
  const splitters = parseRoleManifest(
    splitterBytes, density, SPLITTER_MANIFEST_ID,
    CURRENT_SPLITTER_BUILDING_IDS, SPLITTER_ASSET_SET_IDS,
    density === 1 ? [320, 160] : [640, 320], true
  );
  const frontier = parseFrontierCatalogManifest(frontierBytes);
  const steam = parseSteamCatalogManifest(steamBytes);
  const electric = parseElectricCatalogManifest(electricBytes);
  const automation = parseAutomationCatalogManifest(automationBytes);
  const planetary = parsePlanetaryCatalogManifest(planetaryBytes);
  const starseed = parseStarseedCatalogManifest(starseedBytes);

  const [coreFrameBytes, lightingFrameBytes, specializedFrameBytes,
    specializedRegistryBytes, splitterFrameBytes, splitterRegistryBytes,
    frontierFrameBytes, steamFrameBytes, electricFrameBytes,
    automationFrameBytes, planetaryFrameBytes, starseedFrameBytes, coreAtlas,
    specializedAtlas,
    splitterAtlas] = await Promise.all([
    fetchReference(core.frameData, registryUrl, fetchImpl, "build-catalog frame data"),
    fetchReference(lighting.frameData, registryUrl, fetchImpl,
      "standalone lighting build-catalog frame data"),
    fetchReference(specialized.frameData, registryUrl, fetchImpl,
      "specialized extractor build-catalog frame data"),
    fetchReference(requiredReference(specialized.assetRegistry, "specialized registry"),
      registryUrl, fetchImpl, "specialized extractor asset registry"),
    fetchReference(splitters.frameData, registryUrl, fetchImpl,
      "splitter build-catalog frame data"),
    fetchReference(requiredReference(splitters.assetRegistry, "splitter registry"),
      registryUrl, fetchImpl, "splitter asset registry"),
    fetchReference(frontier.frameData, registryUrl, fetchImpl,
      "Frontier building catalog frame data"),
    fetchReference(steam.frameData, registryUrl, fetchImpl,
      "Steam building catalog frame data"),
    fetchReference(electric.frameData, registryUrl, fetchImpl,
      "Electric building catalog frame data"),
    fetchReference(automation.frameData, registryUrl, fetchImpl,
      "Automation building catalog frame data"),
    fetchReference(planetary.frameData, registryUrl, fetchImpl,
      "Planetary building catalog frame data"),
    fetchReference(starseed.frameData, registryUrl, fetchImpl,
      "Starseed building catalog frame data"),
    loadCatalogAtlas(core.atlas, registryUrl, fetchImpl, "build-catalog atlas"),
    loadCatalogAtlas(specialized.atlas, registryUrl, fetchImpl,
      "specialized extractor build-catalog atlas"),
    loadCatalogAtlas(splitters.atlas, registryUrl, fetchImpl,
      "splitter build-catalog atlas")
  ]);
  const lightingRole = parseLightingFrames(lightingFrameBytes, density);
  const lightingAtlas = await loadCatalogAtlas(
    lightingRole.atlas, registryUrl, fetchImpl, "standalone lighting build-catalog atlas"
  );
  const frontierRole = parseFrontierCatalogFrames(
    frontierFrameBytes,
    frontier.records,
    density
  );
  const steamRole = parsePublishedCatalogFrames(
    steamFrameBytes,
    steam.records,
    density,
    STEAM_BUILDING_MANIFEST_ID,
    "Steam"
  );
  const electricRole = parsePublishedCatalogFrames(
    electricFrameBytes,
    electric.records,
    density,
    ELECTRIC_BUILDING_MANIFEST_ID,
    "Electric"
  );
  const automationRole = parsePublishedCatalogFrames(
    automationFrameBytes,
    automation.records,
    density,
    AUTOMATION_BUILDING_MANIFEST_ID,
    "Automation"
  );
  const planetaryRole = parsePublishedCatalogFrames(
    planetaryFrameBytes,
    planetary.records,
    density,
    PLANETARY_BUILDING_MANIFEST_ID,
    "Planetary"
  );
  const starseedRole = parsePublishedCatalogFrames(
    starseedFrameBytes,
    starseed.records,
    density,
    STARSEED_BUILDING_MANIFEST_ID,
    "Starseed"
  );
  const frontierAtlas = await loadCatalogAtlas(
    frontierRole.atlas,
    registryUrl,
    fetchImpl,
    "Frontier build-catalog atlas"
  );
  const steamAtlas = await loadCatalogAtlas(
    steamRole.atlas,
    registryUrl,
    fetchImpl,
    "Steam build-catalog atlas"
  );
  const electricAtlas = await loadCatalogAtlas(
    electricRole.atlas,
    registryUrl,
    fetchImpl,
    "Electric build-catalog atlas"
  );
  const automationAtlas = await loadCatalogAtlas(
    automationRole.atlas,
    registryUrl,
    fetchImpl,
    "Automation build-catalog atlas"
  );
  const planetaryAtlas = await loadCatalogAtlas(
    planetaryRole.atlas,
    registryUrl,
    fetchImpl,
    "Planetary build-catalog atlas"
  );
  const starseedAtlas = await loadCatalogAtlas(
    starseedRole.atlas,
    registryUrl,
    fetchImpl,
    "Starseed build-catalog atlas"
  );

  const frames: CurrentBuildCatalogFrame[] = [
    ...parseCoreFrames(coreFrameBytes),
    ...withAtlas(lightingRole.frames, lightingAtlas),
    ...withAtlas(parseCurrentSpecializedExtractorPublication(
      specializedRegistryBytes, specializedFrameBytes,
    ).map(({ catalog }) => catalog), specializedAtlas),
    ...withAtlas(parseCurrentSplitterPublication(
      splitterRegistryBytes, splitterFrameBytes,
    ).map(({ catalog }) => catalog), splitterAtlas),
    ...withAtlas(frontierRole.frames, frontierAtlas),
    ...withAtlas(steamRole.frames, steamAtlas),
    ...withAtlas(electricRole.frames, electricAtlas),
    ...withAtlas(automationRole.frames, automationAtlas),
    ...withAtlas(planetaryRole.frames, planetaryAtlas),
    ...withAtlas(starseedRole.frames, starseedAtlas)
  ];
  const byAssetSet = new Map(frames.map((frame) => [frame.contentAssetSetId, frame]));
  if (frames.length !== EXPECTED_FRAME_COUNT || byAssetSet.size !== EXPECTED_FRAME_COUNT) {
    throw new Error("current build catalog visuals are incomplete");
  }
  return {
    density,
    registryId: "v5-current-player-visuals-v1",
    atlasUrl: coreAtlas.url,
    atlasSize: coreAtlas.size,
    framesByContentAssetSetId: byAssetSet
  };
}

async function fetchManifest(
  path: string,
  hash: string,
  registryUrl: string,
  fetchImpl: typeof fetch,
  label: string
): Promise<Uint8Array> {
  return fetchCurrentPlayerVisualAsset(
    resolveCurrentPlayerVisualAssetUrl(path, registryUrl), hash, fetchImpl, label
  );
}

async function fetchReference(
  reference: FileReference,
  registryUrl: string,
  fetchImpl: typeof fetch,
  label: string
): Promise<Uint8Array> {
  return fetchManifest(reference.path, reference.sha256, registryUrl, fetchImpl, label);
}

function parseCoreManifest(bytes: Uint8Array, density: CurrentVisualDensity): CatalogManifest {
  const value = parseCurrentPlayerVisualJson(bytes, "building identity manifest");
  if (value.schemaVersion !== 1 || value.manifestId !== BUILDING_MANIFEST_ID ||
      value.familyId !== BUILDING_MANIFEST_ID || value.productionCutout !== true ||
      value.ag05Consumable !== true || value.failClosed !== true ||
      !Array.isArray(value.catalogStableIds) || value.catalogStableIds.length !== 10 ||
      !isCurrentPlayerVisualRecord(value.atlases)) {
    throw new Error("building identity manifest contract is invalid");
  }
  return {
    frameData: parseFileReference(value.frameData, "building frame data"),
    atlas: parseAtlasReference(
      value.atlases[`catalog-body@${density}x`],
      density === 1 ? [1440, 576] : [2880, 1152],
      "building catalog atlas"
    )
  };
}

function parseLightingManifest(bytes: Uint8Array): CatalogManifest {
  const value = parseCurrentPlayerVisualJson(bytes, "standalone lighting manifest");
  if (value.schemaVersion !== 1 || value.manifestId !== LIGHTING_MANIFEST_ID ||
      value.familyId !== LIGHTING_MANIFEST_ID || value.productionCutout !== true ||
      value.ag05Consumable !== true || value.runtimePublication !== true ||
      value.failClosed !== true || !Array.isArray(value.records) ||
      value.records.length !== LIGHTING_BUILDINGS.length) {
    throw new Error("standalone lighting building manifest contract is invalid");
  }
  LIGHTING_BUILDINGS.forEach(([buildingId, assetSetId], index) => {
    const record = value.records[index];
    if (!isCurrentPlayerVisualRecord(record) || record.buildingId !== buildingId ||
        record.assetSetId !== assetSetId) {
      throw new Error(`standalone lighting manifest record is invalid: ${buildingId}`);
    }
  });
  return { frameData: parseFileReference(value.frameData, "lighting frame data"),
    atlas: { path: "", sha256: "", size: [1, 1] } };
}

function parseFrontierCatalogManifest(
  bytes: Uint8Array
): FrontierCatalogManifest {
  const value = parseCurrentPlayerVisualJson(bytes, "Frontier building manifest");
  if (value.schemaVersion !== 1 ||
      value.manifestId !== FRONTIER_BUILDING_MANIFEST_ID ||
      value.status !== "production-ready-frontier-buildings-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.recordCount !== 18 || value.currentExecutableCount !== 17 ||
      !Array.isArray(value.records) || value.records.length !== 18 ||
      !isCurrentPlayerVisualRecord(value.frameData)) {
    throw new Error("Frontier building catalog manifest contract is invalid");
  }
  const records = value.records.map((candidate: unknown, index: number) => {
    if (!isCurrentPlayerVisualRecord(candidate) ||
        typeof candidate.buildingId !== "string" ||
        typeof candidate.assetSetId !== "string" ||
        typeof candidate.catalogAssetId !== "string" ||
        (candidate.productStatus !== "CURRENT-EXECUTABLE" &&
          candidate.productStatus !== "HOLD") ||
        (candidate.productStatus === "CURRENT-EXECUTABLE" &&
          (candidate.runtimePublication !== true || candidate.ag05Consumable !== true)) ||
        (candidate.productStatus === "HOLD" &&
          (candidate.runtimePublication !== false || candidate.ag05Consumable !== false))) {
      throw new Error(`Frontier building catalog record ${index} is invalid`);
    }
    return {
      buildingId: candidate.buildingId,
      assetSetId: candidate.assetSetId,
      catalogAssetId: candidate.catalogAssetId,
      productStatus: candidate.productStatus
    } satisfies FrontierCatalogRecord;
  });
  const currentIds = records
    .filter(({ productStatus }) => productStatus === "CURRENT-EXECUTABLE")
    .map(({ buildingId }) => buildingId);
  const holdIds = records
    .filter(({ productStatus }) => productStatus === "HOLD")
    .map(({ buildingId }) => buildingId);
  if (!sameStringSet(currentIds, CURRENT_FRONTIER_BUILDING_IDS) ||
      !sameStringOrder(holdIds, ["building.frontier.settlement-depot"])) {
    throw new Error("Frontier building catalog publication scope is invalid");
  }
  return {
    records,
    frameData: parseFileReference(
      value.frameData["catalog-thumbnails"],
      "Frontier building catalog frame data"
    )
  };
}

function parseSteamCatalogManifest(bytes: Uint8Array): FrontierCatalogManifest {
  const value = parseCurrentPlayerVisualJson(bytes, "Steam building manifest");
  if (value.schemaVersion !== 1 || value.manifestId !== STEAM_BUILDING_MANIFEST_ID ||
      value.status !== "production-ready-steam-buildings-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.recordCount !== CURRENT_STEAM_BUILDING_IDS.length ||
      value.currentExecutableCount !== CURRENT_STEAM_BUILDING_IDS.length ||
      value.runtimeBindingEligibleCount !== CURRENT_STEAM_BUILDING_IDS.length ||
      !sameStringOrder(value.holdExcludedBuildingIds, HOLD_STEAM_BUILDING_IDS) ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_STEAM_BUILDING_IDS.length ||
      !isCurrentPlayerVisualRecord(value.frameData)) {
    throw new Error("Steam building catalog manifest contract is invalid");
  }
  const records = value.records.map((candidate: unknown, index: number) => {
    if (!isCurrentPlayerVisualRecord(candidate) ||
        typeof candidate.buildingId !== "string" ||
        typeof candidate.assetSetId !== "string" ||
        typeof candidate.catalogAssetId !== "string" ||
        candidate.status !== "current-executable" ||
        candidate.productStatus !== "CURRENT-EXECUTABLE" ||
        candidate.runtimeBindingEligible !== true ||
        candidate.runtimePublication !== true || candidate.ag05Consumable !== true) {
      throw new Error(`Steam building catalog record ${index} is invalid`);
    }
    return {
      buildingId: candidate.buildingId,
      assetSetId: candidate.assetSetId,
      catalogAssetId: candidate.catalogAssetId,
      productStatus: candidate.productStatus
    } satisfies FrontierCatalogRecord;
  });
  if (!sameStringSet(
    records.map(({ buildingId }) => buildingId),
    CURRENT_STEAM_BUILDING_IDS
  )) {
    throw new Error("Steam building catalog publication scope is invalid");
  }
  return {
    records,
    frameData: parseFileReference(
      value.frameData["catalog-thumbnails"],
      "Steam building catalog frame data"
    )
  };
}

function parseElectricCatalogManifest(bytes: Uint8Array): FrontierCatalogManifest {
  const value = parseCurrentPlayerVisualJson(bytes, "Electric building manifest");
  if (value.schemaVersion !== 1 ||
      value.manifestId !== ELECTRIC_BUILDING_MANIFEST_ID ||
      value.status !== "production-ready-electric-buildings-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.noGenericFallback !== true || value.noInventedRuntimePublication !== true ||
      value.recordCount !== CURRENT_ELECTRIC_BUILDING_IDS.length ||
      value.currentExecutableCount !== CURRENT_ELECTRIC_BUILDING_IDS.length ||
      value.runtimeBindingEligibleCount !== CURRENT_ELECTRIC_BUILDING_IDS.length ||
      !sameStringOrder(value.holdExcludedBuildingIds, HOLD_ELECTRIC_BUILDING_IDS) ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_ELECTRIC_BUILDING_IDS.length ||
      !isCurrentPlayerVisualRecord(value.frameData)) {
    throw new Error("Electric building catalog manifest contract is invalid");
  }
  const records = value.records.map((candidate: unknown, index: number) => {
    const buildingId = CURRENT_ELECTRIC_BUILDING_IDS[index];
    if (!buildingId || !isCurrentPlayerVisualRecord(candidate) ||
        candidate.buildingId !== buildingId ||
        typeof candidate.assetSetId !== "string" ||
        typeof candidate.catalogAssetId !== "string" ||
        candidate.status !== "current-executable" ||
        candidate.productStatus !== "CURRENT-EXECUTABLE" ||
        candidate.runtimeBindingEligible !== true ||
        candidate.runtimePublication !== true || candidate.ag05Consumable !== true) {
      throw new Error(`Electric building catalog record ${index} is invalid`);
    }
    return {
      buildingId: candidate.buildingId,
      assetSetId: candidate.assetSetId,
      catalogAssetId: candidate.catalogAssetId,
      productStatus: candidate.productStatus
    } satisfies FrontierCatalogRecord;
  });
  return {
    records,
    frameData: parseFileReference(
      value.frameData["catalog-thumbnails"],
      "Electric building catalog frame data"
    )
  };
}

function parseAutomationCatalogManifest(
  bytes: Uint8Array
): FrontierCatalogManifest {
  const value = parseCurrentPlayerVisualJson(
    bytes,
    "Automation building manifest"
  );
  const externalDeepMine = isCurrentPlayerVisualRecord(
    value.externalDeepMineAuthority
  ) ? value.externalDeepMineAuthority : null;
  if (value.schemaVersion !== 1 ||
      value.manifestId !== AUTOMATION_BUILDING_MANIFEST_ID ||
      value.status !== "production-ready-automation-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.noAlias !== true || value.noGenericFallback !== true ||
      value.holdPublished !== false ||
      value.currentCoverageCount !== CURRENT_AUTOMATION_BUILDING_IDS.length + 1 ||
      value.newAtlasRecordCount !== CURRENT_AUTOMATION_BUILDING_IDS.length ||
      !sameStringOrder(
        value.holdExcludedBuildingIds,
        HOLD_AUTOMATION_BUILDING_IDS
      ) ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_AUTOMATION_BUILDING_IDS.length ||
      !isCurrentPlayerVisualRecord(value.frameData) ||
      externalDeepMine?.manifest !==
        "assets/manifests/v5-imagegen-asset-library-v1.json") {
    throw new Error("Automation building catalog manifest contract is invalid");
  }
  const records = value.records.map((candidate: unknown, index: number) => {
    const buildingId = CURRENT_AUTOMATION_BUILDING_IDS[index];
    if (!buildingId || !isCurrentPlayerVisualRecord(candidate) ||
        candidate.buildingId !== buildingId ||
        typeof candidate.assetSetId !== "string" ||
        typeof candidate.catalogAssetId !== "string" ||
        candidate.productStatus !== "CURRENT-EXECUTABLE" ||
        candidate.runtimePublicationAllowed !== true) {
      throw new Error(`Automation building catalog record ${index} is invalid`);
    }
    return {
      buildingId: candidate.buildingId,
      assetSetId: candidate.assetSetId,
      catalogAssetId: candidate.catalogAssetId,
      productStatus: candidate.productStatus
    } satisfies FrontierCatalogRecord;
  });
  return {
    records,
    frameData: parseFileReference(
      value.frameData["catalog-thumbnails"],
      "Automation building catalog frame data"
    )
  };
}

function parsePlanetaryCatalogManifest(
  bytes: Uint8Array
): FrontierCatalogManifest {
  const value = parseCurrentPlayerVisualJson(
    bytes,
    "Planetary building manifest"
  );
  if (value.schemaVersion !== 1 ||
      value.manifestId !== PLANETARY_BUILDING_MANIFEST_ID ||
      value.status !==
        "production-ready-planetary-buildings-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.currentExecutableCount !== CURRENT_PLANETARY_BUILDING_IDS.length ||
      !sameStringOrder(
        value.holdExcludedBuildingIds,
        HOLD_PLANETARY_BUILDING_IDS
      ) ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_PLANETARY_BUILDING_IDS.length ||
      !isCurrentPlayerVisualRecord(value.frameData)) {
    throw new Error("Planetary building catalog manifest contract is invalid");
  }
  const records = value.records.map((candidate: unknown, index: number) => {
    const buildingId = CURRENT_PLANETARY_BUILDING_IDS[index];
    if (!buildingId || !isCurrentPlayerVisualRecord(candidate) ||
        candidate.buildingId !== buildingId ||
        typeof candidate.assetSetId !== "string" ||
        typeof candidate.catalogAssetId !== "string" ||
        candidate.compactIconAssetId !== candidate.catalogAssetId ||
        candidate.compactIconPolicy !==
          "catalog-identity-frame-reused-without-duplicate-stable-ID" ||
        candidate.runtimePublication !== true ||
        candidate.ag05Consumable !== true) {
      throw new Error(`Planetary building catalog record ${index} is invalid`);
    }
    return {
      buildingId: candidate.buildingId,
      assetSetId: candidate.assetSetId,
      catalogAssetId: candidate.catalogAssetId,
      productStatus: "CURRENT-EXECUTABLE"
    } satisfies FrontierCatalogRecord;
  });
  return {
    records,
    frameData: parseFileReference(
      value.frameData["catalog-thumbnails"],
      "Planetary building catalog frame data"
    )
  };
}

function parseStarseedCatalogManifest(
  bytes: Uint8Array
): FrontierCatalogManifest {
  const value = parseCurrentPlayerVisualJson(
    bytes,
    "Starseed building manifest"
  );
  if (value.schemaVersion !== 1 ||
      value.manifestId !== STARSEED_BUILDING_MANIFEST_ID ||
      value.status !==
        "production-ready-starseed-buildings-current-runtime-publication" ||
      value.productionCutout !== true || value.ag05Consumable !== true ||
      value.runtimePublication !== true || value.failClosed !== true ||
      value.currentExecutableCount !== CURRENT_STARSEED_BUILDING_IDS.length ||
      !sameStringOrder(
        value.holdExcludedBuildingIds,
        HOLD_STARSEED_BUILDING_IDS
      ) ||
      !Array.isArray(value.records) ||
      value.records.length !== CURRENT_STARSEED_BUILDING_IDS.length ||
      !isCurrentPlayerVisualRecord(value.frameData)) {
    throw new Error("Starseed building catalog manifest contract is invalid");
  }
  const records = value.records.map((candidate: unknown, index: number) => {
    const buildingId = CURRENT_STARSEED_BUILDING_IDS[index];
    if (!buildingId || !isCurrentPlayerVisualRecord(candidate) ||
        candidate.buildingId !== buildingId ||
        typeof candidate.assetSetId !== "string" ||
        typeof candidate.catalogAssetId !== "string" ||
        candidate.compactIconAssetId !== candidate.catalogAssetId ||
        candidate.compactIconPolicy !==
          "catalog-identity-frame-reused-without-duplicate-stable-ID" ||
        candidate.runtimePublication !== true ||
        candidate.ag05Consumable !== true) {
      throw new Error(`Starseed building catalog record ${index} is invalid`);
    }
    return {
      buildingId: candidate.buildingId,
      assetSetId: candidate.assetSetId,
      catalogAssetId: candidate.catalogAssetId,
      productStatus: "CURRENT-EXECUTABLE"
    } satisfies FrontierCatalogRecord;
  });
  return {
    records,
    frameData: parseFileReference(
      value.frameData["catalog-thumbnails"],
      "Starseed building catalog frame data"
    )
  };
}

function parseRoleManifest(
  bytes: Uint8Array,
  density: CurrentVisualDensity,
  manifestId: string,
  buildingIds: readonly string[],
  assetSetIds: readonly string[],
  atlasSize: readonly [number, number],
  splitter = false
): CatalogManifest {
  const value = parseCurrentPlayerVisualJson(bytes, `${manifestId} manifest`);
  if (value.schemaVersion !== 1 || value.manifestId !== manifestId ||
      value.familyId !== manifestId || value.productionCutout !== true ||
      value.ag05Consumable !== true || value.runtimePublication !== true ||
      value.failClosed !== true || value.fallback !== null ||
      !Array.isArray(value.records) || value.records.length !== buildingIds.length ||
      !isCurrentPlayerVisualRecord(value.atlases) ||
      (splitter && !sameStringOrder(value.removedIds, REMOVED_PRECISION_SPLITTER_IDS))) {
    throw new Error(`${manifestId} manifest contract is invalid`);
  }
  buildingIds.forEach((buildingId, index) => {
    const record = value.records[index];
    const assetSetId = assetSetIds[index];
    if (!assetSetId || !isCurrentPlayerVisualRecord(record) ||
        record.buildingId !== buildingId || record.assetSetId !== assetSetId ||
        !isCurrentPlayerVisualRecord(record.roles) ||
        record.roles.catalogThumbnail !== `${assetSetId}.catalog-thumbnail`) {
      throw new Error(`${manifestId} catalog record is invalid: ${buildingId}`);
    }
  });
  return {
    frameData: parseFileReference(value.frameData, `${manifestId} frame data`),
    assetRegistry: parseFileReference(value.assetRegistry, `${manifestId} registry`),
    atlas: parseAtlasReference(
      value.atlases[`catalog-thumbnail@${density}x`], atlasSize,
      `${manifestId} catalog atlas`
    )
  };
}

function parseCoreFrames(bytes: Uint8Array): readonly CurrentBuildCatalogFrame[] {
  const value = parseCurrentPlayerVisualJson(bytes, "building identity frame data");
  if (value.schemaVersion !== 1 ||
      value.atlasId !== "atlas.sprite.v5-fireseed-building-identities-v1" ||
      !isCurrentPlayerVisualRecord(value.catalogFramesByDensity)) {
    throw new Error("building identity frame-data contract is invalid");
  }
  return CORE_BUILDINGS.map(([buildingId, contentAssetSetId, catalogAssetId]) => ({
    buildingId,
    contentAssetSetId,
    catalogAssetId,
    rectByDensity: densityRects((density) => {
      const densityFrames = value.catalogFramesByDensity[`${density}x`];
      const frame = isCurrentPlayerVisualRecord(densityFrames)
        ? densityFrames[catalogAssetId]
        : null;
      if (!isCurrentPlayerVisualRecord(frame) || frame.buildingId !== buildingId ||
          !isCurrentPlayerVisualRect(frame.frame)) {
        throw new Error(`building catalog frame missing: ${catalogAssetId}/${density}x`);
      }
      return rectTuple(frame.frame);
    })
  }));
}

function parseLightingFrames(
  bytes: Uint8Array,
  density: CurrentVisualDensity
): { readonly frames: readonly CurrentBuildCatalogFrame[]; readonly atlas: AtlasReference } {
  const value = parseCurrentPlayerVisualJson(bytes, "standalone lighting frame data");
  const role = isCurrentPlayerVisualRecord(value.roles)
    ? value.roles["catalog-thumbnail"]
    : null;
  if (value.schemaVersion !== 1 ||
      value.atlasId !== "atlas.sprite.v5-fireseed-standalone-lighting-buildings-v1" ||
      !isCurrentPlayerVisualRecord(role)) {
    throw new Error("standalone lighting catalog role is invalid");
  }
  const frames = LIGHTING_BUILDINGS.map(([buildingId, assetSetId], index) => ({
    buildingId,
    contentAssetSetId: assetSetId,
    catalogAssetId: `${assetSetId}.catalog-thumbnail`,
    rectByDensity: densityRects((scale) => {
      const densityRecord = role[`${scale}x`];
      const frame = isCurrentPlayerVisualRecord(densityRecord) &&
        Array.isArray(densityRecord.frames) ? densityRecord.frames[index] : null;
      if (!isCurrentPlayerVisualRecord(frame) || frame.buildingId !== buildingId ||
          frame.stableFrameId !== `${assetSetId}.catalog-thumbnail` ||
          !isArrayRect(frame.rect)) {
        throw new Error(`standalone lighting catalog frame invalid: ${buildingId}/${scale}x`);
      }
      return frame.rect;
    })
  }));
  const selected = role[`${density}x`];
  if (!isCurrentPlayerVisualRecord(selected)) {
    throw new Error("standalone lighting catalog density is invalid");
  }
  return {
    frames,
    atlas: parseAtlasReference(selected.atlas, selected.atlas?.size,
      "standalone lighting catalog atlas")
  };
}

function parseFrontierCatalogFrames(
  bytes: Uint8Array,
  records: readonly FrontierCatalogRecord[],
  density: CurrentVisualDensity
): { readonly frames: readonly CurrentBuildCatalogFrame[]; readonly atlas: AtlasReference } {
  return parsePublishedCatalogFrames(
    bytes,
    records,
    density,
    FRONTIER_BUILDING_MANIFEST_ID,
    "Frontier"
  );
}

function parsePublishedCatalogFrames(
  bytes: Uint8Array,
  records: readonly FrontierCatalogRecord[],
  density: CurrentVisualDensity,
  manifestId: string,
  label: string
): { readonly frames: readonly CurrentBuildCatalogFrame[]; readonly atlas: AtlasReference } {
  const value = parseCurrentPlayerVisualJson(bytes, `${label} catalog frame data`);
  const densities = value.densities;
  const oneX = isCurrentPlayerVisualRecord(densities) ? densities["1x"] : null;
  const twoX = isCurrentPlayerVisualRecord(densities) ? densities["2x"] : null;
  if (value.schemaVersion !== 1 ||
      value.atlasId !== `atlas.sprite.${manifestId}` ||
      value.role !== "catalog-thumbnails" ||
      !isCurrentPlayerVisualRecord(oneX) ||
      !isCurrentPlayerVisualRecord(twoX) ||
      !Array.isArray(oneX.frames) || !Array.isArray(twoX.frames) ||
      oneX.frames.length !== records.length || twoX.frames.length !== records.length) {
    throw new Error(`${label} building catalog frame-data contract is invalid`);
  }
  const frames = records.flatMap((record, index) => {
    const first = oneX.frames[index];
    const second = twoX.frames[index];
    if (!isCurrentPlayerVisualRecord(first) ||
        !isCurrentPlayerVisualRecord(second) ||
        first.buildingId !== record.buildingId ||
        second.buildingId !== record.buildingId ||
        first.stableFrameId !== record.catalogAssetId ||
        second.stableFrameId !== record.catalogAssetId ||
        first.densityScale !== 1 || second.densityScale !== 2 ||
        !isArrayRect(first.rect) || !isArrayRect(second.rect) ||
        first.rect[2] * 2 !== second.rect[2] ||
        first.rect[3] * 2 !== second.rect[3]) {
      throw new Error(`${label} building catalog frame is invalid: ${record.buildingId}`);
    }
    if (record.productStatus === "HOLD") return [];
    return [{
      buildingId: record.buildingId,
      contentAssetSetId: record.assetSetId,
      catalogAssetId: record.catalogAssetId,
      rectByDensity: {
        1: first.rect,
        2: second.rect
      }
    } satisfies CurrentBuildCatalogFrame];
  });
  const selected = density === 1 ? oneX : twoX;
  if (!isCurrentPlayerVisualRecord(selected.atlas) ||
      !isCurrentPlayerVisualPair(selected.atlas.size)) {
    throw new Error(`${label} building catalog atlas is invalid`);
  }
  return {
    frames,
    atlas: parseAtlasReference(
      selected.atlas,
      selected.atlas.size,
      `${label} building catalog atlas`
    )
  };
}

export function parseCurrentSpecializedExtractorPublication(
  registryBytes: Uint8Array,
  frameBytes: Uint8Array
): readonly CurrentPublishedBuildingFrame[] {
  return parsePublishedBuildingFrames({
    registryBytes,
    frameBytes,
    manifestId: SPECIALIZED_MANIFEST_ID,
    buildingIds: CURRENT_SPECIALIZED_EXTRACTOR_BUILDING_IDS,
    assetSetIds: SPECIALIZED_ASSET_SET_IDS,
    footprints: SPECIALIZED_FOOTPRINTS,
    splitter: false
  });
}

export function parseCurrentSplitterPublication(
  registryBytes: Uint8Array,
  frameBytes: Uint8Array
): readonly CurrentPublishedBuildingFrame[] {
  return parsePublishedBuildingFrames({
    registryBytes,
    frameBytes,
    manifestId: SPLITTER_MANIFEST_ID,
    buildingIds: CURRENT_SPLITTER_BUILDING_IDS,
    assetSetIds: SPLITTER_ASSET_SET_IDS,
    footprints: SPLITTER_FOOTPRINTS,
    splitter: true
  });
}

function parsePublishedBuildingFrames({
  registryBytes,
  frameBytes,
  manifestId,
  buildingIds,
  assetSetIds,
  footprints,
  splitter
}: {
  registryBytes: Uint8Array,
  frameBytes: Uint8Array,
  manifestId: string,
  buildingIds: readonly string[],
  assetSetIds: readonly string[],
  footprints: readonly (readonly [number, number])[],
  splitter: boolean
}): readonly CurrentPublishedBuildingFrame[] {
  const registry = parseCurrentPlayerVisualJson(registryBytes, `${manifestId} registry`);
  const frameData = parseCurrentPlayerVisualJson(frameBytes, `${manifestId} frame data`);
  if (registry.schemaVersion !== 1 ||
      registry.registryId !== `${manifestId}.public-assets` ||
      registry.singleAuthority !== true || registry.fallback !== null ||
      !Array.isArray(registry.records) || registry.records.length !== buildingIds.length ||
      frameData.schemaVersion !== 1 || frameData.familyId !== manifestId ||
      frameData.atlasId !== `atlas.sprite.${manifestId}` ||
      frameData.status !== "production-consumable" ||
      !isCurrentPlayerVisualPair(frameData.logicalCellSize) ||
      frameData.logicalCellSize[0] !== 56 || frameData.logicalCellSize[1] !== 56 ||
      !Array.isArray(frameData.frames) || frameData.frames.length !== buildingIds.length ||
      (splitter && (!sameStringOrder(registry.removedIds, REMOVED_PRECISION_SPLITTER_IDS) ||
        frameData.identitySpriteRotation !== "fixed-zero" ||
        frameData.functionalPortOverlay !== "runtime-resolved-from-public-content"))) {
    throw new Error(`${manifestId} publication contract is invalid`);
  }
  return buildingIds.map((buildingId, index) => {
    const assetSetId = assetSetIds[index];
    const footprint = footprints[index];
    const publicRecord = registry.records[index];
    const frame = frameData.frames[index];
    if (!assetSetId || !footprint || !isCurrentPlayerVisualRecord(publicRecord) ||
        !isCurrentPlayerVisualRecord(frame) || publicRecord.buildingId !== buildingId ||
        publicRecord.assetSetId !== assetSetId || frame.buildingId !== buildingId ||
        frame.assetSetId !== assetSetId || !isCurrentPlayerVisualRecord(publicRecord.roles) ||
        !sameNumberPair(publicRecord.footprint, footprint) ||
        publicRecord.roles.identity !== assetSetId ||
        publicRecord.roles.contactShadow !== `${assetSetId}.contact-shadow` ||
        publicRecord.roles.catalogThumbnail !== `${assetSetId}.catalog-thumbnail` ||
        publicRecord.roles.compactIcon !== `${assetSetId}.compact-icon` ||
        !sameNumberPair(frame.footprint, footprint) ||
        !isCurrentPlayerVisualPair(frame.logicalSize) ||
        !isCurrentPlayerVisualPair(frame.anchor) ||
        (splitter && (frame.logicalSize[0] !== footprint[0] * 56 ||
          frame.logicalSize[1] !== footprint[1] * 56 ||
          frame.anchor[0] !== 0.5 || frame.anchor[1] !== 0.5 ||
          !isCurrentPlayerVisualPair(frame.pivot) ||
          frame.pivot[0] !== frame.logicalSize[0] / 2 ||
          frame.pivot[1] !== frame.logicalSize[1] / 2)) ||
        !rolesMatch(frame, publicRecord.roles, splitter) ||
        !isCurrentPlayerVisualRecord(frame.densities)) {
      throw new Error(`${manifestId} mapping is invalid: ${buildingId}`);
    }
    const roleFrame = (
      role: "body" | "contact-shadow" | "catalog-thumbnail" | "compact-icon",
      expectedAssetId: string
    ): CurrentPublishedRoleFrame => {
      const outputs = Object.fromEntries(([1, 2] as const).map((density) => {
        const densityRecord = frame.densities[`${density}x`];
        const roleRecord = isCurrentPlayerVisualRecord(densityRecord) &&
          isCurrentPlayerVisualRecord(densityRecord.roles)
          ? densityRecord.roles[role]
          : null;
        if (!isCurrentPlayerVisualRecord(densityRecord) ||
            densityRecord.densityScale !== density ||
            densityRecord.directFrom1024Master !== true ||
            !isCurrentPlayerVisualRecord(roleRecord) ||
            roleRecord.stableFrameId !== expectedAssetId ||
            !isCurrentPlayerVisualPair(roleRecord.size) ||
            !isCurrentPlayerVisualRect(roleRecord.atlasRect) ||
            roleRecord.atlasRect.w !== roleRecord.size[0] ||
            roleRecord.atlasRect.h !== roleRecord.size[1]) {
          throw new Error(`${manifestId} frame invalid: ${buildingId}/${role}/${density}x`);
        }
        const logicalSize = role === "catalog-thumbnail"
          ? [144, 144] as const
          : role === "compact-icon"
            ? [48, 48] as const
            : frame.logicalSize as readonly [number, number];
        return [`${density}x`, {
          densityScale: density,
          logicalSize,
          atlasRect: roleRecord.atlasRect,
          anchor: frame.anchor
        }] as const;
      })) as unknown as CurrentPublishedRoleFrame["outputs"];
      return { stableAssetId: expectedAssetId, canonicalId: buildingId, outputs };
    };
    const body = roleFrame("body", assetSetId);
    const contactShadow = roleFrame("contact-shadow", `${assetSetId}.contact-shadow`);
    const catalogRole = roleFrame("catalog-thumbnail", `${assetSetId}.catalog-thumbnail`);
    const compactIcon = roleFrame("compact-icon", `${assetSetId}.compact-icon`);
    return {
      buildingId,
      assetSetId,
      footprint,
      body,
      contactShadow,
      catalog: {
        buildingId,
        contentAssetSetId: assetSetId,
        catalogAssetId: catalogRole.stableAssetId,
        rectByDensity: {
          1: rectTuple(catalogRole.outputs["1x"].atlasRect),
          2: rectTuple(catalogRole.outputs["2x"].atlasRect)
        }
      },
      compactIcon
    };
  });
}

function rolesMatch(
  frame: Record<string, any>,
  publicRoles: Record<string, any>,
  splitter: boolean
): boolean {
  if (splitter) {
    return isCurrentPlayerVisualRecord(frame.roles) &&
      frame.roles.identity === publicRoles.identity &&
      frame.roles.contactShadow === publicRoles.contactShadow &&
      frame.roles.catalogThumbnail === publicRoles.catalogThumbnail &&
      frame.roles.compactIcon === publicRoles.compactIcon;
  }
  return frame.identityAssetId === publicRoles.identity &&
    frame.contactShadowAssetId === publicRoles.contactShadow &&
    frame.catalogThumbnailAssetId === publicRoles.catalogThumbnail &&
    frame.compactIconAssetId === publicRoles.compactIcon;
}

async function loadCatalogAtlas(
  reference: AtlasReference,
  registryUrl: string,
  fetchImpl: typeof fetch,
  label: string
): Promise<{ readonly url: string; readonly size: readonly [number, number] }> {
  const bytes = await fetchReference(reference, registryUrl, fetchImpl, label);
  const size = pngSize(bytes, label);
  if (size[0] !== reference.size[0] || size[1] !== reference.size[1]) {
    throw new Error(`${label} size mismatch`);
  }
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return { url: URL.createObjectURL(new Blob([copy], { type: "image/png" })), size };
}

function withAtlas(
  frames: readonly CurrentBuildCatalogFrame[],
  atlas: { readonly url: string; readonly size: readonly [number, number] }
): readonly CurrentBuildCatalogFrame[] {
  return frames.map((frame) => ({ ...frame, atlasUrl: atlas.url, atlasSize: atlas.size }));
}

function parseFileReference(value: unknown, label: string): FileReference {
  if (!isCurrentPlayerVisualRecord(value)) throw new Error(`${label} is invalid`);
  return {
    path: currentPlayerVisualAssetPath(value.path, label),
    sha256: currentPlayerVisualHash(value.sha256, label)
  };
}

function parseAtlasReference(
  value: unknown,
  expectedSize: unknown,
  label: string
): AtlasReference {
  if (!isCurrentPlayerVisualRecord(value) || !isCurrentPlayerVisualPair(value.size) ||
      !isCurrentPlayerVisualPair(expectedSize) ||
      value.size[0] !== expectedSize[0] || value.size[1] !== expectedSize[1]) {
    throw new Error(`${label} is invalid`);
  }
  return { ...parseFileReference(value, label), size: value.size };
}

function requiredReference(value: FileReference | undefined, label: string): FileReference {
  if (!value) throw new Error(`${label} is missing`);
  return value;
}

function densityRects(
  read: (density: CurrentVisualDensity) => readonly [number, number, number, number]
): CurrentBuildCatalogFrame["rectByDensity"] {
  return { 1: read(1), 2: read(2) };
}

function rectTuple(
  rect: { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
): readonly [number, number, number, number] {
  return [rect.x, rect.y, rect.w, rect.h];
}

function isArrayRect(value: unknown): value is readonly [number, number, number, number] {
  return Array.isArray(value) && value.length === 4 && value.every((entry) =>
    Number.isInteger(entry) && entry >= 0) && value[2] > 0 && value[3] > 0;
}

function sameStringOrder(value: unknown, expected: readonly string[]): boolean {
  return Array.isArray(value) && value.length === expected.length &&
    value.every((entry, index) => entry === expected[index]);
}

function sameStringSet(value: readonly string[], expected: readonly string[]): boolean {
  return value.length === expected.length &&
    value.every((entry) => expected.includes(entry)) &&
    expected.every((entry) => value.includes(entry));
}

function sameNumberPair(value: unknown, expected: readonly [number, number]): boolean {
  return isCurrentPlayerVisualPair(value) && value[0] === expected[0] &&
    value[1] === expected[1];
}

function pngSize(bytes: Uint8Array, label: string): readonly [number, number] {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (bytes.length < 24 || signature.some((value, index) => bytes[index] !== value)) {
    throw new Error(`${label} is not a PNG`);
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return [view.getUint32(16), view.getUint32(20)];
}

function hasCustomOptions(options: CurrentPlayerVisualLoadOptions): boolean {
  return options.registryUrl !== undefined || options.fetchImpl !== undefined ||
    options.density !== undefined;
}
