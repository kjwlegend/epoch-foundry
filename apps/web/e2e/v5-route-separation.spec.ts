import { expect, test, type Page } from "@playwright/test";

test.describe("V5 route separation", () => {
  test("unknown paths stay in the public not-found shell", async ({ page }) => {
    const requests = trackRequests(page);
    await installRouteBoundaryProbe(page);

    await page.goto("/does-not-exist?intent=new#missing");

    await expect(page.locator('[data-public-route="not-found"]')).toBeVisible();
    await expect(page.locator('[data-product-shell]')).toHaveCount(0);
    await expect(page.locator("canvas, .game-shell, [data-v5-play='true']")).toHaveCount(0);
    expect(requests.filter(isGameRequest)).toEqual([]);
    await expectRouteBoundaryProbe(page, {
      indexedDbOpen: 0,
      localStorageReads: 0,
      localStorageWrites: 0,
      sessionStorageReads: 0,
      sessionStorageWrites: 0
    });
  });

  test("/play is the only route that mounts the formal playable entry", async ({
    page
  }) => {
    await page.goto("/play");

    await expect(page.locator('main.game-shell[data-v5-play="true"]')).toHaveCount(1);
    await expect(page.locator('[data-v5-play="true"]')).toHaveCount(1);
    await expect(page.locator('canvas[data-world-ready="true"]')).toBeVisible();
    await expect(page.locator('canvas[data-world-ready="true"]')).toHaveCount(1);
    await expect(
      page.locator(
        [
          '[data-product-shell]',
          '.minimal-product-shell',
          '.minimal-product-shell__card',
          '.loom-status-beam',
          '.tool-dock',
          '.tutorial-panel'
        ].join(", ")
      )
    ).toHaveCount(0);

    const activatedMarkers = await page.locator("html").evaluate((element) =>
      Array.from(element.attributes)
        .filter(({ name, value }) => {
          const marker = `${name}=${value}`.toLowerCase();
          return [
            "visual-qa",
            "runtime-benchmark",
            "candidate",
            "procedural",
            "machine-art",
            "extractor-art",
            "specialist-art",
            "belt-art",
            "ui-shell"
          ].some((forbidden) => marker.includes(forbidden));
        })
        .map(({ name, value }) => `${name}=${value}`)
    );
    expect(activatedMarkers).toEqual([]);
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
