import {
  translate,
  type Locale
} from "../../localization/messages";
import {
  positionKey,
  sameCell
} from "./extractor-summary-labels";
import type {
  ExtractorSpatialSummaryModel
} from "./extractor-spatial-summary-model";

export function ExtractorFootprintMap({
  model,
  locale
}: {
  readonly model: ExtractorSpatialSummaryModel;
  readonly locale: Locale;
}) {
  return (
    <div
      class="extractor-footprint"
      role="img"
      aria-label={translate(
        "ui.extractor.footprint-aria",
        locale,
        {
          width: model.footprintWidth,
          height: model.footprintHeight,
          cells: model.footprint.length
        }
      )}
    >
      {model.footprint.map((position) => {
        const isAnchor = sameCell(position, model.anchor);
        const isSource = model.sources.some((source) =>
          sameCell(source.position, position)
        );
        return (
          <span
            key={positionKey(position)}
            class="extractor-footprint-cell"
            data-anchor={isAnchor ? "true" : undefined}
            data-source={isSource ? "true" : undefined}
          >
            <b>{positionKey(position)}</b>
            <small>
              {cellLabels(isAnchor, isSource, locale)}
            </small>
          </span>
        );
      })}
      <span class="extractor-output-target">
        <i aria-hidden="true">→</i>
        <b>{translate("ui.extractor.output-target", locale)}</b>
        <small>{positionKey(model.outputTarget)}</small>
      </span>
    </div>
  );
}

function cellLabels(
  isAnchor: boolean,
  isSource: boolean,
  locale: Locale
): string {
  return [
    isAnchor
      ? translate("ui.extractor.anchor", locale)
      : null,
    isSource
      ? translate("ui.extractor.source-cell", locale)
      : null
  ]
    .filter(Boolean)
    .join(" · ") ||
    translate("ui.extractor.occupied-cell", locale);
}
