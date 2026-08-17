import type {
  BuildingDiagnostic,
  BuildingSnapshot,
  Direction,
  SimulationSummarySnapshot
} from "@fluxloom/sim";
import { Fragment } from "preact";
import { useTranslation } from "../../localization/localization-context";
import type {
  UiMessageKey
} from "../../localization/ui-messages-zh-cn";
import { MaterialGlyph } from "../materials/MaterialGlyph";
import { MaterialSymbol } from "../material-symbols/MaterialSymbol";
import {
  failureActionKey,
  failureReasonKey
} from "./diagnostic-copy";
import { formatRate } from "./extractor-summary-labels";

export function DiagnosticSummary({
  diagnostic,
  building,
  suppressRecovery = false
}: {
  readonly diagnostic: BuildingDiagnostic;
  readonly building: BuildingSnapshot;
  readonly suppressRecovery?: boolean;
}) {
  const t = useTranslation();
  const recovery = diagnosticRecoveryKeys(diagnostic);
  return (
    <dl class="diagnostic-grid">
      <dt data-diagnostic-section="state">
        {t("ui.inspector.current-state")}
      </dt>
      <dd
        data-diagnostic-section="state"
        data-testid="building-state"
      >
        <StatusGlyph diagnostic={diagnostic} />
        {stateLabel(diagnostic.state, t)}
      </dd>
      <dt data-diagnostic-section="duration">
        {t("ui.inspector.state-duration")}
      </dt>
      <dd data-diagnostic-section="duration">
        {t("ui.inspector.seconds", {
          value: (diagnostic.stateDurationTicks / 20).toFixed(1)
        })}
      </dd>
      {recovery && !suppressRecovery && (
        <>
          <dt data-diagnostic-section="reason">
            {t("ui.inspector.reason")}
          </dt>
          <dd
            data-diagnostic-section="reason"
            data-testid="building-state-reason"
          >
            {t(recovery.reasonKey)}
          </dd>
          <dt data-diagnostic-section="recovery">
            {t("ui.inspector.action")}
          </dt>
          <dd
            class="diagnostic-recovery-action"
            data-diagnostic-section="recovery"
            data-testid="building-recovery-action"
          >
            {t(recovery.actionKey)}
          </dd>
        </>
      )}
      {diagnostic.theoreticalRatePerMinute !== null && (
        <>
          <dt data-diagnostic-section="theoretical-rate">
            {t("ui.inspector.theoretical-rate")}
          </dt>
          <dd data-diagnostic-section="theoretical-rate">
            {t("ui.inspector.rate-value", {
              value: formatRate(
                diagnostic.theoreticalRatePerMinute
              )
            })}
          </dd>
          <dt data-diagnostic-section="current-rate">
            {t("ui.inspector.current-rate")}
          </dt>
          <dd data-diagnostic-section="current-rate">
            {t("ui.inspector.rate-value", {
              value: formatRate(
                diagnostic.currentRatePerMinute
              )
            })}
          </dd>
        </>
      )}
      {diagnostic.state === "processing" && (
        <>
          <dt data-diagnostic-section="process">
            {t("ui.inspector.remaining")}
          </dt>
          <dd data-diagnostic-section="process">
            {t("ui.inspector.seconds", {
              value: (diagnostic.remainingTicks / 20).toFixed(1)
            })}
          </dd>
        </>
      )}
      <dt data-diagnostic-section="direction">
        {t("ui.inspector.direction")}
      </dt>
      <dd data-diagnostic-section="direction">
        {directionLabel(building.direction, t)}
      </dd>
    </dl>
  );
}

export function diagnosticRecoveryKeys(
  diagnostic: BuildingDiagnostic
): {
  readonly reasonKey: UiMessageKey;
  readonly actionKey: UiMessageKey;
} | null {
  if (diagnostic.reason) {
    return {
      reasonKey: failureReasonKey(diagnostic.reason),
      actionKey: failureActionKey(diagnostic.reason)
    };
  }
  if (diagnostic.state === "blocked-output") {
    return {
      reasonKey: failureReasonKey("blocked-output"),
      actionKey: failureActionKey("blocked-output")
    };
  }
  if (diagnostic.state === "disconnected-output") {
    return {
      reasonKey: failureReasonKey("disconnected-output"),
      actionKey: failureActionKey("disconnected-output")
    };
  }
  if (diagnostic.state === "invalid-input") {
    return {
      reasonKey: "ui.inspector.invalid-reason",
      actionKey: "ui.inspector.invalid-action"
    };
  }
  return null;
}

