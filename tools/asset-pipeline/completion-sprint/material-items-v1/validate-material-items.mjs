import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const REPOSITORY_ROOT = process.cwd();
const SOURCE_ROOT = path.join(
  REPOSITORY_ROOT,
  "assets/source/sprites/items/material-items-v1"
);
const QA_ROOT = path.join(SOURCE_ROOT, "qa");
const VALIDATOR_VERSION = "material-items-v1.0.0";
const SIZES = [16, 20, 24, 32];

const ITEMS = [
  ["wood", "item.wood", "#87b96b"],
  ["iron-ore", "item.iron-ore", "#aeb9c3"],
  ["copper-ore", "item.copper-ore", "#dc8156"],
  ["coal", "item.coal", "#6e7a8c"],
  ["gold-ore", "item.gold-ore", "#e8bd4f"],
  ["iron-plate", "item.iron-plate", "#cad5df"],
  ["copper-coil", "item.copper-coil", "#f0a06b"],
  ["wood-plank", "item.wood-plank", "#c99b5b"],
  ["carbon-fuel", "item.carbon-fuel", "#555b69"],
  ["gold-contact", "item.gold-contact", "#ffd45c"]
];

const ALLOWED_ELEMENTS = new Set([
  "svg",
  "title",
  "desc",
  "g",
  "path",
  "circle",
  "ellipse",
  "rect",
  "line",
  "polyline",
  "polygon"
]);

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function stripMetadata(svg) {
  return svg
    .replace(/<title>[\s\S]*?<\/title>/gi, "")
    .replace(/<desc>[\s\S]*?<\/desc>/gi, "")
    .replace(/^\s*<svg\b[^>]*>/i, "")
    .replace(/<\/svg>\s*$/i, "")
    .trim();
}

