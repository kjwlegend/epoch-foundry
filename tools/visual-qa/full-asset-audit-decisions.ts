import type {
  AssetAuditArea,
  AssetAuditRole,
  AssetAuditVerdict
} from "./full-asset-audit-schema";

export interface AssetAuditDecision {
  readonly auditVerdict: AssetAuditVerdict;
  readonly auditReason: string;
  readonly auditDecisionRef: string;
}

const FAMILY_DECISION_REF =
  "docs/production/67-visual-system-reset-audit.md#4-家族判定";

export const ASSET_AUDIT_ROLE_DECISIONS: Readonly<
  Partial<Record<AssetAuditRole, AssetAuditDecision>>
> = {
  "qa-derivative": decision(
    "unused",
    "QA derivative only; it is evidence for validation and does not count as production art."
  ),
  concept: decision(
    "unused",
    "Concept-only image with no approved Runtime purpose; retain only as decision history."
  ),
  "rejected-history": decision(
    "unused",
    "Rejected or superseded visual history; it must not be promoted into the current visual system."
  ),
  "generated-candidate": decision(
    "unused",
    "Generated candidate without current visual approval; Runtime reachability alone is not a retain decision."
  )
};

export const ASSET_AUDIT_FAMILY_DECISIONS: Readonly<
  Record<string, AssetAuditDecision | Readonly<Partial<Record<AssetAuditArea, AssetAuditDecision>>>>
> = {
  "world-surface-completion-v1": decision(
    "replace",
    "Current gray-brown surface pixels fail the accepted visual direction; deterministic atlas and mask tooling is retained separately."
  ),
  "world-surface-v1": decision(
    "replace",
    "Current gray-brown surface pixels and uniform photo-like noise must be replaced; QA derivatives remain unused evidence."
  ),
  "material-machines-completion-v1": decision(
    "refine",
    "Machine silhouette and metal-contact language are usable, but projection, scale, outline, lighting and state coverage need one coherent pass."
  ),
  "material-machines-v1": decision(
    "refine",
    "Machine silhouette direction is usable, but projection, scale, outline, lighting and complete operating states remain inconsistent."
  ),
  "material-items-v1": decision(
    "replace",
    "Flat shared item glyphs do not read as grounded world objects; split world sprites from UI icons while preserving resource semantics."
  ),
  "material-symbols-completion-v1": symbolDecisions(),
  "material-symbols-v1": symbolDecisions(),
  "fullscreen-ui-shell-v1": decision(
    "replace",
    "Current dark rectangular shell material carries the rejected dashboard language; preserve information structure, not these pixels."
  ),
  "assets/source/ui/fullscreen-shell-v1": decision(
    "replace",
    "Current dark rectangular shell material carries the rejected dashboard language; preserve information structure, not these pixels."
  ),
  "extractor-turntable-v0": unusedCandidate(),
  "extractor-turntable-v1": unusedCandidate(),
  "extractor-turntable-v2": unusedCandidate(),
  "premium-2-5d-v0": unusedCandidate(),
  "ui-directions-2026-07-27": unusedCandidate(),
  "interface-materials-2026-08-01": unusedCandidate(),
  "precision-splitter-2026-07-31": unusedCandidate(),
  "specialist-extractors-2026-07-31": unusedCandidate(),
  "world-environment-2026-07-31": unusedCandidate()
};

export const ASSET_AUDIT_AREA_DECISIONS: Readonly<
  Record<AssetAuditArea, AssetAuditDecision>
> = {
  "01-world-terrain-environment": decision(
    "replace",
    "Current world-surface art lacks regional hierarchy and the accepted bright kinetic material language."
  ),
  "02-resources-items": decision(
    "replace",
    "World resources need grounded volume, contact and transport scale instead of shared flat UI glyphs."
  ),
  "03-machines-buildings": decision(
    "refine",
    "Machine silhouettes are a usable base, but projection, material response and full state coverage require refinement."
  ),
  "04-transport-belts": decision(
    "replace",
    "Existing image files do not form a complete straight, turn, junction and state-aware moving belt family."
  ),
  "05-feedback-ports-vfx": decision(
    "refine",
    "Port and status semantics are useful, but scale, material and event feedback need visual-system refinement."
  ),
  "06-icons-catalog-tech": decision(
    "refine",
    "Stable icon semantics can remain, but negative space, optical size and material treatment need a unified pass."
  ),
  "07-hud-menu-shell": decision(
    "replace",
    "Current HUD and menu surfaces use the rejected gray-green dashboard material language."
  ),
  "08-concepts-candidates-history": decision(
    "unused",
    "Concept, candidate or historical image without current visual approval."
  ),
  "09-bulk-qa-derivatives": decision(
    "unused",
    "QA derivative only; it validates source work but is not production art."
  )
};

export function resolveAssetAuditDecision(input: {
  readonly role: AssetAuditRole;
  readonly family: string;
  readonly area: AssetAuditArea;
}): AssetAuditDecision {
  const roleDecision = ASSET_AUDIT_ROLE_DECISIONS[input.role];
  if (roleDecision) return roleDecision;
  const familyDecision = ASSET_AUDIT_FAMILY_DECISIONS[input.family];
  if (familyDecision) {
    if ("auditVerdict" in familyDecision) return familyDecision;
    const areaDecision = familyDecision[input.area];
    if (areaDecision) return areaDecision;
  }
  return ASSET_AUDIT_AREA_DECISIONS[input.area];
}

function symbolDecisions(): Readonly<
  Partial<Record<AssetAuditArea, AssetAuditDecision>>
> {
  return {
    "02-resources-items": decision(
      "replace",
      "Resource meaning is readable, but world items must split from flat UI symbols and gain volume, contact and transport scale."
    ),
    "04-transport-belts": decision(
      "refine",
      "Transport glyph semantics may remain for UI, but the glyph is not a world belt sprite or motion family."
    ),
    "05-feedback-ports-vfx": decision(
      "refine",
      "Port and status meaning is useful; unify optical scale, material treatment and state feedback."
    ),
    "06-icons-catalog-tech": decision(
      "refine",
      "Stable registry semantics are usable; refine silhouette, negative space and size consistency."
    )
  };
}

function unusedCandidate(): AssetAuditDecision {
  return decision(
    "unused",
    "Unapproved candidate or historical family; keep for audit traceability only."
  );
}

function decision(
  auditVerdict: AssetAuditVerdict,
  auditReason: string
): AssetAuditDecision {
  return { auditVerdict, auditReason, auditDecisionRef: FAMILY_DECISION_REF };
}
