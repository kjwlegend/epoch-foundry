import { useTranslation } from "../../localization/localization-context";
import type {
  MvpEraTransitionPresentation,
  MvpEraTransitionTerminalModel
} from "../../application/civilization/mvp-era-transition";
import { eraLabelKey } from "./mvp-civilization-panel-model";

export function MvpEraTransitionOverlay({
  presentation,
  terminal = null,
  onSkip
}: {
  readonly presentation: MvpEraTransitionPresentation;
  readonly terminal?: MvpEraTransitionTerminalModel | null;
  readonly onSkip?: (() => void) | undefined;
}) {
  const t = useTranslation();
  const committed = terminal?.committed === true;
  const rejected = terminal !== null && terminal?.committed === false;
  const copy = committed
    ? t("ui.mvp.transition.committed")
    : rejected
      ? t("ui.mvp.transition.rejected")
      : transitionCopy(presentation, t);
  const title = committed
    ? t("ui.mvp.transition.committed-title")
    : rejected
      ? t("ui.mvp.transition.rejected-title")
      : t("ui.mvp.transition.playing", {
          from: t(eraLabelKey(presentation.fromEraId)),
          to: t(eraLabelKey(presentation.toEraId))
        });
  const fromEra = t(eraLabelKey(presentation.fromEraId));
  const toEra = t(eraLabelKey(presentation.toEraId));

  return (
    <section
      class={`mvp-era-transition-overlay is-${presentation.mode}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="mvp-era-transition-title"
      aria-describedby="mvp-era-transition-description"
      aria-live="polite"
      data-testid="mvp-era-transition"
      data-transition-mode={presentation.mode}
      data-transition-from-id={presentation.fromEraId}
      data-transition-to-id={presentation.toEraId}
      data-active-era-id={terminal?.activeEraId ?? undefined}
      data-reason-code={terminal?.reasonCode ?? undefined}
    >
      <div class="mvp-era-transition-stage" aria-hidden="true">
        <span class="mvp-era-transition-era is-origin">{fromEra}</span>
        <span class="mvp-era-transition-core">✣</span>
        <span class="mvp-era-transition-era is-destination">{toEra}</span>
      </div>
      <div class="mvp-era-transition-panel">
        <div class="mvp-era-transition-copy">
          <p class="eyebrow">{t("ui.mvp.transition.eyebrow")}</p>
          <h2 id="mvp-era-transition-title">{title}</h2>
          <p id="mvp-era-transition-description">{copy}</p>
        </div>
        {presentation.canSkip && onSkip && (
          <button
            type="button"
            class="mvp-era-transition-skip"
            onClick={onSkip}
          >
            {t("ui.mvp.transition.skip")}
          </button>
        )}
      </div>
    </section>
  );
}

function transitionCopy(
  presentation: MvpEraTransitionPresentation,
  t: ReturnType<typeof useTranslation>
): string {
  switch (presentation.mode) {
    case "skipped":
      return t("ui.mvp.transition.skipped");
    case "muted":
      return t("ui.mvp.transition.muted");
    case "reduced-motion":
      return t("ui.mvp.transition.reduced-motion");
    case "asset-missing":
      return t("ui.mvp.transition.asset-missing");
    default:
      return t("ui.mvp.transition.placeholder");
  }
}
