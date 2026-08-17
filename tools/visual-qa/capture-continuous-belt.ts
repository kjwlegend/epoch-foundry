import {
  execFileSync
} from "node:child_process";
import {
  createHash
} from "node:crypto";
import {
  mkdir,
  readFile,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import {
  chromium
} from "@playwright/test";
import {
  installVisualFixture,
  readInstalledVisualFixture
} from "./browser-fixture-storage";
import {
  createContinuousBeltFixture
} from "./continuous-belt-fixture";
import {
  applyExactCaptureZoom
} from "./capture-browser-state";

const origin =
  process.env.FLUXLOOM_ORIGIN ?? "http://127.0.0.1:5173";
const outputRoot = path.resolve(
  process.cwd(),
  process.env.FLUXLOOM_BELT_CAPTURE_ROOT ??
    "artifacts/visual-qa/r-belt-continuity-v1-20260731"
);
const sourceRoot = path.join(outputRoot, "sources");
const renderModes = [
  "cell-v0",
  "continuous-v1"
] as const;
const captureVariants = [
  {
    id: "desktop-zoom-100",
    filename: "belt-topology--desktop-zoom-100.png",
    zoom: 1
  },
  {
    id: "desktop-zoom-050",
    filename: "belt-density--desktop-zoom-050.png",
    zoom: 0.5
  },
  {
    id: "desktop-zoom-180",
    filename: "belt-corners--desktop-zoom-180.png",
    zoom: 1.8
  }
] as const;

interface CaptureEvidence {
  readonly renderMode: (typeof renderModes)[number];
  readonly variant: (typeof captureVariants)[number]["id"];
  readonly file: string;
  readonly sha256: string;
  readonly canvas: {
    readonly zoom: number;
    readonly worldX: number;
    readonly worldY: number;
    readonly screenWidth: number;
    readonly screenHeight: number;
  };
}

const fixture = createContinuousBeltFixture();
await mkdir(outputRoot, { recursive: true });
const browser = await chromium.launch({ headless: true });
const browserVersion = browser.version();

try {
  const captures: CaptureEvidence[] = [];
  const fixtureSha256 = createHash("sha256")
    .update(fixture.serialized)
    .digest("hex");

  for (const renderMode of renderModes) {
    const directory = path.join(sourceRoot, renderMode);
    await mkdir(directory, { recursive: true });
    const pageErrors: string[] = [];
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
      locale: "zh-CN",
      colorScheme: "dark",
      reducedMotion: "no-preference"
    });

    try {
      const page = await context.newPage();
      page.on("pageerror", (error) =>
        pageErrors.push(error.message)
      );

      await page.goto(`${origin}/@vite/client`);
      await ensureFixtureInstalled(page, renderMode);

      await page.goto(
        `${origin}/?visual-qa=1&blind=1&belt-art=${renderMode}`
      );
      await page
        .locator("canvas")
        .waitFor({ state: "visible" });
      await page.waitForFunction(
        () => {
          const root = document.documentElement;
          const canvas = document.querySelector("canvas");
          return (
            root.dataset.visualQaReady === "true" &&
            canvas?.dataset.worldReady === "true"
          );
        },
        undefined,
        { timeout: 30_000 }
      );

      const rootState = await page
        .locator("html")
        .evaluate((root) => ({
          tick: Number(root.dataset.visualQaTick),
          beltRenderMode: root.dataset.beltRenderMode
        }));
      if (rootState.tick !== fixture.tick) {
        throw new Error(
          `${renderMode} loaded tick ${rootState.tick}, expected ${fixture.tick}`
        );
      }
      if (rootState.beltRenderMode !== renderMode) {
        throw new Error(
          `${renderMode} requested but renderer reported ${rootState.beltRenderMode}`
        );
      }
      if (pageErrors.length > 0) {
        throw new Error(
          `${renderMode} page errors: ${pageErrors.join(
            " | "
          )}`
        );
      }

      for (const variant of captureVariants) {
        await applyExactCaptureZoom(page, variant.zoom);
        const screenshotPath = path.join(
          directory,
          variant.filename
        );
        await page.screenshot({
          path: screenshotPath,
          animations: "disabled",
          caret: "hide",
          scale: "css"
        });
        const screenshotBytes =
          await readFile(screenshotPath);
        const screenshotSha256 = createHash("sha256")
          .update(screenshotBytes)
          .digest("hex");
        const canvasState = await page
          .locator("canvas")
          .evaluate((canvas) => ({
            zoom: Number(canvas.dataset.worldZoom),
            worldX: Number(canvas.dataset.worldX),
            worldY: Number(canvas.dataset.worldY),
            screenWidth: Number(canvas.dataset.screenWidth),
            screenHeight: Number(canvas.dataset.screenHeight)
          }));
        captures.push({
          renderMode,
          variant: variant.id,
          file: path.relative(
            outputRoot,
            screenshotPath
          ),
          sha256: screenshotSha256,
          canvas: canvasState
        });
      }
    } finally {
      await context.close();
    }
  }

  const repository = repositoryIdentity();
  const packageJson = JSON.parse(
    await readFile(
      path.join(process.cwd(), "package.json"),
      "utf8"
    )
  ) as { readonly version?: string };

  await writeFile(
    path.join(outputRoot, "manifest.json"),
    `${JSON.stringify(
      {
        schemaVersion: 1,
        status: "captured-source-pair",
        formalBlindPair: false,
        readyForAnonymousPairing: true,
        ruleSet: "continuous-belt-visual-topology-v1",
        build: {
          packageVersion: packageJson.version ?? "unknown",
          gitCommit: repository.commit,
          dirty: repository.dirty
        },
        fixture: {
          id: fixture.id,
          seed: fixture.seed,
          tick: fixture.tick,
          sha256: fixtureSha256,
          buildingCount: fixture.buildingCount,
          itemCount: fixture.itemCount
        },
        capture: {
          viewport: { width: 1920, height: 1080 },
          deviceScaleFactor: 1,
          locale: "zh-CN",
          colorScheme: "dark",
          reducedMotion: "no-preference",
          animations: "disabled",
          browser: browserVersion,
          origin,
          captures
        },
        caveat:
          "Identity-bearing private source pair only. Anonymous pairing and independent evaluator scoring are required before any comparative claim; this is not human evidence."
      },
      null,
      2
    )}\n`,
    "utf8"
  );
  console.log(
    JSON.stringify({
      fixtureSha256,
      browserVersion,
      captures
    })
  );
} finally {
  await browser.close();
}

function repositoryIdentity(): {
  readonly commit: string | null;
  readonly dirty: boolean | null;
} {
  try {
    const commit = execFileSync(
      "git",
      ["rev-parse", "HEAD"],
      {
        cwd: process.cwd(),
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"]
      }
    ).trim();
    const status = execFileSync(
      "git",
      ["status", "--short"],
      {
        cwd: process.cwd(),
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"]
      }
    ).trim();
    return {
      commit: commit || null,
      dirty: status.length > 0
    };
  } catch {
    return {
      commit: null,
      dirty: null
    };
  }
}

async function ensureFixtureInstalled(
  page: import("@playwright/test").Page,
  renderMode: (typeof renderModes)[number]
): Promise<void> {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await installVisualFixture(
      page,
      fixture.serialized,
      fixture.id
    );
    const installed =
      await readInstalledVisualFixture(page);
    if (installed === fixture.serialized) return;
  }
  throw new Error(
    `${renderMode} fixture read-back is not canonical after 3 attempts`
  );
}
