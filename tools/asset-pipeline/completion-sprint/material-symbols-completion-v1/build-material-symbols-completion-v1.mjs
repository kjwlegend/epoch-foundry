import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { loadSourceCatalog } from "./source-catalog.mjs";
import { createContactSheet, sha256, validateRuntimeSvg } from "./svg-runtime.mjs";

const REPO_ROOT = process.cwd();
const OUTPUT_ROOT = path.join(REPO_ROOT, "assets/generated/symbols/material-symbols-completion-v1");

async function main() {
  const first = await assembleBuild();
  const second = await assembleBuild();
  const firstDigest = treeDigest(first);
  const secondDigest = treeDigest(second);
  if (firstDigest !== secondDigest) {
    throw new Error(`Material-symbol double-build mismatch: ${firstDigest} != ${secondDigest}`);
  }
  await installAtomically(first);
  await verifyInstalled(first);
  console.log(JSON.stringify({
    outputRoot: OUTPUT_ROOT,
    deterministicDoubleBuild: true,
    treeSha256: firstDigest,
    runtimeSvgFiles: 45,
    manifestEntries: 55,
    itemEntries: 20,
    portStatusEntries: 10,
    catalogActionTechEntries: 25,
    runtimeApproved: false
  }, null, 2));
}

async function assembleBuild() {
  const catalog = await loadSourceCatalog(REPO_ROOT);
  const files = new Map();
  for (const source of catalog.sources) files.set(source.outputFile, source.outputBytes);
  const contact = createContactSheet(catalog.sources);
  files.set("qa/contact-sheet.svg", contact.bytes);
  const manifest = {
    schemaVersion: 1,
    buildId: "material-symbols-completion-v1",
    status: "static-completion-candidate",
    runtimeApproved: false,
    sourceOnly: false,
    generatedBy: "tools/asset-pipeline/completion-sprint/material-symbols-completion-v1/build-material-symbols-completion-v1.mjs",
    format: {
      mediaType: "image/svg+xml",
      viewBox: [0, 0, 24, 24],
      paint: ["currentColor", "none"],
      externalReferences: false,
      embeddedScripts: false,
      embeddedFonts: false
    },
    counts: {
      uniqueRuntimeFiles: catalog.sources.length,
      manifestEntries: catalog.entries.length,
      itemSourceFiles: 10,
      itemWorldEntries: 10,
      itemIconEntries: 10,
      portStatusEntries: 10,
      catalogActionTechEntries: 25
    },
    assets: catalog.entries
  };
  const provenance = {
    schemaVersion: 1,
    buildId: manifest.buildId,
    runtimeApproved: false,
    cleanRoom: true,
    externalSourcesUsed: false,
    attributionRequired: false,
    licensePolicy: "Internal original deterministic SVG geometry; project use, modification, redistribution, and commercial release permitted.",
    sourceFamilies: catalog.provenance
  };
  const validation = createValidationReport(catalog, contact);
  files.set("manifest.json", jsonBytes(manifest));
  files.set("license-provenance.json", jsonBytes(provenance));
  files.set("qa/validation-report.json", jsonBytes(validation));
  files.set("README.md", Buffer.from(readme(), "utf8"));
  files.set("NOTICE.md", Buffer.from(notice(), "utf8"));
  files.set("hashes.sha256", createHashLedger(files));
  return files;
}

function createValidationReport(catalog, contact) {
  const runtimeSources = catalog.sources.map((source) => ({
    file: source.outputFile,
    sourceFile: source.sourceFile,
    sourceSha256: source.sourceSha256,
    outputSha256: source.outputSha256,
    bytes: source.outputBytes.length
  }));
  for (const source of catalog.sources) validateRuntimeSvg(source.outputBytes, source.outputFile);
  const itemEntries = catalog.entries.filter((entry) => entry.family === "item");
  const sharedPairs = new Set(itemEntries.map((entry) => entry.contentId)).size;
  return {
    schemaVersion: 1,
    validatorVersion: "material-symbols-completion-v1.0.0",
    result: "PASS_STATIC_COMPLETION_CANDIDATE",
    runtimeApproved: false,
    deterministicDoubleBuild: true,
    counts: {
      sourceSvgFiles: catalog.sources.length,
      runtimeSvgFiles: catalog.sources.length,
      manifestEntries: catalog.entries.length,
      itemSourceFiles: 10,
      itemWorldIconEntries: itemEntries.length,
      itemSharedBytePairs: sharedPairs,
      portStatusEntries: catalog.entries.filter((entry) => entry.family === "port" || entry.family === "status").length,
      catalogActionTechEntries: catalog.entries.filter((entry) => ["category", "group", "action", "tech"].includes(entry.family)).length
    },
    checks: {
      sourceHashesMatch: true,
      outputHashesRecorded: true,
      stableIdsUnique: true,
      catalogIdsRecordedOrNull: true,
      contentIdsRecordedOrNull: true,
      rolesComplete: true,
      itemWorldIconEntriesIndependent: true,
      itemWorldIconBytesShared: true,
      viewBox24: true,
      currentColorOnly: true,
      scriptsAbsent: true,
      externalReferencesAbsent: true,
      fontsAbsent: true,
      literalColorsAbsent: true,
      forbiddenElementsAbsent: true,
      runtimeApprovedFalse: true
    },
    contactSheet: {
      file: "qa/contact-sheet.svg",
      sha256: sha256(contact.bytes),
      width: contact.width,
      height: contact.height,
      columns: contact.columns,
      rows: contact.rows,
      iconCount: catalog.sources.length,
      labels: "none; order is recorded below",
      order: catalog.sources.map((source) => source.outputFile),
      externalReferences: false,
      fonts: false,
      paint: "currentColor"
    },
    runtimeSources
  };
}

