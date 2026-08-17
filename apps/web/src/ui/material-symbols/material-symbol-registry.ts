import manifestJson from "../../../../../assets/generated/symbols/material-symbols-completion-v1/manifest.json";

const generatedSvgSources = import.meta.glob<string>(
  "../../../../../assets/generated/symbols/material-symbols-completion-v1/svg/**/*.svg",
  { eager: true, query: "?raw", import: "default" }
);

export interface MaterialSymbolDescriptor {
  readonly stableId: string;
  readonly contentId: string | null;
  readonly catalogId: string | null;
  readonly role: string;
  readonly family: string;
  readonly file: string;
  readonly url: string;
  readonly sourceSha256: string;
  readonly outputSha256: string;
}

interface MaterialSymbolManifestAsset {
  readonly stableId: string;
  readonly assetId: string;
  readonly contentId: string | null;
  readonly catalogId: string | null;
  readonly role: string;
  readonly family: string;
  readonly file: string;
  readonly sourceSha256: string;
  readonly outputSha256: string;
}

interface MaterialSymbolManifest {
  readonly schemaVersion: number;
  readonly buildId: string;
  readonly runtimeApproved: boolean;
  readonly counts: {
    readonly uniqueRuntimeFiles: number;
    readonly manifestEntries: number;
  };
  readonly format: {
    readonly mediaType: string;
    readonly paint: readonly string[];
    readonly externalReferences: boolean;
    readonly embeddedScripts: boolean;
    readonly embeddedFonts: boolean;
  };
  readonly assets: readonly MaterialSymbolManifestAsset[];
}

export interface MaterialSymbolRegistry {
  readonly candidateId: "material-symbols-completion-v1";
  readonly runtimeApproved: false;
  readonly assets: ReadonlyMap<string, MaterialSymbolDescriptor>;
}

const urlsByFile = new Map(
  Object.entries(generatedSvgSources).map(([modulePath, source]) => [
    relativeGeneratedFile(modulePath),
    inlineSvgMaskUrl(source)
  ])
);

export const MATERIAL_SYMBOL_REGISTRY = createMaterialSymbolRegistry(
  manifestJson,
  urlsByFile
);

export function createMaterialSymbolRegistry(
  value: unknown,
  urls: ReadonlyMap<string, string>
): MaterialSymbolRegistry {
  const manifest = value as MaterialSymbolManifest;
  if (
    manifest?.schemaVersion !== 1 ||
    manifest.buildId !== "material-symbols-completion-v1" ||
    manifest.runtimeApproved !== false ||
    manifest.counts?.uniqueRuntimeFiles !== 45 ||
    manifest.counts.manifestEntries !== 55 ||
    manifest.format?.mediaType !== "image/svg+xml" ||
    manifest.format.externalReferences !== false ||
    manifest.format.embeddedScripts !== false ||
    manifest.format.embeddedFonts !== false ||
    !manifest.format.paint.includes("currentColor") ||
    !Array.isArray(manifest.assets) ||
    manifest.assets.length !== 55
  ) {
    throw new Error("Material-symbol completion manifest contract is invalid");
  }
  if (urls.size !== 45) {
    throw new Error(`Material-symbol URL set expected 45 files; received ${urls.size}`);
  }
  const assets = new Map<string, MaterialSymbolDescriptor>();
  for (const asset of manifest.assets) {
    assertManifestAsset(asset);
    if (assets.has(asset.stableId)) {
      throw new Error(`Duplicate material-symbol ID: ${asset.stableId}`);
    }
    const url = urls.get(asset.file);
    if (!url) throw new Error(`Missing generated material-symbol file: ${asset.file}`);
    assets.set(asset.stableId, {
      stableId: asset.stableId,
      contentId: asset.contentId,
      catalogId: asset.catalogId,
      role: asset.role,
      family: asset.family,
      file: asset.file,
      url,
      sourceSha256: asset.sourceSha256,
      outputSha256: asset.outputSha256
    });
  }
  return {
    candidateId: "material-symbols-completion-v1",
    runtimeApproved: false,
    assets
  };
}

export function materialSymbolDescriptor(
  stableId: string
): MaterialSymbolDescriptor | null {
  return MATERIAL_SYMBOL_REGISTRY.assets.get(stableId) ?? null;
}

function assertManifestAsset(
  asset: MaterialSymbolManifestAsset
): void {
  if (
    typeof asset?.stableId !== "string" ||
    asset.assetId !== asset.stableId ||
    typeof asset.role !== "string" ||
    typeof asset.family !== "string" ||
    typeof asset.file !== "string" ||
    !asset.file.startsWith("svg/") ||
    !/^[0-9a-f]{64}$/.test(asset.sourceSha256) ||
    !/^[0-9a-f]{64}$/.test(asset.outputSha256) ||
    (asset.contentId !== null && typeof asset.contentId !== "string") ||
    (asset.catalogId !== null && typeof asset.catalogId !== "string")
  ) {
    throw new Error("Material-symbol manifest contains an invalid asset entry");
  }
}

function relativeGeneratedFile(modulePath: string): string {
  const marker = "/material-symbols-completion-v1/";
  const markerIndex = modulePath.lastIndexOf(marker);
  if (markerIndex < 0) {
    throw new Error(`Unexpected material-symbol module path: ${modulePath}`);
  }
  return modulePath.slice(markerIndex + marker.length);
}

function inlineSvgMaskUrl(source: string): string {
  if (!source.trimStart().startsWith("<svg")) {
    throw new Error("Generated material-symbol source is not SVG");
  }
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
}
