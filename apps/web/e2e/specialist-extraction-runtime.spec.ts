import { expect, test, type Page } from "@playwright/test";
import {
  FORESTRY_ANCHOR,
  openSpecialistFixture,
  readActiveSave,
  worldCellCenter
} from "./specialist-extraction.fixture";
import {
  chooseBuildingFromCatalog
} from "./build-catalog-actions";

test("满 FIFO 接通正式运输线后恢复周期并写回 V7", async ({
  page
}) => {
  test.slow();
  await openSpecialistFixture(page, "forestry-queue-full");
  await page.keyboard.press("KeyQ");
  await clickCell(page, { x: -7, y: 1 });

  const inspector = page.getByRole("complementary", {
    name: "建筑检查面板"
  });
  const queue = inspector.locator(".extractor-queue");
  await expect(page.locator(".game-shell")).toHaveAttribute(
    "data-selected-position",
    "-6,0"
  );
  await expect(queue).toHaveAttribute("data-queue-state", "full");
  await expect(queue).toContainText("3 / 3");
  await expect(queue).toContainText("队首：木材");
  await expect(queue).toContainText("清理箭头所指输出格");
  const before = await forestryState(page);
  expect(before.outputQueue).toHaveLength(3);
  expect(before.sourceStates).toEqual([
    { position: FORESTRY_ANCHOR, cycleTicks: 0 }
  ]);

  await chooseBuildingFromCatalog(page, "运输轨");
  await clickCell(page, { x: -5, y: 0 });
  const start = await worldCellCenter(page, { x: -5, y: 0 });
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (let x = -4; x <= -1; x += 1) {
    const point = await worldCellCenter(page, { x, y: 0 });
    await page.mouse.move(point.x, point.y, { steps: 3 });
  }
  await page.mouse.up();

  await page.keyboard.press("KeyQ");
  await clickCell(page, { x: -7, y: 1 });
  await expect(queue).not.toHaveAttribute(
    "data-queue-state",
    "full"
  );
  await expect
    (
      inspector.getByRole("progressbar", {
        name: /林地周期进度/
      })
    )
    .not.toHaveAttribute("aria-valuenow", "0");

  await chooseBuildingFromCatalog(page, "运输轨");
  await clickCell(page, { x: -5, y: 0 });
  await expect
    .poll(async () => {
      const state = await forestryState(page);
      return (
        state.outputQueue.length < 3 &&
        (state.sourceStates[0]?.cycleTicks ?? 0) > 0
      );
    })
    .toBe(true);
  const recovered = await forestryState(page);
  expect(recovered.outputQueue.length).toBeLessThan(3);
  expect(recovered.sourceStates[0]?.cycleTicks).toBeGreaterThan(0);

  await page.keyboard.press("KeyQ");
  await clickCell(page, { x: -7, y: 1 });
  await expect(queue).not.toHaveAttribute(
    "data-queue-state",
    "full"
  );
  await expect(
    inspector.getByRole("progressbar", {
      name: /林地周期进度/
    })
  ).not.toHaveAttribute("aria-valuenow", "0");
  const persisted = await readActiveSave(page);
  expect(persisted.schemaVersion).toBe(7);
  expect(persisted.buildings).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        buildingId: "building.extractor.forestry",
        position: FORESTRY_ANCHOR
      }),
      expect.objectContaining({
        buildingId: "building.belt",
        position: { x: -5, y: 0 }
      })
    ])
  );
});

