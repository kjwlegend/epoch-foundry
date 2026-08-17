import {
  mkdir,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, type Browser, type Page } from "@playwright/test";
import {
  DEFAULT_UI_SHELL_ATLAS_ROOT,
  DEFAULT_UI_SHELL_MANIFEST_PATH
} from "./build-ui-shell-atlas";
import { writeUiShellContentSafetyEvidence } from "./ui-shell-atlas-content-safety";
import { renderUiShellQaCase } from "./ui-shell-atlas-contact-sheet-browser";
import {
  UI_SHELL_QA_BACKGROUNDS,
  assertUiShellQaManifest,
  uiShellQaCases,
  type UiShellQaAsset,
  type UiShellQaManifest
} from "./ui-shell-atlas-contact-sheet-model";
import { measureUiShellQaRender } from "./ui-shell-atlas-contact-sheet-metrics";
import {
  writeUiShellQaContactSheet,
  writeUiShellQaDraftDecision,
  writeUiShellQaHashLedger,
  type UiShellQaVisualCard
} from "./ui-shell-atlas-contact-sheet-output";
import { decodeUiShellPng } from "./ui-shell-atlas-png";
import { verifyUiShellSourceRasterParity } from "./ui-shell-atlas-source-parity";
import { validateUiShellGeneratedSet } from "./ui-shell-atlas-validation";

const OUTPUT_ROOT = path.resolve(
  "artifacts/visual-qa/r-ui-shell-atlas-u3-20260802"
);
const WORLD_BACKGROUND_PATH = path.resolve(
  "artifacts/visual-qa/baseline-desktop-default-20260731/1440x900-01-default-runtime.png"
);

