import { describe, expect, it } from "vitest";
import { GeneralBackgroundMusicPlaylist } from "../src/presentation/audio/general-background-music-playlist";

const tracks = [
  { trackId: "a" },
  { trackId: "b" },
  { trackId: "c" }
];

describe("GeneralBackgroundMusicPlaylist", () => {
  it("draws every track once per bag and avoids an immediate cross-bag repeat", () => {
    const playlist = new GeneralBackgroundMusicPlaylist(tracks, () => 0);
    const first = [playlist.next()?.trackId, playlist.next()?.trackId, playlist.next()?.trackId];
    const second = [playlist.next()?.trackId, playlist.next()?.trackId, playlist.next()?.trackId];
    expect(new Set(first)).toEqual(new Set(["a", "b", "c"]));
    expect(new Set(second)).toEqual(new Set(["a", "b", "c"]));
    expect(first[2]).not.toBe(second[0]);
  });

  it("returns null for an empty pool", () => {
    expect(new GeneralBackgroundMusicPlaylist([]).next()).toBeNull();
  });
});
