import {
  isCurrentEraId,
  type CurrentEraId
} from "@fluxloom/content";

/** Web projection of the Sim-owned stable era identity namespace. */
export type RuntimeEraId = `era.${string}`;

export const FIRESEED_ERA_ID: RuntimeEraId = "era.fireseed";

export type CurrentEraLocalizationKey = `ui.technology.${CurrentEraId}`;

export function parseRuntimeEraId(value: string | null): RuntimeEraId | null {
  return isCurrentEraId(value) ? value : null;
}

/** Localized-copy projection; membership remains owned by Content. */
export function currentEraLocalizationKey(
  value: string | null
): CurrentEraLocalizationKey | null {
  return isCurrentEraId(value)
    ? `ui.technology.${value}` as CurrentEraLocalizationKey
    : null;
}
