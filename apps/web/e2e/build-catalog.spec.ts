import { expect, test } from "@playwright/test";
import {
  buildCatalogPanel,
  chooseBuildingFromCatalog,
  openBuildCatalogGroup,
  openBuildingCatalogEntry
} from "./build-catalog-actions";
import {
  openSpecialistFixture,
  worldCellCenter
} from "./specialist-extraction.fixture";

const PRODUCTION_CATALOG = [
  {
    id: "build-category.gathering",
    name: "采集",
    symbol: "category-gathering",
    groups: [
      {
        id: "build-group.gathering.general",
        name: "通用采集"
      },
      {
        id: "build-group.gathering.forestry",
        name: "林业"
      },
      {
        id: "build-group.gathering.surface-mining",
        name: "地表矿业"
      }
    ]
  },
  {
    id: "build-category.logistics",
    name: "物流",
    symbol: "category-logistics",
    groups: [
      {
        id: "build-group.logistics.transport",
        name: "运输"
      },
      {
        id: "build-group.logistics.distribution",
        name: "分配"
      },
      {
        id: "build-group.logistics.storage",
        name: "储存"
      }
    ]
  },
  {
    id: "build-category.production",
    name: "生产",
    symbol: "category-production",
    groups: [
      {
        id: "build-group.production.conversion",
        name: "转换"
      },
      {
        id: "build-group.production.assembly",
        name: "组装"
      }
    ]
  },
  {
    id: "build-category.facilities",
    name: "设施",
    symbol: "category-facilities",
    groups: [
      {
        id: "build-group.facilities.region",
        name: "区域"
      },
      {
        id: "build-group.facilities.recycling",
        name: "回收"
      }
    ]
  },
  {
    id: "build-category.combat",
    name: "战斗",
    symbol: "category-combat",
    groups: [
      {
        id: "build-group.combat.perimeter",
        name: "边防"
      }
    ]
  }
] as const;

test("五个一级分类使用语义明确且轮廓互异的原创图形", async ({
  page
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/play");
  const panel = buildCatalogPanel(page);

  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready",
    "true"
  );
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
  });
  await page.keyboard.press("KeyB");
  await expect(panel).toHaveAttribute(
    "data-catalog-level",
    "entries"
  );
  await expect(
    panel.locator('[data-category-id="build-category.gathering"]')
  ).toHaveAttribute("aria-pressed", "true");

  const outlines: string[] = [];
  for (const category of PRODUCTION_CATALOG) {
    const categoryButton = panel.locator(
      `[data-category-id="${category.id}"]`
    );
    const symbol = categoryButton.locator(
      ".catalog-category-icon"
    );
    const generated = symbol.locator(
      ".generated-material-symbol[data-material-symbol-id]"
    );
    const expectedAssetId = `asset.ui.category.${category.id.split(".").at(-1)}`;

    await expect(categoryButton).toHaveAccessibleName(
      new RegExp(category.name)
    );
    await expect(symbol).toHaveAttribute(
      "data-category-symbol",
      category.symbol
    );
    await expect(generated).toHaveAttribute(
      "data-material-symbol-id",
      expectedAssetId
    );
    const maskImage = await generated.evaluate(
      (element) => getComputedStyle(element).maskImage
    );
    expect(maskImage).not.toBe("none");
    outlines.push(expectedAssetId);
  }

  expect(new Set(outlines).size).toBe(PRODUCTION_CATALOG.length);

  const gathering = panel.locator(
    '[data-category-id="build-category.gathering"]'
  );
  await gathering.focus();
  await expect(gathering).toBeFocused();
  await expect(gathering).toHaveAttribute("aria-pressed", "true");
  await expect(
    gathering.locator(".catalog-category-icon")
  ).toHaveAttribute("data-category-symbol", "category-gathering");
});

