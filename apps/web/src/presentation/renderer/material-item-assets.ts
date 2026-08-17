import type { ItemId } from "@fluxloom/sim";
import manifestJson from "../../../../../assets/generated/symbols/material-symbols-completion-v1/manifest.json";
import carbonFuelSource from "../../../../../assets/generated/symbols/material-symbols-completion-v1/svg/items/item.carbon-fuel.svg?raw";
import coalSource from "../../../../../assets/generated/symbols/material-symbols-completion-v1/svg/items/item.coal.svg?raw";
import copperCoilSource from "../../../../../assets/generated/symbols/material-symbols-completion-v1/svg/items/item.copper-coil.svg?raw";
import copperOreSource from "../../../../../assets/generated/symbols/material-symbols-completion-v1/svg/items/item.copper-ore.svg?raw";
import goldContactSource from "../../../../../assets/generated/symbols/material-symbols-completion-v1/svg/items/item.gold-contact.svg?raw";
import goldOreSource from "../../../../../assets/generated/symbols/material-symbols-completion-v1/svg/items/item.gold-ore.svg?raw";
import ironOreSource from "../../../../../assets/generated/symbols/material-symbols-completion-v1/svg/items/item.iron-ore.svg?raw";
import ironPlateSource from "../../../../../assets/generated/symbols/material-symbols-completion-v1/svg/items/item.iron-plate.svg?raw";
import woodPlankSource from "../../../../../assets/generated/symbols/material-symbols-completion-v1/svg/items/item.wood-plank.svg?raw";
import woodSource from "../../../../../assets/generated/symbols/material-symbols-completion-v1/svg/items/item.wood.svg?raw";

export const MATERIAL_ITEM_WORLD_ASSET_IDS = [
  "asset.item.wood.world",
  "asset.item.iron-ore.world",
  "asset.item.copper-ore.world",
  "asset.item.coal.world",
  "asset.item.gold-ore.world",
  "asset.item.iron-plate.world",
  "asset.item.copper-coil.world",
  "asset.item.wood-plank.world",
  "asset.item.carbon-fuel.world",
  "asset.item.gold-contact.world"
] as const;

export type LegacyMaterialItemWorldAssetId =
  (typeof MATERIAL_ITEM_WORLD_ASSET_IDS)[number];
export type MaterialItemWorldAssetId = `asset.item.${string}.world`;

export interface MaterialItemWorldDescriptor {
  readonly assetId: MaterialItemWorldAssetId;
  readonly itemId: ItemId;
  readonly file: string;
  readonly url: string;
  readonly sourceSha256: string;
  readonly outputSha256: string;
  readonly logicalSize: readonly [22, 22];
  readonly anchor: readonly [0.5, 0.5];
}

interface ManifestAsset {
  readonly stableId: string;
  readonly contentId: string | null;
  readonly role: string;
  readonly family: string;
  readonly file: string;
  readonly sourceSha256: string;
  readonly outputSha256: string;
  readonly logicalSize: readonly number[];
  readonly anchor: readonly number[];
}

interface MaterialItemManifest {
  readonly schemaVersion: number;
  readonly buildId: string;
  readonly runtimeApproved: boolean;
  readonly format: {
    readonly mediaType: string;
    readonly viewBox: readonly number[];
    readonly paint: readonly string[];
    readonly externalReferences: boolean;
    readonly embeddedScripts: boolean;
    readonly embeddedFonts: boolean;
  };
  readonly assets: readonly ManifestAsset[];
}

const ITEM_SOURCES = new Map<string, string>([
  ["svg/items/item.wood.svg", woodSource],
  ["svg/items/item.iron-ore.svg", ironOreSource],
  ["svg/items/item.copper-ore.svg", copperOreSource],
  ["svg/items/item.coal.svg", coalSource],
  ["svg/items/item.gold-ore.svg", goldOreSource],
  ["svg/items/item.iron-plate.svg", ironPlateSource],
  ["svg/items/item.copper-coil.svg", copperCoilSource],
  ["svg/items/item.wood-plank.svg", woodPlankSource],
  ["svg/items/item.carbon-fuel.svg", carbonFuelSource],
  ["svg/items/item.gold-contact.svg", goldContactSource]
]);

export const MATERIAL_ITEM_WORLD_DESCRIPTORS =
  validateMaterialItemWorldManifest(manifestJson, ITEM_SOURCES);

