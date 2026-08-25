import { describe, expect, it } from "vitest";
import {
  runtimeLoadingProgress
} from "../src/application/runtime-loading-progress";

describe("runtime loading progress", () => {
  it("publishes an immutable, bounded milestone percentage", () => {
    const below = runtimeLoadingProgress("bootstrap", -40);
    const rounded = runtimeLoadingProgress("visuals", 432.6);
    const above = runtimeLoadingProgress("ready", 1400);

    expect(below.progressPermille).toBe(0);
    expect(rounded).toEqual({
      stageId: "visuals",
      progressPermille: 433
    });
    expect(above.progressPermille).toBe(1000);
    expect(Object.isFrozen(rounded)).toBe(true);
  });
});
