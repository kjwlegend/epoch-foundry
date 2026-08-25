import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const familyId = "v5-fireseed-palisade-fence-svg-v1";
const generatedRoot = resolve(
  repoRoot,
  "assets/generated/sprites",
  familyId
);
const sourceRoot = resolve(
  repoRoot,
  "project-internal/assets-source/sprites",
  familyId,
  "masters"
);
const referenceRoot = resolve(
  repoRoot,
  "reference-assets/assets/source/concepts",
  familyId
);
const manifestPath = resolve(
  repoRoot,
  "assets/manifests",
  `${familyId}.json`
);
const provenancePath = resolve(
  repoRoot,
  "assets/licenses",
  familyId,
  "provenance.json"
);

const masks = [
  ["none", 0],
  ["n", 1],
  ["e", 2],
  ["s", 4],
  ["w", 8],
  ["ns", 5],
  ["ew", 10],
  ["ne", 3],
  ["es", 6],
  ["sw", 12],
  ["wn", 9],
  ["new", 11],
  ["nes", 7],
  ["esw", 14],
  ["nsw", 13],
  ["nesw", 15]
];

await Promise.all([
  mkdir(generatedRoot, { recursive: true }),
  mkdir(sourceRoot, { recursive: true }),
  mkdir(referenceRoot, { recursive: true }),
  mkdir(dirname(manifestPath), { recursive: true }),
  mkdir(dirname(provenancePath), { recursive: true })
]);

const stableAssets = [];
const svgByEdgeMask = new Map();
for (const [edgeMask, connectionMask] of masks) {
  const svg = fenceSvg(connectionMask, edgeMask);
  svgByEdgeMask.set(edgeMask, svg);
  const bytes = Buffer.from(svg, "utf8");
  const filename = `palisade-fence-${edgeMask}.svg`;
  const generatedFile = resolve(generatedRoot, filename);
  const sourceFile = resolve(sourceRoot, filename);
  await Promise.all([
    writeFile(generatedFile, bytes),
    writeFile(sourceFile, bytes)
  ]);
  stableAssets.push({
    stableAssetId: `asset.building.fireseed.palisade-fence.svg.${edgeMask}`,
    buildingId: "building.fireseed.palisade-fence",
    edgeMask,
    connectionMask,
    file: relativeAssetPath(generatedFile),
    sha256: sha256(bytes),
    logicalSize: [56, 56],
    renderSize: [60, 60],
    anchor: [0.5, 0.5],
    boundaryOverlapPixels: 2
  });
}

const manifest = {
  schemaVersion: 1,
  manifestId: familyId,
  familyId,
  status: "runtime-approved",
  runtimeApproved: true,
  runtimePublication: true,
  runtimeIntegration: true,
  runtimeConsumer: "apps/web",
  failClosed: true,
  visualSource: "original-clean-room-svg",
  rasterAtlasFallback: false,
  buildingId: "building.fireseed.palisade-fence",
  topology: "four-neighbour-connection-mask",
  connectionOrder: ["north", "east", "south", "west"],
  svgRasterHintSize: [112, 112],
  designContract: {
    worldCell: [56, 56],
    renderSize: [60, 60],
    edgeCrossSectionPixels: 18,
    boundaryOverlapPixels: 2,
    centerJointCoversAllTurns: true,
    bakedGameplayArrows: false,
    bakedSelectionState: false,
    bakedDamageState: false
  },
  stableAssets
};
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

const provenance = {
  schemaVersion: 1,
  familyId,
  source: "Original deterministic SVG geometry authored for Epoch Foundry",
  authoringTool: "tools/asset-pipeline/build-fireseed-palisade-fence-svg-v1.mjs",
  externalSourceAssets: [],
  license: "Project license",
  runtimeFiles: stableAssets.map(({ file, sha256: hash }) => ({ file, sha256: hash }))
};
await writeFile(provenancePath, `${JSON.stringify(provenance, null, 2)}\n`);

const contactSheet = fenceContactSheet(stableAssets, svgByEdgeMask);
await writeFile(
  resolve(referenceRoot, `${familyId}-contact-sheet.svg`),
  contactSheet
);

