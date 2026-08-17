import path from "node:path";
import type { AssetAuditRecord } from "./full-asset-audit-schema";
import type { AssetWallCoverage } from "./full-asset-audit-wall";

export interface FullAssetAuditCoverage {
  readonly passed: boolean;
  readonly recordCount: number;
  readonly uniqueContentCount: number;
  readonly expectedThumbnailCount: number;
  readonly renderedThumbnailCount: number;
  readonly missingThumbnails: readonly string[];
  readonly unexpectedThumbnails: readonly string[];
  readonly allWall: AssetWallCoverage;
  readonly productionFocusWall: AssetWallCoverage;
  readonly renderFailureCount: number;
  readonly provenanceLinkedRecordCount: number;
  readonly provenanceUnlinkedRecordCount: number;
  readonly provenanceAliasRecordCount: number;
  readonly invalidProvenanceAssociations: readonly string[];
  readonly auditDecisionRecordCount: number;
  readonly invalidAuditDecisions: readonly string[];
  readonly issues: readonly string[];
}

export function buildFullAssetAuditCoverage(options: {
  readonly records: readonly AssetAuditRecord[];
  readonly productionFocusRecordCount: number;
  readonly renderedThumbnailFiles: readonly string[];
  readonly allWall: AssetWallCoverage;
  readonly productionFocusWall: AssetWallCoverage;
  readonly renderFailureCount: number;
}): FullAssetAuditCoverage {
  const expectedThumbnailFiles = [
    ...new Set(options.records.map((record) => `${record.sha256}.png`))
  ].sort(codepointCompare);
  const renderedThumbnailFiles = [...options.renderedThumbnailFiles]
    .sort(codepointCompare);
  const expectedSet = new Set(expectedThumbnailFiles);
  const renderedSet = new Set(renderedThumbnailFiles);
  const missingThumbnails = expectedThumbnailFiles.filter(
    (file) => !renderedSet.has(file)
  );
  const unexpectedThumbnails = renderedThumbnailFiles.filter(
    (file) => !expectedSet.has(file)
  );
  const issues: string[] = [];
  const invalidProvenanceAssociations = findInvalidProvenanceAssociations(
    options.records
  );
  const invalidAuditDecisions = options.records
    .filter((record) => !isValidAuditDecision(record))
    .map((record) => record.relativePath);
  if (missingThumbnails.length > 0) {
    issues.push(`Missing ${missingThumbnails.length} expected thumbnail(s)`);
  }
  if (unexpectedThumbnails.length > 0) {
    issues.push(`Found ${unexpectedThumbnails.length} unexpected thumbnail(s)`);
  }
  appendWallIssues(
    issues,
    "all wall",
    options.allWall,
    options.records.length
  );
  appendWallIssues(
    issues,
    "production focus wall",
    options.productionFocusWall,
    options.productionFocusRecordCount
  );
  if (options.renderFailureCount > 0) {
    issues.push(`Thumbnail render failures: ${options.renderFailureCount}`);
  }
  if (invalidProvenanceAssociations.length > 0) {
    issues.push(
      `Invalid provenance associations: ${invalidProvenanceAssociations.length}`
    );
  }
  if (invalidAuditDecisions.length > 0) {
    issues.push(`Invalid audit decisions: ${invalidAuditDecisions.length}`);
  }
  const provenanceLinkedRecordCount = options.records.filter(
    (record) => record.provenanceFiles.length > 0
  ).length;
  return {
    passed: issues.length === 0,
    recordCount: options.records.length,
    uniqueContentCount: expectedThumbnailFiles.length,
    expectedThumbnailCount: expectedThumbnailFiles.length,
    renderedThumbnailCount: renderedThumbnailFiles.length,
    missingThumbnails,
    unexpectedThumbnails,
    allWall: options.allWall,
    productionFocusWall: options.productionFocusWall,
    renderFailureCount: options.renderFailureCount,
    provenanceLinkedRecordCount,
    provenanceUnlinkedRecordCount:
      options.records.length - provenanceLinkedRecordCount,
    provenanceAliasRecordCount: options.records.filter(
      (record) => record.provenanceAliasOf !== null
    ).length,
    invalidProvenanceAssociations,
    auditDecisionRecordCount:
      options.records.length - invalidAuditDecisions.length,
    invalidAuditDecisions,
    issues
  };
}

export function assertFullAssetAuditCoverage(
  coverage: FullAssetAuditCoverage
): void {
  if (!coverage.passed) {
    throw new Error(
      `Full asset audit coverage failed: ${coverage.issues.join("; ")}`
    );
  }
}

function appendWallIssues(
  issues: string[],
  label: string,
  coverage: AssetWallCoverage,
  expectedCards: number
): void {
  const values = [
    ["declared", coverage.expectedCards],
    ["HTML", coverage.htmlCards],
    ["DOM", coverage.domCards],
    ["image", coverage.imageElements],
    ["loaded image", coverage.loadedImages]
  ] as const;
  for (const [kind, value] of values) {
    if (value !== expectedCards) {
      issues.push(
        `${label} ${kind} count ${value} does not match ${expectedCards}`
      );
    }
  }
}

function codepointCompare(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0;
}

function findInvalidProvenanceAssociations(
  records: readonly AssetAuditRecord[]
): string[] {
  const byPath = new Map(records.map((record) => [record.relativePath, record]));
  const invalid: string[] = [];
  for (const record of records) {
    const alias = record.provenanceAliasOf === null
      ? null
      : byPath.get(record.provenanceAliasOf);
    if (record.provenanceAliasOf !== null && (
      !record.relativePath.startsWith("docs/art/export/") ||
      !alias ||
      !alias.relativePath.startsWith("assets/source/concepts/") ||
      alias.sha256 !== record.sha256 ||
      alias.provenanceFiles.length === 0 ||
      !sameStrings(alias.provenanceFiles, record.provenanceFiles)
    )) {
      invalid.push(`${record.relativePath} -> ${record.provenanceAliasOf}`);
      continue;
    }
    const provenanceTarget = alias?.relativePath ?? record.relativePath;
    const targetDirectory = path.posix.dirname(provenanceTarget);
    for (const provenanceFile of record.provenanceFiles) {
      const provenanceDirectory = path.posix.dirname(provenanceFile);
      if (
        targetDirectory !== provenanceDirectory &&
        !targetDirectory.startsWith(`${provenanceDirectory}/`)
      ) {
        invalid.push(`${record.relativePath} -> ${provenanceFile}`);
      }
    }
  }
  return invalid.sort(codepointCompare);
}

function isValidAuditDecision(record: AssetAuditRecord): boolean {
  return new Set(["retain", "refine", "replace", "unused"])
    .has(record.auditVerdict) &&
    record.auditReason.trim().length > 0 &&
    record.auditDecisionRef ===
      "docs/production/67-visual-system-reset-audit.md#4-家族判定";
}

function sameStrings(first: readonly string[], second: readonly string[]): boolean {
  return first.length === second.length &&
    first.every((value, index) => value === second[index]);
}