test("一级分类切换直接显示建筑卡并保留声明式分组标签", async ({
  page
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/play");
  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready",
    "true"
  );
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
  });
  await page.keyboard.press("KeyB");
  const panel = buildCatalogPanel(page);
  await expect(panel).toBeVisible();
  await expect(panel).toHaveAttribute(
    "data-catalog-level",
    "entries"
  );

  for (const category of PRODUCTION_CATALOG) {
    await panel
      .locator(`[data-category-id="${category.id}"]`)
      .click();
    const hasEntries = category.id !== "build-category.facilities";
    await expect(panel).toHaveAttribute(
      "data-catalog-level",
      hasEntries ? "entries" : "groups"
    );
    if (hasEntries) {
      await expect(
        panel.locator("[data-group-tab-id]")
      ).toHaveCount(category.groups.length);
      await expect(
        panel.locator(".catalog-entry-card")
      ).not.toHaveCount(0);
      // Group identity art remains covered through the explicit back path;
      // it is no longer the ordinary B/open interstitial.
      await page.keyboard.press("Escape");
      await expect(panel).toHaveAttribute(
        "data-catalog-level",
        "groups"
      );
    }
    const visuals = panel.locator(
      ".catalog-group-tile .v5-catalog-visual-sprite, " +
      ".catalog-group-tile .generated-material-symbol, " +
      ".catalog-group-tile [data-catalog-semantic-glyph]"
    );
    await expect(visuals).toHaveCount(category.groups.length);
  }
});

test("B 键开关桌面目录并从一级分类遍历 5 类 12 组", async ({
  page
}) => {
  test.slow();
  await page.goto("/play");
  const panel = buildCatalogPanel(page);

  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready",
    "true"
  );
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
  });
  await page.keyboard.press("KeyB");
  await expect(panel).toBeVisible();
  await expect(panel).toHaveAttribute(
    "data-catalog-level",
    "entries"
  );
  await expect(
    panel.locator(".catalog-category-rail-button")
  ).toHaveCount(5);

  let visitedGroups = 0;
  for (const category of PRODUCTION_CATALOG) {
    const categoryButton = panel.locator(
      `[data-category-id="${category.id}"]`
    );
    await expect(categoryButton).toHaveAccessibleName(
      new RegExp(category.name)
    );
    await categoryButton.click();
    const hasEntries = category.id !== "build-category.facilities";
    await expect(panel).toHaveAttribute(
      "data-catalog-level",
      hasEntries ? "entries" : "groups"
    );
    if (!hasEntries) {
      await expect(
        panel.locator(".catalog-group-tile")
      ).toHaveCount(category.groups.length);
      for (const group of category.groups) {
        const groupButton = panel.locator(
          `[data-group-id="${group.id}"]`
        );
        await expect(groupButton).toHaveAccessibleName(
          new RegExp(group.name)
        );
        await groupButton.click();
        await expect(panel).toHaveAttribute(
          "data-catalog-level",
          "entries"
        );
        await expect(panel.locator(".catalog-entry-card")).toHaveCount(0);
        visitedGroups += 1;
        await page.keyboard.press("Escape");
        await expect(panel).toHaveAttribute(
          "data-catalog-level",
          "groups"
        );
      }
      continue;
    }
    await expect(
      panel.locator("[data-group-tab-id]")
    ).toHaveCount(category.groups.length);

    for (const group of category.groups) {
      const groupButton = panel.locator(
        `[data-group-tab-id="${group.id}"]`
      );
      await expect(groupButton).toHaveAccessibleName(
        new RegExp(group.name)
      );
      await groupButton.click();
      await expect(panel).toHaveAttribute(
        "data-catalog-level",
        "entries"
      );
      await expect(
        panel
          .getByRole("navigation", { name: "当前位置" })
          .getByText(group.name, { exact: true })
      ).toHaveAttribute("aria-current", "page");
      visitedGroups += 1;

      // Re-selecting the category returns to its direct entry collection,
      // keeping the category rail as the ordinary navigation surface.
      await categoryButton.click();
      await expect(panel).toHaveAttribute(
        "data-catalog-level",
        "entries"
      );
    }

  }

  expect(visitedGroups).toBe(11);
  await page.keyboard.press("KeyB");
  await expect(panel).toBeHidden();
});

test("物流分配在生产目录中保留明确空状态", async ({
  page
}) => {
  await page.goto("/play");
  const panel = await openBuildCatalogGroup(
    page,
    "物流",
    "分配"
  );

  await expect(
    panel.getByRole("status")
  ).toContainText("本组暂无可建组件");
  await expect(
    panel.getByRole("status")
  ).toContainText("后续科技或生产阶段");
  await expect(
    panel.locator(".catalog-entry-card")
  ).toHaveCount(0);
});

