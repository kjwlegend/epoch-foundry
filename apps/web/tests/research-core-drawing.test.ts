import { Graphics } from "pixi.js";
import { describe, expect, it } from "vitest";
import {
  projectResearchCoreActivity,
  RESEARCH_CORE_ASSAY_STATION_COUNT
} from "../src/presentation/renderer/research-core-activity-model";
import {
  drawResearchCoreAnalyzer,
  RESEARCH_CORE_ASSAY_CHASSIS_INNER_EDGE,
  RESEARCH_CORE_ASSAY_STATIONS,
  RESEARCH_CORE_PORT_CORRIDOR_HALF_WIDTH,
  RESEARCH_CORE_RECEIVER_RADIUS,
  RESEARCH_CORE_RECEIVER_THROAT_LENGTH
} from "../src/presentation/renderer/research-core-drawing";

describe("research core material analyzer drawing", () => {
  it("uses five fixed, shape-led instrument stations", () => {
    expect(RESEARCH_CORE_ASSAY_STATIONS).toHaveLength(
      RESEARCH_CORE_ASSAY_STATION_COUNT
    );
    expect(
      new Set(RESEARCH_CORE_ASSAY_STATIONS.map(({ kind }) => kind)).size
    ).toBe(RESEARCH_CORE_ASSAY_STATION_COUNT);
  });

  it("keeps all deployed outer stations out of cardinal port corridors", () => {
    for (const station of RESEARCH_CORE_ASSAY_STATIONS.slice(0, 4)) {
      const radius = station.kind === "porous-cradle"
        ? 17
        : station.kind === "slotted-rack"
          ? 18
          : 15;
      const halfHeight = station.kind === "fork-clamp"
        ? 13
        : station.kind === "slotted-rack"
          ? 10
          : radius;
      expect(Math.abs(station.x) - radius).toBeGreaterThanOrEqual(
        RESEARCH_CORE_PORT_CORRIDOR_HALF_WIDTH
      );
      expect(Math.abs(station.y) - halfHeight).toBeGreaterThanOrEqual(
        RESEARCH_CORE_PORT_CORRIDOR_HALF_WIDTH
      );
    }
    expect(RESEARCH_CORE_ASSAY_CHASSIS_INNER_EDGE - 9 / 2).toBeGreaterThan(
      RESEARCH_CORE_PORT_CORRIDOR_HALF_WIDTH
    );
    expect(RESEARCH_CORE_RECEIVER_THROAT_LENGTH).toBeGreaterThanOrEqual(12);
  });

  it(
    "keeps a complete static receiver while deploying analysis hardware only after the threshold",
    () => {
      const dormant = new Graphics();
      drawResearchCoreAnalyzer(
        dormant,
        0,
        0,
        projectResearchCoreActivity(19, 2_400, true)
      );
      const dormantBounds = dormant.getLocalBounds();

      const active = new Graphics();
      drawResearchCoreAnalyzer(
        active,
        0,
        0,
        projectResearchCoreActivity(31, 2_400, true)
      );
      const activeBounds = active.getLocalBounds();

      expect(dormantBounds.width).toBeGreaterThanOrEqual(
        RESEARCH_CORE_RECEIVER_RADIUS * 2
      );
      expect(dormantBounds.height).toBeGreaterThanOrEqual(
        RESEARCH_CORE_RECEIVER_RADIUS * 2
      );
      expect(activeBounds.width).toBeGreaterThanOrEqual(126);
      expect(activeBounds.height).toBeGreaterThanOrEqual(104);
      expect(activeBounds.width).toBeGreaterThan(
        dormantBounds.width * 2
      );
      expect(activeBounds.height).toBeGreaterThan(
        dormantBounds.height * 1.6
      );

      dormant.destroy();
      active.destroy();
    }
  );
});
