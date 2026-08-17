export const FULL_ASSET_AUDIT_ROOTS = [
  "assets/source",
  "assets/generated",
  "apps/web",
  "docs/art/export",
  "artifacts/visual-qa/r-style-frame-gate-w3-20260804/public"
] as const;

export type AssetAuditRole =
  | "runtime-generated"
  | "generated-candidate"
  | "source-master"
  | "qa-derivative"
  | "concept"
  | "rejected-history";

export type AssetAuditArea =
  | "01-world-terrain-environment"
  | "02-resources-items"
  | "03-machines-buildings"
  | "04-transport-belts"
  | "05-feedback-ports-vfx"
  | "06-icons-catalog-tech"
  | "07-hud-menu-shell"
  | "08-concepts-candidates-history"
  | "09-bulk-qa-derivatives";

export type AssetAuditVerdict = "retain" | "refine" | "replace" | "unused";

export interface AssetDimensions {
  readonly width: number | null;
  readonly height: number | null;
  readonly source: "png-ihdr" | "svg-viewbox" | "svg-size" | "unknown";
}

export interface AssetAuditRecord {
  readonly relativePath: string;
  readonly extension: string;
  readonly bytes: number;
  readonly sha256: string;
  readonly duplicateGroup: string | null;
  readonly dimensions: AssetDimensions;
  readonly thumbnailTreatment: "source-colors" | "current-color-dual-contrast";
  readonly role: AssetAuditRole;
  readonly area: AssetAuditArea;
  readonly family: string;
  readonly runtimeConsumers: readonly string[];
  readonly runtimeStatus:
    | "direct-import"
    | "glob-import"
    | "source-only"
    | "qa-only"
    | "concept-only"
    | "not-directly-loaded";
  readonly provenanceFiles: readonly string[];
  readonly provenanceAliasOf: string | null;
  readonly auditVerdict: AssetAuditVerdict;
  readonly auditReason: string;
  readonly auditDecisionRef: string;
}

export interface AssetAuditSourceObservation {
  readonly relativePath: string;
  readonly modifiedAt: string;
}

export interface AssetAuditRunMetadata {
  readonly schemaVersion: 1;
  readonly roundId: string;
  readonly generatedAt: string;
  readonly sourceObservations: readonly AssetAuditSourceObservation[];
}

export function classifyAssetRole(relativePath: string): AssetAuditRole {
  const value = relativePath.toLowerCase();
  if (
    value.startsWith(
      "artifacts/visual-qa/r-style-frame-gate-w3-20260804/public/"
    )
  ) {
    return "qa-derivative";
  }
  if (value.includes("/rejected") || value.includes("superseded")) {
    return "rejected-history";
  }
  if (
    value.includes("/qa/") ||
    value.includes("/qa@") ||
    value.includes("/qa-source/") ||
    value.includes("/previews@") ||
    value.includes("contact-sheet") ||
    value.includes("seam-sheet") ||
    value.includes("edge-check-sheet") ||
    value.includes("edge-sheet") ||
    value.includes("tile-3x3") ||
    value.includes("/comparisons/")
  ) {
    return "qa-derivative";
  }
  if (value.startsWith("docs/art/export/") || value.includes("/concepts/")) {
    return "concept";
  }
  if (value.startsWith("assets/generated/")) {
    return value.includes("runtime-candidate") || value.includes("completion-v1")
      ? "runtime-generated"
      : "generated-candidate";
  }
  return "source-master";
}

export function classifyAssetArea(
  relativePath: string,
  role = classifyAssetRole(relativePath)
): AssetAuditArea {
  const value = relativePath.toLowerCase();
  if (role === "qa-derivative") return "09-bulk-qa-derivatives";
  if (
    role === "concept" ||
    role === "rejected-history" ||
    value.includes("candidate")
  ) {
    return "08-concepts-candidates-history";
  }
  if (value.includes("belt") || value.includes("transport")) {
    return "04-transport-belts";
  }
  if (
    value.includes("world-surface") ||
    value.includes("terrain") ||
    value.includes("transition-mask") ||
    value.includes("/materials/") ||
    value.includes("environment")
  ) {
    return "01-world-terrain-environment";
  }
  if (value.includes("/items/") || value.includes("material-items")) {
    return "02-resources-items";
  }
  if (
    value.includes("/machines/") ||
    value.includes("/buildings/") ||
    value.includes("material-machines") ||
    value.includes("extractor") ||
    value.includes("splitter") ||
    value.includes("converter")
  ) {
    return "03-machines-buildings";
  }
  if (
    value.includes("port") ||
    value.includes("status") ||
    value.includes("cursor") ||
    value.includes("vfx") ||
    value.includes("effect")
  ) {
    return "05-feedback-ports-vfx";
  }
  if (
    value.includes("catalog-actions-tech") ||
    value.includes("symbol") ||
    value.includes("icon")
  ) {
    return "06-icons-catalog-tech";
  }
  return "07-hud-menu-shell";
}

export function classifyAssetFamily(relativePath: string): string {
  const families = [
    "world-surface-completion-v1",
    "world-surface-v1",
    "material-machines-completion-v1",
    "material-symbols-completion-v1",
    "material-machines-v1",
    "material-items-v1",
    "fullscreen-ui-shell-v1",
    "material-symbols-v1",
    "extractor-turntable-v0",
    "extractor-turntable-v1",
    "extractor-turntable-v2",
    "premium-2-5d-v0",
    "ui-directions-2026-07-27",
    "interface-materials-2026-08-01",
    "precision-splitter-2026-07-31",
    "specialist-extractors-2026-07-31",
    "world-environment-2026-07-31"
  ];
  return families.find((family) => relativePath.includes(family)) ??
    relativePath.split("/").slice(0, 4).join("/");
}
