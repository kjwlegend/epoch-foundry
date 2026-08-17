import { MaterialSymbol } from "../material-symbols/MaterialSymbol";
import { materialGroupSymbolAssetId } from "../material-symbols/material-symbol-ids";

export const CATALOG_SEMANTIC_GLYPH_TOKENS = [
  "general",
  "forestry",
  "surface-mining",
  "transport",
  "distribution",
  "storage",
  "conversion",
  "assembly",
  "region",
  "recycling",
  "perimeter",
  "unknown"
] as const;

export type CatalogSemanticGlyphToken =
  (typeof CATALOG_SEMANTIC_GLYPH_TOKENS)[number];

export type CatalogSemanticGlyphSource =
  | {
      readonly kind: "group";
      readonly groupId: string;
      readonly iconAssetId: string;
    }
  | {
      readonly kind: "entry";
      readonly assetSetId: string | null;
    };

type GlyphPrimitive =
  | {
      readonly kind: "path";
      readonly d: string;
      readonly detail?: true;
      readonly dash?: string;
    }
  | {
      readonly kind: "rect";
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly rx?: number;
      readonly detail?: true;
      readonly dash?: string;
    }
  | {
      readonly kind: "circle";
      readonly cx: number;
      readonly cy: number;
      readonly r: number;
      readonly detail?: true;
    };

const GROUP_TOKENS = {
  "build-group.gathering.general": "general",
  "build-group.gathering.forestry": "forestry",
  "build-group.gathering.surface-mining": "surface-mining",
  "build-group.logistics.transport": "transport",
  "build-group.logistics.distribution": "distribution",
  "build-group.logistics.storage": "storage",
  "build-group.production.conversion": "conversion",
  "build-group.production.assembly": "assembly",
  "build-group.facilities.region": "region",
  "build-group.facilities.recycling": "recycling",
  "build-group.combat.perimeter": "perimeter"
} as const satisfies Record<string, CatalogSemanticGlyphToken>;

const ASSET_TOKENS = {
  "asset.building.extractor.basic": "general",
  "asset.building.extractor.forestry": "forestry",
  "asset.building.extractor.surface-mine": "surface-mining",
  "asset.building.transport-belt": "transport",
  "asset.building.processor.material-converter": "conversion",
  "asset.building.facility.research-core": "region",
  "asset.building.fireseed.scouting-outpost": "perimeter",
  "asset.building.fireseed.palisade-fence": "perimeter"
} as const satisfies Record<string, CatalogSemanticGlyphToken>;

/**
 * The geometry is the visual authority and the test fingerprint source. This
 * keeps coverage checks tied to the paths rendered by the component instead
 * of a parallel list of decorative names.
 */
const GLYPH_GEOMETRY = {
  general: [
    { kind: "path", d: "M4 4.5h16l-3.5 7h-9L4 4.5Z" },
    { kind: "path", d: "M8.5 11.5v4h7v-4", detail: true },
    { kind: "path", d: "M12 15.5v4.2" },
    { kind: "path", d: "M9.5 19.7h5", detail: true }
  ],
  forestry: [
    {
      kind: "path",
      d: "M12 3.2 8.5 7.3h2l-3.8 4.4h3l-2.5 3.2h9.6l-2.5-3.2h3l-3.8-4.4h2L12 3.2Z"
    },
    { kind: "path", d: "M10.7 14.9v3.2h2.6v-3.2" },
    {
      kind: "path",
      d: "M5 20h14M6.2 17.8 7.4 20l1.3-2.2L10 20l1.3-2.2L12.6 20l1.3-2.2 1.3 2.2 1.3-2.2 1.3 2.2",
      detail: true
    }
  ],
  "surface-mining": [
    { kind: "path", d: "M3.5 6h7v3H8v3H5.5v3h-2" },
    { kind: "path", d: "M3.5 19h17" },
    { kind: "path", d: "m17.1 5.1-5 9.1M15.9 4.4l2.4 1.3" },
    { kind: "path", d: "m11.1 13.6 5 1.8-2.5 3.5-4.1-1.6Z" }
  ],
  transport: [
    { kind: "rect", x: 3, y: 8.5, width: 18, height: 8.5, rx: 1 },
    { kind: "circle", cx: 7, cy: 12.75, r: 1.45, detail: true },
    { kind: "circle", cx: 12, cy: 12.75, r: 1.45, detail: true },
    { kind: "circle", cx: 17, cy: 12.75, r: 1.45, detail: true },
    { kind: "path", d: "M6 5.5h10m-2.7-2.2L16 5.5l-2.7 2.2" }
  ],
  distribution: [
    { kind: "path", d: "M3 12h5.2" },
    { kind: "path", d: "m8.2 8.5 3.5 3.5-3.5 3.5Z" },
    { kind: "path", d: "M11.7 12h2.1l3.1-5H21M13.8 12l3.1 5H21" },
    { kind: "rect", x: 19, y: 5, width: 2, height: 4, detail: true },
    { kind: "rect", x: 19, y: 15, width: 2, height: 4, detail: true }
  ],
  storage: [
    { kind: "path", d: "M5 8c0-2.2 3.1-4 7-4s7 1.8 7 4v12H5V8Z" },
    { kind: "path", d: "M5 9h14M5 13h14M5 17h14", detail: true },
    { kind: "rect", x: 9.5, y: 17, width: 5, height: 3, detail: true }
  ],
  conversion: [
    { kind: "rect", x: 2.5, y: 9.5, width: 4, height: 5, rx: 0.5 },
    { kind: "path", d: "M6.5 12h3" },
    { kind: "path", d: "m12 6.5 4.6 2.7v5.6L12 17.5l-4.6-2.7V9.2Z" },
    { kind: "path", d: "m10.1 9.3 3.8 5.4", detail: true },
    { kind: "path", d: "M16.6 12h2.1" },
    { kind: "circle", cx: 20.5, cy: 12, r: 1.8 }
  ],
  assembly: [
    { kind: "rect", x: 2.5, y: 4.5, width: 3.5, height: 3.5, rx: 0.5 },
    { kind: "circle", cx: 4.25, cy: 17.75, r: 1.75 },
    { kind: "path", d: "M6 6.25h3l3 5.75M6 17.75h3l3-5.75" },
    { kind: "path", d: "m12 8.5 3.5 3.5-3.5 3.5L8.5 12Z" },
    { kind: "path", d: "M15.5 12H18" },
    { kind: "rect", x: 18, y: 9.5, width: 3.5, height: 5, rx: 0.5 }
  ],
  region: [
    { kind: "path", d: "M8 4H4v4M16 4h4v4M20 16v4h-4M8 20H4v-4" },
    { kind: "circle", cx: 12, cy: 12, r: 3.2 },
    { kind: "circle", cx: 12, cy: 12, r: 1, detail: true },
    { kind: "path", d: "M12 6.7V4.8M17.3 12h1.9M12 17.3v1.9M6.7 12H4.8", detail: true }
  ],
  recycling: [
    { kind: "path", d: "M4 14v5h16v-5" },
    { kind: "path", d: "M7 14c0-5 3.1-8 8-8h3.5" },
    { kind: "path", d: "m16.2 3.2 3 2.8-3 2.8" },
    { kind: "rect", x: 4, y: 9.5, width: 4, height: 4, detail: true }
  ],
  perimeter: [
    { kind: "path", d: "M12 3.2 19 6v5.3c0 4.4-2.7 7.5-7 9.5-4.3-2-7-5.1-7-9.5V6l7-2.8Z" },
    { kind: "path", d: "M8.5 14.7V9.3M12 15.7V8.3M15.5 14.7V9.3", detail: true },
    { kind: "path", d: "M7.5 12h9", detail: true }
  ],
  unknown: [
    { kind: "path", d: "M9 4H4v5M15 4h5v5M20 15v5h-5M9 20H4v-5", dash: "2 2" },
    { kind: "path", d: "m7 17 10-10" },
    { kind: "path", d: "m12 9 3 3-3 3-3-3Z", detail: true }
  ]
} as const satisfies Record<
  CatalogSemanticGlyphToken,
  readonly GlyphPrimitive[]
