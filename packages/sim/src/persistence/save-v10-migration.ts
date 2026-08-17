import type { AchievementCatalog, AchievementRuntimeFacts } from "../domain/achievement-model";
import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type { BuildingState, SimulationContent } from "../domain/simulation-model";
import type { TechnologyResearchCatalog } from "../domain/technology-model";
import { migrateAchievementStateFromV9 } from "../systems/achievement-state";
import { decodeSaveGameV9 } from "./save-v9-codec";
import { createSaveGameV10, type SaveGameV10 } from "./save-v10-schema";

export function migrateSaveGameV9ToV10(
  rawV9: string,
  definition: CivilizationDefinitionPort,
  content: SimulationContent,
  technologyCatalog: TechnologyResearchCatalog,
  achievementCatalog: AchievementCatalog
): SaveGameV10 {
  const saveV9 = decodeSaveGameV9(rawV9, definition, content, technologyCatalog);
  const facts = achievementFactsFromSaveV9(saveV9, content, technologyCatalog);
  return createSaveGameV10(
    saveV9,
    migrateAchievementStateFromV9(achievementCatalog, facts),
    achievementCatalog,
    definition,
    content,
    technologyCatalog
  );
}

function achievementFactsFromSaveV9(save: ReturnType<typeof decodeSaveGameV9>, content: SimulationContent, technologyCatalog: TechnologyResearchCatalog): AchievementRuntimeFacts {
  const buildingCounts: Record<string, number> = {};
  for (const building of save.buildings) buildingCounts[building.buildingId] = (buildingCounts[building.buildingId] ?? 0) + 1;
  return {
    tick: save.tick,
    delivered: save.delivered,
    deliveredByItem: save.deliveredByItem,
    buildingCounts,
    buildingRuntimeKindById: Object.freeze(Object.fromEntries(content.buildings.map(({ id, runtimeKind }) => [id, runtimeKind]))),
    distinctBuildingDefinitionIds: [...new Set(save.buildings.map((building: BuildingState) => building.buildingId))].sort(compareAscii),
    completedTechnologyIds: save.technologyResearch.completedTechnologyIds,
    selectedTechnologyId: save.technologyResearch.selectedTechnologyId,
    technologyContributionFingerprint: contributionFingerprint(save.technologyResearch.contributions),
    unlockedContentIds: [...new Set([
      ...save.progression.unlockedContentIds,
      ...technologyCatalog.definitions
        .filter(({ id }) => save.technologyResearch.completedTechnologyIds.includes(id))
        .flatMap(({ grants }) => Object.values(grants).flat())
    ])].sort(compareAscii),
    initiallyUnlockedContentIds: content.initiallyUnlockedContentIds,
    headquartersAwakened: save.headquarters.levelId === "headquarters-level.fireseed.awakened",
    constructionStarted: save.headquarters.project !== null || save.settlement.project !== null,
    outpostEstablished: save.settlement.established,
    supplyQualified: save.supplyTargets.some(({ status }) => status === "qualified"),
    eraQualified: save.readyEraId !== null,
    activeEraId: save.activeEraId,
    hasOutputInTick: false,
    hasBlockedOutput: false
  };
}

function contributionFingerprint(entries: readonly { readonly technologyId: string; readonly items: readonly { readonly itemId: string; readonly amount: number }[] }[]): string {
  return entries.map((entry) => `${entry.technologyId}:${entry.items.map((item) => `${item.itemId}=${item.amount}`).join(",")}`).sort(compareAscii).join("|");
}

function compareAscii(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0;
}
