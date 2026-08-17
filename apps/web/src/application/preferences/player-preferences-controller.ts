import type {
  CivilizationEventEnvelope,
  DomainEventEnvelope
} from "@fluxloom/sim";
import {
  translate,
  type Locale,
  type LocaleMessageOverlay,
  type MessageValues
} from "../../localization/messages";
import {
  notice,
  type RuntimeNotice
} from "../runtime-notice";
import {
  BrowserPreferencesAdapter,
  DEFAULT_PREFERENCES_V2,
  type PreferencesV2,
  type PreferencesReadProvenance,
  type PreferencesReadStatus,
  type RenderProfile
} from "./browser-preferences-adapter";
import {
  coreKeyBindingConflicts,
  DEFAULT_CORE_KEYBINDINGS,
  type CoreKeyAction,
  type CoreKeyBindings
} from "../input/core-keybindings";

export interface AudioFeedbackPort {
  readonly muted: boolean;
  readonly volume: number;
  readonly sfxMuted?: boolean;
  readonly sfxVolume?: number;
  readonly musicAvailable?: boolean;
  readonly musicMuted?: boolean;
  readonly musicVolume?: number;
  setVolume(volume: number): void;
  toggleMuted(): boolean;
  setSfxVolume?(volume: number): void;
  toggleSfxMuted?(): boolean;
  setMusicVolume?(volume: number): void;
  toggleMusicMuted?(): boolean;
  unlock(): void;
  playInvalidPlacement(): void;
  handleEvents(events: readonly DomainEventEnvelope[]): void;
  handleCivilizationEvents?: (
    events: readonly CivilizationEventEnvelope[]
  ) => void;
  handleVisibilityChange?: (hidden: boolean) => void;
  destroy(): void;
}

export type AudioFeedbackFactory = (
  volume: number,
  muted: boolean,
  mix?: {
    readonly sfxVolume?: number;
    readonly sfxMuted?: boolean;
    readonly musicVolume?: number;
    readonly musicMuted?: boolean;
  }
) => AudioFeedbackPort;

export class PlayerPreferencesController {
  private preferences: PreferencesV2;
  private audioMutedValue: boolean;
  private audioVolumeValue: number;
  private sfxMutedValue: boolean;
  private sfxVolumeValue: number;

  private constructor(
    private readonly adapter: BrowserPreferencesAdapter | null,
    preferences: PreferencesV2,
    private readonly audio: AudioFeedbackPort,
    private readonly messageOverlay:
      | LocaleMessageOverlay
      | null,
    private readonly readStatus: PreferencesReadStatus = "default",
    private readonly readProvenance: PreferencesReadProvenance =
      "missing"
  ) {
    this.preferences = preferences;
    this.audioMutedValue = preferences.masterMuted;
    this.audioVolumeValue = normalizeAudioVolume(
      preferences.masterVolume
    );
    this.sfxMutedValue = preferences.sfxMuted;
    this.sfxVolumeValue = normalizeAudioVolume(
      preferences.sfxVolume
    );
  }

  static create(
    createAudio: AudioFeedbackFactory
  ): PlayerPreferencesController {
    const adapter = BrowserPreferencesAdapter.create();
    const read = adapter?.readV2Result() ?? {
      preferences: DEFAULT_PREFERENCES_V2,
      status: "default" as const,
      provenance: "missing" as const
    };
    const preferences = read.preferences;
    const controller = new PlayerPreferencesController(
      adapter,
      preferences,
      createAudio(
        preferences.masterVolume,
        preferences.masterMuted,
        {
          sfxVolume: preferences.sfxVolume,
          sfxMuted: preferences.sfxMuted,
          musicVolume: preferences.musicVolume,
          musicMuted: preferences.musicMuted
        }
      ),
      null,
      read.status,
      read.provenance
    );
    return controller;
  }

  static createEphemeralQa(
    createAudio: AudioFeedbackFactory,
    messageOverlay: LocaleMessageOverlay | null = null
  ): PlayerPreferencesController {
    // The dedicated QA entry must never read or write player preferences.
    const ephemeralPreferences = DEFAULT_PREFERENCES_V2;
    return new PlayerPreferencesController(
      null,
      ephemeralPreferences,
      createAudio(
        ephemeralPreferences.masterVolume,
        ephemeralPreferences.masterMuted,
        {
          sfxVolume: ephemeralPreferences.sfxVolume,
          sfxMuted: ephemeralPreferences.sfxMuted,
          musicVolume: ephemeralPreferences.musicVolume,
          musicMuted: ephemeralPreferences.musicMuted
        }
      ),
      messageOverlay,
      "default",
      "missing"
    );
  }

  get locale(): Locale {
    return this.preferences.locale;
  }

  get audioMuted(): boolean {
    return this.audioMutedValue;
  }

  get audioVolume(): number {
    return this.audioVolumeValue;
  }

  get sfxMuted(): boolean {
    return this.sfxMutedValue;
  }

  get sfxVolume(): number {
    return this.sfxVolumeValue;
  }

  get musicMuted(): boolean {
    return this.audio.musicMuted ?? this.preferences.musicMuted;
  }

  get musicVolume(): number {
    return this.audio.musicVolume ?? this.preferences.musicVolume;
  }

  get musicAvailable(): boolean {
    return this.audio.musicAvailable === true;
  }

  get renderProfile(): RenderProfile {
    return this.preferences.renderProfile;
  }

  get keybindings(): CoreKeyBindings {
    return this.preferences.keybindings;
  }

  get preferenceStatus(): PreferencesReadStatus {
    return this.readStatus;
  }

  get preferenceProvenance(): PreferencesReadProvenance {
    return this.readProvenance;
  }

