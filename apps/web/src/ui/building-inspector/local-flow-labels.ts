import { CONTENT_CATALOG } from "@fluxloom/content";
import type { GridPosition, ItemId } from "@fluxloom/sim";
import type {
  LocalFlowEntity
} from "../../application/inspection/local-flow-diagnostic";
import type { Locale } from "../../localization/messages";
import { translate } from "../../localization/messages";
import type {
  useTranslation
} from "../../localization/localization-context";

type Translator = ReturnType<typeof useTranslation>;

export function localFlowEntityName(
  entity: LocalFlowEntity,
  locale: Locale,
  t: Translator
): string {
  if (entity.kind === "building") {
    const definition = CONTENT_CATALOG.buildings.find(
      (candidate) => candidate.id === entity.buildingId
    );
    return definition
      ? translate(definition.nameKey, locale)
      : translate("ui.inspector.unknown", locale);
  }
  if (entity.kind === "hub") {
    return t("ui.local-flow.entity.hub");
  }
  if (entity.kind === "empty") {
    return t("ui.local-flow.entity.empty");
  }
  if (entity.kind === "terminal") {
    return t("ui.local-flow.entity.terminal");
  }
  return t("ui.local-flow.entity.unknown");
}

export function localFlowPositionLabel(
  position: GridPosition | null,
  t: Translator
): string {
  return position
    ? t("ui.local-flow.slot.position", {
        x: position.x,
        y: position.y
      })
    : t("ui.local-flow.slot.no-position");
}

export function localFlowItemName(
  itemId: ItemId,
  locale: Locale
): string {
  const item = CONTENT_CATALOG.items.find(
    (candidate) => candidate.id === itemId
  );
  return item
    ? translate(item.nameKey, locale)
    : translate("ui.inspector.unknown", locale);
}
