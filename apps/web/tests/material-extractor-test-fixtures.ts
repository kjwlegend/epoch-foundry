import {
  SIMULATION_CONTENT
} from "@fluxloom/content";
import type {
  BuildingDefinitionId,
  SimulationContent
} from "@fluxloom/sim";

export function contentWithInitiallyUnlocked(
  ...contentIds: readonly BuildingDefinitionId[]
): SimulationContent {
  const requested = new Set(contentIds);
  const initiallyUnlocked = new Set(
    SIMULATION_CONTENT.initiallyUnlockedContentIds
  );
  for (const contentId of requested) {
    initiallyUnlocked.add(contentId);
  }
  return {
    ...SIMULATION_CONTENT,
    initiallyUnlockedContentIds: [...initiallyUnlocked],
    unlocks: SIMULATION_CONTENT.unlocks
      .map((unlock) => ({
        ...unlock,
        grantedContentIds: unlock.grantedContentIds.filter(
          (contentId) => !requested.has(
            contentId as BuildingDefinitionId
          )
        )
      }))
      .filter((unlock) => unlock.grantedContentIds.length > 0)
  };
}
