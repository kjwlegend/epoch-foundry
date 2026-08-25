import type {
  RuntimePlacementPreview
} from "../../application/runtime-view";
import { useTranslation } from "../../localization/localization-context";
import { MaterialResourceIcon } from "../v5/MaterialResourceIcon";
import { formatResourceQuantity } from "../format-resource-quantity";

interface PlacementPreviewStatusProps {
  readonly preview: RuntimePlacementPreview | null;
}

export function PlacementPreviewStatus({
  preview
}: PlacementPreviewStatusProps) {
  const t = useTranslation();
  if (!preview) return null;

  return (
    <section
      class={`placement-preview-status is-${preview.mode} ${
        preview.allowed ? "is-allowed" : "is-rejected"
      }`}
      aria-label={t("ui.preview.aria")}
      aria-live={preview.allowed ? "off" : "polite"}
      aria-atomic="true"
      data-testid="placement-preview"
      data-feedback-tier={
        preview.allowed ? "preview" : "blocked"
      }
      data-preview-mode={preview.mode}
      data-preview-allowed={String(preview.allowed)}
      data-preview-reason={preview.reason ?? "none"}
    >
      <span class="placement-preview-icon" aria-hidden="true">
        {previewIcon(preview)}
      </span>
      <div>
        <span class="placement-preview-label">
          {previewLabel(preview, t)}
        </span>
        <p>{preview.message}</p>
        {preview.funding ? (
          <div
            class={`placement-preview-cost is-${preview.funding.status}`}
            data-funding-status={preview.funding.status}
          >
            {preview.funding.status === "bootstrap" ? (
              <strong>{t("ui.catalog.bootstrap-free", {
                count: preview.funding.bootstrapRemaining
              })}</strong>
            ) : preview.funding.lines.map((line) => (
              <span
                class="placement-preview-cost-line"
                data-item-id={line.itemId}
                data-required={line.required}
                data-available={line.available.status === "available"
                  ? line.available.value
                  : "unavailable"}
                data-shortage={line.shortage.status === "available"
                  ? line.shortage.value
                  : "unavailable"}
                key={line.itemId}
              >
                <MaterialResourceIcon
                  tone="frontier"
                  iconAssetId={line.iconAssetId}
                  label={t(line.nameKey)}
                  displaySize={18}
                />
                <span>{formatResourceQuantity(line.required)}</span>
                <small>
                  {line.available.status === "available"
                    ? t("ui.v5.production.available", {
                        count: formatResourceQuantity(line.available.value)
                      })
                    : t("ui.v5.production.stock-unavailable")}
                </small>
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function previewIcon(
  preview: RuntimePlacementPreview
): string {
  if (!preview.allowed) {
    return preview.reason === "nothing-to-demolish"
      ? "∅"
      : "×";
  }
  if (preview.mode === "reorient") return "↻";
  if (preview.mode === "demolish") return "╱";
  return "✓";
}

function previewLabel(
  preview: RuntimePlacementPreview,
  t: (key: "ui.preview.blocked" | "ui.preview.place" | "ui.preview.reorient" | "ui.preview.demolish") => string
): string {
  if (!preview.allowed) return t("ui.preview.blocked");
  if (preview.mode === "reorient") return t("ui.preview.reorient");
  if (preview.mode === "demolish") return t("ui.preview.demolish");
  return t("ui.preview.place");
}