test.describe("1440×900 desktop keyboard path", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("建造工具下按住 Space 拖动只平移相机而不放置", async ({
    page
  }) => {
    await openSpecialistFixture(page);
    const canvas = page.locator("canvas[data-world-ready]");
    const preview = page.getByRole("region", {
      name: "当前格位操作预览"
    });
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    if (!box) throw new Error("World canvas is missing");
    await page.mouse.move(
      box.x + box.width / 2,
      box.y + box.height / 2
    );
    await canvas.focus();
    await page.keyboard.press("Digit3");
    await moveKeyboardCursorTo(page, FORESTRY_ANCHOR);
    await expect(preview).toHaveAttribute(
      "data-preview-allowed",
      "true"
    );
    const beforeWorldX = Number(
      await canvas.getAttribute("data-world-x")
    );

    await page.keyboard.down("Space");
    await page.mouse.down();
    await page.mouse.move(
      box.x + box.width / 2 + 64,
      box.y + box.height / 2 + 24,
      { steps: 4 }
    );
    await page.mouse.up();
    await page.keyboard.up("Space");

    await expect
      .poll(async () =>
        Number(await canvas.getAttribute("data-world-x"))
      )
      .not.toBe(beforeWorldX);
    await expect(preview).toHaveAttribute(
      "data-preview-allowed",
      "true"
    );
    const save = await readActiveSave(page);
    expect(
      save.buildings.some(
        ({ buildingId }) =>
          buildingId === "building.extractor.forestry"
      )
    ).toBe(false);
  });

  test("全键盘完成林场预览、旋转、放置、次级格检查与拆除", async ({
    page
  }) => {
    await openSpecialistFixture(page);
    const canvas = page.locator("canvas[data-world-ready]");
    const shell = page.locator(".game-shell");
    const selectedBuilding = page.locator(
      ".selected-build-tool"
    );
    const cursor = page.getByTestId("keyboard-grid-cursor");
    const preview = page.getByRole("region", {
      name: "当前格位操作预览"
    });
    await expect(canvas).toHaveAttribute(
      "aria-keyshortcuts",
      [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Enter",
        "Space",
        "R",
        "Q",
        "Escape",
        "1",
        "2",
        "3",
        "4",
        "5",
        "X",
        "Delete",
        "H",
        "P",
        "F",
        "Home"
      ].join(" ")
    );

    await canvas.focus();
    await page.keyboard.press("Digit3");
    await expect(selectedBuilding).toContainText("林场");
    await moveKeyboardCursorTo(page, FORESTRY_ANCHOR);
    await expect(cursor).toBeVisible();
    await expect(cursor).toHaveAttribute(
      "data-grid-position",
      "-6,0"
    );

    await page.keyboard.press("KeyR");
    await expect(preview).toBeVisible();
    await expect(preview).toHaveAttribute(
      "data-preview-allowed",
      "true"
    );
    const point = await worldCellCenter(page, FORESTRY_ANCHOR);
    const cursorBox = await cursor.boundingBox();
    expect(cursorBox).not.toBeNull();
    expect(
      Math.abs(
        (cursorBox?.x ?? 0) +
          (cursorBox?.width ?? 0) / 2 -
          point.x
      )
    ).toBeLessThan(2);
    expect(
      Math.abs(
        (cursorBox?.y ?? 0) +
          (cursorBox?.height ?? 0) / 2 -
          point.y
      )
    ).toBeLessThan(2);

    await page.keyboard.press("Enter");

    await expect
      .poll(async () => {
        const save = await readActiveSave(page);
        return save.buildings.find(
          ({ buildingId }) =>
            buildingId === "building.extractor.forestry"
        );
      })
      .toMatchObject({
        buildingId: "building.extractor.forestry",
        position: FORESTRY_ANCHOR,
        direction: 2
      });

    await page.keyboard.press("KeyQ");
    await moveKeyboardCursorTo(page, { x: -7, y: -1 });
    await expect(cursor).toHaveAttribute(
      "data-grid-position",
      "-7,-1"
    );
    await page.keyboard.press("Space");
    await expect(shell).toHaveAttribute(
      "data-selected-position",
      "-6,0"
    );
    const inspector = page.getByRole("complementary", {
      name: "建筑检查面板"
    });
    await expect(inspector).toHaveAttribute(
      "data-inspector-position",
      "-6,0"
    );
    await expect(inspector).toContainText("林场");

    await page.keyboard.press("Digit4");
    await expect(preview).toHaveAttribute(
      "data-preview-mode",
      "demolish"
    );
    await expect(preview).toHaveAttribute(
      "data-preview-allowed",
      "true"
    );
    await page.keyboard.press("Enter");
    await expect
      .poll(async () => {
        const save = await readActiveSave(page);
        return save.buildings.some(
          ({ buildingId }) =>
            buildingId === "building.extractor.forestry"
        );
      })
      .toBe(false);
  });
});

async function moveKeyboardCursorTo(
  page: Page,
  target: { readonly x: number; readonly y: number }
): Promise<void> {
  const shell = page.locator(".game-shell");
  await expect
    .poll(() => shell.getAttribute("data-keyboard-cursor-position"))
    .not.toBeNull();
  const raw = await shell.getAttribute(
    "data-keyboard-cursor-position"
  );
  if (!raw) throw new Error("Keyboard cursor is missing");
  const [rawX, rawY] = raw.split(",");
  let x = Number(rawX);
  let y = Number(rawY);
  if (!Number.isInteger(x) || !Number.isInteger(y)) {
    throw new Error(`Invalid keyboard cursor: ${raw}`);
  }
  while (x > target.x) {
    await page.keyboard.press("ArrowLeft");
    x -= 1;
  }
  while (x < target.x) {
    await page.keyboard.press("ArrowRight");
    x += 1;
  }
  while (y > target.y) {
    await page.keyboard.press("ArrowUp");
    y -= 1;
  }
  while (y < target.y) {
    await page.keyboard.press("ArrowDown");
    y += 1;
  }
  await expect(shell).toHaveAttribute(
    "data-keyboard-cursor-position",
    `${target.x},${target.y}`
  );
}

async function forestryState(page: Page) {
  const save = await readActiveSave(page);
  const building = save.buildings.find(
    ({ buildingId }) =>
      buildingId === "building.extractor.forestry"
  );
  if (!building || building.kind !== "extractor") {
    throw new Error("Forestry extractor is missing");
  }
  return building;
}

async function clickCell(
  page: Page,
  position: { readonly x: number; readonly y: number }
): Promise<void> {
  const point = await worldCellCenter(page, position);
  await page.mouse.click(point.x, point.y);
}
