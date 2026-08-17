import { writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import type {
  AssetAuditArea,
  AssetAuditRecord
} from "./full-asset-audit-schema";

const AREA_LABELS: Readonly<Record<AssetAuditArea, string>> = {
  "01-world-terrain-environment": "01 / WORLD · TERRAIN · TRANSITIONS · ENVIRONMENT",
  "02-resources-items": "02 / RESOURCES · RAW AND PROCESSED ITEMS",
  "03-machines-buildings": "03 / MACHINES · BUILDINGS · DIRECTIONS",
  "04-transport-belts": "04 / TRANSPORT · BELTS · TURNS · JUNCTIONS",
  "05-feedback-ports-vfx": "05 / PORTS · STATUS · FEEDBACK · VFX",
  "06-icons-catalog-tech": "06 / ICONS · CATALOG · TECHNOLOGY",
  "07-hud-menu-shell": "07 / HUD · MENU · SHELL MATERIALS",
  "08-concepts-candidates-history": "08 / CONCEPTS · CANDIDATES · HISTORY",
  "09-bulk-qa-derivatives": "09 / BULK QA DERIVATIVES"
};

export interface AssetWallSummary {
  readonly total: number;
  readonly runtimeImported: number;
  readonly duplicateFiles: number;
  readonly bytesLabel: string;
}

export interface AssetWallCoverage {
  readonly expectedCards: number;
  readonly htmlCards: number;
  readonly domCards: number;
  readonly imageElements: number;
  readonly loadedImages: number;
}

export async function writeAssetWall(options: {
  readonly outputRoot: string;
  readonly htmlFile: string;
  readonly pngFile: string;
  readonly records: readonly AssetAuditRecord[];
  readonly summary: AssetWallSummary;
  readonly title: string;
}): Promise<AssetWallCoverage> {
  const htmlPath = path.join(options.outputRoot, options.htmlFile);
  const html = renderAssetWallHtml(
    options.records,
    options.summary,
    options.title
  );
  await writeFile(htmlPath, html);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 4096, height: 1200 },
      deviceScaleFactor: 1
    });
    await page.goto(new URL(`file://${htmlPath}`).href, { waitUntil: "load" });
    await page.waitForFunction(() =>
      [...document.images].every((image) => image.complete)
    );
    const browserCoverage = await page.evaluate(() => {
      const images = [...document.images];
      return {
        domCards: document.querySelectorAll("[data-asset-card]").length,
        imageElements: images.length,
        loadedImages: images.filter(
          (image) => image.complete && image.naturalWidth > 0
        ).length
      };
    });
    await page.screenshot({
      path: path.join(options.outputRoot, options.pngFile),
      fullPage: true,
      animations: "disabled"
    });
    return {
      expectedCards: options.records.length,
      htmlCards: countAssetWallCards(html),
      ...browserCoverage
    };
  } finally {
    await browser.close();
  }
}

