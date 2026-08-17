import {
  GeneralBackgroundMusicPlaylist,
  type RandomSource
} from "./general-background-music-playlist";
import type { GeneralBackgroundMusicTrack } from "./general-background-music-manifest";

export interface MusicAudioElement {
  src: string;
  preload: string;
  volume: number;
  muted: boolean;
  currentTime: number;
  onended: (() => void) | null;
  onerror: (() => void) | null;
  removeAttribute?(name: string): void;
  play(): Promise<void>;
  pause(): void;
  load(): void;
}

export type MusicAudioFactory = () => MusicAudioElement;

/** HTMLAudioElement adapter; all playback failures disable only music. */
export class GeneralBackgroundMusicPlayer {
  private readonly playlist: GeneralBackgroundMusicPlaylist<GeneralBackgroundMusicTrack>;
  private readonly audio: MusicAudioElement;
  private unlocked = false;
  private hidden = false;
  private destroyed = false;
  private unavailable = false;
  private mutedValue: boolean;
  private volumeValue: number;
  private readonly hasTracks: boolean;
  private readonly trackCount: number;
  private readonly failedTrackIds = new Set<string>();
  private currentTrackId: string | null = null;
  private masterMuted = false;
  private masterVolume = 1;

  constructor(
    tracks: readonly GeneralBackgroundMusicTrack[],
    options: {
      readonly muted?: boolean;
      readonly volume?: number;
      readonly random?: RandomSource;
      readonly createAudio?: MusicAudioFactory;
    } = {}
  ) {
    this.playlist = new GeneralBackgroundMusicPlaylist(
      tracks,
      options.random ?? Math.random
    );
    this.hasTracks = tracks.length > 0;
    this.trackCount = tracks.length;
    this.audio = (options.createAudio ?? (() => new Audio()))() as unknown as MusicAudioElement;
    this.audio.preload = "auto";
    this.audio.onended = () => this.advance();
    this.audio.onerror = () => this.failTrack();
    this.mutedValue = options.muted ?? false;
    this.volumeValue = clamp(options.volume ?? 0.45);
    this.applyVolume();
  }

  get available(): boolean {
    return !this.unavailable && !this.destroyed && this.hasTracks;
  }

  get muted(): boolean {
    return this.mutedValue;
  }

  get volume(): number {
    return this.volumeValue;
  }

  unlock(): void {
    if (this.destroyed || this.unavailable) return;
    this.unlocked = true;
    this.playCurrent();
  }

  setMuted(muted: boolean): void {
    this.mutedValue = muted;
    this.applyVolume();
    if (!muted) this.playCurrent();
  }

  toggleMuted(): boolean {
    this.setMuted(!this.mutedValue);
    return this.mutedValue;
  }

  setVolume(volume: number): void {
    this.volumeValue = clamp(volume);
    this.applyVolume();
    if (this.volumeValue > 0) this.playCurrent();
  }

  setMasterMuted(muted: boolean): void {
    this.masterMuted = muted;
    this.applyVolume();
    if (!muted) this.playCurrent();
  }

  setMasterVolume(volume: number): void {
    this.masterVolume = clamp(volume);
    this.applyVolume();
    if (this.masterVolume > 0) this.playCurrent();
  }

  handleVisibilityChange(hidden: boolean): void {
    this.hidden = hidden;
    this.applyVolume();
    if (hidden) {
      this.audio.pause();
    } else {
      this.playCurrent();
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.unlocked = false;
    this.audio.onended = null;
    this.audio.onerror = null;
    try {
      this.audio.pause();
      this.audio.removeAttribute?.("src");
      this.audio.load();
    } catch {
      // Teardown is best effort.
    }
  }

  private playCurrent(): void {
    if (this.destroyed || this.unavailable || !this.unlocked || this.hidden ||
      this.mutedValue || this.masterMuted || this.volumeValue <= 0 ||
      this.masterVolume <= 0) return;
    if (this.currentTrackId !== null) {
      try {
        void this.audio.play().catch(() => this.failTrack());
      } catch {
        this.failTrack();
      }
      return;
    }
    const track = this.playlist.next();
    if (!track) {
      this.unavailable = true;
      return;
    }
    try {
      this.audio.src = track.url;
      this.currentTrackId = track.trackId;
      this.applyVolume();
      void this.audio.play().catch(() => this.failTrack());
    } catch {
      this.failTrack();
    }
  }

  private advance(): void {
    if (this.destroyed) return;
    this.audio.src = "";
    this.currentTrackId = null;
    this.playCurrent();
  }

  private failTrack(): void {
    if (this.destroyed) return;
    this.audio.pause();
    this.audio.src = "";
    if (this.currentTrackId) this.failedTrackIds.add(this.currentTrackId);
    this.currentTrackId = null;
    if (this.failedTrackIds.size >= this.trackCount) {
      this.unavailable = true;
      return;
    }
    if (!this.unlocked || this.hidden || this.mutedValue || this.masterMuted ||
      this.volumeValue <= 0 || this.masterVolume <= 0) return;
    const next = this.playlist.next();
    if (!next) {
      this.unavailable = true;
      return;
    }
    try {
      this.audio.src = next.url;
      this.currentTrackId = next.trackId;
      this.applyVolume();
      void this.audio.play().catch(() => this.failTrack());
    } catch {
      this.unavailable = true;
    }
  }

  private applyVolume(): void {
    this.audio.muted = this.mutedValue || this.masterMuted || this.hidden;
    this.audio.volume = this.masterVolume * this.volumeValue;
  }
}

function clamp(value: number): number {
  return Number.isFinite(value) ? Math.min(Math.max(value, 0), 1) : 0;
}
