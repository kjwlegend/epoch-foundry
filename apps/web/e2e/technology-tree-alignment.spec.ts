import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1920, height: 1080 } });

test("Fireseed branch labels align with their technology rows", async ({
  page
}, testInfo) => {
  await page.goto("/play?intent=new");
  const canvas = page.locator('canvas[data-world-ready="true"]');
  await expect(canvas).toBeVisible();
  await canvas.focus();
  await page.keyboard.press("KeyT");

  const dialog = page.getByRole("dialog", { name: /科技树|Technology Tree/ });
  await expect(dialog).toBeVisible();
  for (const branchId of [
    "gathering",
    "construction",
    "materials",
    "logistics",
    "research"
  ]) {
    const label = dialog.locator(
      `.technology-branch-label[data-era-id="era.fireseed"]` +
      `[data-branch-id="${branchId}"]`
    );
    const firstNode = dialog.locator(
      `.technology-node[data-node-id^="technology.fireseed."]` +
      `[data-branch-id="${branchId}"]`
    ).first();
    const [labelBox, nodeBox] = await Promise.all([
      label.boundingBox(),
      firstNode.boundingBox()
    ]);
    expect(labelBox, `${branchId} label is visible`).not.toBeNull();
    expect(nodeBox, `${branchId} node row is visible`).not.toBeNull();
    expect(
      Math.abs(
        labelBox!.y + labelBox!.height / 2 -
        (nodeBox!.y + nodeBox!.height / 2)
      ),
      `${branchId} label and node row share a center line`
    ).toBeLessThanOrEqual(2);
  }

  await page.screenshot({
    path: testInfo.outputPath("technology-tree-branch-alignment-1920x1080.png"),
    animations: "disabled"
  });
});
