import { describe, expect, it } from "vitest";
import { ACHIEVEMENT_CURRENT_EXECUTABLE_V1 } from "../src";

describe("current executable achievements", () => {
  it("describes the 400-tick no-block window in player time", () => {
    const definition = ACHIEVEMENT_CURRENT_EXECUTABLE_V1.definitions.find(
      (candidate) => candidate.achievementId === "achievement.diagnose.no-block-400"
    );

    expect(definition).toMatchObject({
      labels: {
        zhCN: "连续畅通 20 秒",
        en: "Twenty Seconds Clear"
      },
      chronicleText: {
        zhCN: "产线在 20 秒观察期内保持真实产出，且没有发生输出堵塞。"
      },
      condition: {
        metricId: "window.no-output-blocked",
        durationTicks: 400,
        filter: { requiresAtLeastOneOutputInWindow: true }
      }
    });
  });
});
