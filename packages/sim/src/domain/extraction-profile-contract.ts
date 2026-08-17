import type {
  SimBuildingDefinition,
  SimResourceNodeDefinition
} from "./simulation-model";

export function validateExtractionProfileContract(
  resourceNode: Pick<
    SimResourceNodeDefinition,
    "id" | "extractionGroupId"
  >,
  building: Pick<
    SimBuildingDefinition,
    "id" | "extractionCoverage" | "stats"
  >,
  outputAmount: number,
  path: string
): void {
  const queueCapacity = building.stats.outputQueueCapacity;
  if ((queueCapacity ?? 0) < outputAmount) {
    throw new Error(
      `${path}.outputAmount exceeds ${building.id} output queue capacity ${String(queueCapacity)}`
    );
  }
  if (
    !building.extractionCoverage?.supportedGroupIds.includes(
      resourceNode.extractionGroupId
    )
  ) {
    throw new Error(
      `${path}.buildingId ${building.id} does not support ${resourceNode.extractionGroupId}`
    );
  }
}

/**
 * `supportedGroupIds` is a group-level promise: every registered resource
 * node in a supported group must carry an explicit profile for the extractor.
 * This keeps placement coverage and production profiles from becoming two
 * competing compatibility authorities.
 */
export function validateExtractionCoverageProfileCompleteness(
  buildings: readonly Pick<
    SimBuildingDefinition,
    "id" | "runtimeKind" | "extractionCoverage"
  >[],
  resourceNodes: readonly Pick<
    SimResourceNodeDefinition,
    "id" | "extractionGroupId" | "extractionProfiles"
  >[]
): void {
  for (const building of buildings) {
    if (building.runtimeKind !== "extractor") continue;
    const coverage = building.extractionCoverage;
    if (!coverage) continue;
    for (const [index, groupId] of
      coverage.supportedGroupIds.entries()) {
      const path =
        `${building.id}.extractionCoverage.supportedGroupIds[${index}]`;
      const groupNodes = resourceNodes.filter(
        (resourceNode) =>
          resourceNode.extractionGroupId === groupId
      );
      if (groupNodes.length === 0) {
        throw new Error(
          `${path} references unknown extraction group ${groupId}`
        );
      }
      for (const resourceNode of groupNodes) {
        if (
          !resourceNode.extractionProfiles.some(
            (profile) => profile.buildingId === building.id
          )
        ) {
          throw new Error(
            `${path} requires ${resourceNode.id}.extractionProfiles to include ${building.id}`
          );
        }
      }
    }
  }
}
