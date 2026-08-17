import { describe, expect, it } from "vitest";
import {
  createUiShellR71BlindPairing,
  UI_SHELL_R71_EVALUATOR_IDS
} from "../ui-shell-r71-blind-pairing";

const PAIRS = Array.from({ length: 12 }, (_, index) => ({
  pairId: `private-scene-${index + 1}`,
  viewport: index < 6 ? "1440x900" : "1920x1080"
}));

describe("R7.1 blind pairing", () => {
  it("is deterministic, alternates viewport, and balances both axes exactly", () => {
    const first = createUiShellR71BlindPairing("r-opaque", PAIRS);
    expect(createUiShellR71BlindPairing("r-opaque", PAIRS)).toEqual(first);
    expect(first.assignments).toHaveLength(48);

    for (const evaluatorId of UI_SHELL_R71_EVALUATOR_IDS) {
      const assignments = first.assignments
        .filter((entry) => entry.evaluatorId === evaluatorId)
        .sort((a, b) => a.order - b.order);
      expect(assignments).toHaveLength(12);
      expect(assignments.filter(({ left }) => left === "candidate")).toHaveLength(6);
      expect(
        assignments.every(
          (entry, index) =>
            index === 0 ||
            entry.pair.viewport !== assignments[index - 1]!.pair.viewport
        )
      ).toBe(true);
    }

    for (const pairId of new Set(
      first.assignments.map(({ publicPairId }) => publicPairId)
    )) {
      const placements = first.assignments.filter(
        (entry) => entry.publicPairId === pairId
      );
      expect(placements).toHaveLength(4);
      expect(placements.filter(({ left }) => left === "candidate")).toHaveLength(2);
    }
  });

  it("rejects an unbalanced viewport source matrix", () => {
    expect(() =>
      createUiShellR71BlindPairing("r-opaque", [
        ...PAIRS.slice(0, 11),
        { pairId: "third", viewport: "third-viewport" }
      ])
    ).toThrow("exactly two viewports");
  });
});
