import type { EraDefinition, EraId } from "./era-content-slice";

export interface EraRegistry {
  readonly entries: readonly EraDefinition[];
  readonly orderedEraIds: readonly EraId[];
  readonly get: (eraId: EraId) => EraDefinition | null;
  readonly indexOf: (eraId: EraId) => number;
}

export function createEraRegistry(
  definitions: readonly EraDefinition[]
): EraRegistry {
  if (definitions.length === 0) {
    throw new Error("Era registry must contain at least one era");
  }
  const entries = Object.freeze(
    [...definitions].sort((left, right) => left.order - right.order)
  );
  const byId = new Map<EraId, EraDefinition>();
  const orders = new Set<number>();
  for (const definition of entries) {
    if (!/^era\.[a-z0-9][a-z0-9-]*$/.test(definition.id)) {
      throw new Error(`Era registry contains invalid ID ${definition.id}`);
    }
    if (!Number.isSafeInteger(definition.order) || definition.order < 0) {
      throw new Error(`Era registry contains invalid order for ${definition.id}`);
    }
    for (const linkedEraId of [
      definition.previousEraId,
      definition.nextEraId
    ]) {
      if (
        linkedEraId !== null &&
        !/^era\.[a-z0-9][a-z0-9-]*$/.test(linkedEraId)
      ) {
        throw new Error(`Era registry contains invalid link ${linkedEraId}`);
      }
      if (linkedEraId === definition.id) {
        throw new Error(`Era registry contains self link ${definition.id}`);
      }
    }
    if (byId.has(definition.id)) {
      throw new Error(`Era registry duplicates ${definition.id}`);
    }
    if (orders.has(definition.order)) {
      throw new Error(`Era registry duplicates order ${definition.order}`);
    }
    byId.set(definition.id, definition);
    orders.add(definition.order);
  }

  for (let index = 1; index < entries.length; index += 1) {
    const previous = entries[index - 1];
    const current = entries[index];
    if (!previous || !current) continue;
    if (current.order !== previous.order + 1) {
      throw new Error("Era registry order is not contiguous");
    }
    if (
      previous.nextEraId !== current.id ||
      current.previousEraId !== previous.id
    ) {
      throw new Error(
        `Era registry link is inconsistent between ${previous.id} and ${current.id}`
      );
    }
  }

  const orderedEraIds = Object.freeze(entries.map(({ id }) => id));
  return Object.freeze({
    entries,
    orderedEraIds,
    get: (eraId: EraId) => byId.get(eraId) ?? null,
    indexOf: (eraId: EraId) => orderedEraIds.indexOf(eraId)
  });
}

/**
 * The one ordered era authority for current Content consumers. Individual era
 * packages project these definitions; they do not maintain their own order.
 */
const CURRENT_ERA_DEFINITION_DATA = Object.freeze([
  Object.freeze({
    id: "era.fireseed",
    order: 0,
    previousEraId: null,
    nextEraId: "era.frontier"
  }),
  Object.freeze({
    id: "era.frontier",
    order: 1,
    previousEraId: "era.fireseed",
    nextEraId: "era.steam"
  }),
  Object.freeze({
    id: "era.steam",
    order: 2,
    previousEraId: "era.frontier",
    nextEraId: "era.electric"
  }),
  Object.freeze({
    id: "era.electric",
    order: 3,
    previousEraId: "era.steam",
    nextEraId: "era.automation"
  }),
  Object.freeze({
    id: "era.automation",
    order: 4,
    previousEraId: "era.electric",
    nextEraId: "era.planetary"
  }),
  Object.freeze({
    id: "era.planetary",
    order: 5,
    previousEraId: "era.automation",
    nextEraId: "era.starseed"
  }),
  Object.freeze({
    id: "era.starseed",
    order: 6,
    previousEraId: "era.planetary",
    nextEraId: null
  })
] as const satisfies readonly EraDefinition[]);

export type CurrentEraId =
  (typeof CURRENT_ERA_DEFINITION_DATA)[number]["id"];

export const CURRENT_ERA_REGISTRY = createEraRegistry(
  CURRENT_ERA_DEFINITION_DATA
);

/** Same frozen definitions owned by CURRENT_ERA_REGISTRY. */
export const CURRENT_ERA_DEFINITIONS =
  CURRENT_ERA_REGISTRY.entries as readonly (
    typeof CURRENT_ERA_DEFINITION_DATA
  )[number][];

/** Same frozen array owned by CURRENT_ERA_REGISTRY, narrowed to current IDs. */
export const CURRENT_ERA_IDS =
  CURRENT_ERA_REGISTRY.orderedEraIds as readonly CurrentEraId[];

const CURRENT_ERA_ID_SET: ReadonlySet<string> = new Set(CURRENT_ERA_IDS);

export function isCurrentEraId(value: unknown): value is CurrentEraId {
  return typeof value === "string" && CURRENT_ERA_ID_SET.has(value);
}

export function currentEraDefinition(
  eraId: string
): EraDefinition | null {
  return isCurrentEraId(eraId) ? CURRENT_ERA_REGISTRY.get(eraId) : null;
}
