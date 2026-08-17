import type {
  CivilizationEventEnvelope,
  DomainEventEnvelope
} from "@fluxloom/sim";
import {
  createAudioCueThrottleState,
  throttleAudioCues,
  type AudioCue,
  type AudioCueThrottleState,
  type SynthTone
} from "./audio-cue-model";
import { selectCivilizationAudioCues } from "./civilization-audio-cues";
import {
  INVALID_PLACEMENT_CUE,
  selectAudioCues
} from "./audio-event-cues";
import type { AudioBufferLoader } from "./audio-asset-loader";
import { GeneralBackgroundMusicPlayer } from "./general-background-music-player";
import type { GeneralBackgroundMusicTrack } from "./general-background-music-manifest";
import type { MusicAudioElement } from "./general-background-music-player";

export type CreateAudioContext = () => AudioContext;

/**
 * Browser-only audio adapter. It is deliberately downstream of event/query
 * projection: all failures are swallowed at this boundary and no callback
 * can write back into simulation, saves, hashes, rewards, focus, or UI state.
 */
export class WebAudioBridge {
  private context: AudioContext | null = null;
  private contextUnavailable = false;
  private playbackUnavailable = false;
  private unlocked = false;
  private destroyed = false;
  private lifecycleSuspended = false;
  private volumeValue: number;
  private mutedValue: boolean;
  private sfxVolumeValue: number;
  private sfxMutedValue: boolean;
  private readonly music: GeneralBackgroundMusicPlayer | null;
  private throttleState: AudioCueThrottleState =
    createAudioCueThrottleState();

  constructor(
    volume = 0.45,
    muted = false,
    private readonly createContext: CreateAudioContext = () =>
      new AudioContext(),
    private readonly assetLoader: AudioBufferLoader | null = null,
    private readonly now: () => number = () =>
      typeof performance === "undefined" ? 0 : performance.now(),
    mix: {
      readonly sfxVolume?: number;
      readonly sfxMuted?: boolean;
      readonly musicTracks?: readonly GeneralBackgroundMusicTrack[];
      readonly musicVolume?: number;
      readonly musicMuted?: boolean;
      readonly createMusicAudio?: () => MusicAudioElement;
      readonly musicRandom?: () => number;
    } = {}
  ) {
    this.volumeValue = clamp(volume, 0, 1);
    this.mutedValue = muted;
    this.sfxVolumeValue = clamp(mix.sfxVolume ?? 1, 0, 1);
    this.sfxMutedValue = mix.sfxMuted ?? false;
    const musicOptions = {
      ...(mix.musicMuted === undefined ? {} : { muted: mix.musicMuted }),
      ...(mix.musicVolume === undefined ? {} : { volume: mix.musicVolume }),
      ...(mix.createMusicAudio === undefined ? {} : { createAudio: mix.createMusicAudio }),
      ...(mix.musicRandom === undefined ? {} : { random: mix.musicRandom })
    };
    let music: GeneralBackgroundMusicPlayer | null = null;
    if (mix.musicTracks && mix.musicTracks.length > 0) {
      try {
        music = new GeneralBackgroundMusicPlayer(mix.musicTracks, musicOptions);
      } catch {
        // A missing HTMLAudioElement must not block SFX or game startup.
      }
    }
    this.music = music;
    this.music?.setMasterMuted(this.mutedValue);
    this.music?.setMasterVolume(this.volumeValue);
  }

  get volume(): number {
    return this.volumeValue;
  }

  get muted(): boolean {
    return this.mutedValue;
  }

  get sfxVolume(): number {
    return this.sfxVolumeValue;
  }

  get sfxMuted(): boolean {
    return this.sfxMutedValue;
  }

  get musicAvailable(): boolean {
    return this.music?.available === true;
  }

  get musicMuted(): boolean {
    return this.music?.muted ?? false;
  }

  get musicVolume(): number {
    return this.music?.volume ?? 0;
  }

  setVolume(volume: number): void {
    try {
      this.volumeValue = clamp(volume, 0, 1);
      this.music?.setMasterVolume(this.volumeValue);
      this.resumeIfAudible();
    } catch {
      // Audio controls are presentation-only.
    }
  }

  toggleMuted(): boolean {
    this.mutedValue = !this.mutedValue;
    this.music?.setMasterMuted(this.mutedValue);
    try {
      this.resumeIfAudible();
    } catch {
      // Audio controls are presentation-only.
    }
    return this.mutedValue;
  }

  setSfxVolume(volume: number): void {
    try {
      this.sfxVolumeValue = clamp(volume, 0, 1);
      this.resumeIfAudible();
    } catch {
      // Audio controls are presentation-only.
    }
  }

  toggleSfxMuted(): boolean {
    this.sfxMutedValue = !this.sfxMutedValue;
    try {
      this.resumeIfAudible();
    } catch {
      // Audio controls are presentation-only.
    }
    return this.sfxMutedValue;
  }

  setMusicVolume(volume: number): void {
    this.music?.setVolume(volume);
  }

  toggleMusicMuted(): boolean {
    return this.music?.toggleMuted() ?? false;
  }

  /** Called only from an explicit user gesture boundary. */
  unlock(): void {
    if (this.destroyed) return;
    this.unlocked = true;
    this.music?.unlock();
    try {
      this.resumeIfAudible();
    } catch {
      // Autoplay and missing Web Audio are safe degradation paths.
    }
  }

  playInvalidPlacement(): void {
    if (!this.canProduceAudio()) return;
    this.playThrottled([INVALID_PLACEMENT_CUE]);
  }

  handleEvents(events: readonly DomainEventEnvelope[]): void {
    try {
      if (!this.canProduceAudio()) return;
      this.playThrottled(selectAudioCues(events));
    } catch {
      // Event projection must never affect the simulation or RuntimeLoop.
    }
  }

