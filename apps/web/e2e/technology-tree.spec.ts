import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1920, height: 1080 } });

test("T opens taxonomy v3 with five Fireseed lanes and six later-era lanes", async ({
  page
}, testInfo) => {
  const consoleProblems: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleProblems.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/play?intent=new");
  const canvas = page.locator('canvas[data-world-ready="true"]');
  await expect(canvas).toBeVisible();
  await canvas.focus();
  await page.keyboard.press("KeyT");

  const dialog = page.getByRole("dialog", { name: /科技树|Technology Tree/ });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("data-research-status", "available");
  await expect(dialog).toHaveAttribute("data-manifest-status", "ready");
  await expect(dialog.locator('[data-node-id^="technology."]')).toHaveCount(176);
  await expect(dialog.locator('[data-authority-tier="ROADMAP-VISIBLE"]')).toHaveCount(4);
  await expect(dialog.locator('[data-authority-tier="HOLD"]')).toHaveCount(48);
  await expect(dialog.locator('[data-authority-tier="CURRENT-EXECUTABLE"]')).toHaveCount(124);
  await expect(dialog.locator('[data-node-id^="technology.fireseed.battle."]'))
    .toHaveCount(0);
  await expect(dialog.locator('.technology-branch-label[data-era-id="era.fireseed"]'))
    .toHaveCount(5);
  await expect(dialog.locator(
    '.technology-branch-label[data-era-id="era.fireseed"][data-branch-id="combat"]'
  )).toHaveCount(0);
  await dialog.locator('[data-era-id="era.frontier"]').click();
  await expect(dialog.locator('.technology-branch-label[data-era-id="era.frontier"]'))
    .toHaveCount(6);
  await expect(dialog.locator(
    '.technology-branch-label[data-era-id="era.frontier"][data-branch-id="combat"]'
  )).toHaveCount(1);
  await dialog.locator('[data-era-id="era.fireseed"]').click();
  await expect(dialog.locator('[data-node-status="researching"]')).toHaveCount(0);
  const eraRail = dialog.locator(".technology-era-rail");
  await expect(eraRail).toContainText("火种时代");
  await expect(eraRail).toContainText("拓荒时代");
  await expect(eraRail).toContainText("蒸汽时代");
  await expect(eraRail.locator('[data-era-state="locked"]')).toHaveCSS("opacity", "0.5");
  await expect(eraRail.locator('[data-era-state="roadmap"]').first())
    .toHaveCSS("opacity", "0.5");
  const basicConstruction = dialog.locator(
    '[data-node-id="technology.fireseed.basic-construction"]'
  );
  await expect(basicConstruction).toHaveAttribute("data-node-status", "available");
  await basicConstruction.click();
  await expect(dialog.locator(".technology-inspector")).toContainText("前哨");
  await expect(dialog.getByRole("button", { name: /开始研究|Start research/ }))
    .toBeEnabled();
  await dialog.getByRole("button", { name: /开始研究|Start research/ }).click();
  await expect(basicConstruction).toHaveAttribute("data-node-status", "researching");
  await expect(dialog.getByRole("button", { name: /暂停研究|Pause research/ }))
    .toBeEnabled();
  await dialog.getByRole("button", { name: /暂停研究|Pause research/ }).click();
  await expect(dialog.getByRole("button", { name: /继续研究|Resume research/ }))
    .toBeEnabled();

  await page.keyboard.press("KeyA");
  await page.keyboard.press("KeyB");
  await page.keyboard.press("KeyR");
  await expect(dialog).toBeVisible();
  await expect(page.locator(".asset-module-dialog")).toHaveCount(0);
  await expect(page.locator("#build-catalog-panel")).toHaveCount(0);
  const search = dialog.getByRole("searchbox");
  await expect(search).toHaveValue("");

  const shallowExtraction = dialog.locator(
    '[data-node-id="technology.fireseed.gather.04-shallow-extraction"]'
  );
  await expect(shallowExtraction).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(shallowExtraction).toHaveCSS("opacity", "0.5");
  await shallowExtraction.click();
  const inspector = dialog.locator(".technology-inspector");
  await expect(inspector).toContainText("林地采集");
  await expect(inspector).toContainText("林场");
  await expect(inspector).toContainText("苔藓胶采集槽");
  await expect(inspector).toContainText("采集能力");
  await expect(inspector).toContainText("研究进度");
  await expect(inspector.getByText("所需设备").first()).toBeVisible();
  await expect(inspector.locator(".technology-research-cost"))
    .toHaveCount(3);
  await expect(inspector.locator(
    ".technology-research-cost [data-published-icon-asset-id]"
  )).toHaveCount(3);
  await expect(inspector.locator(
    ".technology-research-cost .technology-equipment-chip"
  ))
    .toHaveCount(3);
  await expect(inspector.locator(".technology-grant-card"))
    .toHaveCount(4);
  await expect(inspector.locator(".technology-grant-icon"))
    .toHaveCount(4);
  await expect(inspector).not.toContainText("03 forestry");
  await expect(inspector).not.toContainText("extractor-moss-gel");
  await expect(inspector).not.toContainText("ui.technology.reason.");
  await expect(inspector.locator("progress")).toHaveCount(4);
  await expect(dialog.locator(".technology-pan-controls output")).toHaveCSS(
    "text-align", "center"
  );

  await page.keyboard.press("KeyP");
  await expect(dialog).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("technology-tree-v9-1920x1080.png"),
    animations: "disabled"
  });

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(canvas).toBeFocused();
  expect(consoleProblems).toEqual([]);
  expect(pageErrors).toEqual([]);
});
