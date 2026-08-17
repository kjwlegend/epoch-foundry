import { describe, expect, it } from "vitest";
import {
  createGeneralBackgroundMusicPublication,
  GENERAL_BACKGROUND_MUSIC_PUBLICATION_MANIFEST_URL
} from "../vite-v5-runtime-publication";

describe("general background music Vite publication", () => {
  it("publishes the independent manifest and five generated MP3 tracks", () => {
    const publication = createGeneralBackgroundMusicPublication();
    expect(publication.manifest.urlPath).toBe(
      GENERAL_BACKGROUND_MUSIC_PUBLICATION_MANIFEST_URL
    );
    expect(publication.tracks).toHaveLength(5);
    expect(publication.tracks.every((track) =>
      track.contentType === "audio/mpeg" && track.urlPath.endsWith(".mp3")
    )).toBe(true);
  });
});
