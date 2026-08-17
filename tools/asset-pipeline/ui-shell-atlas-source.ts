import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  UI_SHELL_FILL_SOURCES,
  UI_SHELL_FRAME_SOURCES,
  UI_SHELL_ORNAMENT_SOURCES,
  UI_SHELL_SOURCE_SCALE
} from "./ui-shell-source-spec";
import { compareUiShellAssetIds } from "./ui-shell-atlas-order";
import type {
  UiShellExportSpec,
  UiShellSourceDefinition,
  UiShellSourceFileRecord,
  ValidatedUiShellSourceAsset,
  ValidatedUiShellSourceSet
} from "./ui-shell-atlas-types";

export const DEFAULT_UI_SHELL_SOURCE_ROOT = path.resolve(
  "assets/source/ui/fullscreen-shell-v1"
);
export const DEFAULT_UI_SHELL_QA_ROOT = path.resolve(
  "artifacts/visual-qa/r-ui-shell-source-v4-20260802"
);

const EXPECTED_SOURCE_SET_ID = "source.ui.fullscreen-shell-v1";
const EXPECTED_LICENSE = "license.internal-fullscreen-ui-shell-v1";

export async function readValidatedUiShellSourceSet(input: {
  readonly sourceRoot?: string;
  readonly qaRoot?: string;
} = {}): Promise<ValidatedUiShellSourceSet> {
  const sourceRoot = path.resolve(
    input.sourceRoot ?? DEFAULT_UI_SHELL_SOURCE_ROOT
  );
  const qaRoot = path.resolve(input.qaRoot ?? DEFAULT_UI_SHELL_QA_ROOT);
  const exportSpecPath = path.join(sourceRoot, "export-spec.json");
  const qaReportPath = path.join(qaRoot, "qa-report.md");
  const qaDecisionsPath = path.join(qaRoot, "gate-decisions.json");
  const [exportBytes, reportBytes, decisionBytes] = await Promise.all([
    readFile(exportSpecPath),
    readFile(qaReportPath),
    readFile(qaDecisionsPath)
  ]);
  const spec = validateUiShellExportSpecValue(
    JSON.parse(exportBytes.toString("utf8")) as unknown
  );
  validateUiShellQaGate(
    reportBytes.toString("utf8"),
    JSON.parse(decisionBytes.toString("utf8")) as unknown,
    spec.sourceFiles.map(({ assetId }) => assetId)
  );

  const definitions = sourceDefinitions(spec);
  const filesById = new Map(
    spec.sourceFiles.map((source) => [source.assetId, source])
  );
  const assets: ValidatedUiShellSourceAsset[] = [];
  for (const definition of definitions) {
    const source = filesById.get(definition.assetId);
    if (!source) throw new Error(`Missing source file for ${definition.assetId}`);
    const absolutePath = resolveInside(sourceRoot, source.file);
    const bytes = await readFile(absolutePath);
    if (sha256(bytes) !== source.sha256) {
      throw new Error(`Source SHA-256 mismatch for ${definition.assetId}`);
    }
    const expectedWidth = definition.logicalWidth * UI_SHELL_SOURCE_SCALE;
    const expectedHeight = definition.logicalHeight * UI_SHELL_SOURCE_SCALE;
    if (
      source.sourceWidth !== expectedWidth ||
      source.sourceHeight !== expectedHeight
    ) {
      throw new Error(`Source dimensions mismatch for ${definition.assetId}`);
    }
    assertSvgDimensions(bytes.toString("utf8"), expectedWidth, expectedHeight);
    assets.push({ definition, source, bytes });
  }

  return {
    sourceRoot,
    exportSpecPath,
    exportSpecSha256: sha256(exportBytes),
    qaReportPath,
    qaReportSha256: sha256(reportBytes),
    qaDecisionsPath,
    qaDecisionsSha256: sha256(decisionBytes),
    spec,
    assets
  };
}

export function validateUiShellExportSpecValue(
  value: unknown
): UiShellExportSpec {
  const record = requiredRecord(value, "UI shell export spec");
  requireEqual(record.schemaVersion, 1, "schemaVersion");
  requireEqual(record.sourceSetId, EXPECTED_SOURCE_SET_ID, "sourceSetId");
  requireEqual(record.sourceScale, UI_SHELL_SOURCE_SCALE, "sourceScale");
  requireEqual(record.colorSpace, "sRGB", "colorSpace");
  requireEqual(record.alphaMode, "straight", "alphaMode");
  requireEqual(
    record.alphaCleanRequiredAfterRasterization,
    true,
    "alphaCleanRequiredAfterRasterization"
  );
  requireEqual(record.runtimeApproved, false, "runtimeApproved");
  requireEqual(record.licenseRef, EXPECTED_LICENSE, "licenseRef");
  const renderer = requiredRecord(record.sourceRenderer, "sourceRenderer");
  requireEqual(renderer.kind, "chromium-svg", "sourceRenderer.kind");
  requireEqual(
    renderer.testedVersion,
    "149.0.7827.55",
    "sourceRenderer.testedVersion"
  );
  requireEqual(
    renderer.fallbackPolicy,
    "cross-validated-resvg-only",
    "sourceRenderer.fallbackPolicy"
  );

  assertExactDefinitions(record.frames, UI_SHELL_FRAME_SOURCES, "frames");
  assertExactDefinitions(record.fills, UI_SHELL_FILL_SOURCES, "fills");
  assertExactDefinitions(
    record.ornaments,
    UI_SHELL_ORNAMENT_SOURCES,
    "ornaments"
  );
  if (!Array.isArray(record.sourceFiles) || record.sourceFiles.length !== 15) {
    throw new Error("sourceFiles must contain exactly 15 entries");
  }
  const sourceFiles = record.sourceFiles.map((entry, index) =>
    validateSourceFile(entry, index)
  );
  const sourceIds = sourceFiles.map(({ assetId }) => assetId);
  const sortedIds = [...sourceIds].sort(compareUiShellAssetIds);
  if (new Set(sourceIds).size !== 15 || !arraysEqual(sourceIds, sortedIds)) {
    throw new Error("sourceFiles must use unique, ascending Asset IDs");
  }
  const expectedIds = sourceDefinitionsFromConstants()
    .map(({ assetId }) => assetId)
    .sort(compareUiShellAssetIds);
  if (!arraysEqual(sourceIds, expectedIds)) {
    throw new Error("sourceFiles do not match the 15 declared definitions");
  }
  return record as unknown as UiShellExportSpec;
}

