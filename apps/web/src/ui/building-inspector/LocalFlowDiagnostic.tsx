import type { GridPosition } from "@fluxloom/sim";
import { Fragment } from "preact";
import type {
  LocalFlowDiagnostic as LocalFlowDiagnosticModel,
  LocalFlowSlotIndex
} from "../../application/inspection/local-flow-diagnostic";
import {
  useLocale,
  useTranslation
} from "../../localization/localization-context";
import { MaterialGlyph } from "../materials/MaterialGlyph";
import { directionLabel } from "./DiagnosticSummary";
import {
  connectionStatusKey,
  failureActionKey,
  failureReasonKey,
  localFlowResultState,
  operatingStateKey
} from "./diagnostic-copy";
import { LocalFlowGlyph } from "./LocalFlowGlyph";
import {
  localFlowEntityName,
  localFlowItemName,
  localFlowPositionLabel
} from "./local-flow-labels";

interface LocalFlowDiagnosticProps {
  readonly diagnostic: LocalFlowDiagnosticModel;
  readonly onFocusCell: (position: GridPosition | null) => void;
  readonly onLocateCell: (
    slotIndex: LocalFlowSlotIndex,
    position: GridPosition
  ) => void;
}

const SLOT_LABEL_KEYS = [
  "ui.local-flow.slot.current",
  "ui.local-flow.slot.receiver",
  "ui.local-flow.slot.next"
] as const;

