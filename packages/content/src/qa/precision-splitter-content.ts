import {
  validateSimulationContent,
  type ObjectiveId,
  type SimulationContent
} from "@fluxloom/sim";
import type { ContentCatalog } from "../content-model";
import { projectSimulationContent } from "../simulation-content-projection";
import {
  INACTIVE_PRECISION_SPLITTER_DEFINITIONS,
  type InactivePrecisionSplitterCandidateDefinitions
} from "../target/precision-splitter-candidate";
import { validateContentCatalog } from "../validation/catalog-validation";
import {
  validateInactivePrecisionSplitterCandidate
} from "../validation/precision-splitter-candidate-validation";

export const PRECISION_SPLITTER_QA_PROFILE_ID =
  "qa.precision-splitter.s3" as const;

export interface PrecisionSplitterQaContentSource {
  readonly catalog: ContentCatalog;
  readonly simulationContent: SimulationContent;
}

export interface PrecisionSplitterQaUnlockSnapshot {
  readonly currentObjectiveId: ObjectiveId;
  readonly completedObjectiveIds: readonly ObjectiveId[];
  readonly unlockedContentIds: readonly string[];
}

export interface PrecisionSplitterQaContent {
  readonly profileId: typeof PRECISION_SPLITTER_QA_PROFILE_ID;
  readonly catalog: ContentCatalog;
  readonly simulationContent: SimulationContent;
  readonly unlockSnapshot: PrecisionSplitterQaUnlockSnapshot;
  readonly candidateMessages:
    InactivePrecisionSplitterCandidateDefinitions["messages"];
  readonly candidateAssetPlan:
    InactivePrecisionSplitterCandidateDefinitions["assetPlan"];
}

/**
 * Builds an explicit QA-only content world. The returned versions are
 * deliberately incompatible with production saves, and the source catalog
 * must still satisfy the inactive production boundary before composition.
 */
export function createPrecisionSplitterQaContent(
  source: PrecisionSplitterQaContentSource
): PrecisionSplitterQaContent {
  validateContentCatalog(source.catalog);
  validateInactivePrecisionSplitterCandidate(source.catalog);
  validateSimulationContent(source.simulationContent);
  assertSimulationContentComesFromCatalog(source);

  const definitions =
    INACTIVE_PRECISION_SPLITTER_DEFINITIONS;
  const candidate = definitions.building;
  const qaUnlocks = source.catalog.unlocks.map((unlock) =>
    unlock.id === candidate.unlockId
      ? {
          ...unlock,
          grantedContentIds: uniqueStrings([
            ...unlock.grantedContentIds,
            candidate.id
          ])
        }
      : unlock
  );
  const qaCatalog: ContentCatalog = Object.freeze({
    ...source.catalog,
    contentVersion: qaVersion(source.catalog.contentVersion),
    buildings: [...source.catalog.buildings, candidate],
    buildCatalogEntries: [
      ...source.catalog.buildCatalogEntries,
      {
        ...definitions.catalogEntry,
        revealPolicy: "visible" as const
      }
    ],
    unlocks: qaUnlocks,
    assetIds: uniqueStrings([
      ...source.catalog.assetIds,
      ...(candidate.assetSetId ? [candidate.assetSetId] : [])
    ]) as readonly `asset.${string}`[]
  });

  validateContentCatalog(qaCatalog);
  const simulationContent = projectSimulationContent(
    qaCatalog,
    qaVersion(source.simulationContent.rulesetVersion)
  );
  validateSimulationContent(simulationContent);

  return Object.freeze({
    profileId: PRECISION_SPLITTER_QA_PROFILE_ID,
    catalog: qaCatalog,
    simulationContent,
    unlockSnapshot: createQaUnlockSnapshot(
      qaCatalog,
      candidate.unlockId
    ),
    candidateMessages: definitions.messages,
    candidateAssetPlan: definitions.assetPlan
  });
}

function assertSimulationContentComesFromCatalog(
  source: PrecisionSplitterQaContentSource
): void {
  const projected = projectSimulationContent(
    source.catalog,
    source.simulationContent.rulesetVersion
  );
  if (
    JSON.stringify(projected) !==
    JSON.stringify(source.simulationContent)
  ) {
    throw new Error(
      "Precision splitter QA simulation content must be projected from the injected production catalog"
    );
  }
}

function createQaUnlockSnapshot(
  catalog: ContentCatalog,
  unlockId: string | null
): PrecisionSplitterQaUnlockSnapshot {
  const owner = catalog.unlocks.find(
    (unlock) => unlock.id === unlockId
  );
  if (!owner) {
    throw new Error(
      "Precision splitter QA content has no unlock owner"
    );
  }
  const objectiveIndex = catalog.objectives.findIndex(
    (objective) => objective.id === owner.afterObjectiveId
  );
  const ownerObjective = catalog.objectives[objectiveIndex];
  if (objectiveIndex < 0 || !ownerObjective) {
    throw new Error(
      "Precision splitter QA unlock owner has no objective"
    );
  }

  const completedObjectiveIds = catalog.objectives
    .slice(0, objectiveIndex + 1)
    .map((objective) => objective.id);
  const completed = new Set(completedObjectiveIds);
  const unlocked = new Set(
    catalog.initiallyUnlockedContentIds
  );
  for (const unlock of catalog.unlocks) {
    if (!completed.has(unlock.afterObjectiveId)) continue;
    for (const contentId of unlock.grantedContentIds) {
      unlocked.add(contentId);
    }
  }
  const currentObjective =
    catalog.objectives[objectiveIndex + 1] ?? ownerObjective;

  return Object.freeze({
    currentObjectiveId: currentObjective.id,
    completedObjectiveIds: Object.freeze(
      completedObjectiveIds
    ),
    unlockedContentIds: Object.freeze(
      [...unlocked].sort()
    )
  });
}

function qaVersion(version: string): string {
  if (!version.trim()) {
    throw new Error(
      "Precision splitter QA source version must not be empty"
    );
  }
  return `${version}.${PRECISION_SPLITTER_QA_PROFILE_ID}`;
}

function uniqueStrings<T extends string>(
  values: readonly T[]
): readonly T[] {
  return [...new Set(values)];
}