console.log(JSON.stringify({
  familyId,
  manifest: relativeAssetPath(manifestPath),
  manifestSha256: sha256(Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`)),
  assetCount: stableAssets.length,
  contactSheet: relativeAssetPath(
    resolve(referenceRoot, `${familyId}-contact-sheet.svg`)
  )
}, null, 2));

function fenceSvg(mask, edgeMask) {
  const directions = [
    [1, "n"],
    [2, "e"],
    [4, "s"],
    [8, "w"]
  ].filter(([bit]) => (mask & bit) !== 0).map(([, direction]) => direction);
  const armLayers = [
    ["#24170f", 18],
    ["#59351f", 14],
    ["#8d572f", 10]
  ].map(([color, width]) => directions.map((direction) =>
    arm(direction, Number(width), color)
  ).join("\n")).join("\n");
  const highlights = directions.map(highlight).join("\n");
  const joinCount = directions.length;
  const jointFill = joinCount >= 3 ? "#9d6538" : "#a56b3a";
  const armMarkup = armLayers.trim().length > 0 ? `    ${armLayers}\n` : "";
  const highlightMarkup = highlights.length > 0 ? `    ${highlights}\n` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56" width="56" height="56" fill="none" role="img" aria-label="Palisade fence ${edgeMask}">
  <defs>
    <linearGradient id="post" x1="18" y1="17" x2="39" y2="40" gradientUnits="userSpaceOnUse">
      <stop stop-color="#d29a58"/>
      <stop offset="0.48" stop-color="${jointFill}"/>
      <stop offset="1" stop-color="#644025"/>
    </linearGradient>
  </defs>
  <g shape-rendering="geometricPrecision">
${armMarkup}${highlightMarkup}    <rect x="17" y="17" width="22" height="22" rx="5" fill="#24170f"/>
    <rect x="20" y="20" width="16" height="16" rx="3.5" fill="url(#post)"/>
    <path d="M22 25.5H34M22 30.5H34" stroke="#e4b873" stroke-width="1.4" stroke-linecap="round" opacity=".72"/>
    <path d="M24 21.5L32.5 34.5M32 21.5L23.5 34.5" stroke="#4b2c1b" stroke-width="1.8" stroke-linecap="round" opacity=".78"/>
    <circle cx="28" cy="28" r="3.2" fill="#c78a49" stroke="#332015" stroke-width="1.5"/>
    <circle cx="27.2" cy="27" r=".9" fill="#f1cb87" opacity=".78"/>
  </g>
</svg>\n`;
}

function arm(direction, width, color) {
  const half = width / 2;
  if (direction === "n") {
    return `<rect x="${28 - half}" y="-2" width="${width}" height="32" fill="${color}"/>`;
  }
  if (direction === "e") {
    return `<rect x="26" y="${28 - half}" width="32" height="${width}" fill="${color}"/>`;
  }
  if (direction === "s") {
    return `<rect x="${28 - half}" y="26" width="${width}" height="32" fill="${color}"/>`;
  }
  return `<rect x="-2" y="${28 - half}" width="32" height="${width}" fill="${color}"/>`;
}

function highlight(direction) {
  if (direction === "n") {
    return '<path d="M24 0V22" stroke="#d7a561" stroke-width="2" opacity=".72"/>';
  }
  if (direction === "e") {
    return '<path d="M34 24H56" stroke="#d7a561" stroke-width="2" opacity=".72"/>';
  }
  if (direction === "s") {
    return '<path d="M24 34V56" stroke="#d7a561" stroke-width="2" opacity=".72"/>';
  }
  return '<path d="M0 24H22" stroke="#d7a561" stroke-width="2" opacity=".72"/>';
}

function fenceContactSheet(assets, sourceByEdgeMask) {
  const columns = 4;
  const tile = 112;
  const gap = 32;
  const margin = 48;
  const width = margin * 2 + columns * tile + (columns - 1) * gap;
  const rows = Math.ceil(assets.length / columns);
  const height = 96 + margin + rows * (tile + 40) + (rows - 1) * gap;
  const cards = assets.map((asset, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = margin + column * (tile + gap);
    const y = 96 + row * (tile + gap + 40);
    const embeddedSvg = sourceByEdgeMask.get(asset.edgeMask)
      .replace(/^<svg[^>]*>/, "")
      .replace(/<\/svg>\s*$/, "")
      .replaceAll('id="post"', `id="post-${asset.edgeMask}"`)
      .replaceAll("url(#post)", `url(#post-${asset.edgeMask})`);
    return `<g transform="translate(${x} ${y})">
      <rect width="${tile}" height="${tile}" rx="12" fill="#d9bd83" stroke="#725135" stroke-width="2"/>
      <path d="M56 0V112M0 56H112" stroke="#8e724b" stroke-width="1" opacity=".3"/>
      <g transform="scale(2)">${embeddedSvg}</g>
      <text x="56" y="138" text-anchor="middle" fill="#f5e6c8" font-family="monospace" font-size="18">${asset.edgeMask}</text>
    </g>`;
  }).join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="100%" height="100%" fill="#211a16"/>
  <text x="${margin}" y="52" fill="#f5e6c8" font-family="sans-serif" font-size="28" font-weight="700">Fireseed Palisade Fence · 16 SVG connection states</text>
  ${cards}
</svg>\n`;
}

function relativeAssetPath(filePath) {
  return filePath.slice(repoRoot.length + 1).replaceAll("\\", "/");
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}