>;

export function catalogSemanticGlyphToken(
  source: CatalogSemanticGlyphSource
): CatalogSemanticGlyphToken {
  if (source.kind === "entry") {
    return source.assetSetId ? tokenForAsset(source.assetSetId) : "unknown";
  }

  return (
    GROUP_TOKENS[source.groupId as keyof typeof GROUP_TOKENS] ??
    tokenForAsset(source.iconAssetId)
  );
}

export function catalogSemanticGlyphOutlineFingerprint(
  token: CatalogSemanticGlyphToken
): string {
  return JSON.stringify(GLYPH_GEOMETRY[token]);
}

export function CatalogSemanticGlyph({
  source
}: {
  readonly source: CatalogSemanticGlyphSource;
}) {
  const token = catalogSemanticGlyphToken(source);
  const generatedAssetId = source.kind === "group"
    ? materialGroupSymbolAssetId(source.groupId)
    : null;

  return (
    <span
      class={`catalog-glyph catalog-glyph--${token}`}
      data-glyph-token={token}
      aria-hidden="true"
    >
      <MaterialSymbol
        assetId={generatedAssetId}
        className="catalog-semantic-glyph catalog-generated-semantic-glyph"
        fallback={<CatalogSemanticFallback token={token} />}
      />
    </span>
  );
}

function CatalogSemanticFallback({
  token
}: {
  readonly token: CatalogSemanticGlyphToken;
}) {
  return (
    <>
      <span class="catalog-glyph-legacy">
        <i />
        <i />
        <i />
      </span>
      <svg
        class="catalog-semantic-glyph"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.7"
        stroke-linecap="round"
        stroke-linejoin="round"
        focusable="false"
        data-catalog-semantic-glyph={token}
        style={{ display: "none" }}
      >
        {GLYPH_GEOMETRY[token].map((primitive, index) =>
          renderPrimitive(primitive, index)
        )}
      </svg>
    </>
  );
}

function tokenForAsset(assetId: string): CatalogSemanticGlyphToken {
  return (
    ASSET_TOKENS[assetId as keyof typeof ASSET_TOKENS] ??
    "unknown"
  );
}

function renderPrimitive(
  primitive: GlyphPrimitive,
  index: number
) {
  const shared = {
    key: `${primitive.kind}-${index}`,
    "data-glyph-detail": primitive.detail ? "true" : undefined,
    "stroke-dasharray":
      "dash" in primitive ? primitive.dash : undefined
  };

  switch (primitive.kind) {
    case "path":
      return <path {...shared} d={primitive.d} />;
    case "rect":
      return (
        <rect
          {...shared}
          x={primitive.x}
          y={primitive.y}
          width={primitive.width}
          height={primitive.height}
          rx={primitive.rx}
        />
      );
    case "circle":
      return (
        <circle
          {...shared}
          cx={primitive.cx}
          cy={primitive.cy}
          r={primitive.r}
        />
      );
  }
}
