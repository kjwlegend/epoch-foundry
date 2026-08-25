import { describe, expect, it, vi } from "vitest";
import { GameRuntime } from "../src/application/game-runtime";
import {
  GameSession
} from "../src/application/session/game-session";
import {
  MVP_V12_SIMULATION_PROFILE
} from "../src/application/session/save-exchange";
import type {
  AudioFeedbackPort,
  PlayerPreferencesController
} from "../src/application/preferences/player-preferences-controller";
import {
  PlayerPreferencesController as Preferences
} from "../src/application/preferences/player-preferences-controller";
import type {
  WorldRenderSurface
} from "../src/presentation/renderer/world-render-surface";

function createPreparedDependencies() {
  const simulation = MVP_V12_SIMULATION_PROFILE.createSimulation();
  const session = GameSession.createEphemeralQa(
    simulation,
    () => MVP_V12_SIMULATION_PROFILE.createSimulation()
  );
  const rendererDestroy = vi.fn();
  const canvas = {
    addEventListener: vi.fn(),
    removeEventListener: vi.fn()
  } as unknown as HTMLCanvasElement;
  const renderer = {
    canvas,
    setAccessibilityLabel: vi.fn(),
    setKeyboardShortcuts: vi.fn(),
    destroy: rendererDestroy
  } as unknown as WorldRenderSurface;
  const preferencesDestroy = vi.fn();
  const preferences = {
    keybindings: Object.freeze({}),
    canvasLabel: () => "world",
    destroy: preferencesDestroy
  } as unknown as PlayerPreferencesController;

  return {
    simulation,
    session,
    renderer,
    rendererDestroy,
    preferences,
    preferencesDestroy
  };
}

function createEnteringDependencies() {
  const simulation = MVP_V12_SIMULATION_PROFILE.createSimulation();
  const session = GameSession.createEphemeralQa(
    simulation,
    () => MVP_V12_SIMULATION_PROFILE.createSimulation()
  );
  const canvas = {
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    focus: vi.fn(),
    hasPointerCapture: vi.fn(() => false)
  } as unknown as HTMLCanvasElement;
  const renderer = {
    canvas,
    setAccessibilityLabel: vi.fn(),
    setKeyboardShortcuts: vi.fn(),
    render: vi.fn(),
    visibleWorldBounds: () => ({ minX: -5, maxX: 5, minY: -5, maxY: 5 }),
    snapshotQueryBounds: () => ({ minX: -5, maxX: 5, minY: -5, maxY: 5 }),
    screenToGrid: () => ({ x: 0, y: 0 }),
    screenToResourceNodeHit: () => null,
    panByScreen: vi.fn(),
    zoomAt: vi.fn(),
    setCameraView: vi.fn(),
    resetCamera: vi.fn(),
    destroy: vi.fn()
  } as unknown as WorldRenderSurface;
  const preferences = Preferences.createEphemeralQa(() => ({
    muted: false,
    volume: 1,
    sfxMuted: false,
    sfxVolume: 1,
    musicAvailable: false,
    musicMuted: true,
    musicVolume: 0,
    setVolume: vi.fn(),
    toggleMuted: vi.fn(() => false),
    setSfxVolume: vi.fn(),
    toggleSfxMuted: vi.fn(() => false),
    setMusicVolume: vi.fn(),
    toggleMusicMuted: vi.fn(() => true),
    unlock: vi.fn(),
    playInvalidPlacement: vi.fn(),
    handleEvents: vi.fn(),
    handleCivilizationEvents: vi.fn(),
    handleVisibilityChange: vi.fn(),
    destroy: vi.fn()
  } satisfies AudioFeedbackPort));
  return { simulation, session, canvas, renderer, preferences };
}