function validateSvg(file, svg) {
  assert(
    /^\s*<svg\b[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"[^>]*>/i.test(svg),
    `${file}: missing the SVG namespace`
  );
  assert(
    /^\s*<svg\b[^>]*viewBox="0 0 24 24"[^>]*>/i.test(svg),
    `${file}: viewBox must be exactly 0 0 24 24`
  );
  assert(/<title>[^<]+<\/title>/i.test(svg), `${file}: missing title`);
  assert(/<desc>[^<]+<\/desc>/i.test(svg), `${file}: missing description`);
  assert(svg.includes("currentColor"), `${file}: must use currentColor`);
  assert(!/#[0-9a-f]{3,8}\b/i.test(svg), `${file}: embedded colors are forbidden`);
  assert(!/(?:href|xlink:href)\s*=/i.test(svg), `${file}: external references are forbidden`);
  assert(!/\burl\s*\(/i.test(svg), `${file}: url() references are forbidden`);
  assert(!/<\/?(?:script|style|foreignObject|iframe|object|embed|image|text|use|filter|mask|pattern)\b/i.test(svg), `${file}: unsafe or nonessential element found`);
  const elements = [...svg.matchAll(/<\/?([A-Za-z][\w:-]*)\b/g)].map((match) => match[1]);
  for (const element of elements) {
    assert(ALLOWED_ELEMENTS.has(element), `${file}: unexpected <${element}> element`);
  }
}

function renderContactSheet(sources) {
  const headerHeight = 62;
  const rowHeight = 50;
  const labelWidth = 280;
  const cellWidth = 100;
  const width = labelWidth + cellWidth * 8 + 40;
  const height = headerHeight + rowHeight * ITEMS.length + 24;
  const columns = [
    ...SIZES.map((size) => ({ size, mode: "material" })),
    ...SIZES.map((size) => ({ size, mode: "mono" }))
  ];
  const body = [];

  body.push(`<rect width="${width}" height="${height}" fill="#0f1714"/>`);
  body.push(`<text x="20" y="26" fill="#f2eee3" font-family="system-ui, sans-serif" font-size="16" font-weight="700">Fluxloom material item masters — exact CSS pixel sizes</text>`);
  body.push(`<text x="20" y="47" fill="#a9b6ae" font-family="system-ui, sans-serif" font-size="12">Material color on dark / monochrome on light · 24×24 source · no scaled-up preview</text>`);

  columns.forEach((column, index) => {
    const x = labelWidth + index * cellWidth;
    const label = `${column.size}px ${column.mode === "material" ? "COLOR" : "MONO"}`;
    body.push(`<text x="${x + cellWidth / 2}" y="55" fill="#a9b6ae" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10">${label}</text>`);
  });

  ITEMS.forEach(([slug, contentId, color], rowIndex) => {
    const y = headerHeight + rowIndex * rowHeight;
    const rowFill = rowIndex % 2 === 0 ? "#15201c" : "#1d2b25";
    body.push(`<rect x="12" y="${y}" width="${width - 24}" height="46" rx="3" fill="${rowFill}"/>`);
    body.push(`<text x="24" y="${y + 20}" fill="#f2eee3" font-family="system-ui, sans-serif" font-size="12" font-weight="650">${contentId}</text>`);
    body.push(`<text x="24" y="${y + 36}" fill="#a9b6ae" font-family="ui-monospace, monospace" font-size="9">asset.item.${slug}.world / .icon</text>`);

    columns.forEach((column, columnIndex) => {
      const cellX = labelWidth + columnIndex * cellWidth;
      const lightMode = column.mode === "mono";
      const panelX = cellX + 5;
      const panelY = y + 5;
      body.push(`<rect x="${panelX}" y="${panelY}" width="90" height="36" rx="3" fill="${lightMode ? "#f2eee3" : "#0b120f"}"/>`);
      const iconX = cellX + (cellWidth - column.size) / 2;
      const iconY = y + (46 - column.size) / 2;
      body.push(`<svg x="${iconX}" y="${iconY}" width="${column.size}" height="${column.size}" viewBox="0 0 24 24" color="${lightMode ? "#0f1714" : color}">${stripMetadata(sources.get(slug))}</svg>`);
    });
  });

  return {
    width,
    height,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body.join("")}</svg>\n`
  };
}

async function main() {
  const expectedFiles = ITEMS.map(([slug]) => `item.${slug}.master.svg`).sort();
  const actualFiles = (await readdir(SOURCE_ROOT))
    .filter((file) => file.endsWith(".master.svg"))
    .sort();
  assert(JSON.stringify(actualFiles) === JSON.stringify(expectedFiles), `master set mismatch: expected ${expectedFiles.join(", ")}; received ${actualFiles.join(", ")}`);

  const manifestPath = path.join(SOURCE_ROOT, "source-manifest.json");
  const exportSpecPath = path.join(SOURCE_ROOT, "export-spec.json");
  const manifestBytes = await readFile(manifestPath);
  const exportSpecBytes = await readFile(exportSpecPath);
  const manifest = JSON.parse(manifestBytes.toString("utf8"));
  const exportSpec = JSON.parse(exportSpecBytes.toString("utf8"));

  assert(manifest.sourceSetId === "source.items.material-items-v1", "unexpected sourceSetId");
  assert(manifest.items?.length === 10, "source manifest must contain ten items");
  assert(JSON.stringify(exportSpec.viewBox) === JSON.stringify([0, 0, 24, 24]), "export viewBox mismatch");
  assert(JSON.stringify(exportSpec.scalesToValidate) === JSON.stringify(SIZES), "validation size matrix mismatch");

  const sources = new Map();
  const sourceHashes = [];
  const silhouetteHashes = new Set();
  const outputIds = new Set();

  for (const [slug, contentId] of ITEMS) {
    const file = `item.${slug}.master.svg`;
    const bytes = await readFile(path.join(SOURCE_ROOT, file));
    const svg = bytes.toString("utf8");
    validateSvg(file, svg);
    sources.set(slug, svg);
    sourceHashes.push({ file, sha256: sha256(bytes) });
    silhouetteHashes.add(sha256(stripMetadata(svg).replace(/\s+/g, " ")));

    const item = manifest.items.find((entry) => entry.contentId === contentId);
    assert(item, `${contentId}: missing manifest entry`);
    assert(item.source === file, `${contentId}: source mapping mismatch`);
    assert(item.outputs?.length === 2, `${contentId}: expected world and icon outputs`);
    const roles = item.outputs.map((output) => output.role).sort();
    assert(JSON.stringify(roles) === JSON.stringify(["icon", "world"]), `${contentId}: invalid output roles`);
    for (const output of item.outputs) {
      assert(output.assetId === `asset.${contentId}.${output.role}`, `${contentId}: ${output.role} Asset ID mismatch`);
      assert(!outputIds.has(output.assetId), `duplicate output Asset ID ${output.assetId}`);
      outputIds.add(output.assetId);
    }
  }

  assert(silhouetteHashes.size === 10, "all ten silhouettes must have unique geometry");
  assert(outputIds.size === 20, "expected twenty unique output Asset IDs");

  await mkdir(QA_ROOT, { recursive: true });
  const contact = renderContactSheet(sources);
  const contactSvgPath = path.join(QA_ROOT, "material-items-contact-sheet.svg");
  const contactPngPath = path.join(QA_ROOT, "material-items-contact-sheet.png");
  await writeFile(contactSvgPath, contact.svg);

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: contact.width, height: contact.height },
      deviceScaleFactor: 2
    });
    await page.setContent(`<!doctype html><html><head><style>html,body{margin:0;background:#0f1714}</style></head><body>${contact.svg}</body></html>`);
    await page.screenshot({ path: contactPngPath, fullPage: false });
  } finally {
    await browser.close();
  }

  const sourceLedger = [
    ...sourceHashes,
    { file: "export-spec.json", sha256: sha256(exportSpecBytes) },
    { file: "source-manifest.json", sha256: sha256(manifestBytes) },
    { file: "provenance.md", sha256: sha256(await readFile(path.join(SOURCE_ROOT, "provenance.md"))) }
  ].sort((left, right) => left.file < right.file ? -1 : left.file > right.file ? 1 : 0);
  await writeFile(
    path.join(SOURCE_ROOT, "hashes.sha256"),
    `${sourceLedger.map((entry) => `${entry.sha256}  ${entry.file}`).join("\n")}\n`
  );

  const contactSvgBytes = await readFile(contactSvgPath);
  const contactPngBytes = await readFile(contactPngPath);
  const report = {
    schemaVersion: 1,
    validatorVersion: VALIDATOR_VERSION,
    sourceSetId: "source.items.material-items-v1",
    decision: "PASS_SOURCE_COMPLETION_CANDIDATE",
    counts: {
      sourceMasters: 10,
      uniqueSilhouettes: silhouetteHashes.size,
      worldMappings: 10,
      iconMappings: 10,
      outputAssetIds: outputIds.size
    },
    checks: {
      exactMasterSet: true,
      svgNamespace: true,
      viewBox24: true,
      currentColorOnly: true,
      noExternalReferences: true,
      noScriptsImagesFontsFilters: true,
      uniqueGeometry: true,
      completeWorldIconMapping: true,
      contactSizes: SIZES
    },
    sources: sourceHashes,
    contactSheet: {
      svg: { file: "material-items-contact-sheet.svg", sha256: sha256(contactSvgBytes), width: contact.width, height: contact.height },
      png: { file: "material-items-contact-sheet.png", sha256: sha256(contactPngBytes), width: contact.width * 2, height: contact.height * 2, deviceScaleFactor: 2 }
    },
    runtimeApproved: false
  };
  await writeFile(path.join(QA_ROOT, "validation-report.json"), `${JSON.stringify(report, null, 2)}\n`);

  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
  process.exitCode = 1;
});
