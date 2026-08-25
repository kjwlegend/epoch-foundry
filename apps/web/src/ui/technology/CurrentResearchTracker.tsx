import { useState } from "preact/hooks";
import type {
  CurrentResearchTrackerModel,
  CurrentResearchPauseReason,
  CurrentResearchState
} from "../../application/technology/current-research-tracker-model";
import { useTranslation } from "../../localization/localization-context";
import {
  MaterialResourceIcon,
  materialResourceToneForIcon
} from "../v5/MaterialResourceIcon";
import { formatResourceQuantity } from "../format-resource-quantity";

interface CurrentResearchTrackerProps {
  readonly model: CurrentResearchTrackerModel;
  readonly initiallyCollapsed?: boolean;
  readonly onOpenTechnology: (technologyId: string | null) => void;
}

export function CurrentResearchTracker({
  model,
  initiallyCollapsed = false,
  onOpenTechnology
}: CurrentResearchTrackerProps) {
  const t = useTranslation();
  const [collapsed, setCollapsed] = useState(initiallyCollapsed);
  const technologyId = model.status === "available"
    ? model.technologyId
    : null;

  return (
    <aside
      class={`current-research-tracker${collapsed ? " is-collapsed" : ""}`}
      aria-label={t("ui.research-tracker.aria")}
      data-current-research-status={model.status}
      data-current-research-collapsed={String(collapsed)}
    >
      <header class="current-research-tracker__header">
        <button
          type="button"
          class="current-research-tracker__open"
          onClick={() => onOpenTechnology(technologyId)}
          aria-label={t("ui.research-tracker.open")}
        >
          <span class="current-research-tracker__glyph" aria-hidden="true">
            {model.status === "available"
              ? branchGlyph(model.branchId)
              : "◇"}
          </span>
          <span>
            <small>{t("ui.research-tracker.title")}</small>
            <strong>
              {model.status === "available"
                ? model.technologyName
                : t("ui.research-tracker.unavailable")}
            </strong>
            {collapsed && model.status === "available" ? (
              <span class="current-research-tracker__collapsed-facts">
                <span class={`current-research-tracker__collapsed-state is-${model.researchState}`}>
                  {t(stateKey(model.researchState))}
                </span>
                <span class="current-research-tracker__collapsed-time">
                  {t("ui.research-tracker.remaining")}
                  <b>{model.remainingLabel}</b>
                </span>
                <span
                  class="current-research-tracker__collapsed-costs"
                  aria-label={t("ui.research-tracker.costs")}
                >
                  {model.costs.map((cost) => (
                    <span
                      class={cost.missing > 0 ? "has-shortage" : ""}
                      key={cost.itemId}
                      aria-label={t("ui.research-tracker.cost-fact", {
                        name: cost.name,
                        satisfied: formatResourceQuantity(cost.satisfied),
                        required: formatResourceQuantity(cost.required),
                        reserved: formatResourceQuantity(cost.reserved),
                        missing: formatResourceQuantity(cost.missing)
                      })}
                    >
                      {cost.name} <b>{formatResourceQuantity(cost.satisfied)}/{formatResourceQuantity(cost.required)}</b>
                    </span>
                  ))}
                </span>
              </span>
            ) : null}
          </span>
        </button>
        <button
          type="button"
          class="current-research-tracker__collapse"
          aria-label={t(collapsed
            ? "ui.research-tracker.expand"
            : "ui.research-tracker.collapse")}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed((value) => !value)}
        >
          {collapsed ? "+" : "−"}
        </button>
      </header>

      {!collapsed && model.status === "unavailable" && (
        <p class="current-research-tracker__unavailable" role="status">
          — · {t(`ui.research-tracker.reason.${model.reason}`)}
        </p>
      )}

      {!collapsed && model.status === "available" && (
        <div class="current-research-tracker__body">
          <div class="current-research-tracker__status-row">
            <span class={`current-research-tracker__state is-${model.researchState}`}>
              {t(stateKey(model.researchState))}
            </span>
            <span>
              {t("ui.research-tracker.remaining")}
              <strong>{model.remainingLabel}</strong>
            </span>
          </div>
          <div
            class="current-research-tracker__progress"
            role="progressbar"
            aria-label={t("ui.research-tracker.progress")}
            aria-valuemin={0}
            aria-valuemax={1_000}
            aria-valuenow={model.progressPermille}
          >
            <span style={{ width: `${model.progressPermille / 10}%` }} />
          </div>
          <div class="current-research-tracker__costs" aria-label={t("ui.research-tracker.costs")}>
            {model.costs.map((cost) => (
              <span
                class={cost.missing > 0 ? "has-shortage" : ""}
                key={cost.itemId}
                aria-label={t("ui.research-tracker.cost-fact", {
                  name: cost.name,
                  satisfied: formatResourceQuantity(cost.satisfied),
                  required: formatResourceQuantity(cost.required),
                  reserved: formatResourceQuantity(cost.reserved),
                  missing: formatResourceQuantity(cost.missing)
                })}
              >
                <MaterialResourceIcon
                  tone={materialResourceToneForIcon(cost.iconAssetId)}
                  iconAssetId={cost.iconAssetId}
                  label={cost.name}
                  displaySize={22}
                />
                <small>{cost.name}</small>
                <b>{formatResourceQuantity(cost.satisfied)}/{formatResourceQuantity(cost.required)}</b>
              </span>
            ))}
          </div>
          {model.pauseReason && (
            <p class="current-research-tracker__pause" role="status">
              {t("ui.research-tracker.pause")}: {t(pauseReasonKey(model.pauseReason))}
            </p>
          )}
        </div>
      )}
    </aside>
  );
}

export function CurrentResearchTrackerList({
  models,
  onOpenTechnology
}: {
  readonly models: readonly CurrentResearchTrackerModel[];
  readonly onOpenTechnology: (technologyId: string | null) => void;
}) {
  return (
    <div class="current-research-tracker-stack">
      {models.map((model, index) => (
        <CurrentResearchTracker
          key={model.status === "available"
            ? model.technologyId
            : `${model.reason}-${index}`}
          model={model}
          initiallyCollapsed={index > 0}
          onOpenTechnology={onOpenTechnology}
        />
      ))}
    </div>
  );
}

function branchGlyph(branchId: string): string {
  if (branchId === "gathering") return "⌁";
  if (branchId === "construction") return "⌂";
  if (branchId === "materials") return "◆";
  if (branchId === "logistics") return "⇄";
  if (branchId === "research") return "◎";
  return "◇";
}

function stateKey(state: CurrentResearchState): string {
  return `ui.research-tracker.state.${state}`;
}

function pauseReasonKey(reason: CurrentResearchPauseReason): string {
  return `ui.research-tracker.pause.${reason}`;
}
