import type {
  AchievementCatalog,
  AchievementConditionKind
} from "@fluxloom/sim";

const EXPECTED_CONDITION_COUNTS: Readonly<Record<AchievementConditionKind, number>> = {
  "event-first": 19,
  "state-transition": 1,
  "peak-threshold": 4,
  "counter-threshold": 9,
  "set-completion": 5,
  "qualified-window": 1,
  compound: 1
};

export function validateAchievementCatalog(value: AchievementCatalog): AchievementCatalog {
  if (value.version !== "achievement.current-executable.v1") {
    throw new Error("Achievement catalog version is not current executable v1");
  }
  if (value.definitions.length !== 40) {
    throw new Error("Achievement current-executable catalog must contain exactly 40 definitions");
  }
  const ids = new Set<string>();
  const orders = new Set<number>();
  const categoryCounts = new Map<string, number>();
  const conditionCounts = new Map<AchievementConditionKind, number>();
  let previousOrder = -1;
  for (const definition of value.definitions) {
    if (ids.has(definition.achievementId) || orders.has(definition.deterministicOrder)) {
      throw new Error("Achievement IDs and deterministic orders must be unique");
    }
    if (definition.deterministicOrder <= previousOrder) {
      throw new Error("Achievements must use deterministic order");
    }
    if (
      definition.scope !== "world" ||
      definition.visibility !== "revealed" ||
      definition.authorityTier !== "CURRENT-EXECUTABLE" ||
      !Number.isSafeInteger(definition.condition.threshold) ||
      definition.condition.threshold <= 0
    ) {
      throw new Error(`Achievement ${definition.achievementId} is not executable`);
    }
    ids.add(definition.achievementId);
    orders.add(definition.deterministicOrder);
    previousOrder = definition.deterministicOrder;
    categoryCounts.set(definition.categoryId, (categoryCounts.get(definition.categoryId) ?? 0) + 1);
    conditionCounts.set(definition.condition.conditionKind, (conditionCounts.get(definition.condition.conditionKind) ?? 0) + 1);
  }
  for (const category of value.categories) {
    if (categoryCounts.get(category.categoryId) !== category.definitionCount) {
      throw new Error(`Achievement category ${category.categoryId} count drifted`);
    }
  }
  for (const [kind, expected] of Object.entries(EXPECTED_CONDITION_COUNTS)) {
    if (conditionCounts.get(kind as AchievementConditionKind) !== expected) {
      throw new Error(`Achievement condition ${kind} count drifted`);
    }
  }
  return Object.freeze({
    ...value,
    categories: Object.freeze(value.categories.map((entry) => Object.freeze({ ...entry }))),
    definitions: Object.freeze(value.definitions)
  });
}
