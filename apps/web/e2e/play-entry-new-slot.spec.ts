import { expect, test } from "@playwright/test";

test("/play intent=new creates one distinct active slot and consumes only intent", async ({
  page
}) => {
  await page.goto("/play?ref=campaign&intent=new#new-slot");
  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready",
    "true"
  );
  await expect
    .poll(() => new URL(page.url()).search)
    .toBe("?ref=campaign");
  expect(new URL(page.url()).hash).toBe("#new-slot");

  await page
    .getByRole("button", { name: /设置|Settings/ })
    .click();
  const settings = page.getByRole("dialog", { name: /设置|Settings/ });
  await expect(settings).toBeVisible();
  await expect(settings.locator(".save-slot")).toHaveCount(2);
  await expect(settings.locator(".save-slot.is-active")).toContainText(
    "New Workshop"
  );

  await page.keyboard.press("Escape");
  await expect(settings).toBeHidden();
  await page.reload();
  await expect(page.locator("canvas[data-world-ready]")).toHaveAttribute(
    "data-world-ready",
    "true"
  );
  expect(new URL(page.url()).search).toBe("?ref=campaign");
});
