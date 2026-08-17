import { describe, expect, it, vi } from "vitest";
import {
  HOMEPAGE_BGM_MANIFEST_URL,
  HOMEPAGE_BGM_VOLUME,
  HomepageBackgroundMusicController,
  parseHomepageBackgroundMusicManifest,
  type HomepageAudioElement
} from "../src/product-shell/homepage-background-music";

function manifest(trackFiles: readonly string[]) {
  return {
    status: "runtime-approved",
    runtimePolicy: { runtimeApproved: true },
    tracks: trackFiles.map((file, index) => ({
      trackId: `track-${index}`,
      file
    }))
  };
}

function fakeAudio() {
  const audio = {
    src: "",
    preload: "",
    volume: 0,
    onended: null,
    onerror: null,
    play: vi.fn(async () => undefined),
    pause: vi.fn()
  } satisfies HomepageAudioElement;
  return audio;
}

describe("homepage background music", () => {
  it("accepts only approved general-background-music-v1 MP3 paths", () => {
    expect(
      parseHomepageBackgroundMusicManifest(
        manifest([
          "assets/generated/audio/general-background-music-v1/one.mp3",
          "assets/generated/audio/general-background-music-v1/../escape.mp3",
          "assets/generated/audio/other/two.mp3"
        ])
      )
    ).toEqual([
      {
        trackId: "track-0",
        url: "/assets/generated/audio/general-background-music-v1/one.mp3"
      }
    ]);
    expect(parseHomepageBackgroundMusicManifest({ tracks: [] })).toEqual([]);
  });

  it("waits for a gesture, plays the public URL, pauses, and advances on end", async () => {
    const audio = fakeAudio();
    const states: boolean[] = [];
    const fetchImpl = vi.fn(async () =>
      new Response(
        JSON.stringify(
          manifest([
            "assets/generated/audio/general-background-music-v1/one.mp3",
            "assets/generated/audio/general-background-music-v1/two.mp3"
          ])
        ),
        { status: 200 }
      )
    );
    const controller = new HomepageBackgroundMusicController({
      fetchImpl,
      createAudio: () => audio,
      onPlayingChange: (playing) => states.push(playing)
    });

    expect(fetchImpl).not.toHaveBeenCalled();
    expect(audio.play).not.toHaveBeenCalled();
    expect(await controller.toggle()).toBe(true);
    expect(fetchImpl).toHaveBeenCalledWith(HOMEPAGE_BGM_MANIFEST_URL);
    expect(audio.preload).toBe("none");
    expect(audio.volume).toBe(HOMEPAGE_BGM_VOLUME);
    expect(audio.src).toBe(
      "/assets/generated/audio/general-background-music-v1/one.mp3"
    );
    expect(states).toEqual([true]);

    expect(await controller.toggle()).toBe(false);
    expect(audio.pause).toHaveBeenCalledTimes(1);
    expect(states).toEqual([true, false]);

    expect(await controller.toggle()).toBe(true);
    const onended = audio.onended as (() => void) | null;
    onended?.();
    await Promise.resolve();
    expect(audio.src).toBe(
      "/assets/generated/audio/general-background-music-v1/two.mp3"
    );
  });

  it("fails open without surfacing an error state", async () => {
    const audio = fakeAudio();
    audio.play.mockRejectedValueOnce(new Error("decode failed"));
    const states: boolean[] = [];
    const controller = new HomepageBackgroundMusicController({
      fetchImpl: async () =>
        new Response(
          JSON.stringify(
            manifest([
              "assets/generated/audio/general-background-music-v1/one.mp3"
            ])
          ),
          { status: 200 }
        ),
      createAudio: () => audio,
      onPlayingChange: (playing) => states.push(playing)
    });

    expect(await controller.toggle()).toBe(false);
    expect(states).toEqual([false]);

    const missing = new HomepageBackgroundMusicController({
      fetchImpl: async () => new Response("missing", { status: 404 }),
      createAudio: () => audio
    });
    expect(await missing.toggle()).toBe(false);
  });
});