export async function generateUiShellAtlasContactSheet(): Promise<void> {
  await validateUiShellGeneratedSet({
    outputRoot: DEFAULT_UI_SHELL_ATLAS_ROOT,
    manifestPath: DEFAULT_UI_SHELL_MANIFEST_PATH
  });
  const manifestValue = JSON.parse(
    await readFile(DEFAULT_UI_SHELL_MANIFEST_PATH, "utf8")
  ) as unknown;
  assertUiShellQaManifest(manifestValue);
  const manifest: UiShellQaManifest = manifestValue;
  const worldBackgroundDataUrl = toDataUrl(
    await readFile(WORLD_BACKGROUND_PATH)
  );
  const atlasBytes = new Map<1 | 2, Buffer>();
  const atlasPixels = new Map<1 | 2, ReturnType<typeof decodeUiShellPng>>();
  for (const density of [1, 2] as const) {
    const entry = requiredAtlas(manifest, density);
    const bytes = await readFile(path.resolve(entry.file));
    atlasBytes.set(density, bytes);
    atlasPixels.set(density, decodeUiShellPng(bytes));
  }

  await rm(OUTPUT_ROOT, { recursive: true, force: true });
  await mkdir(path.join(OUTPUT_ROOT, "renders"), { recursive: true });
  await mkdir(path.join(OUTPUT_ROOT, "contact-sheets"), { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const sourceParity = await verifyUiShellSourceRasterParity(
      page,
      manifest,
      atlasPixels
    );
    const renderMetrics = [];
    for (const asset of manifest.assets) {
      const cards: UiShellQaVisualCard[] = [];
      for (const target of uiShellQaCases(asset)) {
        if (!target.valid) {
          renderMetrics.push({
            assetId: asset.assetId,
            target,
            rejectedByContract: true
          });
          continue;
        }
        for (const background of ["transparent", ...UI_SHELL_QA_BACKGROUNDS] as const) {
          const render = await renderUiShellQaCase(page, {
            atlasDataUrl: toDataUrl(requiredValue(atlasBytes.get(1), "@1x atlas")),
            asset,
            target,
            background,
            density: 1,
            worldDataUrl: worldBackgroundDataUrl
          });
          const outputFile = path.join(
            OUTPUT_ROOT,
            "renders",
            safeName(asset.assetId),
            `${target.id}--${background}.png`
          );
          await mkdir(path.dirname(outputFile), { recursive: true });
          await writeFile(outputFile, Buffer.from(render.pngBase64, "base64"));
          const metrics = measureUiShellQaRender({
            rgba: Buffer.from(render.rgbaBase64, "base64"),
            width: render.pixelWidth,
            height: render.pixelHeight,
            asset,
            target,
            background,
            atlas: requiredValue(atlasPixels.get(1), "@1x decoded atlas"),
            density: 1,
            outputScale: 1
          });
          renderMetrics.push({
            assetId: asset.assetId,
            target,
            background,
            file: path.relative(OUTPUT_ROOT, outputFile),
            metrics
          });
          if (background !== "transparent") {
            cards.push({
              title: `${asset.assetId} / ${target.id} / ${background}`,
              detail: `${target.width}×${target.height}`,
              dataUrl: `data:image/png;base64,${render.pngBase64}`
            });
          }
        }
      }
      await writeUiShellQaContactSheet(
        page,
        asset.assetId,
        cards,
        path.join(
          OUTPUT_ROOT,
          "contact-sheets",
          `${safeName(asset.assetId)}--matrix.png`
        )
      );
    }
    const scaleMetrics = await renderScaleMatrix(
      browser,
      manifest,
      atlasBytes,
      atlasPixels
    );
    const contentSafety = await writeUiShellContentSafetyEvidence({
      browser,
      page,
      manifest,
      atlas2x: requiredValue(atlasBytes.get(2), "@2x atlas"),
      outputRoot: OUTPUT_ROOT
    });
    const metrics = {
      roundId: "r-ui-shell-atlas-u3-20260802",
      generatedAt: new Date().toISOString(),
      renderer: {
        chromium: browser.version(),
        playwright: "1.61.1"
      },
      sourceParity,
      renderMetrics,
      scaleMetrics,
      contentSafety,
      budgets: manifest.atlases.map((atlas) => ({
        density: atlas.density,
        decodedGpuBytes: atlas.decodedGpuBytes,
        downloadBytes: atlas.downloadBytes
      })),
      runtimeApproved: false
    };
    await writeFile(
      path.join(OUTPUT_ROOT, "qa-metrics.json"),
      `${JSON.stringify(metrics, null, 2)}\n`
    );
    await writeUiShellQaDraftDecision(OUTPUT_ROOT, metrics);
    await writeUiShellQaHashLedger(OUTPUT_ROOT);
  } finally {
    await browser.close();
  }
}

async function renderScaleMatrix(
  browser: Browser,
  manifest: UiShellQaManifest,
  atlasBytes: ReadonlyMap<1 | 2, Buffer>,
  atlasPixels: ReadonlyMap<1 | 2, ReturnType<typeof decodeUiShellPng>>
) {
  const asset = requiredValue(
    manifest.assets.find((candidate) => candidate.assetId === "ui.frame.modal"),
    "modal asset"
  );
  const target = requiredValue(
    uiShellQaCases(asset).find((candidate) => candidate.id === "minimum"),
    "modal minimum target"
  );
  const effectiveScales = [0.5, 1, 1.25, 1.5, 1.8, 2, 3, 4] as const;
  const cards: UiShellQaVisualCard[] = [];
  const records = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    for (const effectiveScale of effectiveScales) {
      const density = effectiveScale > 1 ? 2 : 1;
      const render = await renderUiShellQaCase(page, {
        atlasDataUrl: toDataUrl(requiredValue(atlasBytes.get(density), "density atlas")),
        asset,
        target,
        background: "deep",
        density,
        outputScale: effectiveScale
      });
      const metrics = measureUiShellQaRender({
        rgba: Buffer.from(render.rgbaBase64, "base64"),
        width: render.pixelWidth,
        height: render.pixelHeight,
        asset,
        target,
        background: "deep",
        atlas: requiredValue(atlasPixels.get(density), "density atlas pixels"),
        density,
        outputScale: effectiveScale
      });
      cards.push({
        title: `effective scale ${effectiveScale} / @${density}x`,
        detail: `${render.pixelWidth}×${render.pixelHeight}`,
        dataUrl: `data:image/png;base64,${render.pngBase64}`
      });
      records.push({ effectiveScale, density, metrics });
    }
    await writeUiShellQaContactSheet(
      page,
      "DPR and zoom effective-scale raster matrix",
      cards,
      path.join(OUTPUT_ROOT, "contact-sheets", "effective-scale-matrix.png")
    );
    return records;
  } finally {
    await page.close();
  }
}

function requiredAtlas(manifest: UiShellQaManifest, density: 1 | 2) {
  return requiredValue(
    manifest.atlases.find((candidate) => candidate.density === density),
    `@${density}x manifest atlas`
  );
}

function requiredValue<T>(value: T | undefined, label: string): T {
  if (value === undefined) throw new Error(`Missing ${label}`);
  return value;
}

function toDataUrl(bytes: Buffer): string {
  return `data:image/png;base64,${bytes.toString("base64")}`;
}

function safeName(value: string): string {
  return value.replace(/[^a-z0-9.-]+/gi, "-");
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  await generateUiShellAtlasContactSheet();
  console.log(JSON.stringify({ outputRoot: OUTPUT_ROOT, runtimeApproved: false }, null, 2));
}
