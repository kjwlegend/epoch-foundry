import { readFile } from "node:fs/promises";
import path from "node:path";
import { sanitizeRuntimeSvg, sha256 } from "./svg-runtime.mjs";

const SOURCE_FAMILIES = {
  items: {
    root: "assets/source/sprites/items/material-items-v1",
    manifest: "source-manifest.json",
    validation: "qa/validation-report.json",
    provenance: "provenance.md"
  },
  portsStatus: {
    root: "assets/source/ui/material-symbols-v1/ports-status",
    manifest: "source-manifest.json",
    validation: "qa/validation-report.json",
    provenance: "provenance.md"
  },
  catalogActionsTech: {
    root: "assets/source/ui/material-symbols-v1/catalog-actions-tech",
    manifest: "source-manifest.json",
    validation: "qa/validation-report.json",
    provenance: "provenance.md"
  }
};

export async function loadSourceCatalog(repoRoot) {
  const items = await readFamily(repoRoot, SOURCE_FAMILIES.items);
  const portsStatus = await readFamily(repoRoot, SOURCE_FAMILIES.portsStatus);
  const catalogActionsTech = await readFamily(repoRoot, SOURCE_FAMILIES.catalogActionsTech);
  assertSourceFamily(items, "source.items.material-items-v1", 10);
  assertSourceFamily(portsStatus, "source.ui.material-symbols-v1.ports-status", 10);
  assertSourceFamily(catalogActionsTech, "source.ui.material-symbols-v1.catalog-actions-tech", 25);
  const itemHashes = new Map(items.validation.sources.map((source) => [source.file, source.sha256]));
  const sources = [];
  const entries = [];

  for (const item of items.manifest.items) {
    const sourceSha256 = requiredString(itemHashes.get(item.source), `item hash for ${item.source}`);
    const source = await loadSvgSource(repoRoot, items, item.source, sourceSha256, `svg/items/${item.contentId}.svg`);
    sources.push(source);
    if (!Array.isArray(item.outputs) || item.outputs.length !== 2) {
      throw new Error(`${item.contentId} must define world and icon outputs`);
    }
    for (const output of item.outputs) {
      entries.push(createEntry({
        stableId: output.assetId,
        contentId: item.contentId,
        catalogId: null,
        role: output.role,
        family: "item",
        functionalName: item.functionalName,
        sourceSetId: items.manifest.sourceSetId,
        source,
        licenseRef: items.manifest.licenseRef,
        logicalSize: output.logicalSize,
        anchor: output.anchor
      }));
    }
  }

  for (const asset of portsStatus.manifest.assets) {
    const source = await loadSvgSource(
      repoRoot,
      portsStatus,
      asset.source,
      asset.sha256,
      `svg/ports-status/${asset.assetId}.svg`
    );
    sources.push(source);
    entries.push(createEntry({
      stableId: asset.assetId,
      contentId: null,
      catalogId: null,
      role: asset.role,
      family: asset.assetId.startsWith("asset.port.") ? "port" : "status",
      functionalName: asset.functionalName,
      sourceSetId: portsStatus.manifest.sourceSetId,
      source,
      licenseRef: portsStatus.manifest.licenseRef,
      logicalSize: portsStatus.manifest.assetDefaults.logicalSize,
      anchor: portsStatus.manifest.assetDefaults.anchor
    }));
  }

  for (const asset of catalogActionsTech.manifest.assets) {
    const source = await loadSvgSource(
      repoRoot,
      catalogActionsTech,
      asset.source,
      asset.sha256,
      `svg/catalog-actions-tech/${asset.assetId}.svg`
    );
    sources.push(source);
    entries.push(createEntry({
      stableId: asset.assetId,
      contentId: null,
      catalogId: asset.catalogId ?? null,
      role: roleForFamily(asset.family),
      family: asset.family,
      functionalName: asset.functionalName,
      sourceSetId: catalogActionsTech.manifest.sourceSetId,
      source,
      licenseRef: catalogActionsTech.manifest.licenseRef,
      logicalSize: [24, 24],
      anchor: [0.5, 0.5]
    }));
  }

  assertCatalog(sources, entries);
  return {
    sources,
    entries: entries.sort((left, right) => left.stableId.localeCompare(right.stableId, "en")),
    provenance: [items, portsStatus, catalogActionsTech].map((family) => ({
      sourceSetId: family.manifest.sourceSetId,
      licenseRef: family.manifest.licenseRef,
      sourceRoot: family.config.root,
      provenanceFile: `${family.config.root}/${family.config.provenance}`,
      provenanceSha256: sha256(family.provenanceBytes),
      authoringMethod: family.manifest.authoringMethod ?? "original-deterministic-vector-geometry",
      originalInternalWork: true,
      externalAttributionRequired: false,
      permittedUse: ["use", "modify", "build", "redistribute", "commercial-release"]
    }))
  };
}

