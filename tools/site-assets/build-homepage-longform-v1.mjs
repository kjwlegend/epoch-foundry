import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";

const repositoryRoot = process.cwd();
const authorityPath = path.join(
  repositoryRoot,
  "project-internal/outputs/ag06-homepage-visual-reference-20260819/asset-map.json"
);
const outputRoot = path.join(
  repositoryRoot,
  "apps/web/src/site-assets/homepage-v0.1.2-longform-v1"
);
const authority = JSON.parse(readFileSync(authorityPath, "utf8"));

const altBySlot = {
  "core.source-forest": ["火种时代的森林资源节点", "A Fireseed-era forest resource node"],
  "era.01-fireseed": ["火种时代研究核心", "Fireseed-era research core"],
  "era.02-frontier": ["拓荒时代议事厅", "Frontier-era civic hall"],
  "era.03-steam": ["蒸汽时代动力厅", "Steam-era power house"],
  "era.04-electric": ["电气时代电气化大厅", "Electric-era electrification hall"],
  "era.05-automation": ["自动化时代自治指挥站", "Automation-era autonomy command"],
  "era.06-planetary": ["行星时代轨道工场", "Planetary-era orbital yard"],
  "era.07-starseed": ["星种时代方舟模块坞", "Starseed-era ark module dock"],
  "resource.fireseed": ["火种时代河床黏土资源", "Fireseed-era river clay resource"],
  "resource.frontier": ["拓荒时代石英砂资源", "Frontier-era quartz sand resource"],
  "resource.steam": ["蒸汽时代石墨资源", "Steam-era graphite resource"],
  "resource.electric": ["电气时代石英晶体资源", "Electric-era quartz crystal resource"],
  "resource.automation": ["自动化时代光学晶体资源", "Automation-era optical crystal resource"],
  "resource.planetary": ["行星时代藻类生物质资源", "Planetary-era algae biomass resource"],
  "resource.starseed": ["星种时代恒星冰资源", "Starseed-era stellar ice resource"],
  "material.frontier": ["拓荒时代结构框架", "Frontier-era structural frame"],
  "material.steam": ["蒸汽时代蒸汽机芯", "Steam-era engine core"],
  "material.electric": ["电气时代动力单元", "Electric-era power unit"],
  "material.automation": ["自动化时代机器视觉核心", "Automation-era machine vision core"],
  "material.planetary": ["行星时代生命维持介质", "Planetary-era life-support medium"],
  "material.starseed": ["星种时代方舟船体段", "Starseed-era ark hull section"]
};

mkdirSync(outputRoot, { recursive: true });

const published = [];
const excluded = [];
for (const record of authority.records) {
  if (record.reviewOnly === true || !altBySlot[record.slot]) {
    excluded.push({
      slot: record.slot,
      stableAssetId: record.stableAssetId,
      reason: record.reviewReason ?? "Not selected for the published homepage family"
    });
    continue;
  }

  const sourceManifestPath = path.join(repositoryRoot, record.sourceManifest);
  const actualManifestHash = sha256(readFileSync(sourceManifestPath));
  if (actualManifestHash !== record.manifestSha256) {
    throw new Error(
      `${record.slot}: source manifest hash drifted (${actualManifestHash} != ${record.manifestSha256})`
    );
  }

  const [x, y, width, height] = record.atlasRect;
  const fileStem = record.slot.replaceAll(".", "-");
  const oneX = `${fileStem}@1x.webp`;
  const twoX = `${fileStem}@2x.webp`;
  const oneXPath = path.join(outputRoot, oneX);
  const twoXPath = path.join(outputRoot, twoX);
  const sourceAtlasPath = path.join(repositoryRoot, record.sourceAtlas);

  renderWebp(sourceAtlasPath, twoXPath, x, y, width, height, null);
  renderWebp(
    sourceAtlasPath,
    oneXPath,
    x,
    y,
    width,
    height,
    `${Math.max(1, Math.round(width / 2))}x${Math.max(1, Math.round(height / 2))}`
  );

  const [altZhCN, altEn] = altBySlot[record.slot];
  published.push({
    slot: record.slot,
    stableAssetId: record.stableAssetId,
    contentId: record.contentId,
    source: {
      manifest: record.sourceManifest,
      manifestSha256: record.manifestSha256,
      atlas: record.sourceAtlas,
      atlasRect: record.atlasRect,
      frameSha256: record.sourceFrameSha256
    },
    transform: {
      crop: `${width}x${height}+${x}+${y}`,
      colorSpace: "sRGB",
      alpha: "preserved",
      format: "webp",
      quality: 88,
      oneXResize: "50%",
      twoXResize: "none"
    },
    outputs: {
      oneX: { file: oneX, sha256: sha256(readFileSync(oneXPath)) },
      twoX: { file: twoX, sha256: sha256(readFileSync(twoXPath)) }
    },
    alt: { zhCN: altZhCN, en: altEn },
    mediaStatus: "site-published-from-current-runtime-publication",
    provenance: "Epoch Foundry first-party generated gameplay visual; site-only derivative"
  });
}

const manifest = {
  schemaVersion: 1,
  manifestId: "site.homepage-v0.1.2-longform-v1",
  mediaStatus: "site-only-runtime-independent",
  sourceAuthority: {
    path: path.relative(repositoryRoot, authorityPath),
    sha256: sha256(readFileSync(authorityPath)),
    packetId: authority.packetId
  },
  policies: {
    gameplayAtlasLoadedByHomepage: false,
    firstScreenModified: false,
    belowFoldLoading: "lazy",
    reviewOnlyInputsPublished: false,
    woodPlankConflict: "fail-closed"
  },
  records: published,
  excluded
};

writeFileSync(
  path.join(outputRoot, "site-manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`
);

function renderWebp(source, destination, x, y, width, height, resize) {
  const args = [
    source,
    "-crop",
    `${width}x${height}+${x}+${y}`,
    "+repage"
  ];
  if (resize) args.push("-resize", resize);
  args.push(
    "-strip",
    "-colorspace",
    "sRGB",
    "-define",
    "webp:method=6",
    "-quality",
    "88",
    destination
  );
  const result = spawnSync("magick", args, { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(result.stderr || `magick failed for ${destination}`);
  }
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}
