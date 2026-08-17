import type {
  TechnologyAuthorityTier,
  TechnologyGrantSet,
  TechnologyId,
  TechnologyResearchCatalog,
  TechnologyResearchDefinition
} from "../domain/technology-model";

const BRANCH_IDS = new Set([
  "gathering",
  "construction",
  "materials",
  "logistics",
  "research",
  "combat"
]);
const AUTHORITY_TIERS = new Set<TechnologyAuthorityTier>([
  "CURRENT-EXECUTABLE",
  "ROADMAP-VISIBLE",
  "HOLD"
]);
const GRANT_KEYS = [
  "buildingIds",
  "recipeIds",
  "itemIds",
  "capabilityIds",
  "projectIds",
  "objectiveIds",
  "settlementIds"
] as const satisfies readonly (keyof TechnologyGrantSet)[];

export function validateTechnologyResearchCatalog(
  value: TechnologyResearchCatalog
): TechnologyResearchCatalog {
  if (!value || typeof value !== "object") {
    throw new Error("Technology research catalog is required");
  }
  if (
    typeof value.version !== "string" ||
    value.version.length === 0 ||
    !Array.isArray(value.definitions)
  ) {
    throw new Error("Technology research catalog header is invalid");
  }

  const definitions = value.definitions.map(validateDefinition);
  const byId = new Map<TechnologyId, TechnologyResearchDefinition>();
  const orders = new Set<number>();
  for (const definition of definitions) {
    if (byId.has(definition.id)) {
      throw new Error(`Technology catalog repeats ${definition.id}`);
    }
    if (orders.has(definition.deterministicOrder)) {
      throw new Error("Technology catalog repeats deterministic order");
    }
    byId.set(definition.id, definition);
    orders.add(definition.deterministicOrder);
  }
  for (const definition of definitions) {
    for (const prerequisiteId of definition.prerequisiteIds) {
      if (!byId.has(prerequisiteId)) {
        throw new Error(
          `${definition.id} references unknown prerequisite ${prerequisiteId}`
        );
      }
    }
  }
  assertAcyclic(definitions, byId);

  const initial = byId.get(value.initialSelectedTechnologyId);
  if (!initial || !isExecutableTechnology(initial)) {
    throw new Error("Technology catalog initial selection is not executable");
  }
  const orderedValues = definitions.map((definition) => definition.deterministicOrder);
  if (orderedValues.some((order, index) => index > 0 && order <= (orderedValues[index - 1] ?? -1))) {
    throw new Error("Technology catalog deterministic order is invalid");
  }

  return Object.freeze({
    version: value.version,
    initialSelectedTechnologyId: value.initialSelectedTechnologyId,
    definitions: Object.freeze(definitions)
  });
}

export function isExecutableTechnology(
  definition: TechnologyResearchDefinition
): boolean {
  return (
    definition.authorityTier === "CURRENT-EXECUTABLE" &&
    definition.runtimePublicationAllowed
  );
}

export function compareTechnologyDefinitions(
  first: TechnologyResearchDefinition,
  second: TechnologyResearchDefinition
): number {
  return (
    first.deterministicOrder - second.deterministicOrder ||
    compareAscii(first.id, second.id)
  );
}

function validateDefinition(
  value: TechnologyResearchDefinition
): TechnologyResearchDefinition {
  if (
    !value ||
    typeof value !== "object" ||
    typeof value.id !== "string" ||
    !value.id.startsWith("technology.") ||
    !Number.isSafeInteger(value.deterministicOrder) ||
    value.deterministicOrder < 0 ||
    typeof value.eraId !== "string" ||
    !value.eraId.startsWith("era.") ||
    value.eraId.includes("interstellar") ||
    !BRANCH_IDS.has(value.branchId) ||
    !Number.isSafeInteger(value.tier) ||
    value.tier <= 0 ||
    !AUTHORITY_TIERS.has(value.authorityTier) ||
    typeof value.runtimePublicationAllowed !== "boolean"
  ) {
    throw new Error("Technology definition is invalid");
  }
  if (
    value.runtimePublicationAllowed !==
    (value.authorityTier === "CURRENT-EXECUTABLE")
  ) {
    throw new Error(`${value.id} publication disagrees with authority tier`);
  }
  const prerequisiteIds = validateUniqueIds(
    value.prerequisiteIds,
    `${value.id}.prerequisiteIds`,
    "technology."
  ) as TechnologyId[];
  const materialCosts = value.materialCosts.map((stack) => {
    if (
      !stack ||
      typeof stack.itemId !== "string" ||
      !stack.itemId.startsWith("item.") ||
      !Number.isSafeInteger(stack.amount) ||
      stack.amount <= 0
    ) {
      throw new Error(`${value.id} has invalid material cost`);
    }
    return Object.freeze({ itemId: stack.itemId, amount: stack.amount });
  });
  if (
    new Set(materialCosts.map(({ itemId }) => itemId)).size !==
    materialCosts.length
  ) {
    throw new Error(`${value.id} repeats a material cost`);
  }
  if (isExecutableTechnology(value) && materialCosts.length === 0) {
    throw new Error(`${value.id} executable research requires material costs`);
  }
  if (
    isExecutableTechnology(value) &&
    (!Number.isSafeInteger(value.durationTicks) || (value.durationTicks ?? 0) <= 0)
  ) {
    throw new Error(`${value.id} executable research requires durationTicks`);
  }
  if (!isExecutableTechnology(value) && value.durationTicks !== null) {
    throw new Error(`${value.id} non-executable research must not publish durationTicks`);
  }
  const grants = Object.fromEntries(
    GRANT_KEYS.map((key) => [
      key,
      Object.freeze(validateUniqueIds(value.grants[key], `${value.id}.${key}`))
    ])
  ) as unknown as TechnologyGrantSet;
  return Object.freeze({
    ...value,
    prerequisiteIds: Object.freeze(prerequisiteIds),
    materialCosts: Object.freeze(materialCosts),
    grants: Object.freeze(grants)
  });
}

function validateUniqueIds(
  value: readonly string[],
  label: string,
  prefix?: string
): string[] {
  if (!Array.isArray(value)) throw new Error(`${label} must be an array`);
  const ids = value.map((id) => {
    if (
      typeof id !== "string" ||
      id.length === 0 ||
      (prefix !== undefined && !id.startsWith(prefix))
    ) {
      throw new Error(`${label} contains an invalid ID`);
    }
    return id;
  });
  if (new Set(ids).size !== ids.length) {
    throw new Error(`${label} contains duplicate IDs`);
  }
  return ids.sort(compareAscii);
}

function assertAcyclic(
  definitions: readonly TechnologyResearchDefinition[],
  byId: ReadonlyMap<TechnologyId, TechnologyResearchDefinition>
): void {
  const visiting = new Set<TechnologyId>();
  const visited = new Set<TechnologyId>();
  const visit = (technologyId: TechnologyId): void => {
    if (visiting.has(technologyId)) {
      throw new Error("Technology prerequisite graph contains a cycle");
    }
    if (visited.has(technologyId)) return;
    visiting.add(technologyId);
    for (const prerequisiteId of byId.get(technologyId)?.prerequisiteIds ?? []) {
      visit(prerequisiteId);
    }
    visiting.delete(technologyId);
    visited.add(technologyId);
  };
  for (const definition of definitions) visit(definition.id);
}

function compareAscii(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0;
}