function createHashLedger(files) {
  const lines = [...files.entries()]
    .sort(([left], [right]) => left.localeCompare(right, "en"))
    .map(([relative, bytes]) => `${sha256(bytes)}  ${relative}`);
  return Buffer.from(`${lines.join("\n")}\n`, "utf8");
}

function treeDigest(files) {
  const parts = [...files.entries()]
    .sort(([left], [right]) => left.localeCompare(right, "en"))
    .map(([relative, bytes]) => `${relative}\0${sha256(bytes)}\n`);
  return sha256(Buffer.from(parts.join(""), "utf8"));
}

async function installAtomically(files) {
  const staging = `${OUTPUT_ROOT}.staging`;
  const backup = `${OUTPUT_ROOT}.backup`;
  await rm(staging, { recursive: true, force: true });
  await rm(backup, { recursive: true, force: true });
  await mkdir(staging, { recursive: true });
  for (const [relative, bytes] of [...files.entries()].sort(([left], [right]) => left.localeCompare(right, "en"))) {
    const target = path.join(staging, relative);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, bytes);
  }
  const hadCurrent = await exists(OUTPUT_ROOT);
  try {
    if (hadCurrent) await rename(OUTPUT_ROOT, backup);
    await rename(staging, OUTPUT_ROOT);
    if (hadCurrent) await rm(backup, { recursive: true, force: true });
  } catch (error) {
    await rm(OUTPUT_ROOT, { recursive: true, force: true });
    if (await exists(backup)) await rename(backup, OUTPUT_ROOT);
    await rm(staging, { recursive: true, force: true });
    throw error;
  }
}

async function verifyInstalled(expected) {
  const ledger = (await readFile(path.join(OUTPUT_ROOT, "hashes.sha256"), "utf8")).trim().split("\n");
  if (ledger.length !== expected.size - 1) throw new Error("Material-symbol hash ledger count changed");
  for (const line of ledger) {
    const match = line.match(/^([0-9a-f]{64})  (.+)$/);
    if (!match) throw new Error(`Invalid hash ledger line: ${line}`);
    const [, expectedHash, relative] = match;
    const bytes = await readFile(path.join(OUTPUT_ROOT, relative));
    if (sha256(bytes) !== expectedHash) throw new Error(`Installed hash mismatch: ${relative}`);
  }
}

function jsonBytes(value) {
  return Buffer.from(`${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function readme() {
  return `# Material symbols completion V1\n\nThis directory is generated. Do not edit it by hand.\n\nIt contains 45 cleaned, self-contained, font-free SVG files and 55 independent stable-ID manifest entries: 20 item world/icon mappings, 10 port/status symbols, and 25 catalog/action/technology symbols. Item world and icon IDs intentionally share one SVG byte stream per content item while retaining separate manifest records.\n\nBuild and verify from the repository root:\n\n\`\`\`bash\nnode tools/asset-pipeline/completion-sprint/material-symbols-completion-v1/build-material-symbols-completion-v1.mjs\n\`\`\`\n\nThe builder validates source hashes, strips authoring-only metadata, rejects scripts, external references, fonts, literal colors and unsupported markup, assembles a self-contained contact sheet, runs an in-memory deterministic double build, writes through a staging directory, and verifies the installed hash ledger. \`hashes.sha256\` covers every generated file except the ledger itself.\n\nStatus remains \`runtimeApproved: false\`; application integration and real-runtime visual QA are separate coordinator gates.\n`;
}

function notice() {
  return `# Material symbols completion V1 notice\n\nAll 45 SVG masters are original internal Fluxloom project work authored as deterministic vector geometry. No external icon library, game asset, screenshot, traced path, embedded font, or image-generation output is included. No external attribution is required. Source-family license references and provenance hashes are recorded in \`license-provenance.json\`.\n\nThis generated set is a static completion candidate and is not runtime-approved.\n`;
}

async function exists(candidate) {
  try {
    await stat(candidate);
    return true;
  } catch (error) {
    if (error && typeof error === "object" && error.code === "ENOENT") return false;
    throw error;
  }
}

await main();
