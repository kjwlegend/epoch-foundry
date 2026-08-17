import {
  InterfaceIcon,
  type InterfaceIconName
} from "../icons/InterfaceIcon";
import { MaterialSymbol } from "../material-symbols/MaterialSymbol";
import { materialCategorySymbolAssetId } from "../material-symbols/material-symbol-ids";

const CATEGORY_ICON_NAMES = {
  "build-category.gathering": "category-gathering",
  "build-category.logistics": "category-logistics",
  "build-category.production": "category-production",
  "build-category.facilities": "category-facilities",
  "build-category.combat": "category-combat"
} as const satisfies Record<string, InterfaceIconName>;

export type CatalogCategoryIconName =
  (typeof CATEGORY_ICON_NAMES)[keyof typeof CATEGORY_ICON_NAMES];

export function catalogCategoryIconName(
  categoryId: string
): CatalogCategoryIconName | "catalog" {
  return (
    CATEGORY_ICON_NAMES[
      categoryId as keyof typeof CATEGORY_ICON_NAMES
    ] ?? "catalog"
  );
}

export function CatalogCategoryIcon({
  categoryId
}: {
  readonly categoryId: string;
}) {
  const iconName = catalogCategoryIconName(categoryId);
  return (
    <span
      class={`catalog-category-icon catalog-category-icon--${iconName.replace(
        "category-",
        ""
      )}`}
      data-category-symbol={iconName}
      aria-hidden="true"
    >
      <MaterialSymbol
        assetId={materialCategorySymbolAssetId(categoryId)}
        fallback={<InterfaceIcon name={iconName} />}
      />
    </span>
  );
}
