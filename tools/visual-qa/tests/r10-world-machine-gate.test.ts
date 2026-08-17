import { describe, expect, it } from "vitest";
import {
  R10_ADDITIONAL_SEEDS,
  R10_BLIND_PAIR_COUNT,
  R10_CAPTURE_COUNT,
  R10_PRIMARY_SEED,
  createR10CapturePlans
} from "../r10-world-machine-capture-config";
import {
  R10_BLIND_SCORE_CONTRACT,
  R10_SCORE_DIMENSIONS,
  applicableR10Dimensions,
  assertOpaqueR10RoundId,
  createR10BlindAssignments,
  createR10ScoreEntry,
  isPristineR10ScoreSubmission,
  r10EvaluatorCode,
  r10NotApplicableDimensions,
  type R10BlindPairInput,
  type R10PublicPair
} from "../r10-world-machine-blind-contract";
import { createVisualSceneFixture } from "../visual-scenarios";

describe("R10 world and machine capture matrix", () => {
  it("freezes the orthogonal 22-capture / 12-pair contract", () => {
    const plans = createR10CapturePlans();
    expect(plans).toHaveLength(R10_CAPTURE_COUNT);
    expect(plans.filter(({ pairKey }) => pairKey)).toHaveLength(
      R10_BLIND_PAIR_COUNT
    );
    expect(new Set(plans.map(({ id }) => id))).toHaveLength(
      R10_CAPTURE_COUNT
    );
    expect(new Set(plans.map(({ filename }) => filename))).toHaveLength(
      R10_CAPTURE_COUNT
    );
  });

  it("covers canonical, real play zoom, grayscale, seed, and DPR axes", () => {
    const plans = createR10CapturePlans();
    expect(
      plans.filter(
        ({ seed, zoom, deviceScaleFactor, visionProfile }) =>
          seed === R10_PRIMARY_SEED &&
          zoom === 1 &&
          deviceScaleFactor === 1 &&
          visionProfile === "color"
      )
    ).toHaveLength(6);
    for (const sceneId of ["extraction", "junction", "factory"] as const) {
      expect(
        plans.some(
          (plan) =>
            plan.sceneId === sceneId &&
            plan.zoom === 0.5 &&
            plan.visionProfile === "color"
        )
      ).toBe(true);
      expect(
        plans.some(
          (plan) =>
            plan.sceneId === sceneId &&
            plan.zoom === 1.8 &&
            plan.visionProfile === "color"
        )
      ).toBe(true);
      expect(
        plans.some(
          (plan) =>
            plan.sceneId === sceneId &&
            plan.zoom === 0.5 &&
            plan.visionProfile === "achromatopsia"
        )
      ).toBe(true);
      expect(
        plans.some(
          (plan) =>
            plan.sceneId === sceneId &&
            plan.deviceScaleFactor === 2
        )
      ).toBe(true);
    }
    for (const seed of R10_ADDITIONAL_SEEDS) {
      expect(plans.filter((plan) => plan.seed === seed)).toHaveLength(2);
    }
  });

  it("adds an optional seed without changing the historical default", () => {
    const first = createVisualSceneFixture("factory");
    const second = createVisualSceneFixture("factory");
    const alternate = createVisualSceneFixture("factory", { seed: 37 });
    expect(second).toEqual(first);
    expect(first.seed).toBe(R10_PRIMARY_SEED);
    expect(alternate.seed).toBe(37);
    expect(alternate.serialized).not.toBe(first.serialized);
    expect(() =>
      createVisualSceneFixture("factory", { seed: -1 })
    ).toThrow(/unsigned 32-bit/);
  });
});

describe("R10 anonymous scoring contract", () => {
  const key = new TextEncoder().encode(
    "0123456789abcdef0123456789abcdef"
  );

  it("requires opaque round IDs and publishes task-specific dimensions", () => {
    expect(assertOpaqueR10RoundId("r-a1b2c3d4")).toBe("r-a1b2c3d4");
    expect(() =>
      assertOpaqueR10RoundId("r10-candidate-round")
    ).toThrow(/opaque/);
    expect(R10_BLIND_SCORE_CONTRACT.dimensions).toEqual(
      R10_SCORE_DIMENSIONS
    );
    expect(R10_SCORE_DIMENSIONS).toContain(
      "material-region-boundary"
    );
    expect(R10_SCORE_DIMENSIONS).toContain("hub-mechanical-weight");
    expect(R10_SCORE_DIMENSIONS).toContain(
      "grayscale-resource-recognition"
    );
  });

  it("randomizes order deterministically and balances every evaluator 6/6", () => {
    const pairs = createR10CapturePlans()
      .filter(
        (plan): plan is typeof plan & {
          pairKey: string;
          playerTask: string;
        } => plan.pairKey !== null && plan.playerTask !== null
      )
      .map(
        (plan): R10BlindPairInput => ({
          pairKey: plan.pairKey,
          playerTask: plan.playerTask,
          plan
        })
      );
    const evaluatorCode = r10EvaluatorCode(
      "r-a1b2c3d4",
      1,
      key
    );
    const first = createR10BlindAssignments(pairs, {
      roundId: "r-a1b2c3d4",
      evaluatorCode,
      seed: "locked-seed-01",
      key
    });
    const second = createR10BlindAssignments(pairs, {
      roundId: "r-a1b2c3d4",
      evaluatorCode,
      seed: "locked-seed-01",
      key
    });
    expect(second).toEqual(first);
    expect(first).toHaveLength(R10_BLIND_PAIR_COUNT);
    expect(
      first.filter(({ secondSourceIsLeft }) => secondSourceIsLeft)
    ).toHaveLength(R10_BLIND_PAIR_COUNT / 2);
    expect(new Set(first.map(({ pairCode }) => pairCode))).toHaveLength(
      R10_BLIND_PAIR_COUNT
    );
  });

  it("creates a pristine machine-readable score template", () => {
    const plan = createR10CapturePlans().find(
      ({ blindTrack, sceneId }) =>
        blindTrack === "play-zoom-050-grayscale" &&
        sceneId === "extraction"
    );
    if (!plan) throw new Error("missing grayscale extraction plan");
    const applicableDimensions = applicableR10Dimensions(plan);
    const pair: R10PublicPair = {
      pairCode: "P-0011223344",
      task: "neutral task",
      A: "media/A.png",
      B: "media/B.png",
      composite: "media/pair.png",
      applicableDimensions,
      notApplicable: r10NotApplicableDimensions(applicableDimensions)
    };
    const submission = {
      schemaVersion: 1,
      roundCode: "r-a1b2c3d4",
      evaluatorCode: "E-00112233",
      entries: [createR10ScoreEntry(pair)]
    };
    expect(applicableDimensions).toContain(
      "grayscale-resource-recognition"
    );
    expect(applicableDimensions).toContain(
      "material-region-boundary"
    );
    expect(applicableDimensions).toContain("hub-mechanical-weight");
    expect(isPristineR10ScoreSubmission(submission)).toBe(true);
    expect(
      isPristineR10ScoreSubmission({
        ...submission,
        entries: [
          {
            ...submission.entries[0],
            preference: "A"
          }
        ]
      })
    ).toBe(false);
  });
});
