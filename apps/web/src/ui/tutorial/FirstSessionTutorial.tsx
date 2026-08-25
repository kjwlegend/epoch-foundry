export interface FirstSessionTutorialProps {
  readonly instruction: string;
  readonly hint: string | null;
  readonly progressLabel: string;
  readonly shortcut: string | null;
  readonly actionLabel: string | null;
  readonly ariaLabel: string;
  readonly guideLabel: string;
  readonly helpLabel: string;
  readonly onAction?: () => void;
}

export function FirstSessionTutorial({
  instruction,
  hint,
  progressLabel,
  shortcut,
  actionLabel,
  ariaLabel,
  guideLabel,
  helpLabel,
  onAction
}: FirstSessionTutorialProps) {
  return (
    <aside
      class="first-session-tutorial"
      aria-label={ariaLabel}
      data-testid="first-session-tutorial"
    >
      <header class="first-session-tutorial__header">
        <span aria-hidden="true" class="first-session-tutorial__mark">◆</span>
        <span class="first-session-tutorial__eyebrow">{guideLabel}</span>
        <span class="first-session-tutorial__progress">{progressLabel}</span>
      </header>
      <p class="first-session-tutorial__instruction" aria-live="polite">
        {instruction}
      </p>
      {hint ? (
        <p class="first-session-tutorial__hint">
          <strong>{helpLabel}</strong>
          <span>{hint}</span>
        </p>
      ) : null}
      {shortcut || (actionLabel && onAction) ? (
        <footer class="first-session-tutorial__footer">
          {shortcut ? <kbd>{shortcut}</kbd> : <span />}
          {actionLabel && onAction ? (
            <button type="button" onClick={onAction}>
              {actionLabel}
            </button>
          ) : null}
        </footer>
      ) : null}
    </aside>
  );
}
