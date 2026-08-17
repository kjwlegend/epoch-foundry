import { expect, test } from "@playwright/test";
import {
  cameraState,
  openBlockedFixture,
  positionValue,
  worldCellCenter
} from "./local-flow-diagnostic.fixture";

test.use({ viewport: { width: 1440, height: 900 } });

test("桌面诊断可显式定位并返回且不触发世界快捷键", async ({
  page
}) => {
  const fixture = await openBlockedFixture(page);

  const root = page.locator(".game-shell");
  const canvas = page.locator("canvas[data-world-ready]");
  const inspector = page.getByRole("complementary", {
    name: "建筑检查面板"
  });
  const diagnostic = page.getByRole("region", {
    name: "局部输出线路诊断"
  });
  const slots = diagnostic.locator("[data-flow-slot-index]");
  await expect(diagnostic).toBeVisible();
  await expect(slots).toHaveCount(3);
  await expect(
    diagnostic.locator('[aria-current="true"]')
  ).toHaveCount(1);
  await expect(
    diagnostic.locator('[data-flow-slot-index="1"]')
  ).toHaveAttribute("data-failure-reason", "target-full");
  await expect(
    diagnostic.locator('[data-flow-slot-index="1"]')
  ).toContainText("清理下游或增加分流");

  const inspectorBox = await inspector.boundingBox();
  const failureBox = await diagnostic
    .locator('[data-flow-slot-index="1"]')
    .boundingBox();
  const nextBox = await diagnostic
    .locator('[data-flow-slot-index="2"]')
    .boundingBox();
  expect(inspectorBox).not.toBeNull();
  expect(failureBox).not.toBeNull();
  expect(nextBox).not.toBeNull();
  if (!inspectorBox || !failureBox || !nextBox) {
    throw new Error("Inspector geometry is missing");
  }
  expect(failureBox.y + failureBox.height).toBeLessThanOrEqual(
    inspectorBox.y + inspectorBox.height + 1
  );
  expect(nextBox.y).toBeLessThan(
    inspectorBox.y + inspectorBox.height - 24
  );
  expect(await inspector.evaluate((element) => element.scrollTop)).toBe(
    0
  );

  const close = page.getByRole("button", {
    name: "关闭检查面板"
  });
  await expect(root).toHaveAttribute(
    "data-selected-position",
    positionValue(fixture.focusPosition)
  );
  await close.focus();
  await page.keyboard.press("Tab");
  await expect(
    diagnostic.locator('[data-flow-slot-index="0"]')
  ).toBeFocused();
  await page.keyboard.press("Tab");
  const failureSlot = diagnostic.locator(
    '[data-flow-slot-index="1"]'
  );
  await expect(failureSlot).toBeFocused();
  await expect(failureSlot).toHaveAttribute(
    "aria-label",
    /激活后定位此格/
  );
  await expect(inspector).toBeVisible();
  await expect(
    page.getByRole("complementary", {
      name: "世界格定位"
    })
  ).toHaveCount(0);
  await expect(root).toHaveAttribute(
    "data-inspection-focus-position",
    "-5,0"
  );

  for (const key of [
    "KeyR",
    "KeyF",
    "KeyP",
    "Digit1",
    "KeyQ",
    "Home",
    "Delete",
    "Escape"
  ]) {
    await page.keyboard.press(key);
  }
  await expect(failureSlot).toBeFocused();
  await expect(inspector).toBeVisible();
  await expect(
    page.getByRole("button", { name: "检查", exact: true })
  ).toHaveAttribute("aria-pressed", "true");
  const cameraBefore = await cameraState(canvas);

  for (const slot of await slots.all()) {
    const box = await slot.boundingBox();
    expect(box).not.toBeNull();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }

  await page.keyboard.press("Space");
  const locator = page.getByRole("complementary", {
    name: "世界格定位"
  });
  const returnButton = page.getByRole("button", {
    name: "返回诊断"
  });
  await expect(locator).toBeVisible();
  await expect(inspector).toHaveCount(0);
  await expect(locator).toHaveAttribute(
    "data-locator-slot-index",
    "1"
  );
  await expect(locator).toHaveAttribute(
    "data-locator-position",
    "-5,0"
  );
  await expect(locator).toContainText("B");
  await expect(locator).toContainText("接收格");
  await expect(locator).toContainText("第一故障");
  await expect(locator).toContainText("第一接收格已占用");
  await expect(returnButton).toBeFocused();
  await expect(root).toHaveAttribute(
    "data-selected-position",
    positionValue(fixture.focusPosition)
  );
  await expect(root).toHaveAttribute(
    "data-inspection-focus-position",
    "-5,0"
  );
  expect(await cameraState(canvas)).toEqual(cameraBefore);

  for (const key of [
    "KeyR",
    "KeyF",
    "KeyP",
    "Digit1",
    "KeyQ",
    "Home",
    "Delete",
    "Escape"
  ]) {
    await page.keyboard.press(key);
  }
  await expect(locator).toBeVisible();
  await expect(returnButton).toBeFocused();
  await expect(
    page.getByRole("button", { name: "检查", exact: true })
  ).toHaveAttribute("aria-pressed", "true");
  expect(await cameraState(canvas)).toEqual(cameraBefore);

  for (const action of [
    returnButton,
    page.getByRole("button", { name: "关闭检查" })
  ]) {
    const box = await action.boundingBox();
    expect(box).not.toBeNull();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }

  await returnButton.press("Enter");
  await expect(locator).toHaveCount(0);
  await expect(inspector).toBeVisible();
  await expect(failureSlot).toBeFocused();
  await expect(failureSlot).toContainText(
    "清理下游或增加分流"
  );
  await expect(root).toHaveAttribute(
    "data-inspection-focus-position",
    "-5,0"
  );
  expect(await cameraState(canvas)).toEqual(cameraBefore);

  await failureSlot.press("Space");
  const locatorClose = page.getByRole("button", {
    name: "关闭检查"
  });
  await expect(locatorClose).toBeVisible();
  await locatorClose.click();
  await expect(locator).toHaveCount(0);
  await expect(inspector).toHaveCount(0);
  await expect(root).not.toHaveAttribute(
    "data-selected-position"
  );
  await expect(root).not.toHaveAttribute(
    "data-inspection-focus-position"
  );
  expect(await cameraState(canvas)).toEqual(cameraBefore);
});

