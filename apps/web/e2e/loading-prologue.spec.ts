import { expect, test } from "@playwright/test";

const MARKER_KEY =
  "epoch-foundry.presentation.loading-prologue.v1";

test.use({ viewport: { width: 1920, height: 1080 } });

test.beforeEach(async ({ page }) => {
  await page.addInitScript((key) => {
    window.localStorage.removeItem(key);
  }, MARKER_KEY);
});

async function readSlotCount(page: import("@playwright/test").Page) {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("epoch-foundry-save-g2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      if (!database.objectStoreNames.contains("save-slots")) return 0;
      const transaction = database.transaction("save-slots", "readonly");
      return await new Promise<number>((resolve, reject) => {
        const request = transaction.objectStore("save-slots").count();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally {
      database.close();
    }
  });
}

test("first new workshop presents all eight cards before explicit world entry", async ({
  page
}, testInfo) => {
  await page.clock.install();
  await page.goto("/play?intent=new&ref=loading-prologue-e2e");

  const prologue = page.getByTestId("loading-prologue");
  await expect(prologue).toBeVisible();
  await expect(prologue).toHaveAttribute("data-card-id", "P01");
  await expect(prologue.locator(".loading-prologue-art"))
    .toHaveAttribute("alt", /\S+/);
  await expect(page.getByTestId("loading-prologue-narration"))
    .not.toBeEmpty();
  await expect(page.getByTestId("loading-prologue-title"))
    .toHaveText("万城同辉");
  await expect(page.getByTestId("first-session-tutorial")).toHaveCount(0);
  expect(new URL(page.url()).searchParams.get("intent")).toBe("new");
  await expect(page.getByTestId("loading-prologue-enter")).toHaveCount(0);
  await expect(prologue.getByRole("button", {
    name: /上一页|下一页|Previous|Next/
  })).toHaveCount(0);
  const transitionNames = new Set<string>([
    await prologue.locator(".loading-prologue-art").evaluate(
      (element) => getComputedStyle(element).animationName
    )
  ]);

  for (let card = 2; card <= 8; card += 1) {
    await page.clock.runFor(5_050);
    await expect(prologue).toHaveAttribute(
      "data-card-id",
      `P${String(card).padStart(2, "0")}`
    );
    transitionNames.add(
      await prologue.locator(".loading-prologue-art").evaluate(
        (element) => getComputedStyle(element).animationName
      )
    );
  }
  expect(transitionNames.size).toBe(8);

  const enter = page.getByTestId("loading-prologue-enter");
  await expect(enter).toBeDisabled();
  await page.clock.runFor(5_050);
  await expect(enter).toBeEnabled({ timeout: 60_000 });
  await expect(page.getByTestId("loading-prologue-title"))
    .toHaveText("下一颗星种");
  await expect(page.getByTestId("loading-prologue-narration"))
    .toHaveText(
      "从火种到星种，七个时代的工业将被一步步重建。" +
      "终有一天，这座工厂会送出下一颗星种，让文明在另一片群星重新开始。"
    );
  await expect(prologue.locator(".loading-prologue-art")).toHaveAttribute(
    "alt",
    "由七段工业时代剪影组成的未来愿景从火种工坊延伸到一艘尚待建造、驶向群星的星种方舟。"
  );
  const narrationRegion = prologue.locator(".loading-prologue-narration");
  await expect(narrationRegion).toHaveAttribute(
    "aria-labelledby",
    "loading-prologue-title-P08"
  );
  await expect(narrationRegion).toHaveAttribute(
    "aria-describedby",
    "loading-prologue-narration-P08"
  );
  expect(new URL(page.url()).searchParams.get("intent")).toBe("new");
  expect(await page.evaluate((key) => localStorage.getItem(key), MARKER_KEY))
    .toBeNull();
  const preparedSlotCount = await readSlotCount(page);

  await page.screenshot({
    path: testInfo.outputPath("loading-prologue-p08-1920x1080.png"),
    animations: "disabled"
  });

  await page.clock.resume();
  await enter.click();
  await expect(page.locator('canvas[data-world-ready="true"]'))
    .toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("first-session-tutorial")).toBeVisible();
  await expect.poll(() => readSlotCount(page)).toBe(preparedSlotCount + 1);
  await expect.poll(() => new URL(page.url()).searchParams.get("intent"))
    .toBeNull();
  expect(JSON.parse(await page.evaluate(
    (key) => localStorage.getItem(key) ?? "null",
    MARKER_KEY
  ))).toMatchObject({
    version: 1,
    completed: true,
    familyId: "v5-loading-prologue-severance-comic-v1"
  });
});