export function LocalFlowDiagnostic({
  diagnostic,
  onFocusCell,
  onLocateCell
}: LocalFlowDiagnosticProps) {
  const locale = useLocale();
  const t = useTranslation();
  const names = diagnostic.slots.map((slot) =>
    localFlowEntityName(slot.entity, locale, t)
  ) as [string, string, string];
  const failure = diagnostic.firstFailure;
  const resultState = localFlowResultState(diagnostic);
  const result =
    resultState === "failure" && failure
      ? t("ui.local-flow.result.failure", {
          reason: t(failureReasonKey(failure.reason)),
          action: t(failureActionKey(failure.reason))
        })
      : t(
          resultState === "unknown"
            ? "ui.local-flow.result.unknown"
            : "ui.local-flow.result.clear"
        );
  const summary = t("ui.local-flow.summary", {
    source: names[0],
    receiver: names[1],
    next: names[2],
    result
  });

  return (
    <section
      class="local-flow-diagnostic"
      aria-label={t("ui.local-flow.aria")}
      data-first-failure-index={
        failure ? failure.slotIndex : "none"
      }
    >
      <div class="local-flow-heading">
        <p>{t("ui.local-flow.eyebrow")}</p>
        <h3>{t("ui.local-flow.title")}</h3>
      </div>
      <p class="local-flow-sr-only">{summary}</p>
      <div class="local-flow-chain">
        {diagnostic.slots.map((slot, index) => {
          const slotIndex = index as LocalFlowSlotIndex;
          const isFailure = failure?.slotIndex === index;
          const incomingConnection =
            index > 0
              ? diagnostic.connections[index - 1]
              : null;
          const evidenceIsUnknown =
            incomingConnection?.status === "unknown";
          const evidenceId = evidenceIsUnknown
            ? `local-flow-unknown-evidence-${index}`
            : undefined;
          const label = t(SLOT_LABEL_KEYS[index] ?? SLOT_LABEL_KEYS[2]);
          const position = localFlowPositionLabel(slot.position, t);
          const itemId =
            slot.entity.kind === "building"
              ? slot.entity.itemId
              : null;
          return (
            <Fragment key={`flow-${index}`}>
              <button
                type="button"
                class={`local-flow-slot${
                  isFailure ? " is-first-failure" : ""
                }`}
                data-flow-slot-index={index}
                data-can-locate={slot.position ? "true" : "false"}
                data-incoming-evidence={
                  incomingConnection?.status ?? "source"
                }
                data-entity-kind={slot.entity.kind}
                data-operating-state={
                  slot.entity.kind === "building"
                    ? slot.entity.operatingState
                    : undefined
                }
                data-first-failure={
                  isFailure ? "true" : undefined
                }
                data-failure-reason={
                  isFailure ? failure?.reason : undefined
                }
                aria-current={isFailure ? "true" : undefined}
                aria-describedby={evidenceId}
                aria-label={t(
                  slot.position
                    ? "ui.local-flow.slot.locate-aria"
                    : "ui.local-flow.slot.aria",
                  {
                    label,
                    entity: names[index] ?? names[2],
                    position
                  }
                )}
                onFocus={() => onFocusCell(slot.position)}
                onBlur={() => onFocusCell(null)}
                onClick={() => {
                  if (slot.position) {
                    onLocateCell(slotIndex, slot.position);
                  }
                }}
              >
                <span class="local-flow-slot-label">
                  <b>{String.fromCharCode(65 + index)}</b>
                  {label}
                </span>
                <LocalFlowGlyph
                  kind={slot.entity.kind}
                  runtimeKind={
                    slot.entity.kind === "building"
                      ? slot.entity.runtimeKind
                      : null
                  }
                />
                <strong class="local-flow-entity">
                  {names[index]}
                </strong>
                {slot.entity.kind === "building" && (
                  <span class="local-flow-state">
                    {t(
                      operatingStateKey(
                        slot.entity.operatingState
                      )
                    )}
                  </span>
                )}
                {slot.entity.kind === "building" && (
                  <span class="local-flow-direction">
                    {t("ui.local-flow.output-direction", {
                      direction: directionLabel(
                        slot.entity.direction,
                        t
                      )
                    })}
                  </span>
                )}
                {itemId && (
                  <span class="local-flow-item">
                    <MaterialGlyph itemId={itemId} />
                    {t("ui.local-flow.item", {
                      item: localFlowItemName(itemId, locale)
                    })}
                  </span>
                )}
                <span class="local-flow-position">{position}</span>
                {evidenceIsUnknown && (
                  <span
                    id={evidenceId}
                    class="local-flow-unknown-evidence"
                    data-flow-evidence="unknown"
                  >
                    <b aria-hidden="true">?</b>
                    <span>{t("ui.local-flow.unknown.badge")}</span>
                    <small>
                      {t("ui.local-flow.unknown.detail")}
                    </small>
                  </span>
                )}
                {slot.position && (
                  <span class="local-flow-locate-action">
                    {t("ui.local-flow.locate")}
                    <span aria-hidden="true">⌖</span>
                  </span>
                )}
                {isFailure && failure && (
                  <span class="local-flow-failure-copy">
                    <b>{t("ui.local-flow.failure")}</b>
                    <span>
                      {t("ui.local-flow.failure.reason", {
                        value: t(
                          failureReasonKey(failure.reason)
                        )
                      })}
                    </span>
                    <span>
                      {t("ui.local-flow.failure.action", {
                        value: t(
                          failureActionKey(failure.reason)
                        )
                      })}
                    </span>
                    {failure.relatedPosition && (
                      <span>
                        {t("ui.local-flow.failure.related", {
                          position: localFlowPositionLabel(
                            failure.relatedPosition,
                            t
                          )
                        })}
                      </span>
                    )}
                  </span>
                )}
              </button>
              {index < diagnostic.connections.length && (
                <FlowConnection
                  connection={diagnostic.connections[index]!}
                  from={t(
                    SLOT_LABEL_KEYS[index] ?? SLOT_LABEL_KEYS[2]
                  )}
                  to={t(
                    SLOT_LABEL_KEYS[index + 1] ??
                      SLOT_LABEL_KEYS[2]
                  )}
                />
              )}
            </Fragment>
          );
        })}
      </div>
    </section>
  );
}

function FlowConnection({
  connection,
  from,
  to
}: {
  readonly connection: LocalFlowDiagnosticModel["connections"][number];
  readonly from: string;
  readonly to: string;
}) {
  const t = useTranslation();
  const status = t(connectionStatusKey(connection.status));
  return (
    <div
      class={`local-flow-connection is-${connection.status}`}
      data-connection-status={connection.status}
      role="img"
      aria-label={t("ui.local-flow.connection.aria", {
        from,
        to,
        status
      })}
    >
      <i aria-hidden="true" />
      <span>{status}</span>
    </div>
  );
}
