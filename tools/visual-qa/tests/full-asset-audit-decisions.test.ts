import { describe, expect, it } from "vitest";
import { resolveAssetAuditDecision } from "../full-asset-audit-decisions";

describe("full asset audit decisions", () => {
  it("marks QA, candidates and history as unused before family decisions", () => {
    for (const role of [
      "qa-derivative",
      "concept",
      "rejected-history",
      "generated-candidate"
    ] as const) {
      expect(resolveAssetAuditDecision({
        role,
        family: "material-machines-v1",
        area: "03-machines-buildings"
      }).auditVerdict).toBe("unused");
    }
  });

  it("matches the accepted current-family decisions", () => {
    expect(resolveAssetAuditDecision({
      role: "runtime-generated",
      family: "world-surface-completion-v1",
      area: "01-world-terrain-environment"
    }).auditVerdict).toBe("replace");
    expect(resolveAssetAuditDecision({
      role: "runtime-generated",
      family: "material-machines-completion-v1",
      area: "03-machines-buildings"
    }).auditVerdict).toBe("refine");
    expect(resolveAssetAuditDecision({
      role: "runtime-generated",
      family: "material-symbols-completion-v1",
      area: "02-resources-items"
    })).toMatchObject({
      auditVerdict: "replace",
      auditReason: expect.stringMatching(/split from flat UI symbols/u)
    });
    expect(resolveAssetAuditDecision({
      role: "runtime-generated",
      family: "material-symbols-completion-v1",
      area: "06-icons-catalog-tech"
    }).auditVerdict).toBe("refine");
  });

  it("provides a complete area fallback with one decision reference", () => {
    const result = resolveAssetAuditDecision({
      role: "source-master",
      family: "future-family",
      area: "07-hud-menu-shell"
    });

    expect(result).toEqual({
      auditVerdict: "replace",
      auditReason:
        "Current HUD and menu surfaces use the rejected gray-green dashboard material language.",
      auditDecisionRef:
        "docs/production/67-visual-system-reset-audit.md#4-家族判定"
    });
  });
});
