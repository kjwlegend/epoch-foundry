import { createHash } from "node:crypto";
import {
  readdir,
  readFile,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import {
  assertFullAssetAuditCoverage,
  buildFullAssetAuditCoverage,
  type FullAssetAuditCoverage
} from "./full-asset-audit-coverage";
import type {
  AssetAuditRecord,
  AssetAuditRunMetadata
} from "./full-asset-audit-schema";
import { renderFullAssetAuditThumbnails } from "./full-asset-audit-thumbnails";
import { writeAssetWall } from "./full-asset-audit-wall";

export const FULL_ASSET_AUDIT_ROUND_ID =
  "r-full-asset-audit-20260804-post-w3";
const AUDIT_SCOPE = [
  "assets/source",
  "assets/generated",
  "apps/web",
  "docs/art/export",
  "artifacts/visual-qa/r-style-frame-gate-w3-20260804/public"
] as const;
const AUDIT_EXCLUSIONS = [
  "reference-game",
  "all artifacts/visual-qa except the W3 public directory named in scope",
  "W3 private mapping, evaluator reports, aggregate, manifests, and non-image evidence"
] as const;

export async function writeFullAssetAuditOutputs(options: {
  readonly repositoryRoot: string;
  readonly outputRoot: string;
  readonly records: readonly AssetAuditRecord[];
  readonly runMetadata: AssetAuditRunMetadata;
}): Promise<FullAssetAuditCoverage> {
  const { repositoryRoot, outputRoot, records, runMetadata } = options;
  assertRunMetadata(records, runMetadata);
  const thumbnailRoot = path.join(outputRoot, "thumbnails");
  const failures = await renderFullAssetAuditThumbnails({
    repositoryRoot,
    thumbnailRoot,
    records
  });
  const summary = buildSummary(records);
  await writeFile(
    path.join(outputRoot, "asset-inventory.json"),
    renderDeterministicAssetInventory(records)
  );
  await writeFile(
    path.join(outputRoot, "run-metadata.json"),
    `${JSON.stringify(runMetadata, null, 2)}\n`
  );
  await writeFile(
    path.join(outputRoot, "asset-inventory.md"),
    inventoryMarkdown(records, summary)
  );
  await writeFile(
    path.join(outputRoot, "README.md"),
    auditReadme()
  );
  await writeFile(
    path.join(outputRoot, "runtime-asset-map.md"),
    runtimeMapMarkdown(records)
  );
  await writeFile(
    path.join(outputRoot, "render-failures.json"),
    `${JSON.stringify(failures, null, 2)}\n`
  );

  const allWall = await writeAssetWall({
    outputRoot,
    htmlFile: "asset-wall-all.html",
    pngFile: "asset-wall-all.png",
    records,
    summary,
    title: "ALL VISUAL FILES"
  });
  const productionRecords = records.filter(isProductionFocus);
  const productionFocusWall = await writeAssetWall({
    outputRoot,
    htmlFile: "asset-wall-production-focus.html",
    pngFile: "asset-wall-production-focus.png",
    records: productionRecords,
    summary: buildSummary(productionRecords),
    title: "RUNTIME + PROMOTABLE SOURCE FOCUS"
  });
  const coverage = buildFullAssetAuditCoverage({
    records,
    productionFocusRecordCount: productionRecords.length,
    renderedThumbnailFiles: await renderedThumbnailFiles(thumbnailRoot),
    allWall,
    productionFocusWall,
    renderFailureCount: failures.length
  });
  await writeFile(
    path.join(outputRoot, "coverage.json"),
    `${JSON.stringify(coverage, null, 2)}\n`
  );
  assertFullAssetAuditCoverage(coverage);
  await writeHashLedger(outputRoot, [
    "README.md",
    "asset-inventory.json",
    "asset-inventory.md",
    "runtime-asset-map.md",
    "render-failures.json",
    "coverage.json",
    "asset-wall-all.html",
    "asset-wall-all.png",
    "asset-wall-production-focus.html",
    "asset-wall-production-focus.png"
  ]);
  return coverage;
}

export function renderDeterministicAssetInventory(
  records: readonly AssetAuditRecord[]
): string {
  return `${JSON.stringify({
    schemaVersion: 4,
    roundId: FULL_ASSET_AUDIT_ROUND_ID,
    scope: AUDIT_SCOPE,
    exclusions: AUDIT_EXCLUSIONS,
    summary: buildSummary(records),
    records
  }, null, 2)}\n`;
}

function assertRunMetadata(
  records: readonly AssetAuditRecord[],
  metadata: AssetAuditRunMetadata
): void {
  if (metadata.roundId !== FULL_ASSET_AUDIT_ROUND_ID) {
    throw new Error(`Unexpected audit round metadata: ${metadata.roundId}`);
  }
  const recordPaths = records.map((record) => record.relativePath);
  const observationPaths = metadata.sourceObservations.map(
    (observation) => observation.relativePath
  );
  if (
    recordPaths.length !== observationPaths.length ||
    recordPaths.some((value, index) => value !== observationPaths[index])
  ) {
    throw new Error("Run metadata does not cover the deterministic inventory");
  }
}

function inventoryMarkdown(
  records: readonly AssetAuditRecord[],
  summary: ReturnType<typeof buildSummary>
): string {
  const byRole = countBy(records, (record) => record.role);
  const byArea = countBy(records, (record) => record.area);
  const byFamily = countBy(records, (record) => record.family);
  return `# Epoch Foundry full asset inventory\n\n` +
    `Round: \`${FULL_ASSET_AUDIT_ROUND_ID}\`  \n` +
    `Coverage: ${summary.total} visual files / ${summary.bytesLabel}  \n` +
    `Direct or glob Runtime imports: ${summary.runtimeImported}  \n` +
    `Exact-content extra copies: ${summary.duplicateFiles}  \n\n` +
    `Hash-verified provenance aliases: ${summary.provenanceAliases}  \n\n` +
    `Provenance linked / unlinked: ${summary.provenanceLinked} / ${summary.provenanceUnlinked}  \n\n` +
    `W3 exception: only the five visual files under \`artifacts/visual-qa/r-style-frame-gate-w3-20260804/public\` are included, always as \`qa-derivative / qa-only / unused\`. The private mapping, evaluator reports, aggregate, manifests, every other visual-QA packet, and this audit's own output are excluded.  \n\n` +
    `This is a technical inventory, not a visual retain decision. Runtime import means the file is reachable by application code; it does not mean the art direction is approved. Run timestamps and source mtimes live in run-metadata.json so this inventory remains deterministic.\n\n` +
    table("Role", byRole) + "\n" +
    table("Area", byArea) + "\n" +
    table("Audit verdict", countBy(records, (record) => record.auditVerdict)) + "\n" +
    table("Family", byFamily) + "\n";
}

function auditReadme(): string {
  return `# Post-W3 full asset audit\n\n` +
    `This directory is a complete visual-file inventory for round \`${FULL_ASSET_AUDIT_ROUND_ID}\`. It does not promote concepts or QA evidence into Runtime.\n\n` +
    `The sole artifact exception is \`artifacts/visual-qa/r-style-frame-gate-w3-20260804/public\`: its five public review images are classified as \`qa-derivative / qa-only / unused\` and are excluded from the production-focus wall. W3 private data, evaluator reports, aggregate, manifests, all other artifact packets, and this directory itself remain outside the scan. Markdown evaluation evidence is intentionally not counted as a visual-file card.\n\n` +
    `Use \`coverage.json\` for fail-closed card, thumbnail, provenance, decision, and decode checks; use \`sha256.txt\` to verify the published evidence bundle.\n`;
}

function runtimeMapMarkdown(records: readonly AssetAuditRecord[]): string {
  const imported = records.filter((record) => record.runtimeConsumers.length > 0);
  const byFamily = new Map<string, AssetAuditRecord[]>();
  for (const record of imported) {
    const values = byFamily.get(record.family) ?? [];
    values.push(record);
    byFamily.set(record.family, values);
  }
  const sections = [...byFamily.entries()]
    .sort(([first], [second]) => codepointCompare(first, second))
    .map(([family, values]) => {
      const consumers = [
        ...new Set(values.flatMap((value) => value.runtimeConsumers))
      ].sort(codepointCompare);
      return `## ${family}\n\n` +
        `Imported visual files: ${values.length}\n\n` +
        values.map((value) => `- \`${value.relativePath}\``).join("\n") +
        `\n\nConsumers:\n\n` +
        consumers.map((value) => `- \`${value}\``).join("\n");
    });
  return `# Runtime asset map\n\n` +
    `This map proves direct and glob imports only. Procedural Pixi/CSS presentation is listed in the visual audit decision report because it has no image file to inventory.\n\n` +
    sections.join("\n\n");
}

function buildSummary(records: readonly AssetAuditRecord[]) {
  const duplicateFiles = records.length - new Set(
    records.map((record) => record.sha256)
  ).size;
  const bytes = records.reduce((sum, record) => sum + record.bytes, 0);
  return {
    total: records.length,
    runtimeImported: records.filter(
      (record) => record.runtimeConsumers.length > 0
    ).length,
    duplicateFiles,
    provenanceAliases: records.filter(
      (record) => record.provenanceAliasOf !== null
    ).length,
    provenanceLinked: records.filter(
      (record) => record.provenanceFiles.length > 0
    ).length,
    provenanceUnlinked: records.filter(
      (record) => record.provenanceFiles.length === 0
    ).length,
    bytes,
    bytesLabel: formatBytes(bytes)
  };
}

function isProductionFocus(record: AssetAuditRecord): boolean {
  return record.runtimeConsumers.length > 0 ||
    record.role === "source-master" ||
    record.role === "runtime-generated";
}

function countBy<T>(
  values: readonly T[],
  key: (value: T) => string
): Map<string, number> {
  const result = new Map<string, number>();
  for (const value of values) {
    result.set(key(value), (result.get(key(value)) ?? 0) + 1);
  }
  return new Map(
    [...result.entries()].sort(
      (first, second) => second[1] - first[1] ||
        codepointCompare(first[0], second[0])
    )
  );
}

function table(label: string, values: ReadonlyMap<string, number>): string {
  return `## By ${label.toLowerCase()}\n\n| ${label} | Files |\n| --- | ---: |\n` +
    [...values.entries()].map(([key, count]) => `| ${key} | ${count} |`).join("\n") +
    "\n";
}

function formatBytes(bytes: number): string {
  const units = ["B", "KiB", "MiB", "GiB"];
  let value = bytes;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

async function renderedThumbnailFiles(root: string): Promise<string[]> {
  return (await readdir(root))
    .filter((file) => /^[0-9a-f]{64}\.png$/.test(file))
    .sort(codepointCompare);
}

async function writeHashLedger(root: string, files: readonly string[]): Promise<void> {
  const lines: string[] = [];
  for (const file of files) {
    const bytes = await readFile(path.join(root, file));
    lines.push(`${createHash("sha256").update(bytes).digest("hex")}  ${file}`);
  }
  await writeFile(path.join(root, "sha256.txt"), `${lines.join("\n")}\n`);
}

function codepointCompare(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0;
}