test("Escape 从建筑卡返回分组并关闭目录", async ({
  page
}) => {
  await page.goto("/play");
  const panel = await openBuildCatalogGroup(
    page,
    "物流",
    "运输"
  );
  await expect(panel).toHaveAttribute(
    "data-catalog-level",
    "entries"
  );

  await page.keyboard.press("Escape");
  await expect(panel).toHaveAttribute(
    "data-catalog-level",
    "groups"
  );
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
});

test("1440 桌面工坊抽屉保留建筑事实与端口语法", async ({
  page
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/play");
  const panel = await openBuildCatalogGroup(
    page,
    "物流",
    "运输"
  );
  const panelBox = await panel.boundingBox();
  expect(panelBox).not.toBeNull();
  expect(panelBox?.width).toBeLessThanOrEqual(900);

  const belt = panel.getByRole("button", { name: "运输轨" });
  await expect(belt).toContainText("占地 1×1");
  await expect(belt).toContainText("1 入 / 1 出");
  await expect(
    belt.locator(".catalog-entry-port-mark")
  ).toHaveCount(2);
  await expect(panel).not.toHaveClass(/glass-panel/);
});

test("科技锁定卡给出来源且不能替换当前建造工具", async ({
  page
}) => {
  await page.goto("/play");
  await chooseBuildingFromCatalog(page, "基础采集器");
  const locked = await openBuildingCatalogEntry(
    page,
    "木材厂"
  );
  const panel = buildCatalogPanel(page);

  await expect(locked).toHaveAttribute("data-locked", "true");
  await expect(locked).toHaveAttribute("aria-disabled", "true");
  await expect(locked).toBeDisabled();
  await expect(locked).toHaveAccessibleName(
    "木材厂，科技锁定"
  );
  await expect(locked).toContainText("需要：");
  const selectedTool = page.getByTestId("v5-selected-building");
  const selectedBefore = await selectedTool.textContent();
  expect(selectedBefore).not.toBeNull();

  await expect(panel).toBeVisible();
  await expect(panel).toHaveAttribute(
    "data-catalog-level",
    "entries"
  );
  await expect(locked).toHaveAttribute(
    "aria-pressed",
    "false"
  );
  await locked.dispatchEvent("click");
  await expect
    .poll(() => selectedTool.textContent())
    .toBe(selectedBefore);
});

test("选择建筑后焦点回到世界且 R 立即旋转放置方向", async ({
  page
}) => {
  await page.goto("/play");
  await chooseBuildingFromCatalog(page, "基础采集器");

  const canvas = page.locator('canvas[data-world-ready="true"]');
  await expect(canvas).toBeFocused();

  const rotate = page.locator(".v5-rotate-button");
  await expect(rotate).toHaveAttribute(
    "aria-label",
    "旋转建造方向，当前东"
  );
  await page.keyboard.press("KeyR");
  await expect(rotate).toHaveAttribute(
    "aria-label",
    "旋转建造方向，当前南"
  );
});

test("建造目录打开时收起检查器并让出左侧操作面", async ({ page }) => {
  await openSpecialistFixture(page, "forestry-queue-full");
  await page.keyboard.press("KeyQ");
  const point = await worldCellCenter(page, { x: -6, y: 0 });
  await page.mouse.click(point.x, point.y);

  const inspector = page.getByRole("complementary", {
    name: "建筑检查面板"
  });
  const panel = buildCatalogPanel(page);
  await expect(inspector).toBeVisible();

  await page.keyboard.press("KeyB");
  await expect(panel).toBeVisible();
  await expect(inspector).toBeHidden();
  await expect(page.locator(".game-shell")).toHaveAttribute(
    "data-catalog-open",
    "true"
  );
  await expect(page.locator(".game-shell")).toHaveAttribute(
    "data-inspector-open",
    "false"
  );

  const inspectTool = page.getByRole("button", {
    name: "检查",
    exact: true
  });
  await inspectTool.click();
  await expect(panel).toBeHidden();
  await expect(inspectTool).toHaveAttribute(
    "aria-pressed",
    "true"
  );
});