test("定位期间改选建筑会清除旧定位且不吞后续 blur", async ({
  page
}) => {
  await openBlockedFixture(page);
  const root = page.locator(".game-shell");
  const canvas = page.locator("canvas[data-world-ready]");
  const cameraBefore = await cameraState(canvas);
  const failureSlot = page.locator(
    '[data-flow-slot-index="1"]'
  );

  await failureSlot.click();
  await expect(
    page.getByRole("complementary", {
      name: "世界格定位"
    })
  ).toBeVisible();
  await expect(root).toHaveAttribute(
    "data-inspection-focus-position",
    "-5,0"
  );

  await page.getByRole("button", {
    name: "继续运行"
  }).click();
  await expect(page.getByTestId("pause-menu")).toBeHidden();

  const receiverPoint = await worldCellCenter(
    canvas,
    { x: -5, y: 0 }
  );
  await page.mouse.click(receiverPoint.x, receiverPoint.y);
  await expect(root).toHaveAttribute(
    "data-selected-position",
    "-5,0"
  );
  await expect(root).not.toHaveAttribute(
    "data-inspection-focus-position"
  );
  await expect(
    page.getByRole("complementary", {
      name: "世界格定位"
    })
  ).toHaveCount(0);
  await expect(
    page.getByRole("complementary", {
      name: "建筑检查面板"
    })
  ).toBeVisible();
  expect(await cameraState(canvas)).toEqual(cameraBefore);

  const currentSlot = page.locator(
    '[data-flow-slot-index="0"]'
  );
  await currentSlot.focus();
  await expect(root).toHaveAttribute(
    "data-inspection-focus-position",
    "-5,0"
  );
  await page.getByRole("button", {
    name: "关闭检查面板"
  }).focus();
  await expect(root).not.toHaveAttribute(
    "data-inspection-focus-position"
  );
});
