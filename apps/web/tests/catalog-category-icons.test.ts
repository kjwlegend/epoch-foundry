import { describe, expect, it } from "vitest";
import {
  catalogCategoryIconName
} from "../src/ui/controls/CatalogCategoryIcon";

describe("build catalog category icon semantics", () => {
  it("maps every production category to a stable, unique silhouette", () => {
    const iconNames = [
      catalogCategoryIconName("build-category.gathering"),
      catalogCategoryIconName("build-category.logistics"),
      catalogCategoryIconName("build-category.production"),
      catalogCategoryIconName("build-category.facilities")
    ];

    expect(iconNames).toEqual([
      "category-gathering",
      "category-logistics",
      "category-production",
      "category-facilities"
    ]);
    expect(new Set(iconNames).size).toBe(4);
  });

  it("keeps an explicit neutral fallback for unknown future categories", () => {
    expect(
      catalogCategoryIconName("build-category.future")
    ).toBe("catalog");
  });
});
