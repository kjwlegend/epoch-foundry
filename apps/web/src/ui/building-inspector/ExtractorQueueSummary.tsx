import {
  translate,
  type Locale
} from "../../localization/messages";
import { MaterialGlyph } from "../materials/MaterialGlyph";
import { itemName } from "./extractor-summary-labels";
import type {
  ExtractorQueueSummary as ExtractorQueueModel
} from "./extractor-spatial-summary-model";

export function ExtractorQueueSummary({
  queue,
  locale
}: {
  readonly queue: ExtractorQueueModel;
  readonly locale: Locale;
}) {
  const length = queue.itemIds.length;
  return (
    <div
      class="extractor-queue"
      data-queue-state={
        queue.isFull
          ? "full"
          : queue.isBatchBlocked
            ? "batch-blocked"
          : length === 0
            ? "empty"
            : "ready"
      }
    >
      <div class="extractor-queue-heading">
        <h4>{translate("ui.extractor.queue", locale)}</h4>
        <strong>
          {translate("ui.extractor.queue-count", locale, {
            length,
            capacity: queue.capacity
          })}
        </strong>
      </div>
      <p class="extractor-queue-head">
        {translate("ui.extractor.queue-head", locale)}
        <b>
          {queue.headItemId
            ? itemName(queue.headItemId, locale)
            : translate("ui.extractor.queue-empty", locale)}
        </b>
      </p>
      <ol
        class="extractor-queue-slots"
        aria-label={translate(
          "ui.extractor.queue-slots-aria",
          locale
        )}
      >
        {Array.from({ length: queue.capacity }, (_, index) => (
          <QueueSlot
            key={`queue-${index}`}
            index={index}
            itemId={queue.itemIds[index] ?? null}
            locale={locale}
          />
        ))}
      </ol>
      {(queue.isFull || queue.isBatchBlocked) && (
        <p class="extractor-queue-recovery" role="status">
          <b>
            {translate(
              queue.isFull
                ? "ui.extractor.queue-full"
                : "ui.extractor.queue-batch-blocked",
              locale
            )}
          </b>
          {translate(
            "ui.extractor.queue-full-action",
            locale
          )}
        </p>
      )}
    </div>
  );
}

function QueueSlot({
  index,
  itemId,
  locale
}: {
  readonly index: number;
  readonly itemId: ExtractorQueueModel["headItemId"];
  readonly locale: Locale;
}) {
  return (
    <li
      data-queue-slot={index + 1}
      data-queue-head={
        index === 0 && itemId ? "true" : undefined
      }
    >
      <span>{index + 1}</span>
      {itemId ? (
        <>
          <MaterialGlyph itemId={itemId} />
          <b>{itemName(itemId, locale)}</b>
        </>
      ) : (
        <em>
          {translate("ui.extractor.queue-slot-empty", locale)}
        </em>
      )}
    </li>
  );
}
