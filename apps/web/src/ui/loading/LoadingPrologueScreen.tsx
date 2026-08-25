import { useEffect, useRef } from "preact/hooks";
import type { LoadingPrologueFlow } from
  "../../application/loading/loading-prologue-flow";
import { LOADING_PROLOGUE_SCENE_DURATION_MS } from
  "../../application/loading/loading-prologue-flow";
import type {
  LoadingPrologueAssetProgress,
  LoadingProloguePublication
} from "../../application/loading/loading-prologue-publication";
import type { RuntimeLoadingProgress } from
  "../../application/runtime-loading-progress";
import {
  useLocale,
  useTranslation
} from "../../localization/localization-context";

export function LoadingPrologueScreen({
  publication,
  flow,
  assetProgress,
  runtimeProgress,
  runtimePrepared,
  error,
  onEnter,
  onRetry
}: {
  readonly publication: LoadingProloguePublication;
  readonly flow: LoadingPrologueFlow;
  readonly assetProgress: LoadingPrologueAssetProgress;
  readonly runtimeProgress: RuntimeLoadingProgress;
  readonly runtimePrepared: boolean;
  readonly error: string;
  readonly onEnter: () => void;
  readonly onRetry: () => void;
}) {
  const t = useTranslation();
  const locale = useLocale();
  const root = useRef<HTMLElement>(null);
  const card = (
    publication.cards[flow.cardIndex] ?? publication.cards[0]
  )!;
  const finalCard = flow.cardIndex === flow.cardCount - 1;
  const entryReady = flow.phase === "enterReady";
  const entering = flow.phase === "entering";
  const titleId = `loading-prologue-title-${card.cardId}`;
  const narrationId = `loading-prologue-narration-${card.cardId}`;
  const title = t(card.titleKey);
  const narration = t(card.narrationKey);
  const narrationLines = preferredNarrationLines(narration, locale);
  const transition = sceneTransition(flow.cardIndex);

  useEffect(() => {
    root.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      ref={root}
      class="loading-prologue"
      tabIndex={-1}
      aria-label={t("ui.loadingPrologue.aria")}
      data-testid="loading-prologue"
      data-prologue-phase={flow.phase}
      data-prologue-complete={String(flow.prologueComplete)}
      data-card-id={card.cardId}
      data-scene-transition={transition}
      style={`--loading-prologue-scene-duration:${LOADING_PROLOGUE_SCENE_DURATION_MS}ms`}
      onKeyDown={(event) => {
        if (event.code === "Enter" && entryReady) {
          event.preventDefault();
          onEnter();
        }
      }}
    >
      <img
        key={`art-${card.cardId}`}
        class="loading-prologue-art"
        src={card.imageUrl}
        alt={t(card.altTextKey)}
        data-asset-id={card.imageAssetId}
        data-asset-sha256={card.imageSha256}
      />
      <div class="loading-prologue-shade" aria-hidden="true" />

      <header class="loading-prologue-header">
        <p>{t("ui.loadingPrologue.eyebrow")}</p>
        <strong>{card.cardId}</strong>
      </header>

      <article
        key={`copy-${card.cardId}`}
        class="loading-prologue-narration"
        aria-labelledby={titleId}
        aria-describedby={narrationId}
      >
        <div
          class="loading-prologue-copy"
          aria-live="polite"
          aria-atomic="true"
        >
          <h1 id={titleId} data-testid="loading-prologue-title">
            {title}
          </h1>
          <p id={narrationId} data-testid="loading-prologue-narration">
            {narrationLines.map((line, index) => (
              <span
                class="loading-prologue-line"
                key={`${card.cardId}-${index}`}
              >
                {index > 0 && locale === "en" ? " " : ""}
                {locale === "zh-CN"
                  ? preferredChineseClauses(line).map((clause) => (
                      <span
                        class="loading-prologue-clause"
                        key={clause}
                      >
                        {clause}
                      </span>
                    ))
                  : line}
              </span>
            ))}
          </p>
        </div>
        <div class="loading-prologue-pagination" aria-label={t(
          "ui.loadingPrologue.pagination",
          { current: flow.cardIndex + 1, total: flow.cardCount }
        )}>
          <span class="loading-prologue-timeline" aria-hidden="true">
            <span
              key={`timeline-${card.cardId}-${flow.prologueComplete}`}
              class="loading-prologue-timeline-fill"
              data-complete={String(flow.prologueComplete)}
              style={`--loading-prologue-progress-start:${flow.cardIndex / flow.cardCount};--loading-prologue-progress-end:${(flow.cardIndex + 1) / flow.cardCount}`}
            />
          </span>
          <output>{flow.cardIndex + 1} / {flow.cardCount}</output>
        </div>
      </article>

      <aside class="loading-prologue-status" aria-live="polite">
        {error ? (
          <div class="loading-prologue-error" role="alert">
            <strong>{t("ui.loadingPrologue.error.title")}</strong>
            <span>{error}</span>
            <button type="button" onClick={onRetry}>
              {t("ui.loadingPrologue.error.retry")}
            </button>
          </div>
        ) : (
          <>
            <div>
              <span>{t("ui.loadingPrologue.assets")}</span>
              <strong>
                {assetProgress.completed} / {assetProgress.total}
              </strong>
            </div>
            <div>
              <span>{t("ui.loadingPrologue.world")}</span>
              <strong>{runtimePrepared
                ? t("ui.loadingPrologue.ready")
                : t(`ui.play-loading.stage.${runtimeProgress.stageId}`)}
              </strong>
            </div>
          </>
        )}
      </aside>

      {!error && finalCard ? (
        <nav class="loading-prologue-controls" aria-label={t(
          "ui.loadingPrologue.controls"
        )}>
          <button
            type="button"
            class="loading-prologue-enter"
            disabled={!entryReady || entering}
            onClick={onEnter}
            data-testid="loading-prologue-enter"
          >
            {entering
              ? t("ui.loadingPrologue.entering")
              : t("ui.loadingPrologue.enter")}
          </button>
        </nav>
      ) : null}
    </section>
  );
}

const SCENE_TRANSITIONS = Object.freeze([
  "awakening",
  "severance",
  "memory",
  "launch",
  "resolve",
  "arrival",
  "assembly",
  "horizon"
] as const);

function sceneTransition(cardIndex: number): string {
  return SCENE_TRANSITIONS[cardIndex] ?? "awakening";
}

function preferredNarrationLines(
  narration: string,
  locale: "zh-CN" | "en"
): readonly string[] {
  if (locale === "zh-CN") {
    const boundary = narration.indexOf("。");
    if (boundary < 0 || boundary === narration.length - 1) {
      return [narration];
    }
    return [
      narration.slice(0, boundary + 1),
      narration.slice(boundary + 1)
    ];
  }
  const match = /^(.+?[.!?])\s+(.+)$/.exec(narration);
  return match ? [match[1]!, match[2]!] : [narration];
}

function preferredChineseClauses(line: string): readonly string[] {
  const clauses: string[] = [];
  let start = 0;
  for (let index = 0; index < line.length; index += 1) {
    if (line[index] !== "，") continue;
    clauses.push(line.slice(start, index + 1));
    start = index + 1;
  }
  clauses.push(line.slice(start));
  return clauses.filter((clause) => clause.length > 0);
}