export function HubSummary({
  snapshot
}: {
  readonly snapshot: SimulationSummarySnapshot;
}) {
  const t = useTranslation();
  return (
    <dl class="diagnostic-grid">
      {MATERIALS.map(({ id, labelKey }) => (
        <Fragment key={id}>
          <dt class="material-name">
            <MaterialGlyph itemId={id} />
            {t(labelKey)}
          </dt>
          <dd>
            {t("ui.inspector.rate-value", {
              value: formatRate(
                snapshot.deliveryRatePerMinuteByItem[id] ?? 0
              )
            })}
          </dd>
        </Fragment>
      ))}
      <dt>{t("ui.inspector.window")}</dt>
      <dd>{t("ui.inspector.window-value")}</dd>
      <dt>{t("ui.inspector.action")}</dt>
      <dd>{t("ui.inspector.hub-action")}</dd>
    </dl>
  );
}

const MATERIALS = [
  { id: "item.wood", labelKey: "ui.material.wood" },
  { id: "item.iron-ore", labelKey: "ui.material.iron" },
  { id: "item.copper-ore", labelKey: "ui.material.copper" },
  { id: "item.coal", labelKey: "ui.material.coal" },
  { id: "item.gold-ore", labelKey: "ui.material.gold" }
] as const;

export function directionLabel(
  direction: Direction,
  t: ReturnType<typeof useTranslation>
): string {
  return [
    t("ui.direction.north"),
    t("ui.direction.east"),
    t("ui.direction.south"),
    t("ui.direction.west")
  ][direction] ?? t("ui.direction.unknown");
}

function StatusGlyph({
  diagnostic
}: {
  readonly diagnostic: BuildingDiagnostic;
}) {
  return <MaterialSymbol
    assetId={diagnosticStatusAssetId(diagnostic)}
    className="status-generated-symbol"
    fallback={
      <i
        class={`status-glyph state-${diagnostic.state}`}
        aria-hidden="true"
      />
    }
  />;
}

export function diagnosticStatusAssetId(
  diagnostic: Pick<BuildingDiagnostic, "state" | "reason">
): string | null {
  if (diagnostic.reason === "wrong-input-side") {
    return "asset.port.reversed";
  }
  if (diagnostic.reason === "unsupported-item") {
    return "asset.status.wrong-input";
  }
  if (diagnostic.state === "waiting-input") {
    return "asset.status.starved";
  }
  if (diagnostic.state === "blocked-output") {
    return "asset.status.blocked";
  }
  if (diagnostic.state === "disconnected-output") {
    return "asset.port.reversed";
  }
  if (diagnostic.state === "invalid-input") {
    return "asset.status.wrong-input";
  }
  if (diagnostic.state === "ready-to-output") {
    return "asset.status.completed";
  }
  return null;
}

export function stateLabel(
  state: BuildingDiagnostic["state"],
  t: ReturnType<typeof useTranslation>
): string {
  const labels: Record<
    BuildingDiagnostic["state"],
    Parameters<typeof t>[0]
  > = {
    ready: "ui.state.ready",
    collecting: "ui.state.collecting",
    regrowing: "ui.state.regrowing",
    "deep-extracting": "ui.state.deep-extracting",
    moving: "ui.state.moving",
    "waiting-input": "ui.state.waiting-input",
    processing: "ui.state.processing",
    "ready-to-output": "ui.state.ready-to-output",
    "disconnected-output": "ui.state.disconnected-output",
    "blocked-output": "ui.state.blocked-output",
    "invalid-input": "ui.state.invalid-input"
  };
  return t(labels[state]);
}
