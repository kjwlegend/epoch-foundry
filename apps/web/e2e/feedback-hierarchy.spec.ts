import { expect, test, type Locator, type Page } from "@playwright/test";
import { chooseBuildingFromCatalog } from "./build-catalog-actions";
import { worldCellCenter } from "./world-canvas-actions";

test("阻塞原因在建造预览中保持清晰可读", async ({
  page
}) => {
  await page.goto("/play");

  const preview = page.getByRole("region", {
    name: "当前格位操作预览"
  });

  await chooseBuildingFromCatalog(page, "基础采集器");
  await hoverDefaultCell(page, -5, 0);

  await expect(preview).toHaveAttribute(
    "data-preview-reason",
    "extractor-needs-resource"
  );
  await expect(preview).toHaveAttribute(
    "data-feedback-tier",
    "blocked"
  );
  await expect(preview).toHaveAttribute("aria-live", "polite");
  await expect(preview).toContainText("阻塞原因");
  await expect(preview).toContainText(
    "占地范围尚未覆盖足够的资源点"
  );
  await expect(preview).toContainText(
    "移动建筑，让来源标记落在资源点上"
  );
  await expect(preview.locator("p")).toHaveCSS(
    "color",
    "rgb(248, 238, 224)"
  );
  await expect(preview.locator(".placement-preview-label")).toHaveCSS(
    "color",
    "rgb(255, 145, 120)"
  );
});

test("桌面提示层避开工具栏并在目录打开时让出左侧操作面", async ({ page }) => {
  for (const viewport of [
    { width: 1_440, height: 900 },
    { width: 1_920, height: 1_080 }
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/play");

    const tutorial = page.getByRole("complementary", {
      name: "当前教学"
    });
    const hint = page.getByRole("region", { name: "操作提示" });
    const dock = page.getByRole("region", { name: "建造工具" });

    await expect(tutorial).toBeVisible();
    await expect(hint).toBeVisible();
    await expect(dock).toBeVisible();
    expect(await overlaps(tutorial, dock)).toBe(false);
    expect(await overlaps(hint, dock)).toBe(false);

    await page
      .getByRole("button", { name: "建造目录", exact: true })
      .click();
    const catalog = page.getByRole("complementary", {
      name: "两级建造目录"
    });
    await expect(catalog).toBeVisible();
    await expect(page.locator(".game-shell")).toHaveAttribute(
      "data-catalog-open",
      "true"
    );
    await expect(tutorial).toBeHidden();
    expect(await overlaps(hint, catalog)).toBe(false);

    await page
      .getByRole("button", { name: "建造目录", exact: true })
      .click();
    await expect(catalog).toBeHidden();
    await expect(tutorial).toBeVisible();
  }
});

async function hoverDefaultCell(
  page: Page,
  x: number,
  y: number
): Promise<void> {
  const point = await worldCellCenter(page, { x, y });
  await page.mouse.move(point.x, point.y);
}

async function overlaps(
  first: Locator,
  second: Locator
): Promise<boolean> {
  const [a, b] = await Promise.all([
    first.boundingBox(),
    second.boundingBox()
  ]);
  if (!a || !b) throw new Error("Expected visible bounds");
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}
