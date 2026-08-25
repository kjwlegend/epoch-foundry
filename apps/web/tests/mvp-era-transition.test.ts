import { describe, expect, it } from "vitest";
import {
  MVP_ERA_TRANSITION_MAX_MS,
  createMvpEraTransitionPresentation,
  createMvpEraTransitionTerminalModel,
  type MvpEraTransitionOptions,
  type MvpEraTransitionPresentationInput
} from "../src/application/civilization/mvp-era-transition";

describe("MVP era transition presentation", () => {
  const input: MvpEraTransitionPresentationInput = {
    fromEraId: "era.fireseed",
    toEraId: "era.frontier",
    startedAtMs: 10,
    committed: true,
    activeEraId: "era.frontier",
    reasonCode: null
  };

  it.each([
    ["normal", {}],
    ["skip", { skip: true }],
    ["mute", { audioEnabled: false }],
    ["reduced-motion", { reducedMotion: true }],
    ["asset-missing", { assetAvailable: false }]
  ] as const)(
    "keeps the same committed terminal state for %s",
    (_name, options: MvpEraTransitionOptions) => {
      const presentation = createMvpEraTransitionPresentation(
        input,
        options
      );
      const terminal = createMvpEraTransitionTerminalModel(
        input,
        presentation
      );

      expect(terminal).toMatchObject({
        committed: true,
        activeEraId: "era.frontier",
        reasonCode: null,
        isTerminal: true
      });
    }
  );

  it("bounds the normal and muted visual path and makes fallback paths immediate", () => {
    expect(
      createMvpEraTransitionPresentation(input, {})
    ).toMatchObject({
      mode: "normal",
      durationMs: MVP_ERA_TRANSITION_MAX_MS,
      terminal: false,
      canSkip: true
    });
    expect(
      createMvpEraTransitionPresentation(input, { audioEnabled: false })
    ).toMatchObject({
      mode: "muted",
      durationMs: MVP_ERA_TRANSITION_MAX_MS,
      terminal: false
    });
    for (const options of [
      { skip: true },
      { reducedMotion: true },
      { assetAvailable: false }
    ]) {
      expect(
        createMvpEraTransitionPresentation(input, options)
      ).toMatchObject({ durationMs: 0, terminal: true, canSkip: false });
    }
  });

  it("preserves a rejected authoritative outcome without exposing a callback dependency", () => {
    const rejected: MvpEraTransitionPresentationInput = {
      ...input,
      committed: false,
      activeEraId: "era.fireseed",
      reasonCode: "era.not-qualified"
    };
    const presentation = createMvpEraTransitionPresentation(rejected, {
      assetAvailable: false
    });

    expect(
      createMvpEraTransitionTerminalModel(rejected, presentation)
    ).toEqual({
      mode: "asset-missing",
      committed: false,
      activeEraId: "era.fireseed",
      reasonCode: "era.not-qualified",
      isTerminal: true
    });
  });

  it.each([
    ["era.fireseed", "era.frontier"],
    ["era.frontier", "era.steam"],
    ["era.steam", "era.electric"],
    ["era.electric", "era.automation"],
    ["era.automation", "era.planetary"],
    ["era.planetary", "era.starseed"]
  ] as const)("projects the authoritative %s to %s transition without an A/B branch", (
    fromEraId,
    toEraId
  ) => {
    const presentation = createMvpEraTransitionPresentation({
      fromEraId,
      toEraId,
      startedAtMs: 20,
      committed: true,
      activeEraId: toEraId,
      reasonCode: null
    });

    expect(presentation).toMatchObject({
      fromEraId,
      toEraId,
      visualVariant: toEraId,
      mode: "normal"
    });
  });
});
