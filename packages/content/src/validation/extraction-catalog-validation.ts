import {
  RESOURCE_SOURCE_BEHAVIOR_IDS,
  validateExtractionCoverageProfileCompleteness,
  validateExtractionProfileContract
} from "@fluxloom/sim";
import type { ContentCatalog } from "../content-model";

const STABLE_ID = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)+$/;

export function validateExtractionCatalog(
  catalog: ContentCatalog,
  itemIds: ReadonlySet<string>,
  buildingIds: ReadonlySet<string>,
  assetIds: ReadonlySet<string>
): void {
  const registeredBehaviors = new Set<string>(
    RESOURCE_SOURCE_BEHAVIOR_IDS
  );
  const profiledExtractorIds = new Set<string>();

  for (const resourceNode of catalog.resourceNodes) {
    validateResourceNodeHeader(
      resourceNode,
      itemIds,
      assetIds,
      registeredBehaviors
    );
    validateResourceNodeProfiles(
      catalog,
      resourceNode,
      buildingIds,
      profiledExtractorIds
    );
  }

  for (const building of catalog.buildings) {
    if (
      building.placeable &&
      building.behavior === "extract.resource" &&
      !profiledExtractorIds.has(building.id)
    ) {
      throw new Error(
        `${building.id}.extractionCoverage has no matching resourceNodes[*].extractionProfiles`
      );
    }
  }

  validateExtractionCoverageProfileCompleteness(
    catalog.buildings,
    catalog.resourceNodes
  );
}

function validateResourceNodeHeader(
  resourceNode: ContentCatalog["resourceNodes"][number],
  itemIds: ReadonlySet<string>,
  assetIds: ReadonlySet<string>,
  registeredBehaviors: ReadonlySet<string>
): void {
  if (!registeredBehaviors.has(resourceNode.behavior)) {
    throw new Error(
      `${resourceNode.id}.behavior has unknown behavior ${resourceNode.behavior}`
    );
  }
  requireReference(
    itemIds,
    resourceNode.outputItemId,
    `${resourceNode.id}.outputItemId`
  );
  if (resourceNode.assetSetId) {
    requireAsset(
      assetIds,
      resourceNode.assetSetId,
      `${resourceNode.id}.assetSetId`
    );
  }
  if (resourceNode.contactShadowAssetId) {
    requireAsset(
      assetIds,
      resourceNode.contactShadowAssetId,
      `${resourceNode.id}.contactShadowAssetId`
    );
  }
  if (resourceNode.compactIconAssetId) {
    requireAsset(
      assetIds,
      resourceNode.compactIconAssetId,
      `${resourceNode.id}.compactIconAssetId`
    );
  }
  if (
    !STABLE_ID.test(resourceNode.extractionGroupId) ||
    !resourceNode.extractionGroupId.startsWith(
      "extraction-group."
    )
  ) {
    throw new Error(
      `${resourceNode.id}.extractionGroupId has invalid ID ${resourceNode.extractionGroupId}`
    );
  }
  if (resourceNode.extractionProfiles.length === 0) {
    throw new Error(
      `${resourceNode.id}.extractionProfiles is empty`
    );
  }
}

function validateResourceNodeProfiles(
  catalog: ContentCatalog,
  resourceNode: ContentCatalog["resourceNodes"][number],
  buildingIds: ReadonlySet<string>,
  profiledExtractorIds: Set<string>
): void {
  const profileBuildingIds = new Set<string>();
  for (const [index, profile] of
    resourceNode.extractionProfiles.entries()) {
    const path =
      `${resourceNode.id}.extractionProfiles[${index}]`;
    requireReference(buildingIds, profile.buildingId, path);
    if (profileBuildingIds.has(profile.buildingId)) {
      throw new Error(
        `${resourceNode.id}.extractionProfiles duplicates ${profile.buildingId}`
      );
    }
    profileBuildingIds.add(profile.buildingId);
    requirePositiveInteger(
      profile.intervalTicks,
      `${path}.intervalTicks`
    );
    requirePositiveInteger(
      profile.outputAmount,
      `${path}.outputAmount`
    );
    const building = catalog.buildings.find(
      (candidate) => candidate.id === profile.buildingId
    );
    if (building?.behavior !== "extract.resource") {
      throw new Error(
        `${path}.buildingId is not an extractor`
      );
    }
    profiledExtractorIds.add(profile.buildingId);
    validateExtractionProfileContract(
      resourceNode,
      building,
      profile.outputAmount,
      path
    );
  }
}

function requirePositiveInteger(
  value: number,
  path: string
): void {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${path} is invalid`);
  }
}

function requireReference(
  known: ReadonlySet<string>,
  id: string,
  path: string
): void {
  if (!known.has(id)) {
    throw new Error(`${path} references unknown ID ${id}`);
  }
}

function requireAsset(
  known: ReadonlySet<string>,
  id: string,
  path: string
): void {
  if (!known.has(id)) {
    throw new Error(`${path} references unknown asset ${id}`);
  }
}