  canvasLabel(): string {
    return translate(
      "ui.canvas.aria",
      this.locale,
      {},
      this.messageOverlay
    );
  }

  setLocale(locale: Locale): RuntimeNotice | null {
    if (locale === this.locale) return null;
    this.preferences = { ...this.preferences, locale };
    this.persist();
    return notice(`notice.locale.${locale}`);
  }

  toggleAudioMuted(): RuntimeNotice {
    const muted = !this.audioMutedValue;
    this.audioMutedValue = muted;
    this.preferences = {
      ...this.preferences,
      masterMuted: muted
    };
    try {
      this.audio.toggleMuted();
    } catch {
      // The preference remains local truth when a presentation port fails.
    }
    this.persist();
    return notice(
      muted ? "notice.audio.muted" : "notice.audio.unmuted"
    );
  }

  setAudioVolume(volume: number): void {
    const nextVolume = normalizeAudioVolume(volume);
    this.audioVolumeValue = nextVolume;
    this.preferences = {
      ...this.preferences,
      masterVolume: nextVolume
    };
    try {
      this.audio.setVolume(nextVolume);
    } catch {
      // The preference remains local truth when a presentation port fails.
    }
    this.persist();
  }

  toggleSfxMuted(): RuntimeNotice {
    const muted = !this.sfxMutedValue;
    this.sfxMutedValue = muted;
    this.preferences = {
      ...this.preferences,
      sfxMuted: muted
    };
    try {
      this.audio.toggleSfxMuted?.();
    } catch {
      // Preference state remains local truth when a presentation port fails.
    }
    this.persist();
    return notice(
      muted ? "notice.audio.sfx-muted" : "notice.audio.sfx-unmuted"
    );
  }

  setSfxVolume(volume: number): void {
    const nextVolume = normalizeAudioVolume(volume);
    this.sfxVolumeValue = nextVolume;
    this.preferences = {
      ...this.preferences,
      sfxVolume: nextVolume
    };
    try {
      this.audio.setSfxVolume?.(nextVolume);
    } catch {
      // Preference state remains local truth when a presentation port fails.
    }
    this.persist();
  }

  toggleMusicMuted(): RuntimeNotice {
    const muted = !this.preferences.musicMuted;
    this.preferences = {
      ...this.preferences,
      musicMuted: muted
    };
    try {
      this.audio.toggleMusicMuted?.();
    } catch {
      // Preference state remains local truth when a presentation port fails.
    }
    this.persist();
    return notice(
      muted ? "notice.audio.music-muted" : "notice.audio.music-unmuted"
    );
  }

  setMusicVolume(volume: number): void {
    const nextVolume = normalizeAudioVolume(volume);
    this.preferences = {
      ...this.preferences,
      musicVolume: nextVolume
    };
    try {
      this.audio.setMusicVolume?.(nextVolume);
    } catch {
      // Preference state remains local truth when a presentation port fails.
    }
    this.persist();
  }

  setRenderProfile(profile: RenderProfile): void {
    if (profile === this.preferences.renderProfile) return;
    this.preferences = {
      ...this.preferences,
      renderProfile: profile
    };
    this.persist();
  }

  setCoreKeybinding(
    action: CoreKeyAction,
    code: string
  ): boolean {
    const normalized = code.trim();
    if (!normalized || normalized.length > 32) return false;
    const candidate: CoreKeyBindings = {
      ...this.preferences.keybindings,
      [action]: normalized
    };
    if (coreKeyBindingConflicts(candidate).length > 0) {
      return false;
    }
    this.preferences = {
      ...this.preferences,
      keybindings: Object.freeze(candidate)
    };
    this.persist();
    return true;
  }

  resetCoreKeybindings(): void {
    if (this.preferences.keybindings === DEFAULT_CORE_KEYBINDINGS) {
      return;
    }
    this.preferences = {
      ...this.preferences,
      keybindings: DEFAULT_CORE_KEYBINDINGS
    };
    this.persist();
  }

  unlockAudio(): void {
    try {
      this.audio.unlock();
    } catch {
      // Audio is optional presentation feedback.
    }
  }

  playInvalidPlacement(): void {
    try {
      this.audio.playInvalidPlacement();
    } catch {
      // A failed cue cannot change the command-result projection.
    }
  }

  handleEvents(events: readonly DomainEventEnvelope[]): void {
    try {
      this.audio.handleEvents(events);
    } catch {
      // A failed cue cannot block the next RuntimeLoop frame.
    }
  }

  handleCivilizationEvents(
    events: readonly CivilizationEventEnvelope[]
  ): void {
    try {
      this.audio.handleCivilizationEvents?.(events);
    } catch {
      // A failed cue cannot block the authoritative civilization query.
    }
  }

  handleVisibilityChange(hidden: boolean): void {
    try {
      this.audio.handleVisibilityChange?.(hidden);
    } catch {
      // Browser lifecycle audio is best effort.
    }
  }

  localize(value: RuntimeNotice): string {
    const translatedValues: Record<string, string | number> = {};
    for (const [name, item] of Object.entries(value.values ?? {})) {
      translatedValues[name] =
        typeof item === "string" &&
        (item.startsWith("ui.") ||
          item.startsWith("content."))
          ? translate(
              item,
              this.locale,
              {},
              this.messageOverlay
            )
          : item;
    }
    return translate(
      value.key,
      this.locale,
      translatedValues as MessageValues,
      this.messageOverlay
    );
  }

  destroy(): void {
    try {
      this.audio.destroy();
    } catch {
      // Session teardown must not depend on an audio adapter.
    }
  }

  private persist(): void {
    this.adapter?.writeV2(this.preferences);
  }
}

function normalizeAudioVolume(volume: number): number {
  if (!Number.isFinite(volume)) return 0;
  return Math.min(Math.max(volume, 0), 1);
}
