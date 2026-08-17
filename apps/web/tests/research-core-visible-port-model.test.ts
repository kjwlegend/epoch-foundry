import { describe, expect, it } from "vitest";
import {
  projectResearchCoreVisiblePorts,
  RESEARCH_CORE_VISIBLE_PORT_LENGTH
} from "../src/presentation/renderer/research-core-visible-port-model";

describe("research core visible receiver ports", () => {
  it("keeps four cardinal throats visible above either hub base", () => {
    for (const proceduralBase of [true, false]) {
      const ports = projectResearchCoreVisiblePorts(120, -80, proceduralBase);

      expect(ports.map(({ direction }) => direction)).toEqual([
        "east",
        "south",
        "west",
        "north"
      ]);
      expect(ports).toHaveLength(4);
      for (const port of ports) {
        expect(Math.hypot(
          port.endX - port.startX,
          port.endY - port.startY
        )).toBeCloseTo(RESEARCH_CORE_VISIBLE_PORT_LENGTH);
      }
    }
    expect(RESEARCH_CORE_VISIBLE_PORT_LENGTH).toBeGreaterThanOrEqual(12);
    expect(RESEARCH_CORE_VISIBLE_PORT_LENGTH).toBeLessThanOrEqual(16);
  });
});
