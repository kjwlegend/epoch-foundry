import type {
  CivilizationEventEnvelope,
  DomainEventEnvelope
} from "@fluxloom/sim";
import { describe, expect, it, vi } from "vitest";
import { createManifestAudioBufferLoader } from "../src/presentation/audio/audio-asset-loader";
import { WebAudioBridge } from "../src/presentation/audio/web-audio-bridge";
import { parseGeneralBackgroundMusicManifest } from "../src/presentation/audio/general-background-music-manifest";

describe("WebAudioBridge safety boundary", () => {
  it("keeps civilization event playback behind the gesture gate", () => {
    const fake = fakeAudioContext();
    const createContext = vi.fn(() => fake.context);
    const bridge = new WebAudioBridge(
      0.45,
      false,
      createContext,
      null,
      () => 1_000
    );

    bridge.handleCivilizationEvents([frontierActivatedEvent()]);
    expect(createContext).not.toHaveBeenCalled();

    bridge.unlock();
    bridge.handleCivilizationEvents([frontierActivatedEvent()]);
    expect(createContext).toHaveBeenCalledOnce();
    expect(fake.start).toHaveBeenCalledTimes(2);
  });

  it("drops hidden-page events without replaying them on visibility restore", () => {
    const fake = fakeAudioContext();
    const bridge = new WebAudioBridge(
      0.45,
      false,
      () => fake.context,
      null,
      () => 1_000
    );

    bridge.unlock();
    bridge.handleVisibilityChange(true);
    bridge.handleEvents([placedEvent()]);
    expect(fake.start).not.toHaveBeenCalled();

    bridge.handleVisibilityChange(false);
    expect(fake.start).not.toHaveBeenCalled();
  });

  it("does not create a context for muted, zero-volume, or destroyed paths", () => {
    const mutedContext = vi.fn(() => fakeAudioContext().context);
    const mutedBridge = new WebAudioBridge(
      0.45,
      true,
      mutedContext
    );
    mutedBridge.unlock();
    mutedBridge.handleEvents([placedEvent()]);
    expect(mutedContext).not.toHaveBeenCalled();

    const silentContext = vi.fn(() => fakeAudioContext().context);
    const silentBridge = new WebAudioBridge(
      0,
      false,
      silentContext
    );
    silentBridge.unlock();
    silentBridge.handleEvents([placedEvent()]);
    expect(silentContext).not.toHaveBeenCalled();

    const destroyedContext = vi.fn(() => fakeAudioContext().context);
    const destroyedBridge = new WebAudioBridge(
      0.45,
      false,
      destroyedContext
    );
    destroyedBridge.destroy();
    destroyedBridge.unlock();
    destroyedBridge.handleEvents([placedEvent()]);
    expect(destroyedContext).not.toHaveBeenCalled();
  });

  it("lets Frontier activation preempt a lower milestone window", () => {
    const fake = fakeAudioContext();
    let currentNow = 1_000;
    const bridge = new WebAudioBridge(
      0.45,
      false,
      () => fake.context,
      null,
      () => currentNow
    );

    bridge.unlock();
    bridge.handleCivilizationEvents([frontierQualifiedEvent()]);
    currentNow += 1;
    bridge.handleCivilizationEvents([frontierActivatedEvent()]);

    expect(fake.start).toHaveBeenCalledTimes(3);
  });

  it("contains a throwing clock and still returns to the caller", () => {
    const fake = fakeAudioContext();
    const bridge = new WebAudioBridge(
      0.45,
      false,
      () => fake.context,
      null,
      () => {
        throw new Error("clock failed");
      }
    );

    bridge.unlock();
    expect(() => bridge.handleEvents([placedEvent()])).not.toThrow();
    expect(fake.start).not.toHaveBeenCalled();
  });

  it("falls back safely when a loader rejects and when playback throws", async () => {
    const fake = fakeAudioContext({ throwOnStart: true });
    const loader = {
      load: vi.fn(async (_cueId: string, _context: AudioContext) => {
        throw new Error("decode failed");
      })
    };
    const bridge = new WebAudioBridge(
      0.45,
      false,
      () => fake.context,
      loader,
      () => 1_000
    );

    bridge.unlock();
    expect(() => bridge.handleEvents([placedEvent()])).not.toThrow();
    await Promise.resolve();
    await Promise.resolve();
    expect(loader.load).toHaveBeenCalledWith(
      "audio.ui.building.place",
      fake.context
    );
    expect(() => bridge.destroy()).not.toThrow();
  });

  it("does not create or replay audio when the context is unavailable", () => {
    const createContext = vi.fn(() => {
      throw new Error("AudioContext unavailable");
    });
    const bridge = new WebAudioBridge(0.45, false, createContext);

    bridge.unlock();
    expect(() => bridge.handleEvents([placedEvent()])).not.toThrow();
    expect(createContext).toHaveBeenCalledOnce();
  });
});