test("audio publication failure stays fail-open while reduced-motion keeps DOM narration", async ({
  page
}) => {
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route(
    "**/assets/manifests/audio/general-background-music-v1.json",
    (route) => route.fulfill({ status: 503, body: "audio unavailable" })
  );
  await page.goto("/play?intent=new&ref=loading-prologue-audio-fail-open");

  const prologue = page.getByTestId("loading-prologue");
  await expect(prologue).toBeVisible();
  await expect(prologue.locator(".loading-prologue-art"))
    .toHaveAttribute("alt", /\S+/);
  await expect(page.getByTestId("loading-prologue-narration"))
    .not.toBeEmpty();
  await expect(prologue.locator(".loading-prologue-art")).toHaveCSS(
    "animation-name",
    "none"
  );

  for (let card = 2; card <= 8; card += 1) {
    await page.clock.runFor(5_050);
    await expect(prologue).toHaveAttribute(
      "data-card-id",
      `P${String(card).padStart(2, "0")}`
    );
  }
  await page.clock.runFor(5_050);
  await expect(page.getByTestId("loading-prologue-enter"))
    .toBeEnabled({ timeout: 60_000 });
});

test("prepared player locale keeps the complete English card copy together", async ({
  page
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("fluxloom.preferences", JSON.stringify({
      version: 2,
      locale: "en",
      renderProfile: "window",
      masterMuted: false,
      masterVolume: 0.45,
      sfxMuted: false,
      sfxVolume: 1,
      musicMuted: false,
      musicVolume: 0.45,
      musicAvailable: false,
      keybindings: {}
    }));
  });
  await page.goto("/play?intent=new&ref=loading-prologue-en");

  const prologue = page.getByTestId("loading-prologue");
  await expect(prologue).toHaveAttribute("data-card-id", "P01");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByTestId("loading-prologue-title"))
    .toHaveText("Ten Thousand Lights");
  await expect(page.getByTestId("loading-prologue-narration")).toHaveText(
    "Once, ten thousand cities shone at once across the stars. " +
    "One production network gave every resource a destination and every machine its next task."
  );
  await expect(prologue.locator(".loading-prologue-art")).toHaveAttribute(
    "alt",
    "Cities and orbital nodes glow across the stars, joined into a civilization network spanning many worlds."
  );
});

test("continue bypasses the presentation marker without forcing the prologue", async ({
  page
}) => {
  await page.goto("/play?intent=continue&ref=loading-prologue-continue");
  await expect(page.getByTestId("loading-prologue")).toHaveCount(0);
  await expect(page.locator('canvas[data-world-ready="true"]'))
    .toBeVisible({ timeout: 60_000 });
  expect(await page.evaluate((key) => localStorage.getItem(key), MARKER_KEY))
    .toBeNull();
});

test("manifest failure remains diagnostic and retry does not leave a second canvas", async ({
  page
}) => {
  let manifestRequests = 0;
  await page.route(
    "**/assets/manifests/v5-loading-prologue-severance-comic-v1.json",
    async (route) => {
      manifestRequests += 1;
      if (manifestRequests === 1) {
        await route.fulfill({ status: 503, body: "publication unavailable" });
      } else {
        await route.continue();
      }
    }
  );

  await page.goto("/play?intent=new&ref=loading-prologue-retry");
  await expect(page.getByRole("alert")).toContainText(
    /503|unavailable|不可用/
  );
  await page.getByRole("button", { name: /重试加载|Retry/ }).click();
  await expect(page.getByTestId("loading-prologue"))
    .toHaveAttribute("data-card-id", "P01", { timeout: 60_000 });
  await expect(page.locator("canvas")).toHaveCount(1);
  expect(new URL(page.url()).searchParams.get("intent")).toBe("new");
  expect(await page.evaluate((key) => localStorage.getItem(key), MARKER_KEY))
    .toBeNull();
});
