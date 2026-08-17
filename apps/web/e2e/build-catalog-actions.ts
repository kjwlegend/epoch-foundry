import {
  expect,
  type Locator,
  type Page
} from "@playwright/test";

interface BuildingCatalogPath {
  readonly category: string;
  readonly group: string;
}

const BUILDING_CATALOG_PATHS: Readonly<
  Record<string, BuildingCatalogPath>
> = {
  "基础采集器": {
    category: "采集",
    group: "通用采集"
  },
  林场: {
    category: "采集",
    group: "林业"
  },
  地表矿机: {
    category: "采集",
    group: "地表矿业"
  },
  运输轨: {
    category: "物流",
    group: "运输"
  },
  木材厂: {
    category: "生产",
    group: "转换"
  },
  "Basic extractor": {
    category: "Gathering",
    group: "General extraction"
  }
};

export function buildCatalogPanel(page: Page): Locator {
  return page.getByRole("complementary", {
    name: /两级建造目录|Two-level build catalog/
  });
}

export async function openBuildCatalog(
  page: Page
): Promise<Locator> {
  const panel = buildCatalogPanel(page);
  if (await panel.isVisible()) {
    await panel
      .getByRole("button", {
        name: /关闭建造目录|Close build catalog/
      })
      .click();
  }
  await page
    .getByRole("button", {
      name: /建造目录|Build catalog/,
      exact: true
    })
    .click();
  await expect(panel).toBeVisible();
  await expect(panel).toHaveAttribute(
    "data-catalog-level",
    "entries"
  );
  await expect(
    panel.locator('[data-category-id="build-category.gathering"]')
  ).toHaveAttribute("aria-pressed", "true");
  return panel;
}

export async function openBuildCatalogGroup(
  page: Page,
  category: string,
  group: string
): Promise<Locator> {
  const panel = await openBuildCatalog(page);
  const categoryButton = panel
    .locator(`[data-category-id]`)
    .filter({ hasText: category })
    .first();
  await expect(categoryButton).toBeVisible();
  if (await categoryButton.getAttribute("aria-pressed") !== "true") {
    await categoryButton.click();
  }
  await expect(panel).toHaveAttribute(
    "data-catalog-level",
    "entries"
  );
  await panel
    .locator(`[data-group-tab-id]`)
    .filter({ hasText: group })
    .first()
    .click();
  await expect(panel).toHaveAttribute(
    "data-catalog-level",
    "entries"
  );
  return panel;
}

export async function openBuildingCatalogEntry(
  page: Page,
  building: string
): Promise<Locator> {
  const path = BUILDING_CATALOG_PATHS[building];
  if (!path) {
    throw new Error(
      `No build catalog path is registered for ${building}`
    );
  }
  const panel = await openBuildCatalogGroup(
    page,
    path.category,
    path.group
  );
  const entry = panel.getByRole("button", {
    name: building
  });
  await expect(entry).toBeVisible();
  return entry;
}

export async function chooseBuildingFromCatalog(
  page: Page,
  building: string
): Promise<void> {
  const entry = await openBuildingCatalogEntry(page, building);
  await expect(entry).toHaveAttribute(
    "aria-disabled",
    "false"
  );
  await entry.click();
  await expect(buildCatalogPanel(page)).toBeHidden();
  await expect(
    page.getByTestId("v5-selected-building")
  )
    .toContainText(building);
}

export async function closeBuildCatalog(
  page: Page
): Promise<void> {
  const panel = buildCatalogPanel(page);
  if (!(await panel.isVisible())) return;
  await panel
    .getByRole("button", {
      name: /关闭建造目录|Close build catalog/
    })
    .click();
  await expect(panel).toBeHidden();
}
