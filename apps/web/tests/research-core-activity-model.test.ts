import { describe, expect, it } from "vitest";
import {
  RESEARCH_CORE_ASSAY_STATION_COUNT,
  RESEARCH_CORE_ASSAY_THRESHOLD,
  projectResearchCoreActivity
} from "../src/presentation/renderer/research-core-activity-model";

describe("research core activity projection", () => {
  it("keeps the assay ring absent below the observable delivery threshold", () => {
    expect(
      projectResearchCoreActivity(
        RESEARCH_CORE_ASSAY_THRESHOLD - 1,
        2_400,
        false
      )
    ).toMatchObject({
      assayActive: false,
      intensity: 0,
      activeStationIndex: null
    });
  });

  it("activates from delivery state without claiming a gameplay unlock", () => {
    expect(
      projectResearchCoreActivity(
        RESEARCH_CORE_ASSAY_THRESHOLD,
        2_400,
        false
      )
    ).toEqual({
      assayActive: true,
      intensity: 0.72,
      scanPhaseRadians: 0,
      armSweepRadians: 0,
      activeStationIndex: 0
    });
  });

  it("freezes scanning under reduced motion while retaining the structure", () => {
    const moving = projectResearchCoreActivity(31, 2_500, false);
    const frozen = projectResearchCoreActivity(31, 2_500, true);

    expect(moving.assayActive).toBe(true);
    expect(moving.scanPhaseRadians).toBeGreaterThan(0);
    expect(moving.activeStationIndex).toBeGreaterThanOrEqual(0);
    expect(moving.activeStationIndex).toBeLessThan(
      RESEARCH_CORE_ASSAY_STATION_COUNT
    );
    expect(frozen).toMatchObject({
      assayActive: true,
      scanPhaseRadians: 0,
      armSweepRadians: 0,
      activeStationIndex: 2
    });
  });

  it("freezes presentation motion whenever the authoritative tick is frozen", () => {
    const pausedFrameA = projectResearchCoreActivity(31, 2_417, false);
    const pausedFrameB = projectResearchCoreActivity(31, 2_417, false);
    const resumedFrame = projectResearchCoreActivity(31, 2_418, false);

    expect(pausedFrameB).toEqual(pausedFrameA);
    expect(resumedFrame.scanPhaseRadians).not.toBe(
      pausedFrameA.scanPhaseRadians
    );
  });

  it("uses total delivery only as activity, never as material diversity", () => {
    const activity = projectResearchCoreActivity(31, 2_400, true);

    expect(activity).not.toHaveProperty("deliveredByItem");
    expect(activity).not.toHaveProperty("materialIds");
    expect(activity).not.toHaveProperty("completedMaterialCount");
  });

  it("rejects invalid presentation inputs", () => {
    expect(() =>
      projectResearchCoreActivity(-1, 0, false)
    ).toThrow("non-negative");
    expect(() =>
      projectResearchCoreActivity(20.5, 0, false)
    ).toThrow("non-negative integer");
    expect(() =>
      projectResearchCoreActivity(20, 1.5, false)
    ).toThrow("non-negative integer");
  });
});