function createEntry(input) {
  return {
    stableId: input.stableId,
    assetId: input.stableId,
    contentId: input.contentId,
    catalogId: input.catalogId,
    role: input.role,
    family: input.family,
    functionalName: input.functionalName,
    type: "svg-icon",
    file: input.source.outputFile,
    sourceSetId: input.sourceSetId,
    sourceFile: input.source.sourceFile,
    sourceSha256: input.source.sourceSha256,
    outputSha256: input.source.outputSha256,
    licenseRef: input.licenseRef,
    logicalSize: input.logicalSize,
    anchor: input.anchor
  };
}

async function readFamily(repoRoot, config) {
  const root = path.join(repoRoot, config.root);
  const [manifestBytes, validationBytes, provenanceBytes] = await Promise.all([
    readFile(path.join(root, config.manifest)),
    readFile(path.join(root, config.validation)),
    readFile(path.join(root, config.provenance))
  ]);
  return {
    config,
    manifest: JSON.parse(manifestBytes.toString("utf8")),
    validation: JSON.parse(validationBytes.toString("utf8")),
    provenanceBytes
  };
}

async function loadSvgSource(repoRoot, family, filename, expectedHash, outputFile) {
  if (!/^[a-z0-9.-]+\.master\.svg$/.test(filename)) {
    throw new Error(`Invalid material-symbol source filename: ${filename}`);
  }
  const sourceFile = `${family.config.root}/${filename}`;
  const bytes = await readFile(path.join(repoRoot, sourceFile));
  const sourceSha256 = sha256(bytes);
  if (sourceSha256 !== expectedHash) {
    throw new Error(`Source hash mismatch for ${sourceFile}: ${sourceSha256}`);
  }
  const outputBytes = sanitizeRuntimeSvg(bytes, sourceFile);
  return { sourceFile, sourceSha256, outputFile, outputBytes, outputSha256: sha256(outputBytes) };
}

function assertSourceFamily(family, expectedId, expectedCount) {
  if (family.manifest.schemaVersion !== 1 || family.manifest.sourceSetId !== expectedId) {
    throw new Error(`Unexpected source manifest: ${expectedId}`);
  }
  if (family.manifest.runtimeApproved !== false) {
    throw new Error(`${expectedId} must remain runtimeApproved false`);
  }
  const records = family.manifest.items ?? family.manifest.assets;
  if (!Array.isArray(records) || records.length !== expectedCount) {
    throw new Error(`${expectedId} expected ${expectedCount} source records`);
  }
  if (!family.manifest.licenseRef || !family.validation) {
    throw new Error(`${expectedId} is missing license or validation evidence`);
  }
}

function assertCatalog(sources, entries) {
  if (sources.length !== 45) throw new Error(`Expected 45 source SVGs; received ${sources.length}`);
  if (entries.length !== 55) throw new Error(`Expected 55 manifest entries; received ${entries.length}`);
  const sourceFiles = new Set(sources.map((source) => source.outputFile));
  const stableIds = new Set(entries.map((entry) => entry.stableId));
  if (sourceFiles.size !== 45 || stableIds.size !== 55) throw new Error("Material-symbol IDs or files are duplicated");
  for (const entry of entries) {
    if (!/^asset\.[a-z0-9.-]+$/.test(entry.stableId)) throw new Error(`Invalid stable ID: ${entry.stableId}`);
    if (!sourceFiles.has(entry.file)) throw new Error(`Manifest references missing output: ${entry.file}`);
    for (const key of ["stableId", "assetId", "contentId", "catalogId", "role", "file", "sourceSha256", "outputSha256"]) {
      if (!(key in entry)) throw new Error(`Manifest entry ${entry.stableId} is missing ${key}`);
    }
  }
  const itemEntries = entries.filter((entry) => entry.family === "item");
  if (itemEntries.length !== 20 || new Set(itemEntries.map((entry) => entry.contentId)).size !== 10) {
    throw new Error("Item world/icon entry contract changed");
  }
  for (const contentId of new Set(itemEntries.map((entry) => entry.contentId))) {
    const pair = itemEntries.filter((entry) => entry.contentId === contentId);
    if (pair.length !== 2 || new Set(pair.map((entry) => entry.file)).size !== 1) {
      throw new Error(`${contentId} world/icon outputs must share one cleaned SVG file`);
    }
  }
}

function roleForFamily(family) {
  const roles = {
    category: "catalog-category",
    group: "catalog-group",
    action: "ui-action",
    tech: "technology-state"
  };
  return requiredString(roles[family], `role for family ${family}`);
}

function requiredString(value, label) {
  if (typeof value !== "string" || value.length === 0) throw new Error(`Missing ${label}`);
  return value;
}