  handleCivilizationEvents(
    events: readonly CivilizationEventEnvelope[]
  ): void {
    try {
      if (!this.canProduceAudio()) return;
      this.playThrottled(selectCivilizationAudioCues(events));
    } catch {
      // Event projection must never affect the authoritative query.
    }
  }

  /** Hidden pages drop new world cues and never replay a backlog. */
  handleVisibilityChange(hidden: boolean): void {
    try {
      if (this.destroyed) return;
      this.lifecycleSuspended = hidden;
      this.music?.handleVisibilityChange(hidden);
      if (!hidden) this.resumeIfAudible();
    } catch {
      // Browser lifecycle audio is best effort.
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.unlocked = false;
    this.music?.destroy();
    const context = this.context;
    this.context = null;
    if (context) {
      try {
        void Promise.resolve(context.close()).catch(() => undefined);
      } catch {
        // Browser teardown is best effort and never affects session teardown.
      }
    }
  }

  private canProduceAudio(): boolean {
    return (
      !this.destroyed &&
      this.unlocked &&
      !this.lifecycleSuspended &&
      !this.mutedValue &&
      !this.sfxMutedValue &&
      this.volumeValue > 0 &&
      this.sfxVolumeValue > 0 &&
      !this.contextUnavailable &&
      !this.playbackUnavailable
    );
  }

  private playThrottled(cues: readonly AudioCue[]): void {
    try {
      const result = throttleAudioCues(
        cues,
        this.now(),
        this.throttleState
      );
      this.throttleState = result.state;
      for (const cue of result.accepted) this.playCue(cue);
    } catch {
      // A bad clock, selector or throttle input is a dropped presentation cue.
    }
  }

  private playCue(cue: AudioCue): void {
    const context = this.audioContext();
    if (context === null) return;
    const audioContext = context;

    try {
      this.resumeContext(audioContext);

      if (this.assetLoader) {
        const loaded = this.assetLoader.load(
          cue.assetId ?? cue.id,
          audioContext
        );
        void Promise.resolve(loaded)
          .then((buffer) => {
            if (!buffer) {
              this.playSynthCue(audioContext, cue);
              return;
            }
            this.playBuffer(audioContext, buffer, cue);
          })
          .catch(() => this.playSynthCue(audioContext, cue));
        return;
      }

      this.playSynthCue(audioContext, cue);
    } catch {
      // Missing assets, loader sync failures and malformed contexts are inert.
      this.playSynthCue(audioContext, cue);
    }
  }

  private playSynthCue(
    context: AudioContext,
    cue: AudioCue
  ): void {
    try {
      if (!this.canProduceAudio()) return;
      for (const tone of cue.tones) this.playTone(context, tone);
    } catch {
      // A malformed cue is dropped at the presentation boundary.
    }
  }

  private playTone(context: AudioContext, tone: SynthTone): void {
    try {
      if (!this.canProduceAudio()) return;
      const startedAt =
        context.currentTime + tone.delayMs / 1_000;
      const duration = tone.durationMs / 1_000;
      const stoppedAt = startedAt + duration;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = tone.wave;
      oscillator.frequency.setValueAtTime(
        tone.startFrequencyHz,
        startedAt
      );
      oscillator.frequency.exponentialRampToValueAtTime(
        tone.endFrequencyHz,
        stoppedAt
      );
      gain.gain.setValueAtTime(0.0001, startedAt);
      gain.gain.exponentialRampToValueAtTime(
        Math.max(
          0.0001,
          this.volumeValue * this.sfxVolumeValue * 0.08 * tone.gain
        ),
        startedAt + 0.012
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        stoppedAt
      );
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(startedAt);
      oscillator.stop(stoppedAt + 0.01);
    } catch {
      this.playbackUnavailable = true;
    }
  }

  private playBuffer(
    context: AudioContext,
    buffer: AudioBuffer,
    cue: AudioCue
  ): void {
    try {
      if (!this.canProduceAudio()) return;
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      const startedAt = context.currentTime;
      const stoppedAt = startedAt + Math.max(0.01, buffer.duration);
      gain.gain.setValueAtTime(0.0001, startedAt);
      gain.gain.exponentialRampToValueAtTime(
        Math.max(
          0.0001,
          this.volumeValue * this.sfxVolumeValue * 0.08
        ),
        startedAt + 0.002
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        Math.max(startedAt + 0.01, stoppedAt - 0.012)
      );
      source.connect(gain);
      gain.connect(context.destination);
      source.start(startedAt);
      source.stop(stoppedAt + 0.01);
    } catch {
      // A bad decoded buffer or playback node falls back to the safe tone.
      this.playSynthCue(context, cue);
    }
  }

  private audioContext(): AudioContext | null {
    if (this.destroyed || this.contextUnavailable) return null;
    if (this.context) return this.context;
    try {
      const context = this.createContext();
      if (!context) {
        this.contextUnavailable = true;
        return null;
      }
      this.context = context;
      return this.context;
    } catch {
      this.contextUnavailable = true;
      return null;
    }
  }

  private resumeIfAudible(): void {
    try {
      if (!this.canProduceAudio()) return;
      const context = this.audioContext();
      if (context) this.resumeContext(context);
    } catch {
      // Context creation and lifecycle failures are inert.
    }
  }

  private resumeContext(context: AudioContext): void {
    try {
      if (context.state !== "suspended") return;
      void Promise.resolve(context.resume()).catch(() => undefined);
    } catch {
      // Autoplay policy is a presentation concern; retrying is gesture-led.
    }
  }
}

function clamp(
  value: number,
  minimum: number,
  maximum: number
): number {
  if (!Number.isFinite(value)) return minimum;
  return Math.min(Math.max(value, minimum), maximum);
}
