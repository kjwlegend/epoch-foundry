import type {
  LocalFlowDiagnostic,
  LocalFlowSlotIndex
} from "../../application/inspection/local-flow-diagnostic";
import {
  useLocale,
  useTranslation
} from "../../localization/localization-context";
import { failureReasonKey } from "./diagnostic-copy";
import { LocalFlowGlyph } from "./LocalFlowGlyph";
import {
  localFlowEntityName,
  localFlowPositionLabel
} from "./local-flow-labels";

interface InspectionLocatorBarProps {
  readonly diagnostic: LocalFlowDiagnostic;
  readonly slotIndex: LocalFlowSlotIndex;
  readonly onReturn: () => void;
  readonly onClose: () => void;
}

const SLOT_LABEL_KEYS = [
  "ui.local-flow.slot.current",
  "ui.local-flow.slot.receiver",
  "ui.local-flow.slot.next"
] as const;

export function InspectionLocatorBar({
  diagnostic,
  slotIndex,
  onReturn,
  onClose
}: InspectionLocatorBarProps) {
  const locale = useLocale();
  const t = useTranslation();
  const slot = diagnostic.slots[slotIndex];
  const failure =
    diagnostic.firstFailure?.slotIndex === slotIndex
      ? diagnostic.firstFailure
      : null;
  const entity = localFlowEntityName(slot.entity, locale, t);
  const position = localFlowPositionLabel(slot.position, t);
  const slotLetter = String.fromCharCode(65 + slotIndex);

  return (
    <aside
      class="inspection-locator"
      aria-label={t("ui.local-flow.locator.aria")}
      data-locator-slot-index={slotIndex}
      data-locator-position={
        slot.position
          ? `${slot.position.x},${slot.position.y}`
          : undefined
      }
      data-locator-failure={failure ? "true" : "false"}
    >
      <div class="inspection-locator-mark" aria-hidden="true">
        {slotLetter}
      </div>
      <LocalFlowGlyph
        kind={slot.entity.kind}
        runtimeKind={
          slot.entity.kind === "building"
            ? slot.entity.runtimeKind
            : null
        }
      />
      <div class="inspection-locator-copy">
        <p>
          {t("ui.local-flow.locator.eyebrow", {
            slot: slotLetter
          })}
        </p>
        <strong>{entity}</strong>
        <span>
          {t(SLOT_LABEL_KEYS[slotIndex])} · {position}
        </span>
        {failure && (
          <em>
            {t("ui.local-flow.locator.failure", {
              reason: t(failureReasonKey(failure.reason))
            })}
          </em>
        )}
      </div>
      <div class="inspection-locator-actions">
        <button
          type="button"
          class="inspection-locator-return"
          onClick={onReturn}
          autoFocus
        >
          <span aria-hidden="true">←</span>
          {t("ui.local-flow.locator.return")}
        </button>
        <button
          type="button"
          class="inspection-locator-close"
          onClick={onClose}
          aria-label={t("ui.local-flow.locator.close")}
        >
          ×
        </button>
      </div>
    </aside>
  );
}
