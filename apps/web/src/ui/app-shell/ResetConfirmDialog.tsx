import { useEffect, useRef } from "preact/hooks";
import { useTranslation } from "../../localization/localization-context";

interface ResetConfirmDialogProps {
  readonly open: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export function ResetConfirmDialog({
  open,
  onCancel,
  onConfirm
}: ResetConfirmDialogProps) {
  const t = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    if (!element.open) element.showModal();
    cancelButton.current?.focus();
    return () => {
      if (element.open) element.close();
    };
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialog}
      class="reset-confirm-dialog"
      aria-labelledby="reset-confirm-title"
      aria-describedby="reset-confirm-description"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <div class="reset-confirm-mark" aria-hidden="true">!</div>
      <p class="reset-confirm-kicker">{t("ui.reset.kicker")}</p>
      <h2 id="reset-confirm-title">{t("ui.reset.title")}</h2>
      <p id="reset-confirm-description">
        {t("ui.reset.description")}
      </p>
      <p class="reset-confirm-consequence">
        {t("ui.reset.consequence")}
      </p>
      <div class="reset-confirm-actions">
        <button
          ref={cancelButton}
          type="button"
          class="reset-confirm-cancel"
          onClick={onCancel}
        >
          {t("ui.reset.cancel")}
        </button>
        <button
          type="button"
          class="reset-confirm-danger"
          onClick={onConfirm}
        >
          {t("ui.reset.confirm-action")}
        </button>
      </div>
    </dialog>
  );
}
