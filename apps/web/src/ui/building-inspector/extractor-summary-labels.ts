import { CONTENT_CATALOG } from "@fluxloom/content";
import type {
  Direction,
  GridPosition,
  ItemId,
  ResourceSourceBehaviorId
} from "@fluxloom/sim";
import {
  translate,
  type Locale
} from "../../localization/messages";

export function itemName(
  itemId: ItemId,
  locale: Locale
): string {
  const item = CONTENT_CATALOG.items.find(
    (candidate) => candidate.id === itemId
  );
  return item
    ? translate(item.nameKey, locale)
    : itemId;
}

export function behaviorKey(
  behavior: ResourceSourceBehaviorId
): ExtractorBehaviorKey {
  return EXTRACTOR_BEHAVIOR_KEYS[behavior];
}

type ExtractorBehaviorKey =
  | "ui.extractor.behavior.continuous"
  | "ui.extractor.behavior.renewing-batch"
  | "ui.extractor.behavior.fixed-batch"
  | "ui.extractor.behavior.deep";

const EXTRACTOR_BEHAVIOR_KEYS: Readonly<
  Record<ResourceSourceBehaviorId, ExtractorBehaviorKey>
> = {
  "source.continuous": "ui.extractor.behavior.continuous",
  "source.renewing-batch":
    "ui.extractor.behavior.renewing-batch",
  "source.fixed-batch":
    "ui.extractor.behavior.fixed-batch",
  "source.deep": "ui.extractor.behavior.deep"
};

export function directionName(
  direction: Direction,
  locale: Locale
): string {
  return translate(
    [
      "ui.direction.north",
      "ui.direction.east",
      "ui.direction.south",
      "ui.direction.west"
    ][direction] ?? "ui.direction.unknown",
    locale
  );
}

export function formatRate(value: number): string {
  return value.toFixed(1).replace(/\.0$/, "");
}

export function positionKey(position: GridPosition): string {
  return `${position.x},${position.y}`;
}

export function sameCell(
  first: GridPosition,
  second: GridPosition
): boolean {
  return first.x === second.x && first.y === second.y;
}