describe("runtime audio manifest loader", () => {
  it("fails closed for the preserved candidate manifest", () => {
    expect(
      createManifestAudioBufferLoader(
        {
          runtimePolicy: {
            runtimeApproved: false
          },
          cues: [
            {
              cueId: "audio.ui.building.place",
              file: "candidate.wav"
            }
          ]
        },
        (file) => `/assets/${file}`
      )
    ).toBeNull();
  });

  it("contains fetch and decode failures inside the adapter", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("asset missing");
    });
    const loader = createManifestAudioBufferLoader(
      {
        runtimePolicy: {
          runtimeApproved: true
        },
        cues: [
          {
            cueId: "audio.ui.building.place",
            file: "place.wav",
            status: "runtime-approved",
            acceptance: {
              runtimeApproved: true,
              runtimeConsumer: "test"
            }
          }
        ]
      },
      (file) => `/assets/${file}`,
      fetchImpl
    );

    expect(loader).not.toBeNull();
    await expect(
      loader?.load(
        "audio.ui.building.place",
        {} as AudioContext
      )
    ).resolves.toBeNull();
  });
});

describe("general background music publication", () => {
  it("parses only runtime-approved generated tracks", () => {
    expect(parseGeneralBackgroundMusicManifest({
      status: "runtime-approved",
      runtimePolicy: { runtimeApproved: true },
      tracks: [{
        trackId: "audio.music.background.test-01",
        file: "assets/generated/audio/general-background-music-v1/test.mp3",
        technical: { durationSeconds: 12 }
      }]
    })).toEqual([{
      trackId: "audio.music.background.test-01",
      file: "assets/generated/audio/general-background-music-v1/test.mp3",
      url: "/assets/generated/audio/general-background-music-v1/test.mp3",
      durationSeconds: 12
    }]);
  });
});

function placedEvent(): DomainEventEnvelope {
  return {
    eventId: 1,
    tick: 1,
    sequenceInTick: 0,
    event: {
      type: "building.placed",
      buildingId: "building.extractor",
      position: { x: 0, y: 0 },
      direction: 1
    }
  };
}

function frontierActivatedEvent(): CivilizationEventEnvelope {
  return {
    eventId: 2,
    tick: 2,
    sequenceInTick: 0,
    event: {
      type: "era.activated",
      eraId: "era.frontier"
    }
  };
}

function frontierQualifiedEvent(): CivilizationEventEnvelope {
  return {
    eventId: 3,
    tick: 3,
    sequenceInTick: 0,
    event: {
      type: "era.qualified",
      eraId: "era.frontier"
    }
  };
}

function fakeAudioContext(options: { throwOnStart?: boolean } = {}): {
  readonly context: AudioContext;
  readonly start: ReturnType<typeof vi.fn>;
} {
  const start = vi.fn(() => {
    if (options.throwOnStart) throw new Error("play failed");
  });
  const stop = vi.fn();
  const resume = vi.fn(() => Promise.resolve());
  const close = vi.fn(() => Promise.resolve());
  const setFrequency = vi.fn();
  const rampFrequency = vi.fn();
  const setGain = vi.fn();
  const rampGain = vi.fn();
  return {
    context: {
      state: "running",
      currentTime: 4,
      destination: {},
      close,
      resume,
      createOscillator: () => ({
        type: "sine",
        frequency: {
          setValueAtTime: setFrequency,
          exponentialRampToValueAtTime: rampFrequency
        },
        connect: vi.fn(),
        start,
        stop
      }),
      createGain: () => ({
        gain: {
          setValueAtTime: setGain,
          exponentialRampToValueAtTime: rampGain
        },
        connect: vi.fn()
      })
    } as unknown as AudioContext,
    start
  };
}
