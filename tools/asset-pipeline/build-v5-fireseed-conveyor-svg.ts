import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FAMILY_ID = "v5-fireseed-conveyor-svg-v1";
const LOGICAL_SIZE = 56;
const RASTER_HINT_SIZE = 224;
const SOURCE_ROOT = `assets/source/sprites/${FAMILY_ID}/masters`;
const GENERATED_ROOT = `assets/generated/sprites/${FAMILY_ID}`;
const MANIFEST_PATH = `assets/manifests/${FAMILY_ID}.json`;

type Topology = "straight" | "corner" | "merge";

const GEOMETRIES = [
  ["n", "straight"],
  ["e", "straight"],
  ["s", "straight"],
  ["w", "straight"],
  ["ns", "straight"],
  ["ew", "straight"],
  ["ne", "corner"],
  ["es", "corner"],
  ["sw", "corner"],
  ["wn", "corner"],
  ["new", "merge"],
  ["nes", "merge"],
  ["esw", "merge"],
  ["nsw", "merge"],
  ["nesw", "merge"]
] as const satisfies readonly (readonly [string, Topology])[];

const EDGE_PATHS: Readonly<Record<string, string>> = {
  n: "M 28 -4 L 28 28",
  e: "M 60 28 L 28 28",
  s: "M 28 60 L 28 28",
  w: "M -4 28 L 28 28"
};

mkdirSync(SOURCE_ROOT, { recursive: true });
mkdirSync(GENERATED_ROOT, { recursive: true });

const stableAssets = GEOMETRIES.map(([edgeMask, topology]) => {
  const svg = renderSvg(edgeMask);
  const fileName = `conveyor-${edgeMask}.svg`;
  const generatedPath = join(GENERATED_ROOT, fileName);
  writeFileSync(join(SOURCE_ROOT, fileName), svg);
  writeFileSync(generatedPath, svg);
  return {
    stableAssetId: `asset.building.transport-belt.v5.fireseed.svg.${edgeMask}`,
    topology,
    edgeMask,
    outputDirections: [...edgeMask],
    file: generatedPath,
    sha256: sha256(svg),
    logicalSize: [LOGICAL_SIZE, LOGICAL_SIZE],
    anchor: [0.5, 0.5]
  };
});

const manifest = {
  schemaVersion: 1,
  manifestId: FAMILY_ID,
  familyId: FAMILY_ID,
  status: "runtime-approved",
  runtimeApproved: true,
  runtimeConsumer: "apps/web",
  failClosed: true,
  visualSource: "original-clean-room-svg",
  rasterAtlasFallback: false,
  logicalCellSize: [LOGICAL_SIZE, LOGICAL_SIZE],
  svgRasterHintSize: [RASTER_HINT_SIZE, RASTER_HINT_SIZE],
  geometryContract: {
    center: [28, 28],
    edgeEndpoints: {
      n: [28, 0],
      e: [56, 28],
      s: [28, 56],
      w: [0, 28]
    },
    overscan: 4,
    maximumTrackWidth: 38,
    woodBorderOpacity: 0.5,
    runtimeFlowArrowOpacityRange: [0.2, 0.5],
    bakedTerrain: false,
    bakedEndpoints: false,
    bakedArrows: false,
    bakedCargo: false,
    circularNodes: false
  },
  stableAssets
};

writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
process.stdout.write(`${MANIFEST_PATH} ${sha256(`${JSON.stringify(manifest, null, 2)}\n`)}\n`);

function renderSvg(edgeMask: string): string {
  const paths = [...edgeMask]
    .map((edge) => EDGE_PATHS[edge])
    .filter((path): path is string => Boolean(path));
  if (paths.length !== edgeMask.length) {
    throw new Error(`Unsupported conveyor edge mask: ${edgeMask}`);
  }
  const branchPaths = paths.map((path) => `<path d="${path}"/>`).join("");
  return [
    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>",
    `<svg xmlns="http://www.w3.org/2000/svg" width="${RASTER_HINT_SIZE}" height="${RASTER_HINT_SIZE}" viewBox="0 0 ${LOGICAL_SIZE} ${LOGICAL_SIZE}" preserveAspectRatio="none">`,
    "<title>Epoch Foundry Fireseed conveyor</title>",
    "<g fill=\"none\" stroke-linecap=\"square\" stroke-linejoin=\"miter\" shape-rendering=\"geometricPrecision\">",
    `<g data-layer="ground-shadow" stroke="#3e2b20" stroke-width="38" opacity="0.18">${branchPaths}</g>`,
    `<g data-layer="wood-border" stroke="#8f623d" stroke-width="36" opacity="0.50">${branchPaths}</g>`,
    `<g data-layer="wood-inlay" stroke="#c29158" stroke-width="30" opacity="0.50">${branchPaths}</g>`,
    `<g data-layer="belt-bed" stroke="#29302f" stroke-width="24" opacity="0.84">${branchPaths}</g>`,
    `<g data-layer="belt-surface" stroke="#48504d" stroke-width="18" opacity="0.72">${branchPaths}</g>`,
    "</g>",
    "</svg>",
    ""
  ].join("\n");
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
