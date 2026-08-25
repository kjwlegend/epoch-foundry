import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

const FIRST_SCREEN_EVIDENCE = path.join(
  process.cwd(),
  "test-results/homepage-v0.1.2-first-screen-1920x1080.png"
);
const SECOND_SCREEN_EVIDENCE = path.join(
  process.cwd(),
  "test-results/homepage-v0.1.2-second-screen-1920x1080.png"
);
const LONGFORM_DESKTOP_EVIDENCE = path.join(
  process.cwd(),
  "test-results/homepage-longform-desktop-1920x1080.png"
);
const LONGFORM_NARROW_EVIDENCE = path.join(
  process.cwd(),
  "test-results/homepage-longform-narrow-390x844.png"
);

test.describe("public Epoch Foundry homepage", () => {
  test("mounts the concise centered H2 shell with exact actions", async ({
    page
  }) => {
    await page.goto("/");

    const shell = page.locator('[data-product-shell="public-homepage"]');
    const panel = page.locator('[data-homepage-centered-panel="true"]');
    await expect(shell).toBeVisible();
    await expect(panel).toBeVisible();
    await expect(page.getByRole("heading", {
      level: 1,
      name: "纪元工厂 EPOCH FOUNDRY"
    }))
      .toBeVisible();
    const logo = page.locator('[data-homepage-brand-logo="node-wordmark-png"]');
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute("alt", "纪元工厂 EPOCH FOUNDRY");
    await expect(logo).toHaveJSProperty("naturalWidth", 1425);
    await expect(logo).toHaveJSProperty("naturalHeight", 375);
    await expect(
      page.getByText("建造工厂。推动纪元。延续文明。", { exact: true })
    ).toBeVisible();
    await expect(
      page.getByText("从文明火种核心出发，建立一条真正运转的生产线。", {
        exact: true
      })
    ).toBeVisible();
    await expect(page.locator("[data-homepage-version]")).toHaveText("v0.1.2");
    await expect(page.getByRole("button", { name: "播放 BGM" })).toBeVisible();
    await expect(panel).not.toContainText("当前试玩");
    await expect(panel).not.toContainText("V5 目标");
    await expect(panel).not.toContainText("V5 概念画面");
    await expect(panel).not.toContainText("加入玩家社区");
    await expect(panel).not.toContainText("群链接整理中");

    const play = page.getByRole("link", { name: "试玩 Demo" });
    await expect(play).toHaveAttribute("href", "/play?intent=continue");
    await expect(page.getByRole("link", { name: "加入游戏群" })).toHaveAttribute(
      "href",
      "#game-community"
    );
  });

  test("preserves query and hash only on the playable CTA", async ({ page }) => {
    await page.goto("/?ref=campaign&focus=entry#cta");

    await expect(page.getByRole("link", { name: "试玩 Demo" })).toHaveAttribute(
      "href",
      "/play?ref=campaign&focus=entry&intent=continue#cta"
    );
    await expect(
      page.locator('[data-homepage-action="start-version"]')
    ).toHaveAttribute(
      "href",
      "/play?ref=campaign&focus=entry&intent=continue#cta"
    );
    await expect(
      page.locator('[data-homepage-action="longform-play"]')
    ).toHaveAttribute(
      "href",
      "/play?ref=campaign&focus=entry&intent=continue#cta"
    );
    await expect(page.getByRole("link", { name: "加入游戏群" })).toHaveAttribute(
      "href",
      "#game-community"
    );
  });

  test("uses responsive decorative artwork and a visually centered desktop panel", async ({
    page
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const background = page.locator('[data-homepage-background="h2-centered"]');
    await expect(background.locator("img")).toHaveAttribute("alt", "");
    await expect(background).toHaveAttribute("aria-hidden", "true");
    await expect(background.locator("source")).toHaveAttribute(
      "media",
      "(max-width: 719px)"
    );

    const shellBox = await page
      .locator("[data-homepage-first-screen]")
      .boundingBox();
    const panelBox = await page
      .locator('[data-homepage-centered-panel="true"]')
      .boundingBox();
    expect(shellBox).not.toBeNull();
    expect(panelBox).not.toBeNull();
    if (!shellBox || !panelBox) return;

    const shellCenterX = shellBox.x + shellBox.width / 2;
    const shellCenterY = shellBox.y + shellBox.height / 2;
    const panelCenterX = panelBox.x + panelBox.width / 2;
    const panelCenterY = panelBox.y + panelBox.height / 2;
    expect(Math.abs(panelCenterX - shellCenterX)).toBeLessThanOrEqual(2);
    expect(Math.abs(panelCenterY - shellCenterY)).toBeLessThanOrEqual(2);
    expect(panelBox.width).toBeGreaterThanOrEqual(560);
    expect(panelBox.width).toBeLessThanOrEqual(680);
    expect(panelBox.height).toBeLessThanOrEqual(710);
  });

  test("keeps the 1920x1080 hero intact and reveals the append-only v0.1.2 changelog", async ({
    page
  }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/");

    const firstScreen = page.locator("[data-homepage-first-screen]");
    const releaseScreen = page.locator(
      '[data-homepage-release-section="v0.1.2"]'
    );
    const firstBox = await firstScreen.boundingBox();
    const releaseBox = await releaseScreen.boundingBox();
    expect(firstBox).not.toBeNull();
    expect(releaseBox).not.toBeNull();
    if (!firstBox || !releaseBox) return;
    expect(firstBox.width).toBe(1920);
    expect(firstBox.height).toBeGreaterThanOrEqual(1080);
    expect(releaseBox.y).toBeGreaterThanOrEqual(1079);

    await page.screenshot({ path: FIRST_SCREEN_EVIDENCE });

    await releaseScreen.scrollIntoViewIfNeeded();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "从一簇火种开始，建造属于你的文明"
      })
    ).toBeVisible();
    await expect(
      page.getByText(
        "《纪元工厂》是一款关于自动化、探索与文明成长的工厂游戏。你会从一片未知的荒野出发，寻找资源、铺设传送带、点亮黑夜，让最初的小工坊一步步成长为跨越时代的文明网络。",
        { exact: true }
      )
    ).toBeVisible();
    await expect(page.getByRole("heading", { level: 3, name: "版本更新日志" }))
      .toBeVisible();
    await expect(
      page.locator("[data-homepage-release-feature]")
    ).toHaveCount(12);
    await expect(
      page.locator('[data-homepage-release-entry="v0.1.2"]')
    ).toContainText("工厂更顺滑，世界更清晰");
    await expect(
      page.locator('[data-homepage-release-entry="v0.1.1"]')
    ).toContainText("文明成长有了新的方向");
    await expect(
      page.locator('[data-homepage-release-entry="v0.1.1"]')
    ).toContainText("成长路线更新");
    await expect(
      page.locator('[data-homepage-release-entry="v0.1.0"]')
    ).toContainText("第一簇文明之火");
    for (const title of [
      "更丰富的科技方向",
      "火种时代专注建设",
      "为每种玩法留下空间",
      "一片等待开拓的世界",
      "自动化生产",
      "文明研究",
      "世界节律",
      "玩家工具"
    ]) {
      await expect(releaseScreen.getByText(title, { exact: true })).toBeVisible();
    }
    const versionCta = page.locator('[data-homepage-action="start-version"]');
    await expect(versionCta).toHaveAttribute("href", "/play?intent=continue");
    await versionCta.focus();
    await expect(versionCta).toBeFocused();
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1
        )
      )
      .toBe(true);

    await page.screenshot({ path: SECOND_SCREEN_EVIDENCE });
  });

  test("keeps pending community channels focusable without invented links", async ({
    page
  }) => {
    await page.goto("/");

    const section = page.locator("#game-community");
    await expect(section).toBeVisible();
    for (const name of ["Discord", "QQ 群", "微信群"]) {
      const channel = page.getByRole("link", { name });
      await expect(channel).toBeVisible();
      await expect(channel).toHaveAttribute("aria-disabled", "true");
      await expect(channel).toHaveAttribute("data-state", "link-pending");
      await channel.focus();
      await expect(channel).toBeFocused();
      await expect(channel).toHaveAttribute("href", "#game-community");
      await channel.evaluate((element) => (element as HTMLElement).click());
      expect(new URL(page.url()).hash).not.toBe("#game-community");
    }
  });

  test("starts the approved BGM only after a click and toggles pause", async ({
    page
  }) => {
    const requests = trackRequests(page);
    await page.goto("/");

    const music = page.getByRole("button", { name: "播放 BGM" });
    await expect(music).toHaveAttribute("aria-pressed", "false");
    expect(requests.filter(isBackgroundMusicRequest)).toEqual([]);

    await music.click();
    await expect(page.getByRole("button", { name: "暂停 BGM" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect
      .poll(() => requests.filter(isBackgroundMusicRequest).length)
      .toBeGreaterThanOrEqual(2);
    expect(requests.some((url) =>
      new URL(url).pathname ===
        "/assets/manifests/audio/general-background-music-v1.json"
    )).toBe(true);
    expect(requests.some((url) =>
      new URL(url).pathname.startsWith(
        "/assets/generated/audio/general-background-music-v1/"
      )
    )).toBe(true);

    await page.getByRole("button", { name: "暂停 BGM" }).click();
    await expect(page.getByRole("button", { name: "播放 BGM" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  test("is usable at 320px and 200% zoom without horizontal overflow", async ({
    page
  }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto("/");
    await page.evaluate(() => {
      document.documentElement.style.zoom = "2";
    });

    await expect(page.getByRole("heading", {
      level: 1,
      name: "纪元工厂 EPOCH FOUNDRY"
    }))
      .toBeVisible();
    await expect(page.getByRole("link", { name: "试玩 Demo" })).toBeVisible();
    await expect(page.getByRole("link", { name: "加入游戏群" })).toBeVisible();
    await expect(page.getByRole("link", { name: "微信群" })).toBeVisible();
    const releaseHeading = page.getByRole("heading", {
      level: 2,
      name: "从一簇火种开始，建造属于你的文明"
    });
    await releaseHeading.scrollIntoViewIfNeeded();
    await expect(releaseHeading).toBeVisible();
    const releaseCta = page.locator('[data-homepage-action="start-version"]');
    await releaseCta.focus();
    await expect(releaseCta).toBeFocused();
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1
        )
      )
      .toBe(true);
  });

  test(
    "does not initialize the playable runtime or request its game chunk on the homepage",
    async ({ page }) => {
      const requests = trackRequests(page);
      await installRouteBoundaryProbe(page);

      await page.goto("/");

      await expect(
        page.locator('[data-product-shell="public-homepage"]')
      ).toBeVisible();
      await expect(
        page.locator("canvas, .game-shell, [data-v5-play='true']")
      ).toHaveCount(0);
      await expect(page.locator('[data-testid="game-canvas-host"]')).toHaveCount(
        0
      );

      expect(requests.filter(isGameRequest)).toEqual([]);
      expect(requests.filter(isGameplayAtlasRequest)).toEqual([]);
      await expectRouteBoundaryProbe(page, {
        indexedDbOpen: 0,
        localStorageReads: 0,
        localStorageWrites: 0,
        sessionStorageReads: 0,
        sessionStorageWrites: 0
      });
    }
  );

  test("renders the longform desktop story and keeps anchor focus deterministic", async ({
    page
  }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.goto("/");
    const core = page.locator("#core-loop");
    await core.scrollIntoViewIfNeeded();
    await expect(page.getByRole("heading", {
      level: 2,
      name: "从一片森林开始，亲手点亮一座文明"
    })).toBeVisible();
    for (const sectionId of [
      "core-loop",
      "eras",
      "resources",
      "world-rhythm",
      "progression",
      "changelog",
      "play"
    ]) {
      await expect(page.locator(`#${sectionId}`)).toBeAttached();
    }

    await page.screenshot({ path: LONGFORM_DESKTOP_EVIDENCE });

    await page.getByRole("link", { name: "资源与物流", exact: true }).click();
    await expect(page.locator("#resources-title")).toBeFocused();
    await expect(page).toHaveURL(/#resources$/);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("supports reduced motion and a keyboard-scrollable seven-era rail", async ({
    page
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(() => {
      const original = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = function (options?: boolean | ScrollIntoViewOptions) {
        (window as Window & { __homepageScrollBehavior?: ScrollBehavior }).__homepageScrollBehavior =
          typeof options === "object" ? options.behavior : undefined;
        return original.call(this, options);
      };
    });
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.goto("/");
    await page.getByRole("link", { name: "文明时代", exact: true }).click();
    await expect(page.locator("#eras-title")).toBeFocused();
    await expect
      .poll(() => page.evaluate(() => (
        window as Window & { __homepageScrollBehavior?: ScrollBehavior }
      ).__homepageScrollBehavior))
      .toBe("auto");

    const rail = page.locator("#homepage-era-rail");
    await expect(rail).toBeVisible();
    await expect(page.getByRole("button", { name: "上一个时代" })).toBeVisible();
    await expect(page.getByRole("button", { name: "下一个时代" })).toBeVisible();
    const before = await rail.evaluate((element) => element.scrollLeft);
    await rail.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => rail.evaluate((element) => element.scrollLeft)).toBeGreaterThan(before);
    await expect(page.locator(".homepage-era-text-list")).toBeAttached();
    await expect
      .poll(() => page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1
      ))
      .toBe(true);

    await page.screenshot({ path: LONGFORM_NARROW_EVIDENCE });
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});

interface RouteBoundaryProbe {
  readonly indexedDbOpen: number;
  readonly localStorageReads: number;
  readonly localStorageWrites: number;
  readonly sessionStorageReads: number;
  readonly sessionStorageWrites: number;
}

function trackRequests(page: Page): string[] {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  return requests;
}

async function installRouteBoundaryProbe(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const probe: RouteBoundaryProbe = {
      indexedDbOpen: 0,
      localStorageReads: 0,
      localStorageWrites: 0,
      sessionStorageReads: 0,
      sessionStorageWrites: 0
    };
    Object.defineProperty(window, "__epochFoundryRouteBoundaryProbe", {
      configurable: true,
      value: probe
    });

    const indexedDbOpen = IDBFactory.prototype.open;
    Object.defineProperty(IDBFactory.prototype, "open", {
      configurable: true,
      value: function (this: IDBFactory, name: string, version?: number) {
        probe.indexedDbOpen += 1;
        return version === undefined
          ? indexedDbOpen.call(this, name)
          : indexedDbOpen.call(this, name, version);
      }
    });

    const storageGetItem = Storage.prototype.getItem;
    const storageSetItem = Storage.prototype.setItem;
    const localStorage = window.localStorage;
    const sessionStorage = window.sessionStorage;
    Object.defineProperty(Storage.prototype, "getItem", {
      configurable: true,
      value: function (this: Storage, key: string) {
        if (this === localStorage) probe.localStorageReads += 1;
        if (this === sessionStorage) probe.sessionStorageReads += 1;
        return storageGetItem.call(this, key);
      }
    });
    Object.defineProperty(Storage.prototype, "setItem", {
      configurable: true,
      value: function (this: Storage, key: string, value: string) {
        if (this === localStorage) probe.localStorageWrites += 1;
        if (this === sessionStorage) probe.sessionStorageWrites += 1;
        return storageSetItem.call(this, key, value);
      }
    });
  });
}

async function expectRouteBoundaryProbe(
  page: Page,
  expected: RouteBoundaryProbe
): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const probe = (
          window as Window & {
            __epochFoundryRouteBoundaryProbe?: RouteBoundaryProbe;
          }
        ).__epochFoundryRouteBoundaryProbe;
        return probe ?? null;
      })
    )
    .toEqual(expected);
}

function isGameRequest(rawUrl: string): boolean {
  const url = new URL(rawUrl);
  const target = `${url.pathname}${url.search}`;
  return [
    "/src/bootstrap/mount-app",
    "/src/styles/index.css",
    "/src/application/",
    "/src/presentation/",
    "/src/ui/",
    "game-runtime",
    "/application/session/",
    "/node_modules/.vite/deps/pixi",
    "fluxloom_sim"
  ].some((marker) => target.includes(marker));
}

function isBackgroundMusicRequest(rawUrl: string): boolean {
  const pathname = new URL(rawUrl).pathname;
  return (
    pathname === "/assets/manifests/audio/general-background-music-v1.json" ||
    pathname.startsWith(
      "/assets/generated/audio/general-background-music-v1/"
    )
  );
}

function isGameplayAtlasRequest(rawUrl: string): boolean {
  return new URL(rawUrl).pathname.startsWith("/assets/generated/atlases/");
}
