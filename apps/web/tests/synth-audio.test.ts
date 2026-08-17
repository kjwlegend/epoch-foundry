import type {
  DomainEvent,
  DomainEventEnvelope
} from "@fluxloom/sim";
import { describe, expect, it, vi } from "vitest";
import { SynthAudio } from "../src/presentation/audio/synth-audio";

describe("SynthAudio browser gesture and silence gates", () => {
  it("does not create an AudioContext or replay events before unlock", () => {
    const fake = fakeAudioContext();
    const createContext = vi.fn(() => fake.context);
    const audio = new SynthAudio(0.45, false, createContext);

    audio.handleEvents([blockedEvent()]);
    audio.playInvalidPlacement();

    expect(createContext).not.toHaveBeenCalled();
    expect(fake.start).not.toHaveBeenCalled();

    audio.unlock();
    audio.unlock();

    expect(createContext).toHaveBeenCalledTimes(1);
    expect(fake.start).not.toHaveBeenCalled();

    audio.handleEvents([
      envelope(
        {
          type: "building.placed",
          buildingId: "building.extractor",
          position: { x: 5, y: 2 },
          direction: 1
        },
        41
      )
    ]);

    expect(fake.start).toHaveBeenCalledTimes(1);
    audio.destroy();
    expect(fake.close).toHaveBeenCalledTimes(1);
    audio.unlock();
    audio.handleEvents([blockedEvent()]);
    audio.playInvalidPlacement();
    audio.destroy();
    expect(createContext).toHaveBeenCalledTimes(1);
    expect(fake.start).toHaveBeenCalledTimes(1);
    expect(fake.close).toHaveBeenCalledTimes(1);
  });

  it("does not create a context while muted or at zero volume and resumes only when audible", () => {
    const mutedFake = fakeAudioContext();
    const createMutedContext = vi.fn(() => mutedFake.context);
    const muted = new SynthAudio(
      0.45,
      true,
      createMutedContext
    );
    muted.unlock();
    muted.handleEvents([blockedEvent()]);
    muted.playInvalidPlacement();
    expect(createMutedContext).not.toHaveBeenCalled();
    expect(mutedFake.start).not.toHaveBeenCalled();
    expect(muted.toggleMuted()).toBe(false);
    expect(createMutedContext).toHaveBeenCalledOnce();
    muted.handleEvents([blockedEvent()]);
    expect(mutedFake.start).toHaveBeenCalled();

    const zeroFake = fakeAudioContext();
    const createZeroContext = vi.fn(() => zeroFake.context);
    const zero = new SynthAudio(
      0,
      false,
      createZeroContext
    );
    zero.unlock();
    zero.handleEvents([blockedEvent()]);
    zero.playInvalidPlacement();
    expect(createZeroContext).not.toHaveBeenCalled();
    expect(zeroFake.start).not.toHaveBeenCalled();
    zero.setVolume(0.35);
    expect(createZeroContext).toHaveBeenCalledOnce();
    zero.handleEvents([blockedEvent()]);
    expect(zeroFake.start).toHaveBeenCalled();
  });

  it("silently disables audio after context creation is unavailable", () => {
    const createContext = vi.fn(() => {
      throw new Error("Web Audio unavailable");
    });
    const audio = new SynthAudio(0.45, false, createContext);

    audio.unlock();
    audio.handleEvents([blockedEvent()]);
    audio.playInvalidPlacement();

    expect(createContext).toHaveBeenCalledTimes(1);
    expect(() => audio.destroy()).not.toThrow();
  });
});

function blockedEvent(): DomainEventEnvelope {
  return envelope(
    {
      type: "building.output-blocked",
      buildingId: "building.extractor",
      position: { x: 4, y: 2 }
    },
    40
  );
}

function envelope(
  event: DomainEvent,
  tick: number,
  sequenceInTick = 0
): DomainEventEnvelope {
  return {
    eventId: tick * 100 + sequenceInTick,
    tick,
    sequenceInTick,
    event
  };
}

function fakeAudioContext(): {
  readonly context: AudioContext;
  readonly close: ReturnType<typeof vi.fn>;
  readonly start: ReturnType<typeof vi.fn>;
} {
  const close = vi.fn(() => Promise.resolve());
  const resume = vi.fn(() => Promise.resolve());
  const start = vi.fn();
  const stop = vi.fn();
  const connectOscillator = vi.fn();
  const connectGain = vi.fn();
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
        connect: connectOscillator,
        start,
        stop
      }),
      createGain: () => ({
        gain: {
          setValueAtTime: setGain,
          exponentialRampToValueAtTime: rampGain
        },
        connect: connectGain
      })
    } as unknown as AudioContext,
    close,
    start
  };
}
