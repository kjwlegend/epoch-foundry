import { describe, expect, it } from "vitest";
import {
  A23_SCENE_IDS,
  assertAuditCoverage,
  AUDIT_ONLY_CANDIDATE_PALETTE,
  buildAuditCoverage,
  candidatePaletteSha256,
  MOTION_AUDIT_GROUPS,
  parseDefaultWorldPalette
} from "../runtime-system-audit-model";

describe("runtime-system audit contract", () => {
  it("requires all six runtime scenes, twelve motion slots, and one retained direction image", () => {
    const motionFiles = MOTION_AUDIT_GROUPS.flatMap((group) =>
      group.frameIndices.map((index) => `${group.phase}/${index}.png`)
    );
    const coverage = buildAuditCoverage({
      sceneIds: A23_SCENE_IDS,
      motionSlotFiles: motionFiles,
      directionImageCount: 1,
      runtimePaletteRoles: 4
    });

    expect(coverage).toMatchObject({
      coveredA23Scenes: 6,
      requiredA23Scenes: 6,
      coveredMotionSlots: 12,
      requiredMotionSlots: 12,
      uniqueMotionFiles: 10,
      coveredDirectionImages: 1,
      candidatePaletteRoles: AUDIT_ONLY_CANDIDATE_PALETTE.length,
      passed: true,
      gaps: []
    });
    expect(() => assertAuditCoverage(coverage)).not.toThrow();
  });

  it("fails closed when any visual family is incomplete", () => {
    const coverage = buildAuditCoverage({
      sceneIds: A23_SCENE_IDS.slice(0, 5),
      motionSlotFiles: ["normal/0.png"],
      directionImageCount: 0,
      runtimePaletteRoles: 0,
      additionalGaps: ["hash mismatch"]
    });

    expect(coverage.passed).toBe(false);
    expect(coverage.gaps).toEqual(expect.arrayContaining([
      "hash mismatch",
      "Missing A23 scene: factory",
      "Motion slots 1/12",
      "Direction images 0/1",
      "Runtime palette contains no roles"
    ]));
    expect(() => assertAuditCoverage(coverage)).toThrow(
      "Runtime-system audit coverage failed"
    );
  });
});

describe("runtime-system palette evidence", () => {
  it("parses ordered six-digit runtime color roles", () => {
    const entries = parseDefaultWorldPalette(`
      export const DEFAULT_WORLD_COLORS = {
        field: 0x17241e,
        beltWear: 0x9A7548
      } as const;
    `);

    expect(entries).toEqual([
      { role: "field", value: "#17241e" },
      { role: "beltWear", value: "#9a7548" }
    ]);
  });

  it("keeps the audit-only candidate palette hash deterministic", () => {
    expect(candidatePaletteSha256()).toMatch(/^[0-9a-f]{64}$/);
    expect(candidatePaletteSha256()).toBe(candidatePaletteSha256());
  });
});
