import {
  validateBuildingBehaviorContract,
  validateBuildingSpatialContract
} from "@fluxloom/sim";
import type {
  BuildingDefinition,
  ContentCatalog
} from "../content-model";
import {
  INACTIVE_PRECISION_SPLITTER_DEFINITIONS,
  type InactivePrecisionSplitterCandidateDefinitions
} from "../target/precision-splitter-candidate";
import {
  validateBuildCatalogDefinitions
} from "./build-catalog-validation";

const REQUIRED_ASSET_STATES = [
  "placement-valid",
  "placement-invalid",
  "waiting-input",
  "moving",
  "next-left",
  "next-right",
  "left-degraded",
  "right-degraded",
  "both-disconnected",
  "output-blocked",
  "wrong-input",
  "selected",
  "demolish-preview"
] as const;

export function validateInactivePrecisionSplitterCandidate(
  catalog: ContentCatalog,
  definitions: InactivePrecisionSplitterCandidateDefinitions =
    INACTIVE_PRECISION_SPLITTER_DEFINITIONS
): void {
  const candidate = definitions.building;
  validateInactiveBoundary(catalog, candidate);
  validateBuildingBehaviorContract(candidate, candidate.id);
  validateBuildingSpatialContract(candidate, candidate.id);
  validateCandidateRules(catalog, candidate);
  validateCandidateReferences(catalog, definitions);
  validateBuildCatalogDefinitions({
    categories: catalog.buildCatalogCategories,
    groups: catalog.buildCatalogGroups,
    entries: [
      ...catalog.buildCatalogEntries,
      definitions.catalogEntry
    ],
    buildings: [...catalog.buildings, candidate],
    assetIds: new Set(catalog.assetIds)
  });
}

function validateInactiveBoundary(
  catalog: ContentCatalog,
  candidate: BuildingDefinition
): void {
  if (
    catalog.buildings.some(
      (building) => building.id === candidate.id
    )
  ) {
    throw new Error(
      `${candidate.id} must remain outside CONTENT_CATALOG during S1`
    );
  }
  if (
    catalog.buildCatalogEntries.some(
      (entry) => entry.buildingId === candidate.id
    )
  ) {
    throw new Error(
      `${candidate.id} must remain outside the production build catalog during S1`
    );
  }
  if (
    catalog.initiallyUnlockedContentIds.includes(candidate.id) ||
    catalog.unlocks.some((unlock) =>
      unlock.grantedContentIds.includes(candidate.id)
    )
  ) {
    throw new Error(
      `${candidate.id} must not be unlocked during S1`
    );
  }
}

function validateCandidateRules(
  catalog: ContentCatalog,
  candidate: BuildingDefinition
): void {
  if (
    candidate.extractionCoverage !== undefined ||
    candidate.supportedRecipeIds.length !== 0 ||
    candidate.stats.outputQueueCapacity !== undefined
  ) {
    throw new Error(
      `${candidate.id} must not define extraction, recipes, or an output queue`
    );
  }
  if (candidate.stats.progressPerTick !== 145) {
    throw new Error(
      `${candidate.id}.stats.progressPerTick must be 145`
    );
  }
  const itemIds = catalog.items.map((item) => item.id);
  for (const port of candidate.ports) {
    if (
      port.acceptsItemIds.length !== itemIds.length ||
      itemIds.some(
        (itemId, index) =>
          port.acceptsItemIds[index] !== itemId
      )
    ) {
      throw new Error(
        `${candidate.id}.ports(${port.id}).acceptsItemIds must contain every current item exactly once`
      );
    }
  }
}

function validateCandidateReferences(
  catalog: ContentCatalog,
  definitions: InactivePrecisionSplitterCandidateDefinitions
): void {
  const candidate = definitions.building;
  const unlock = catalog.unlocks.find(
    (definition) => definition.id === candidate.unlockId
  );
  if (!unlock) {
    throw new Error(
      `${candidate.id}.unlockId references unknown unlock ${String(
        candidate.unlockId
      )}`
    );
  }
  if (
    !unlock.grantedContentIds.includes(
      definitions.technologyId
    )
  ) {
    throw new Error(
      `${unlock.id} must grant ${definitions.technologyId}`
    );
  }
  if (
    definitions.catalogEntry.groupId !==
    "build-group.logistics.distribution"
  ) {
    throw new Error(
      `${candidate.id} must belong to build-group.logistics.distribution`
    );
  }
  if (
    definitions.assetPlan.id !==
    candidate.assetSetId
  ) {
    throw new Error(
      `${candidate.id}.assetSetId has no candidate asset plan`
    );
  }
  for (const state of REQUIRED_ASSET_STATES) {
    if (
      !definitions.assetPlan.states.includes(state)
    ) {
      throw new Error(
        `${candidate.id}.assetSetId is missing state ${state}`
      );
    }
  }
  for (const locale of ["zh-CN", "en"] as const) {
    const messages = definitions.messages[locale];
    if (!messages) {
      throw new Error(
        `${candidate.id} is missing ${locale} localization bundle`
      );
    }
    for (const key of [
      candidate.nameKey,
      candidate.descriptionKey
    ]) {
      if (!messages[key]?.trim()) {
        throw new Error(
          `${candidate.id} is missing ${locale} localization ${key}`
        );
      }
    }
  }
}
