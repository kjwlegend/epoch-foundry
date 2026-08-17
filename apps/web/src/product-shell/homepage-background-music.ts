export const HOMEPAGE_BGM_MANIFEST_URL =
  "/assets/manifests/audio/general-background-music-v1.json";

export const HOMEPAGE_BGM_VOLUME = 0.32;
const HOMEPAGE_BGM_MANIFEST_TIMEOUT_MS = 2_500;

export interface HomepageBackgroundMusicTrack {
  readonly trackId: string;
  readonly url: string;
}

interface RawHomepageMusicManifest {
  readonly status?: unknown;
  readonly runtimePolicy?: {
    readonly runtimeApproved?: unknown;
  };
  readonly tracks?: unknown;
}

export interface HomepageAudioElement {
  src: string;
  preload: string;
  volume: number;
  onended: (() => void) | null;
  onerror: (() => void) | null;
  play(): Promise<void>;
  pause(): void;
}

export interface HomepageBackgroundMusicControllerOptions {
  readonly fetchImpl?: typeof fetch;
  readonly createAudio?: () => HomepageAudioElement;
  readonly manifestUrl?: string;
  readonly volume?: number;
  readonly onPlayingChange?: (playing: boolean) => void;
}

/** Parse only approved MP3 paths from the public audio publication. */
export function parseHomepageBackgroundMusicManifest(
  value: unknown
): readonly HomepageBackgroundMusicTrack[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  const manifest = value as RawHomepageMusicManifest;
  if (
    manifest.status !== "runtime-approved" ||
    manifest.runtimePolicy?.runtimeApproved !== true ||
    !Array.isArray(manifest.tracks)
  ) {
    return [];
  }

  const tracks: HomepageBackgroundMusicTrack[] = [];
  const trackIds = new Set<string>();
  for (const raw of manifest.tracks) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const track = raw as Record<string, unknown>;
    if (
      typeof track.trackId !== "string" ||
      trackIds.has(track.trackId) ||
      typeof track.file !== "string" ||
      !track.file.startsWith(
        "assets/generated/audio/general-background-music-v1/"
      ) ||
      !track.file.endsWith(".mp3") ||
      track.file.includes("..")
    ) {
      continue;
    }
    trackIds.add(track.trackId);
    tracks.push({ trackId: track.trackId, url: `/${track.file}` });
  }
  return tracks;
}

/**
 * Page-local HTMLAudioElement controller. It stays idle until an explicit
 * button click and fails open if the public manifest or a track cannot play.
 */
export class HomepageBackgroundMusicController {
  private readonly fetchImpl: typeof fetch | undefined;
  private readonly createAudio: () => HomepageAudioElement;
  private readonly manifestUrl: string;
  private readonly volume: number;
  private readonly onPlayingChange: (playing: boolean) => void;
  private audio: HomepageAudioElement | null = null;
  private tracks: readonly HomepageBackgroundMusicTrack[] | null = null;
  private loadPromise: Promise<readonly HomepageBackgroundMusicTrack[]> | null =
    null;
  private trackIndex = 0;
  private loadedTrackId: string | null = null;
  private desiredPlaying = false;
  private destroyed = false;

  constructor(options: HomepageBackgroundMusicControllerOptions = {}) {
    this.fetchImpl = options.fetchImpl;
    this.createAudio =
      options.createAudio ?? (() => new Audio() as HomepageAudioElement);
    this.manifestUrl = options.manifestUrl ?? HOMEPAGE_BGM_MANIFEST_URL;
    this.volume = clamp(options.volume ?? HOMEPAGE_BGM_VOLUME);
    this.onPlayingChange = options.onPlayingChange ?? (() => undefined);
  }

  get playing(): boolean {
    return this.desiredPlaying;
  }

  async toggle(): Promise<boolean> {
    if (this.destroyed) return false;
    if (this.desiredPlaying) {
      this.desiredPlaying = false;
      this.pauseAudio();
      this.onPlayingChange(false);
      return false;
    }

    this.desiredPlaying = true;
    const tracks = await this.loadTracks();
    if (this.destroyed || !this.desiredPlaying || tracks.length === 0) {
      this.stopFailOpen();
      return false;
    }
    try {
      this.audio ??= this.createConfiguredAudio();
    } catch {
      this.stopFailOpen();
      return false;
    }
    return this.playCurrentTrack();
  }

  destroy(): void {
    this.destroyed = true;
    this.desiredPlaying = false;
    if (!this.audio) return;
    this.audio.onended = null;
    this.audio.onerror = null;
    this.pauseAudio();
    this.audio = null;
    this.loadedTrackId = null;
  }

  private async loadTracks(): Promise<readonly HomepageBackgroundMusicTrack[]> {
    if (this.tracks) return this.tracks;
    if (this.loadPromise) return this.loadPromise;
    this.loadPromise = this.fetchTracks();
    this.tracks = await this.loadPromise;
    return this.tracks;
  }

  private async fetchTracks(): Promise<readonly HomepageBackgroundMusicTrack[]> {
    try {
      const fetchImpl = this.fetchImpl ?? globalThis.fetch;
      if (typeof fetchImpl !== "function") return [];
      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      const response = await Promise.race([
        fetchImpl(this.manifestUrl),
        new Promise<never>((_, reject) => {
          timeoutId = setTimeout(
            () => reject(new Error("homepage music manifest timed out")),
            HOMEPAGE_BGM_MANIFEST_TIMEOUT_MS
          );
        })
      ]).finally(() => {
        if (timeoutId !== undefined) clearTimeout(timeoutId);
      });
      if (!response.ok) return [];
      return parseHomepageBackgroundMusicManifest(
        (await response.json()) as unknown
      );
    } catch {
      return [];
    }
  }

  private createConfiguredAudio(): HomepageAudioElement {
    const audio = this.createAudio();
    audio.preload = "none";
    audio.volume = this.volume;
    audio.onended = () => {
      if (!this.desiredPlaying || this.destroyed) return;
      this.trackIndex = this.nextTrackIndex();
      this.loadedTrackId = null;
      void this.playCurrentTrack();
    };
    audio.onerror = () => this.stopFailOpen();
    return audio;
  }

  private async playCurrentTrack(): Promise<boolean> {
    const audio = this.audio;
    const tracks = this.tracks ?? [];
    const track = tracks[this.trackIndex];
    if (!audio || !track || this.destroyed || !this.desiredPlaying) {
      return false;
    }
    try {
      if (this.loadedTrackId !== track.trackId) {
        audio.src = track.url;
        this.loadedTrackId = track.trackId;
      }
      await audio.play();
      if (!this.desiredPlaying || this.destroyed) {
        this.pauseAudio();
        return false;
      }
      this.onPlayingChange(true);
      return true;
    } catch {
      this.stopFailOpen();
      return false;
    }
  }

  private nextTrackIndex(): number {
    const count = this.tracks?.length ?? 0;
    return count > 0 ? (this.trackIndex + 1) % count : 0;
  }

  private stopFailOpen(): void {
    this.desiredPlaying = false;
    this.pauseAudio();
    this.onPlayingChange(false);
  }

  private pauseAudio(): void {
    try {
      this.audio?.pause();
    } catch {
      // Pausing is best effort; the page remains usable without music state.
    }
  }
}

function clamp(value: number): number {
  return Number.isFinite(value) ? Math.min(Math.max(value, 0), 1) : 0;
}
