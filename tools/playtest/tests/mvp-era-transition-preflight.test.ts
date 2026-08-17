import { describe, expect, it } from "vitest";
import {
  MVP_REQUIREMENT_IDS,
  type MvpRequirementId
} from "../mvp-era-transition-contract";
import { runMvpEraTransitionPreflight } from "../mvp-era-transition-preflight";

describe("perf.mvp-100x100-era-transition.v1 independent failure gate", () => {
  it("returns one aggregate verdict with exactly REQ-V5-MVP-001..008", async () => {
    const verdict = await runMvpEraTransitionPreflight();
    expect(verdict.results.map(({ id }) => id)).toEqual(MVP_REQUIREMENT_IDS);
    expect(verdict.formattedLines).toHaveLength(9);
    expect(verdict.exitCode).toBe(1);
    expect(verdict.aggregateStatus).not.toBe("PASS");
  });

  it.each([
    ["REQ-V5-MVP-001", "FAIL"],
    ["REQ-V5-MVP-002", "FAIL"],
    ["REQ-V5-MVP-003", "INSUFFICIENT-EVIDENCE"],
    ["REQ-V5-MVP-004", "INSUFFICIENT-EVIDENCE"],
    ["REQ-V5-MVP-005", "INSUFFICIENT-EVIDENCE"],
    ["REQ-V5-MVP-006", "INSUFFICIENT-EVIDENCE"],
    ["REQ-V5-MVP-007", "INSUFFICIENT-EVIDENCE"],
    ["REQ-V5-MVP-008", "INSUFFICIENT-EVIDENCE"]
  ] as const)(
    "%s preserves the baseline fail-closed status",
    async (requirementId: MvpRequirementId, expectedStatus) => {
      const verdict = await runMvpEraTransitionPreflight();
      const result = verdict.results.find(({ id }) => id === requirementId);
      expect(result?.status).toBe(expectedStatus);
    }
  );

  it("preserves FAIL versus INSUFFICIENT-EVIDENCE in the baseline report", async () => {
    const verdict = await runMvpEraTransitionPreflight();
    expect(verdict.results.find(({ id }) => id === "REQ-V5-MVP-001")?.status).toBe("FAIL");
    expect(verdict.results.find(({ id }) => id === "REQ-V5-MVP-003")?.status).toBe("INSUFFICIENT-EVIDENCE");
    expect(verdict.provenance.verification).toBe("baseline-observation");
  });
});
