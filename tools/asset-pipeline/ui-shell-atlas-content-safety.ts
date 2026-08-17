import {
  mkdir,
  readFile
} from "node:fs/promises";
import path from "node:path";
import type { Browser, Page } from "@playwright/test";
import { renderUiShellQaCase } from "./ui-shell-atlas-contact-sheet-browser";
import type {
  UiShellQaAsset,
  UiShellQaManifest
} from "./ui-shell-atlas-contact-sheet-model";
import {
  writeUiShellQaContactSheet,
  type UiShellQaVisualCard
} from "./ui-shell-atlas-contact-sheet-output";
import {
  renderUiShellContentPage,
  type UiShellContentSurface
} from "./ui-shell-atlas-content-page";

const SURFACE_TARGETS = [
  { caseId: "loom-content", assetId: "ui.frame.loom-beam", width: 1024, height: 64 },
  { caseId: "modal-content", assetId: "ui.frame.modal", width: 640, height: 480 },
  { caseId: "docked-content", assetId: "ui.frame.panel-docked", width: 360, height: 520 },
  { caseId: "floating-content", assetId: "ui.frame.panel-floating", width: 420, height: 180 },
  { caseId: "floating-minimum-copy", assetId: "ui.frame.panel-floating", width: 200, height: 96 },
  { caseId: "toast-content", assetId: "ui.frame.toast", width: 420, height: 80 },
  { caseId: "tooltip-content", assetId: "ui.frame.tooltip", width: 260, height: 80 },
  { caseId: "control-content", assetId: "ui.frame.control", width: 180, height: 52 }
] as const;

export async function writeUiShellContentSafetyEvidence(input: {
  readonly browser: Browser;
  readonly page: Page;
  readonly manifest: UiShellQaManifest;
  readonly atlas2x: Buffer;
  readonly outputRoot: string;
}) {
  const surfaces: UiShellContentSurface[] = [];
  for (const target of SURFACE_TARGETS) {
    const asset = requiredAsset(input.manifest, target.assetId);
    const padding = asset.policy.safePadding;
    if (!padding) throw new Error(`${target.assetId} has no safe padding`);
    const render = await renderUiShellQaCase(input.page, {
      atlasDataUrl: toDataUrl(input.atlas2x),
      asset,
      target: { id: "content-safety", ...target, valid: true },
      background: "transparent",
      density: 2,
      outputScale: 2
    });
    surfaces.push({
      ...target,
      padding,
      dataUrl: `data:image/png;base64,${render.pngBase64}`,
      ...(target.caseId === "loom-content"
        ? {
            ornaments: await renderLoomOrnaments(
              input.page,
              input.manifest,
              input.atlas2x
            )
          }
        : {})
    });
  }

  const modes = [];
  for (const mode of [
    "normal",
    "grayscale",
    "protanopia",
    "deuteranopia",
    "tritanopia",
    "high-contrast"
  ] as const) {
    const file = path.join(
      input.outputRoot,
      "contact-sheets",
      `content-safety--${mode}.png`
    );
    const geometry = await renderUiShellContentPage(input.page, surfaces, mode, 1);
    await input.page.screenshot({ path: file, fullPage: true });
    modes.push({ mode, file: path.relative(input.outputRoot, file), geometry });
  }

  const scaleRoot = path.join(input.outputRoot, "content-scale");
  await mkdir(scaleRoot, { recursive: true });
  const scaleCards: UiShellQaVisualCard[] = [];
  const scaleRecords = [];
  const modal = surfaces.find((surface) => surface.caseId === "modal-content");
  if (!modal) throw new Error("Content modal surface missing");
  for (const dpr of [1, 1.5, 2] as const) {
    for (const zoom of [1, 1.25, 1.5, 2] as const) {
      const context = await input.browser.newContext({
        viewport: { width: 1200, height: 800 },
        deviceScaleFactor: dpr
      });
      const page = await context.newPage();
      try {
        const geometry = await renderUiShellContentPage(page, [modal], "normal", zoom);
        const card = page.locator(".surface-card");
        const file = path.join(scaleRoot, `modal--dpr-${dpr}--zoom-${zoom}.png`);
        await card.screenshot({ path: file });
        const bytes = await readFile(file);
        scaleCards.push({
          title: `DPR ${dpr} / zoom ${Math.round(zoom * 100)}%`,
          detail: `${geometry[0]?.contentFitsSafeArea ? "safe" : "overflow"}`,
          dataUrl: toDataUrl(bytes)
        });
        scaleRecords.push({
          dpr,
          zoom,
          file: path.relative(input.outputRoot, file),
          geometry
        });
      } finally {
        await context.close();
      }
    }
  }
  const minimumCopy = surfaces.find(
    (surface) => surface.caseId === "floating-minimum-copy"
  );
  if (!minimumCopy) throw new Error("Minimum copy surface missing");
  const minimumContext = await input.browser.newContext({
    viewport: { width: 900, height: 600 },
    deviceScaleFactor: 2
  });
  const minimumPage = await minimumContext.newPage();
  try {
    const geometry = await renderUiShellContentPage(
      minimumPage,
      [minimumCopy],
      "normal",
      2
    );
    const file = path.join(scaleRoot, "floating-minimum--dpr-2--zoom-2.png");
    await minimumPage.locator(".surface-card").screenshot({ path: file });
    scaleCards.push({
      title: "Minimum floating copy / DPR 2 / zoom 200%",
      detail: `${geometry[0]?.contentFitsSafeArea ? "safe" : "overflow"}`,
      dataUrl: toDataUrl(await readFile(file))
    });
    scaleRecords.push({ dpr: 2, zoom: 2, caseId: minimumCopy.caseId, file: path.relative(input.outputRoot, file), geometry });
  } finally {
    await minimumContext.close();
  }
  await writeUiShellQaContactSheet(
    input.page,
    "Content safety — DPR and browser zoom matrix",
    scaleCards,
    path.join(input.outputRoot, "contact-sheets", "content-scale-matrix.png")
  );
  return { modes, scaleRecords };
}

async function renderLoomOrnaments(
  page: Page,
  manifest: UiShellQaManifest,
  atlas2x: Buffer
) {
  const result = [];
  for (const assetId of [
    "ui.ornament.loom-tensioner",
    "ui.ornament.loom-shuttle"
  ] as const) {
    const asset = requiredAsset(manifest, assetId);
    const render = await renderUiShellQaCase(page, {
      atlasDataUrl: toDataUrl(atlas2x),
      asset,
      target: { id: "fixed", width: asset.logicalSize[0], height: asset.logicalSize[1], valid: true },
      background: "transparent",
      density: 2,
      outputScale: 2
    });
    result.push({ assetId, dataUrl: `data:image/png;base64,${render.pngBase64}` });
  }
  return result;
}

function requiredAsset(
  manifest: UiShellQaManifest,
  assetId: string
): UiShellQaAsset {
  const asset = manifest.assets.find((candidate) => candidate.assetId === assetId);
  if (!asset) throw new Error(`Missing ${assetId}`);
  return asset;
}

function toDataUrl(bytes: Buffer): string {
  return `data:image/png;base64,${bytes.toString("base64")}`;
}