export function renderAssetWallHtml(
  records: readonly AssetAuditRecord[],
  summary: AssetWallSummary,
  title: string
): string {
  const sections = Object.entries(AREA_LABELS).map(([area, label]) => {
    const areaRecords = records.filter((record) => record.area === area);
    if (areaRecords.length === 0) return "";
    const cards = areaRecords.map(cardHtml).join("\n");
    return `<section><h2>${escapeHtml(label)} <span>${areaRecords.length}</span></h2><div class="grid">${cards}</div></section>`;
  }).join("\n");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>
*{box-sizing:border-box}html,body{margin:0;background:#c9c7bd;color:#171b1b;font-family:Arial,"Noto Sans SC",sans-serif}body{width:4096px;padding:44px 52px 80px}.mast{display:grid;grid-template-columns:1fr auto;gap:36px;align-items:end;border-bottom:6px solid #202524;padding:0 0 28px;margin-bottom:34px}.mast h1{font-size:48px;line-height:1;margin:0 0 12px;letter-spacing:.04em}.mast p{font-size:19px;line-height:1.45;margin:0;max-width:2450px}.stats{display:grid;grid-template-columns:repeat(4,minmax(150px,1fr));gap:8px}.stat{background:#ece9df;border:2px solid #333b39;padding:12px 14px;min-width:166px}.stat b{display:block;font-size:28px}.stat span{font-size:12px;text-transform:uppercase;letter-spacing:.08em}section{margin:0 0 34px}h2{margin:0 0 12px;padding:11px 16px;background:#202524;color:#f3efe2;font-size:20px;letter-spacing:.075em}h2 span{float:right;color:#d7b85d}.grid{display:grid;grid-template-columns:repeat(18,1fr);gap:8px}.card{min-width:0;height:198px;background:#f2efe6;border:2px solid #68706d;display:flex;flex-direction:column;padding:8px;position:relative}.card.imported{border-color:#1f6f62;border-width:3px}.card.qa{background:#dfddd6;border-color:#8a8d88}.thumb{width:180px;height:112px;object-fit:contain;align-self:center;border:1px solid #707774;background:#333}.path{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;line-height:1.15;margin-top:7px;height:35px;overflow:hidden;overflow-wrap:anywhere}.meta{display:flex;gap:5px;flex-wrap:wrap;margin-top:auto}.tag{font-size:9px;line-height:1;padding:4px 5px;background:#d4d0c4;border:1px solid #8b8a83;text-transform:uppercase}.tag.runtime{background:#c4e3da;border-color:#397b6d}.tag.warn{background:#ead9bd;border-color:#9f7734}.tag.contrast{background:#d6d9e8;border-color:#66709b}.tag.verdict.refine{background:#d9e3c4;border-color:#728447}.tag.verdict.replace{background:#edc9c1;border-color:#a14d3d}.tag.verdict.unused{background:#d7d5d1;border-color:#777}.tag.verdict.retain{background:#bee1d2;border-color:#32765c}
</style></head><body>
<header class="mast"><div><h1>EPOCH FOUNDRY / ${escapeHtml(title)}</h1><p>Neutral evidence canvas. Every included visual file appears once as a labeled card; runtime imports are green-bordered. This audit surface deliberately does not reuse the rejected in-game HUD material language.</p></div><div class="stats"><div class="stat"><b>${summary.total}</b><span>files</span></div><div class="stat"><b>${summary.runtimeImported}</b><span>runtime imports</span></div><div class="stat"><b>${summary.duplicateFiles}</b><span>duplicate files</span></div><div class="stat"><b>${summary.bytesLabel}</b><span>source bytes</span></div></div></header>
${sections}
</body></html>`;
}

function cardHtml(record: AssetAuditRecord): string {
  const imported = record.runtimeConsumers.length > 0;
  const classes = [
    "card",
    imported ? "imported" : "",
    record.role === "qa-derivative" ? "qa" : ""
  ].filter(Boolean).join(" ");
  const dimensions = record.dimensions.width === null
    ? "size?"
    : `${record.dimensions.width}×${record.dimensions.height}`;
  const contrastTag = record.thumbnailTreatment === "current-color-dual-contrast"
    ? '<span class="tag contrast">audit contrast</span>'
    : "";
  const aliasTag = record.provenanceAliasOf === null
    ? ""
    : '<span class="tag">hash alias</span>';
  const title = `${record.relativePath}\n${record.auditVerdict}: ${record.auditReason}\n${record.auditDecisionRef}`;
  return `<article class="${classes}" data-asset-card="true" data-asset-path="${escapeHtml(record.relativePath)}" title="${escapeHtml(title)}"><img class="thumb" src="thumbnails/${record.sha256}.png"><div class="path">${escapeHtml(record.relativePath)}</div><div class="meta"><span class="tag">${escapeHtml(record.role)}</span><span class="tag verdict ${escapeHtml(record.auditVerdict)}">${escapeHtml(record.auditVerdict)}</span><span class="tag">${dimensions}</span>${imported ? '<span class="tag runtime">runtime</span>' : ""}${contrastTag}${aliasTag}${record.provenanceFiles.length === 0 ? '<span class="tag warn">provenance?</span>' : ""}</div></article>`;
}

export function countAssetWallCards(html: string): number {
  return html.match(/\sdata-asset-card="true"/g)?.length ?? 0;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character] ?? character);
}