describe("GameRuntime prepared lifecycle", () => {
  it("does not advance the simulation before explicit world entry", async () => {
    const fixture = createPreparedDependencies();
    const runtime = await GameRuntime.create(
      {} as HTMLElement,
      vi.fn(),
      {
        loadSession: async () => ({
          session: fixture.session,
          loadStatus: "new"
        }),
        createPreferences: () => fixture.preferences,
        createRenderer: async () => fixture.renderer,
        playEntryIntent: { kind: "new" }
      }
    );
    const preparedTick = fixture.simulation.tick;

    await new Promise((resolve) => setTimeout(resolve, 25));

    expect(runtime.worldEntered).toBe(false);
    expect(runtime.playEntryIntentApplied).toBe(false);
    expect(fixture.simulation.tick).toBe(preparedTick);
    vi.stubGlobal("window", {
      removeEventListener: vi.fn()
    });
    vi.stubGlobal("document", {
      removeEventListener: vi.fn()
    });
    runtime.destroy();
    vi.unstubAllGlobals();
    expect(fixture.rendererDestroy).toHaveBeenCalledTimes(1);
    expect(fixture.preferencesDestroy).toHaveBeenCalledTimes(1);
  });

  it("releases session, preferences, and renderer after prepare failure", async () => {
    const fixture = createPreparedDependencies();
    const close = vi.spyOn(fixture.session, "close");
    const partiallyCreatedRenderer = {
      setAccessibilityLabel: vi.fn(() => {
        throw new Error("renderer publication failed");
      }),
      setKeyboardShortcuts: vi.fn(),
      destroy: vi.fn()
    } as unknown as WorldRenderSurface;

    await expect(GameRuntime.create(
      {} as HTMLElement,
      vi.fn(),
      {
        loadSession: async () => ({
          session: fixture.session,
          loadStatus: "new"
        }),
        createPreferences: () => fixture.preferences,
        createRenderer: async () => partiallyCreatedRenderer
      }
    )).rejects.toThrow("renderer publication failed");

    expect(partiallyCreatedRenderer.destroy).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
    expect(fixture.preferencesDestroy).toHaveBeenCalledTimes(1);
  });

  it("commits input and RAF exactly once across concurrent and repeated entry", async () => {
    const fixture = createEnteringDependencies();
    const windowTarget = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    };
    const documentTarget = {
      hidden: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    };
    const requestAnimationFrame = vi.fn(() => 7);
    const cancelAnimationFrame = vi.fn();
    vi.stubGlobal("window", windowTarget);
    vi.stubGlobal("document", documentTarget);
    vi.stubGlobal("requestAnimationFrame", requestAnimationFrame);
    vi.stubGlobal("cancelAnimationFrame", cancelAnimationFrame);

    const runtime = await GameRuntime.create(
      {} as HTMLElement,
      vi.fn(),
      {
        loadSession: async () => ({
          session: fixture.session,
          loadStatus: "new"
        }),
        createPreferences: () => fixture.preferences,
        createRenderer: async () => fixture.renderer
      }
    );
    const preparedTick = fixture.simulation.tick;
    const first = runtime.enterWorld();
    const concurrent = runtime.enterWorld();
    await Promise.all([first, concurrent]);
    await runtime.enterWorld();

    expect(runtime.worldEntered).toBe(true);
    expect(fixture.simulation.tick).toBe(preparedTick);
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    expect(fixture.canvas.addEventListener).toHaveBeenCalledTimes(7);
    expect(windowTarget.addEventListener).toHaveBeenCalledTimes(5);
    expect(documentTarget.addEventListener).toHaveBeenCalledTimes(2);

    runtime.destroy();
    expect(cancelAnimationFrame).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it("projects an era command without synchronously rendering the new headquarters", async () => {
    const fixture = createEnteringDependencies();
    vi.spyOn(fixture.simulation, "authorizeEraTransition")
      .mockReturnValue({ ok: true, events: [] } as never);
    vi.spyOn(fixture.simulation, "civilizationSnapshot")
      .mockReturnValue({ activeEraId: "era.frontier" } as never);
    const listener = vi.fn();
    const runtime = await GameRuntime.create(
      {} as HTMLElement,
      listener,
      {
        loadSession: async () => ({
          session: fixture.session,
          loadStatus: "restored"
        }),
        createPreferences: () => fixture.preferences,
        createRenderer: async () => fixture.renderer
      }
    );

    const outcome = runtime.authorizeEraTransition(
      "era.fireseed",
      "era.frontier"
    );

    expect(outcome.committed).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(fixture.renderer.render).not.toHaveBeenCalled();
    vi.stubGlobal("window", { removeEventListener: vi.fn() });
    vi.stubGlobal("document", { removeEventListener: vi.fn() });
    runtime.destroy();
    vi.unstubAllGlobals();
  });
});
