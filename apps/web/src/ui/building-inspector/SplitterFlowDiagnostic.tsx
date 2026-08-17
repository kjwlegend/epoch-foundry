import { CONTENT_CATALOG } from "@fluxloom/content";
import { translate } from "../../localization/messages";
import {
  useLocale,
  useTranslation
} from "../../localization/localization-context";
import type {
  SplitterFlowDiagnostic as SplitterFlowDiagnosticModel
} from "../../application/inspection/splitter-flow-model";
import { MaterialGlyph } from "../materials/MaterialGlyph";

export function SplitterFlowDiagnostic({
  diagnostic
}: {
  readonly diagnostic: SplitterFlowDiagnosticModel;
}) {
  const t = useTranslation();
  const locale = useLocale();
  return (
    <section
      class="splitter-flow-diagnostic"
      aria-label={t("ui.inspector.splitter-flow.title")}
      data-splitter-variant={diagnostic.variant}
      data-splitter-phase={
        diagnostic.variant === "four-phase"
          ? diagnostic.distributionPhaseIndex
          : "three-phase"
      }
    >
      <h3>{t("ui.inspector.splitter-flow.title")}</h3>
      <dl class="inspector-fact-list">
        <dt>{t("ui.inspector.splitter-flow.fairness")}</dt>
        <dd>
          {diagnostic.variant === "four-phase"
            ? t("ui.inspector.splitter-flow.four-phase", {
                phase: diagnostic.distributionPhaseIndex + 1,
                input: diagnostic.nextPreferredInputPortId,
                output: diagnostic.nextOutputPortId
              })
            : t("ui.inspector.splitter-flow.three-phase", {
                output: diagnostic.nextOutputPortId
              })}
        </dd>
        <dt>{t("ui.inspector.splitter-flow.rate")}</dt>
        <dd>{diagnostic.currentRatePerMinute.toFixed(1)}/min</dd>
      </dl>
      <div class="splitter-flow-inputs">
        {diagnostic.inputs.map((input) => (
          <div
            class="splitter-flow-port"
            data-splitter-port={input.portId}
            data-splitter-held={input.item ? input.item.itemId : "empty"}
          >
            <strong>{input.portId}</strong>
            {input.item ? (
              <span>
                <MaterialGlyph itemId={input.item.itemId} />
                {itemName(input.item.itemId, locale)}
              </span>
            ) : (
              <span>{t("ui.inspector.splitter-flow.empty")}</span>
            )}
          </div>
        ))}
      </div>
      <div class="splitter-flow-branches">
        {diagnostic.branches.map((branch) => (
          <div
            class="splitter-flow-port"
            data-splitter-port={branch.portId}
            data-splitter-branch-status={branch.status}
            data-splitter-preferred={String(branch.preferred)}
          >
            <strong>{branch.portId}</strong>
            <span>{t(`ui.inspector.splitter-flow.status.${branch.status}`)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function itemName(
  itemId: (typeof CONTENT_CATALOG.items)[number]["id"],
  locale: ReturnType<typeof useLocale>
): string {
  const item = CONTENT_CATALOG.items.find((candidate) => candidate.id === itemId);
  return item ? translate(item.nameKey, locale) : itemId;
}
