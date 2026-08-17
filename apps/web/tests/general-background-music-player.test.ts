import { describe, expect, it, vi } from "vitest";
import { GeneralBackgroundMusicPlayer, type MusicAudioElement } from "../src/presentation/audio/general-background-music-player";

function fakeAudio(): MusicAudioElement & { playCalls: number; pauseCalls: number } {
  const audio = {
    src: "",
    preload: "",
    volume: 0,
    muted: false,
    currentTime: 0,
    onended: null,
    onerror: null,
    playCalls: 0,
    pauseCalls: 0,
    play: vi.fn(async () => { audio.playCalls += 1; }),
    pause: vi.fn(() => { audio.pauseCalls += 1; }),
    load: vi.fn(),
    removeAttribute: vi.fn()
  } as unknown as MusicAudioElement & { playCalls: number; pauseCalls: number };
  return audio;
}

describe("GeneralBackgroundMusicPlayer", () => {
  it("waits for unlock, advances on natural end, and applies controls", async () => {
    const audio = fakeAudio();
    const player = new GeneralBackgroundMusicPlayer([
      { trackId: "a", file: "a", url: "/a", durationSeconds: 1 },
      { trackId: "b", file: "b", url: "/b", durationSeconds: 1 }
    ], { createAudio: () => audio, random: () => 0, volume: 0.5 });
    expect(audio.playCalls).toBe(0);
    player.unlock();
    await Promise.resolve();
    expect(audio.playCalls).toBe(1);
    expect(audio.src).toBe("/a");
    player.setMuted(true);
    expect(audio.muted).toBe(true);
    player.setMuted(false);
    audio.onended?.();
    await Promise.resolve();
    expect(audio.src).toBe("/b");
    player.handleVisibilityChange(true);
    expect(audio.pauseCalls).toBeGreaterThan(0);
    player.destroy();
    expect(audio.onended).toBeNull();
  });
});
