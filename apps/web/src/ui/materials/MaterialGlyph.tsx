import type { ItemId } from "@fluxloom/sim";
import { MaterialSymbol } from "../material-symbols/MaterialSymbol";
import { materialItemIconAssetId } from "../material-symbols/material-symbol-ids";

export function MaterialGlyph({
  itemId,
  className
}: {
  readonly itemId: ItemId;
  readonly className?: string;
}) {
  return (
    <span
      class={`material-glyph ${className ?? ""}`}
      data-material-id={itemId}
      aria-hidden="true"
    >
      <MaterialSymbol
        assetId={materialItemIconAssetId(itemId)}
        fallback={
          <svg
            class="material-glyph-fallback"
            viewBox="0 0 24 24"
            focusable="false"
          >
            {shapeFor(itemId)}
          </svg>
        }
      />
    </span>
  );
}

function shapeFor(itemId: ItemId) {
  if (itemId === "item.wood") {
    return (
      <>
        <path class="material-glyph-fill" d="M5 20h3v-5H5zM15 20h3v-6h-3z" />
        <path
          class="material-glyph-fill"
          d="M6.5 2 1 15h11L6.5 2Zm10 2L11 16h11L16.5 4Z"
        />
      </>
    );
  }
  if (itemId === "item.iron-ore") {
    return (
      <path
        class="material-glyph-fill"
        d="M2 4h20l-3 5-4 2v4l3 3v2H6v-2l3-3v-4L5 9 2 4Z"
      />
    );
  }
  if (itemId === "item.copper-ore") {
    return (
      <>
        <path
          class="material-glyph-stroke"
          d="M3 6c7-6 7 12 13 5l2-2"
        />
        <path class="material-glyph-fill" d="M16 7h6v8h-6z" />
        <path class="material-glyph-stroke" d="M18 7V4m3 3V4" />
      </>
    );
  }
  if (itemId === "item.coal") {
    return (
      <>
        <path class="material-glyph-fill" d="m3 14 4-7 7 1 3 6-5 7-7-1-2-6Z" />
        <path class="material-glyph-fill" d="m13 6 4-4 5 4-1 7-4 2-4-9Z" />
      </>
    );
  }
  if (itemId === "item.gold-ore") {
    return (
      <>
        <path class="material-glyph-fill" d="m3 12 3-5h12l3 5-3 4H6l-3-4Z" />
        <path class="material-glyph-fill" d="m6 6 2-4h8l2 4-2 3H8L6 6Z" />
      </>
    );
  }
  if (itemId === "item.wood-plank") {
    return (
      <>
        <path class="material-glyph-fill" d="M2 5h20v5H2zM2 14h20v5H2z" />
        <path class="material-glyph-stroke" d="M5 7.5h5m3 9h6" />
      </>
    );
  }
  return <path class="material-glyph-fill" d="M5 5h14v14H5z" />;
}