function validateUiShellQaGate(
  report: string,
  value: unknown,
  expectedIds: readonly string[]
): void {
  if (!/Decision:\*\* \*\*PASS — Source-ready U1\./.test(report)) {
    throw new Error("Independent V4 report does not explicitly PASS U1");
  }
  const decisions = requiredRecord(value, "UI shell V4 gate decisions");
  requireEqual(decisions.overallGate, "source-ready-u1", "overallGate");
  requireEqual(decisions.runtimeApproved, false, "QA runtimeApproved");
  const counts = requiredRecord(decisions.counts, "QA counts");
  requireEqual(counts["source-ready-u1"], 15, "QA source-ready count");
  requireEqual(counts.rework, 0, "QA rework count");
  if (!Array.isArray(decisions.assets) || decisions.assets.length !== 15) {
    throw new Error("Independent V4 QA must decide all 15 assets");
  }
  const approvedIds = decisions.assets.map((entry, index) => {
    const asset = requiredRecord(entry, `QA asset ${index}`);
    requireEqual(asset.gate, "source-ready-u1", `QA asset ${index} gate`);
    if (typeof asset.assetId !== "string") {
      throw new Error(`QA asset ${index} has no Asset ID`);
    }
    return asset.assetId;
  });
  if (
    !arraysEqual(
      [...approvedIds].sort(compareUiShellAssetIds),
      [...expectedIds].sort(compareUiShellAssetIds)
    )
  ) {
    throw new Error("Independent V4 QA Asset IDs do not match the source set");
  }
}

function sourceDefinitions(spec: UiShellExportSpec): UiShellSourceDefinition[] {
  return [
    ...spec.frames.map((definition) => ({ ...definition, kind: "frame" as const })),
    ...spec.fills.map((definition) => ({ ...definition, kind: "fill" as const })),
    ...spec.ornaments.map((definition) => ({
      ...definition,
      kind: "ornament" as const
    }))
  ].sort((left, right) =>
    compareUiShellAssetIds(left.assetId, right.assetId)
  );
}

function sourceDefinitionsFromConstants(): UiShellSourceDefinition[] {
  return sourceDefinitions({
    frames: UI_SHELL_FRAME_SOURCES,
    fills: UI_SHELL_FILL_SOURCES,
    ornaments: UI_SHELL_ORNAMENT_SOURCES
  } as UiShellExportSpec);
}

function validateSourceFile(value: unknown, index: number): UiShellSourceFileRecord {
  const record = requiredRecord(value, `sourceFiles[${index}]`);
  for (const field of ["assetId", "file", "sha256"] as const) {
    if (typeof record[field] !== "string") {
      throw new Error(`sourceFiles[${index}].${field} must be a string`);
    }
  }
  if (!/^[a-f0-9]{64}$/.test(record.sha256 as string)) {
    throw new Error(`sourceFiles[${index}].sha256 is invalid`);
  }
  for (const field of ["sourceWidth", "sourceHeight"] as const) {
    if (!Number.isInteger(record[field]) || Number(record[field]) <= 0) {
      throw new Error(`sourceFiles[${index}].${field} must be positive`);
    }
  }
  return record as unknown as UiShellSourceFileRecord;
}

function assertExactDefinitions(
  actual: unknown,
  expected: unknown,
  label: string
): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${label} differ from the accepted source contract`);
  }
}

function assertSvgDimensions(svg: string, width: number, height: number): void {
  const widthMatch = svg.match(/<svg\b[^>]*\bwidth="(\d+)"/);
  const heightMatch = svg.match(/<svg\b[^>]*\bheight="(\d+)"/);
  if (Number(widthMatch?.[1]) !== width || Number(heightMatch?.[1]) !== height) {
    throw new Error(`SVG dimensions must be ${width} × ${height}`);
  }
}

function resolveInside(root: string, relative: string): string {
  const absolute = path.resolve(root, relative);
  const route = path.relative(root, absolute);
  if (route.startsWith("..") || path.isAbsolute(route) || route === "") {
    throw new Error(`Source path escapes source root: ${relative}`);
  }
  return absolute;
}

function requiredRecord(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be an object`);
  }
  return value as Record<string, unknown>;
}

function requireEqual(actual: unknown, expected: unknown, label: string): void {
  if (actual !== expected) throw new Error(`${label} must be ${String(expected)}`);
}

function arraysEqual(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, i) => value === right[i]);
}

export function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
