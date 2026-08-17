export const GENERAL_BACKGROUND_MUSIC_MANIFEST_URL =
  "/assets/manifests/audio/general-background-music-v1.json";

export interface GeneralBackgroundMusicTrack {
  readonly trackId: string;
  readonly file: string;
  readonly url: string;
  readonly durationSeconds: number;
}

interface RawGeneralBackgroundMusicManifest {
  readonly status?: unknown;
  readonly runtimePolicy?: {
    readonly runtimeApproved?: unknown;
  };
  readonly tracks?: unknown;
}

/** Runtime-facing manifest loader. Missing/malformed publication stays fail-open. */
export async function loadGeneralBackgroundMusicManifest(
  fetchImpl: typeof fetch = globalThis.fetch,
  manifestUrl = GENERAL_BACKGROUND_MUSIC_MANIFEST_URL
): Promise<readonly GeneralBackgroundMusicTrack[]> {
  try {
    if (typeof fetchImpl !== "function") return [];
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const response = await Promise.race([
      fetchImpl(manifestUrl),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error("music manifest request timed out")),
          1_500
        );
      })
    ]).finally(() => {
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    });
    if (!response.ok) return [];
    const value = (await response.json()) as unknown;
    return parseGeneralBackgroundMusicManifest(value);
  } catch {
    return [];
  }
}

export function parseGeneralBackgroundMusicManifest(
  value: unknown
): readonly GeneralBackgroundMusicTrack[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  const manifest = value as RawGeneralBackgroundMusicManifest;
  if (manifest.status !== "runtime-approved" ||
    manifest.runtimePolicy?.runtimeApproved !== true ||
    !Array.isArray(manifest.tracks)) return [];
  const tracks: GeneralBackgroundMusicTrack[] = [];
  for (const raw of manifest.tracks) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const track = raw as Record<string, unknown>;
    const technical = track.technical;
    const durationCandidate =
      technical && typeof technical === "object" && !Array.isArray(technical) &&
      typeof (technical as Record<string, unknown>).durationSeconds === "number"
        ? Number((technical as Record<string, unknown>).durationSeconds)
        : 0;
    if (typeof track.trackId !== "string" ||
      typeof track.file !== "string" ||
      !track.file.startsWith("assets/generated/audio/general-background-music-v1/") ||
      !track.file.endsWith(".mp3") ||
      !Number.isFinite(durationCandidate) || durationCandidate <= 0) continue;
    tracks.push({
      trackId: track.trackId,
      file: track.file,
      url: `/${track.file}`,
      durationSeconds: durationCandidate
    });
  }
  return tracks;
}
