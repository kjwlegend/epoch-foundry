import type { Locale } from "../../localization/messages";
import { ExtractorQueueSummary } from "./ExtractorQueueSummary";
import { ExtractorSourceList } from "./ExtractorSourceList";
import type {
  ExtractorSpatialSummaryModel
} from "./extractor-spatial-summary-model";

export function ExtractorSpatialSummary({
  model,
  locale
}: {
  readonly model: ExtractorSpatialSummaryModel;
  readonly locale: Locale;
}) {
  return (
    <section class="extractor-spatial-summary">
      <ExtractorSourceList
        sources={model.sources}
        locale={locale}
      />
      <ExtractorQueueSummary
        queue={model.queue}
        locale={locale}
      />
    </section>
  );
}
