import type {
  RuntimeLoadingProgress,
  RuntimeLoadingStageId
} from "../../application/runtime-loading-progress";
import { useTranslation } from "../../localization/localization-context";

const STAGES: readonly RuntimeLoadingStageId[] = Object.freeze([
  "preferences",
  "save",
  "visuals",
  "world"
]);

export function PlayLoadingScreen({
  progress,
  error = "",
  onRetry
}: {
  readonly progress: RuntimeLoadingProgress;
  readonly error?: string;
  readonly onRetry?: () => void;
}) {
  const t = useTranslation();
  const currentStageIndex = stageIndex(progress.stageId);

  return (
    <section
      class="play-loading-screen"
      role="status"
      aria-live="polite"
      aria-label={t("ui.play-loading.aria-label")}
      data-testid="play-loading-screen"
      data-loading-stage={progress.stageId}
    >
      <div class="play-loading-grid" aria-hidden="true" />
      <div class="play-loading-orbit" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>

      <div class="play-loading-story">
        <p class="play-loading-eyebrow">
          {t("ui.play-loading.eyebrow")}
        </p>
        <h1>{t("ui.play-loading.title")}</h1>
        <p class="play-loading-lead">
          {t("ui.play-loading.lead")}
        </p>
        <blockquote>
          {t(`ui.play-loading.story.${progress.stageId}`)}
        </blockquote>
      </div>

      <div class="play-loading-progress-panel">
        <div class="play-loading-stage-heading">
          <div>
            <small>{t("ui.play-loading.progress-label")}</small>
            <strong>
              {t(`ui.play-loading.stage.${progress.stageId}`)}
            </strong>
          </div>
          <output>{currentStageIndex} / {STAGES.length}</output>
        </div>

        <div
          class="play-loading-progress-track"
          role="status"
          aria-label={t(`ui.play-loading.stage.${progress.stageId}`)}
        >
          <span
            class="play-loading-progress-fill"
            data-indeterminate={String(progress.stageId !== "ready")}
          />
        </div>

        {error ? (
          <div class="play-loading-error" role="alert">
            <strong>{t("ui.loadingPrologue.error.title")}</strong>
            <span>{error}</span>
            {onRetry ? (
              <button type="button" onClick={onRetry}>
                {t("ui.loadingPrologue.error.retry")}
              </button>
            ) : null}
          </div>
        ) : null}

        <ol class="play-loading-stages">
          {STAGES.map((stageId, index) => {
            const state = index < currentStageIndex
              ? "complete"
              : index === currentStageIndex
                ? "active"
                : "pending";
            return (
              <li key={stageId} data-state={state}>
                <span aria-hidden="true">
                  {state === "complete" ? "✓" : index + 1}
                </span>
                {t(`ui.play-loading.step.${stageId}`)}
              </li>
            );
          })}
        </ol>

        <p class="play-loading-note">
          {t("ui.play-loading.note")}
        </p>
      </div>
    </section>
  );
}

function stageIndex(stageId: RuntimeLoadingStageId): number {
  if (stageId === "bootstrap") return 0;
  if (stageId === "ready") return STAGES.length;
  return Math.max(0, STAGES.indexOf(stageId));
}
