import type {
  BuildingDefinitionId
} from "@fluxloom/sim";
import type { ToolSelection } from "./build-tool-model";
import {
  DEFAULT_CORE_KEYBINDINGS,
  keyCodeLabel,
  type CoreKeyBindings
} from "../input/core-keybindings";

export interface BuildCatalogShortcutDefinition {
  readonly key: string;
  readonly buildingId: BuildingDefinitionId;
}

const BUILDING_SHORTCUT_ACTIONS = Object.freeze([
  {
    action: "build.1" as const,
    buildingId: "building.belt" as BuildingDefinitionId
  },
  {
    action: "build.2" as const,
    buildingId: "building.extractor" as BuildingDefinitionId
  },
  {
    action: "build.3" as const,
    buildingId: "building.extractor.forestry" as BuildingDefinitionId
  }
]);

/**
 * Player-visible building shortcuts are an application policy. They stay
 * independent from catalog order so content reordering cannot change muscle
 * memory.
 */
export const BUILD_CATALOG_SHORTCUTS = buildCatalogShortcuts();

export function buildCatalogShortcuts(
  bindings: CoreKeyBindings = DEFAULT_CORE_KEYBINDINGS
): readonly BuildCatalogShortcutDefinition[] {
  return Object.freeze(
    BUILDING_SHORTCUT_ACTIONS.map(({ action, buildingId }) => ({
      key: keyCodeLabel(bindings[action]),
      buildingId
    }))
  );
}

export function buildingShortcutByIndex(
  index: number
): ToolSelection | null {
  if (index >= 0 && index < BUILDING_SHORTCUT_ACTIONS.length) {
    return {
      type: "building",
      buildingId: BUILDING_SHORTCUT_ACTIONS[index]!.buildingId
    };
  }
  return null;
}

export function buildingHotkey(
  buildingId: BuildingDefinitionId,
  bindings: CoreKeyBindings = DEFAULT_CORE_KEYBINDINGS
): string | null {
  return (
    buildCatalogShortcuts(bindings).find(
      (shortcut) => shortcut.buildingId === buildingId
    )?.key ?? null
  );
}
