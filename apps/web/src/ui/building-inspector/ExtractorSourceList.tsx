import {
  translate,
  type Locale
} from "../../localization/messages";
import { MaterialGlyph } from "../materials/MaterialGlyph";
import {
  behaviorKey,
  positionKey
} from "./extractor-summary-labels";
import type {
  ExtractorSourceSummary
} from "./extractor-spatial-summary-model";

export function ExtractorSourceList({
  sources,
  locale
}: {
  readonly sources: readonly ExtractorSourceSummary[];
  readonly locale: Locale;
}) {
  return (
    <div class="extractor-source-section">
      <h4>{translate("ui.extractor.sources", locale)}</h4>
      <ol
        class="extractor-source-list"
        aria-label={translate(
          "ui.extractor.sources-aria",
          locale
        )}
      >
        {sources.map((source, index) => (
          <SourceCard
            key={`${source.resourceNodeId}-${positionKey(
              source.position
            )}`}
            source={source}
            index={index}
            locale={locale}
          />
        ))}
      </ol>
    </div>
  );
}

function SourceCard({
  source,
  index,
  locale
}: {
  readonly source: ExtractorSourceSummary;
  readonly index: number;
  readonly locale: Locale;
}) {
  const progress = source.progressPermille / 10;
  const resourceName = translate(
    source.resourceNameKey,
    locale
  );
  return (
    <li class="extractor-source-card">
      <div class="extractor-source-title">
        <span>{index + 1}</span>
        <MaterialGlyph itemId={source.outputItemId} />
        <strong>{resourceName}</strong>
        <small>{positionKey(source.position)}</small>
      </div>
      <p>{translate(behaviorKey(source.behavior), locale)}</p>
      <div
        class="extractor-cycle-track"
        role="progressbar"
        aria-label={translate(
          "ui.extractor.cycle-aria",
          locale,
          {
            resource: resourceName,
            current: source.cycleTicks,
            total: source.intervalTicks
          }
        )}
        aria-valuemin={0}
        aria-valuemax={source.intervalTicks}
        aria-valuenow={source.cycleTicks}
      >
        <i style={{ width: `${progress}%` }} />
      </div>
      <dl>
        <div>
          <dt>{translate("ui.extractor.cycle", locale)}</dt>
          <dd>
            {translate("ui.extractor.cycle-value", locale, {
              current: source.cycleTicks,
              total: source.intervalTicks
            })}
          </dd>
        </div>
        <div>
          <dt>{translate("ui.extractor.remaining", locale)}</dt>
          <dd>
            {translate("ui.extractor.ticks", locale, {
              value: source.remainingTicks
            })}
          </dd>
        </div>
        <div>
          <dt>{translate("ui.extractor.batch", locale)}</dt>
          <dd>
            {translate("ui.extractor.batch-value", locale, {
              amount: source.outputAmount
            })}
          </dd>
        </div>
      </dl>
    </li>
  );
}
