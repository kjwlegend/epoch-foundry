import { CONTENT_CATALOG } from "@fluxloom/content";
import type { ResourceNodeSnapshot } from "@fluxloom/sim";
import { useMemo } from "preact/hooks";
import {
  useLocale,
  useTranslation
} from "../../localization/localization-context";
import { translate } from "../../localization/messages";
import {
  projectResourceNodeInspector
} from "../../application/inspection/resource-node-inspector-model";
import { MaterialResourceIcon } from "../v5/MaterialResourceIcon";

interface ResourceNodeInspectorProps {
  readonly resourceNode: ResourceNodeSnapshot | null;
  readonly onClose: () => void;
}

export function ResourceNodeInspector({
  resourceNode,
  onClose
}: ResourceNodeInspectorProps) {
  const locale = useLocale();
  const t = useTranslation();
  const model = useMemo(
    () => resourceNode
      ? projectResourceNodeInspector(resourceNode, CONTENT_CATALOG)
      : null,
    [
      resourceNode?.position.x,
      resourceNode?.position.y,
      resourceNode?.resourceNodeId,
      resourceNode?.extractionUnlocked
    ]
  );
  if (!model) return null;
  const technologyLabel = model.unlockTechnology
    ? model.unlockTechnology.labels[locale] ??
      model.unlockTechnology.labels["zh-CN"]
    : t("ui.resource-inspector.locked");

  return (
    <aside
      class="building-inspector resource-node-inspector"
      aria-label={t("ui.resource-inspector.aria")}
      data-resource-node-id={model.resourceNode.resourceNodeId}
      data-inspector-position={`${model.resourceNode.position.x},${model.resourceNode.position.y}`}
    >
      <button
        type="button"
        class="inspector-close"
        onClick={onClose}
        aria-label={t("ui.resource-inspector.close")}
      >
        ×
      </button>
      <header class="resource-node-inspector__identity">
        <p class="eyebrow">{t("ui.resource-inspector.eyebrow")}</p>
        <div class="resource-node-inspector__title-row">
          <MaterialResourceIcon
            tone={model.outputItem.tone}
            iconAssetId={model.outputItem.iconAssetId}
            label={translate(model.outputItem.nameKey, locale)}
            displaySize={48}
          />
          <div>
            <h2>{translate(model.nameKey, locale)}</h2>
            <p>{translate(model.outputItem.nameKey, locale)}</p>
          </div>
        </div>
        <p
          class={`inspector-decision ${model.extractionUnlocked ? "is-ready" : "is-locked"}`}
          data-testid="resource-node-decision"
        >
          {t(model.extractionUnlocked
            ? "ui.resource-inspector.decision.extractable"
            : "ui.resource-inspector.decision.locked")}
        </p>
        <p class="inspector-copy">{translate(model.descriptionKey, locale)}</p>
      </header>
      <dl class="inspector-fact-list resource-node-inspector__facts">
        <dt>{t("ui.resource-inspector.output")}</dt>
        <dd>{translate(model.outputItem.nameKey, locale)}</dd>
        <dt>{t("ui.resource-inspector.status")}</dt>
        <dd class={model.extractionUnlocked ? "is-ready" : "is-locked"}>
          {t(model.extractionUnlocked
            ? "ui.resource-inspector.extractable"
            : "ui.resource-inspector.locked")}
        </dd>
        <dt>{t("ui.resource-inspector.extractor")}</dt>
        <dd>
          {model.extractionProfiles.map((profile, index) => (
            <span
              class="resource-node-inspector__profile"
              key={`${profile.buildingNameKey}-${index}`}
            >
              <strong>{translate(profile.buildingNameKey, locale)}</strong>
              <small>{t("ui.resource-inspector.rate", {
                seconds: (profile.intervalTicks / 20).toFixed(1),
                amount: profile.outputAmount
              })}</small>
            </span>
          ))}
        </dd>
        <dt>{t("ui.resource-inspector.technology")}</dt>
        <dd>{technologyLabel}</dd>
        <dt>{t("ui.resource-inspector.behavior")}</dt>
        <dd>{t(
          model.behavior === "source.continuous"
            ? "ui.resource-inspector.behavior.continuous"
            : model.behavior === "source.renewing-batch"
              ? "ui.resource-inspector.behavior.renewing"
              : "ui.resource-inspector.behavior.deep"
        )}</dd>
      </dl>
    </aside>
  );
}
