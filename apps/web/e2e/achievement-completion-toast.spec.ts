import { expect, test, type Page } from "@playwright/test";
import { chooseBuildingFromCatalog } from "./build-catalog-actions";
import { worldCellCenter } from "./world-canvas-actions";

test.use({ viewport: { width: 1920, height: 1080 } });
// This real-world journey loads the complete Pixi atlas stack and performs a
// persistence reload. Keep feature assertions tight while allowing the shared
// runtime enough total setup time under asset-heavy local and CI runs.
test.describe.configure({ mode: "serial", timeout: 120_000 });

test("a real early completion appears below the calendar, updates Journal, and does not replay after restore", async ({
  page
}) => {
  const requests: string[] = [];
  const pageErrors: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/play?intent=new");
  const canvas = page.locator('canvas[data-world-ready="true"]');
  await expect(canvas).toBeVisible();

  await chooseBuildingFromCatalog(page, "运输轨");
  const placement = await worldCellCenter(page, { x: -5, y: 0 });
  await page.mouse.click(placement.x, placement.y);

  const toast = page.getByTestId("achievement-completion-toast");
  await expect(toast).toBeVisible({ timeout: 5_000 });
  await expect(toast.locator(".achievement-completion-toast-pane"))
    .toHaveCSS("opacity", "1", { timeout: 1_000 });
  const toastState = await toast.evaluate((root) => {
    const paneElement = root.querySelector<HTMLElement>(
      ".achievement-completion-toast-pane"
    );
    const shell = root.querySelector<HTMLElement>(
      ".achievement-completion-toast-shell"
    );
    const box = root.getBoundingClientRect();
    const style = paneElement ? getComputedStyle(paneElement) : null;
    return {
      role: root.getAttribute("role"),
      live: root.getAttribute("aria-live"),
      atomic: root.getAttribute("aria-atomic"),
      count: root.getAttribute("data-completion-count"),
      text: root.textContent,
      pointerEvents: getComputedStyle(root).pointerEvents,
      canvasFocused: document.activeElement === document.querySelector(
        'canvas[data-world-ready="true"]'
      ),
      genericAchievementNoticeVisible: document.body.textContent?.includes(
        "新成就已记入纪事（2）"
      ) ?? false,
      bounds: {
        x: Math.round(box.x),
        y: Math.round(box.y),
        width: Math.round(box.width),
        height: Math.round(box.height)
      },
      shellImage: shell ? getComputedStyle(shell).borderImageSource : "none",
      duration: style?.animationDuration,
      delay: style?.animationDelay
    };
  });
  await page.screenshot({
    path: "test-results/achievement-completion-toast-v1-1920x1080.png"
  });
  expect(toastState).toMatchObject({
    role: "status",
    live: "polite",
    atomic: "true",
    count: "2",
    text: expect.stringMatching(/成就已完成.*第一条脉络.*另有 1 项/s),
    pointerEvents: "none",
    canvasFocused: true,
    genericAchievementNoticeVisible: false,
    bounds: { x: 740, y: 76, width: 440, height: 96 },
    shellImage: expect.stringMatching(/^url\(/),
    duration: "0.24s, 0.24s",
    delay: "0s, 4.76s"
  });
  await page.keyboard.press("KeyJ");
  const journal = page.getByRole("dialog", {
    name: /个人纪元志|Personal Chronicle/
  });
  await expect(journal).toBeVisible();
  await expect(journal).toContainText(/2\s*\/\s*40/);
  await journal.getByRole("button", { name: /完成纪事|Completed chronicle/ })
    .click();
  await expect(journal.locator('[data-achievement-status="completed"]'))
    .toHaveCount(2);

  await expect.poll(() => readPersistedCompletionTotal(page)).toBe(2);
  await page.reload();
  await expect(canvas).toBeVisible();
  await expect(toast).toHaveCount(0);

  await canvas.focus();
  await page.keyboard.press("KeyJ");
  await expect(journal).toBeVisible();
  await expect(journal).toContainText(/2\s*\/\s*40/);
  await journal.getByRole("button", { name: /完成纪事|Completed chronicle/ })
    .click();
  await expect(journal.locator('[data-achievement-status="completed"]'))
    .toHaveCount(2);
  await expect(toast).toHaveCount(0);

  expect(requests.some((url) => new URL(url).pathname ===
    "/assets/manifests/v5-achievement-completion-toast-v1.json")).toBe(true);
  expect(requests.some((url) => new URL(url).pathname.endsWith(
    "/atlas.ui.v5-achievement-completion-toast-v1/ag05-runtime-handoff.json"
  ))).toBe(true);
  expect(requests.some((url) => new URL(url).pathname.endsWith(
    "/frames/ui-achievement-toast-frame-shell@1x.png"
  ))).toBe(true);
  expect(pageErrors).toEqual([]);
});

test("reduced motion presents the real completion with a static five-second frame", async ({
  page
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/play?intent=new");
  const canvas = page.locator('canvas[data-world-ready="true"]');
  await expect(canvas).toBeVisible();

  await chooseBuildingFromCatalog(page, "运输轨");
  const placement = await worldCellCenter(page, { x: -5, y: 0 });
  await page.mouse.click(placement.x, placement.y);

  const toast = page.getByTestId("achievement-completion-toast");
  await expect(toast).toBeVisible({ timeout: 5_000 });
  expect(await toast.evaluate((root) => {
    const paneElement = root.querySelector<HTMLElement>(
      ".achievement-completion-toast-pane"
    );
    const halo = root.querySelector<HTMLElement>(
      ".achievement-completion-toast-halo"
    );
    const staticHalo = root.querySelector<HTMLElement>(
      ".achievement-completion-toast-static"
    );
    if (!paneElement || !halo || !staticHalo) return null;
    const style = getComputedStyle(paneElement);
    return {
      transform: style.transform,
      duration: style.animationDuration,
      delay: style.animationDelay,
      halo: getComputedStyle(halo).display,
      staticHalo: getComputedStyle(staticHalo).display
    };
  })).toEqual({
    transform: "none",
    duration: "0.15s, 0.15s",
    delay: "0s, 4.85s",
    halo: "none",
    staticHalo: "block"
  });
});

async function readPersistedCompletionTotal(page: Page): Promise<number> {
  return page.evaluate(async () => {
    const read = <T>(request: IDBRequest<T>) =>
      new Promise<T>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    const open = indexedDB.open("fluxloom", 1);
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      const transaction = database.transaction(
        ["save-slots", "save-metadata"],
        "readonly"
      );
      const metadata = await read<{ readonly value: string }>(
        transaction.objectStore("save-metadata").get("active-slot-id")
      );
      const slot = await read<{ readonly canonical: string | null }>(
        transaction.objectStore("save-slots").get(metadata.value)
      );
      if (!slot.canonical) return -1;
      const save = JSON.parse(slot.canonical) as {
        readonly achievementState?: {
          readonly completed?: readonly unknown[];
        };
      };
      return save.achievementState?.completed?.length ?? -1;
    } finally {
      database.close();
    }
  });
}