export function validateMaterialItemWorldManifest(
  value: unknown,
  sources: ReadonlyMap<string, string>
): readonly MaterialItemWorldDescriptor[] {
  const manifest = value as MaterialItemManifest;
  if (
    manifest?.schemaVersion !== 1 ||
    manifest.buildId !== "material-symbols-completion-v1" ||
    manifest.runtimeApproved !== false ||
    manifest.format?.mediaType !== "image/svg+xml" ||
    !sameValues(manifest.format.viewBox, [0, 0, 24, 24]) ||
    !sameValues(manifest.format.paint, ["currentColor", "none"]) ||
    manifest.format.externalReferences !== false ||
    manifest.format.embeddedScripts !== false ||
    manifest.format.embeddedFonts !== false ||
    !Array.isArray(manifest.assets)
  ) {
    throw new Error("Material item world manifest contract is invalid");
  }
  const worldEntries = manifest.assets.filter(
    (entry) => entry.family === "item" && entry.role === "world"
  );
  if (worldEntries.length !== MATERIAL_ITEM_WORLD_ASSET_IDS.length) {
    throw new Error("Material item world manifest must contain ten entries");
  }
  const byId = new Map(worldEntries.map((entry) => [entry.stableId, entry]));
  return MATERIAL_ITEM_WORLD_ASSET_IDS.map((assetId) => {
    const entry = byId.get(assetId);
    if (!entry) throw new Error(`Missing material item world asset ${assetId}`);
    const source = sources.get(entry.file);
    if (!source) throw new Error(`Missing material item world source ${entry.file}`);
    if (
      !entry.contentId?.startsWith("item.") ||
      !/^[0-9a-f]{64}$/.test(entry.sourceSha256) ||
      !/^[0-9a-f]{64}$/.test(entry.outputSha256) ||
      entry.logicalSize.length !== 2 ||
      entry.logicalSize[0] !== 22 ||
      entry.logicalSize[1] !== 22 ||
      entry.anchor.length !== 2 ||
      entry.anchor[0] !== 0.5 ||
      entry.anchor[1] !== 0.5
    ) {
      throw new Error(`${assetId} has an invalid world-item contract`);
    }
    const url = materialItemTintMaskDataUri(source, entry.file);
    return {
      assetId,
      itemId: entry.contentId as ItemId,
      file: entry.file,
      url,
      sourceSha256: entry.sourceSha256,
      outputSha256: entry.outputSha256,
      logicalSize: [22, 22],
      anchor: [0.5, 0.5]
    };
  });
}

/**
 * Pixi's multiplicative tint requires a white source texture. UI icons keep
 * their authored currentColor SVGs; this world-only adapter creates an
 * in-memory white mask without changing the generated file or its hashes.
 */
export function materialItemTintMaskDataUri(
  rawSource: string,
  file = "material-item.svg"
): string {
  const source = rawSource.trim();
  if (
    source.length === 0 ||
    source.length > 16_384 ||
    !source.startsWith(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">'
    ) ||
    !source.endsWith("</svg>") ||
    /<!--|<!DOCTYPE|<!\[CDATA\[|<\?|\b(?:href|style|class|id)\s*=|url\s*\(/i.test(source)
  ) {
    throw new Error(`${file} is not an approved material-item SVG`);
  }

  const tags = [...source.matchAll(/<\/?([a-zA-Z][\w:-]*)\b/g)]
    .map((match) => match[1]);
  if (
    tags.length === 0 ||
    tags.some((tag) => tag !== "svg" && tag !== "path" && tag !== "circle")
  ) {
    throw new Error(`${file} contains an unsupported SVG element`);
  }

  const allowedAttributes = new Set([
    "xmlns",
    "viewBox",
    "fill",
    "d",
    "fill-rule",
    "stroke",
    "stroke-width",
    "stroke-linecap",
    "stroke-linejoin",
    "cx",
    "cy",
    "r"
  ]);
  const attributes = [...source.matchAll(/\s([a-zA-Z_:][\w:.-]*)\s*=/g)]
    .map((match) => match[1] ?? "");
  if (attributes.some((attribute) => !allowedAttributes.has(attribute))) {
    throw new Error(`${file} contains an unsupported SVG attribute`);
  }

  const paints = [...source.matchAll(/\b(?:fill|stroke)="([^"]+)"/g)]
    .map((match) => match[1]);
  const currentColorPaints = paints.filter(
    (paint) => paint === "currentColor"
  ).length;
  const currentColorOccurrences = source.split("currentColor").length - 1;
  if (
    currentColorPaints === 0 ||
    currentColorOccurrences !== currentColorPaints ||
    paints.some((paint) => paint !== "none" && paint !== "currentColor")
  ) {
    throw new Error(`${file} contains an unsupported SVG paint`);
  }

  const mask = source.replaceAll("currentColor", "#ffffff");
  if (mask.includes("currentColor") || !mask.includes('="#ffffff"')) {
    throw new Error(`${file} could not be converted to a white tint mask`);
  }
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(mask)}`;
}

export function materialItemWorldAssetId(
  itemId: ItemId
): MaterialItemWorldAssetId | null {
  const candidate = `asset.${itemId}.world`;
  return MATERIAL_ITEM_WORLD_ASSET_IDS.find((assetId) => assetId === candidate) ?? null;
}

function sameValues(
  actual: readonly unknown[] | undefined,
  expected: readonly unknown[]
): boolean {
  return (
    Array.isArray(actual) &&
    actual.length === expected.length &&
    actual.every((value, index) => value === expected[index])
  );
}
