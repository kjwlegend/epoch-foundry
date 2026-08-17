import type { Locale } from "../../localization/messages";
import {
  DEFAULT_CORE_KEYBINDINGS,
  normalizeCoreKeyBindings,
  type CoreKeyBindings
} from "../input/core-keybindings";

const PREFERENCES_KEY = "fluxloom.preferences";
const LEGACY_AUDIO_KEY = "fluxloom.audio.v1";

export type RenderProfile = "window" | "1920x1080";

/** The pre-V2 shape remains readable for old callers and stored data. */
export interface PreferencesV1 {
  readonly version: 1;
  readonly locale: Locale;
  readonly audioMuted: boolean;
  readonly audioVolume: number;
}

/**
 * Browser-only preferences.  This is deliberately separate from world saves:
 * changing a display, audio or keybinding preference never changes simulation
 * state or save schema.
 */
export interface PreferencesV2 {
  readonly version: 2;
  readonly locale: Locale;
  readonly renderProfile: RenderProfile;
  readonly masterMuted: boolean;
  readonly masterVolume: number;
  readonly sfxMuted: boolean;
  readonly sfxVolume: number;
  readonly musicMuted: boolean;
  readonly musicVolume: number;
  /** Music is not published by the current runtime; this must stay false. */
  readonly musicAvailable: false;
  readonly keybindings: CoreKeyBindings;
}

export type PreferencesReadStatus =
  | "valid"
  | "migrated"
  | "default"
  | "malformed"
  | "future";

export type PreferencesReadProvenance =
  | "v2"
  | "v1"
  | "legacy-audio"
  | "missing"
  | "malformed"
  | "future";

export interface PreferencesReadResult {
  readonly preferences: PreferencesV2;
  readonly status: PreferencesReadStatus;
  readonly provenance: PreferencesReadProvenance;
}

export const DEFAULT_PREFERENCES: PreferencesV1 = {
  version: 1,
  locale: "zh-CN",
  audioMuted: false,
  audioVolume: 0.45
};

export const DEFAULT_PREFERENCES_V2: PreferencesV2 = Object.freeze(
  {
    version: 2,
    locale: "zh-CN",
    renderProfile: "window" as const,
    masterMuted: false,
    masterVolume: 0.45,
    sfxMuted: false,
    sfxVolume: 1,
    musicMuted: false,
    musicVolume: 0.45,
    musicAvailable: false as const,
    keybindings: DEFAULT_CORE_KEYBINDINGS
  }
);

export class BrowserPreferencesAdapter {
  private constructor(private readonly storage: Storage) {}

  static create(): BrowserPreferencesAdapter | null {
    try {
      return new BrowserPreferencesAdapter(window.localStorage);
    } catch {
      return null;
    }
  }

  static fromStorage(storage: Storage): BrowserPreferencesAdapter {
    return new BrowserPreferencesAdapter(storage);
  }

  /**
   * Legacy read surface retained for existing non-V2 consumers. New Runtime
   * code must call readV2(), which migrates the same key without changing its
   * prefix.
   */
  read(): PreferencesV1 {
    try {
      const current = this.storage.getItem(PREFERENCES_KEY);
      if (!current) return this.readLegacyAudio();
      const parsed = JSON.parse(current) as { readonly version?: unknown };
      if (parsed.version === 2) {
        return projectLegacyPreferences(validatePreferencesV2(parsed));
      }
      return parsePreferences(current);
    } catch {
      return DEFAULT_PREFERENCES;
    }
  }

  /** Reads and validates the V2 preference contract. */
  readV2(): PreferencesV2 {
    return this.readV2Result().preferences;
  }

  /**
   * Reads V2 without rewriting the stable key. The provenance is retained so
   * callers can distinguish an in-memory fallback/migration from a valid
   * stored V2 value and only persist after an explicit user mutation.
   */
  readV2Result(): PreferencesReadResult {
    try {
      const current = this.storage.getItem(PREFERENCES_KEY);
      if (!current) {
        const legacy = this.readLegacyAudioResult();
        if (legacy.present && legacy.valid) {
          return {
            preferences: migratePreferences(legacy.preferences),
            status: "migrated",
            provenance: "legacy-audio"
          };
        }
        return {
          preferences: DEFAULT_PREFERENCES_V2,
          status: legacy.present ? "malformed" : "default",
          provenance: legacy.present ? "malformed" : "missing"
        };
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(current) as unknown;
      } catch {
        return {
          preferences: DEFAULT_PREFERENCES_V2,
          status: "malformed",
          provenance: "malformed"
        };
      }

      const version =
        parsed && typeof parsed === "object"
          ? (parsed as { readonly version?: unknown }).version
          : undefined;
      if (typeof version === "number" && version > 2) {
        return {
          preferences: DEFAULT_PREFERENCES_V2,
          status: "future",
          provenance: "future"
        };
      }
      if (version === 2) {
        return isValidPreferencesV2(parsed)
          ? {
              preferences: validatePreferencesV2(parsed),
              status: "valid",
              provenance: "v2"
            }
          : {
              preferences: DEFAULT_PREFERENCES_V2,
              status: "malformed",
              provenance: "malformed"
            };
      }

      if (isValidPreferences(parsed)) {
        return {
          preferences: migratePreferences(
            validatePreferences(parsed)
          ),
          status: "migrated",
          provenance: "v1"
        };
      }
      return {
        preferences: DEFAULT_PREFERENCES_V2,
        status: "malformed",
        provenance: "malformed"
      };
    } catch {
      return {
        preferences: DEFAULT_PREFERENCES_V2,
        status: "malformed",
        provenance: "malformed"
      };
    }
  }

  /** Legacy writer retained so V1 import callers remain behavior-compatible. */
  write(preferences: PreferencesV1): boolean {
    try {
      const serialized = JSON.stringify(validatePreferences(preferences));
      this.storage.setItem(PREFERENCES_KEY, serialized);
      return this.storage.getItem(PREFERENCES_KEY) === serialized;
    } catch {
      return false;
    }
  }

  writeV2(preferences: PreferencesV2): boolean {
    try {
      const serialized = JSON.stringify(
        validatePreferencesV2(preferences)
      );
      this.storage.setItem(PREFERENCES_KEY, serialized);
      return this.storage.getItem(PREFERENCES_KEY) === serialized;
    } catch {
      return false;
    }
  }

  private readLegacyAudio(): PreferencesV1 {
    const legacy = this.storage.getItem(LEGACY_AUDIO_KEY);
    if (!legacy) return DEFAULT_PREFERENCES;
    try {
      const value = JSON.parse(legacy) as {
        readonly muted?: unknown;
        readonly volume?: unknown;
      };
      if (
        typeof value.muted !== "boolean" ||
        typeof value.volume !== "number" ||
        !Number.isFinite(value.volume)
      ) {
        return DEFAULT_PREFERENCES;
      }
      return {
        ...DEFAULT_PREFERENCES,
        audioMuted: value.muted,
        audioVolume: clamp(value.volume)
      };
    } catch {
      return DEFAULT_PREFERENCES;
    }
  }

  private readLegacyAudioResult(): {
    readonly preferences: PreferencesV1;
    readonly present: boolean;
    readonly valid: boolean;
  } {
    const legacy = this.storage.getItem(LEGACY_AUDIO_KEY);
    if (!legacy) {
      return {
        preferences: DEFAULT_PREFERENCES,
        present: false,
        valid: false
      };
    }
    try {
      const value = JSON.parse(legacy) as {
        readonly muted?: unknown;
        readonly volume?: unknown;
      };
      if (
        typeof value.muted !== "boolean" ||
        typeof value.volume !== "number" ||
        !Number.isFinite(value.volume)
      ) {
        return {
          preferences: DEFAULT_PREFERENCES,
          present: true,
          valid: false
        };
      }
      return {
        preferences: {
          ...DEFAULT_PREFERENCES,
          audioMuted: value.muted,
          audioVolume: clamp(value.volume)
        },
        present: true,
        valid: true
      };
    } catch {
      return {
        preferences: DEFAULT_PREFERENCES,
        present: true,
        valid: false
      };
    }
  }
}

function parsePreferences(serialized: string): PreferencesV1 {
  return validatePreferences(JSON.parse(serialized) as unknown);
}

function validatePreferences(value: unknown): PreferencesV1 {
  if (!value || typeof value !== "object") return DEFAULT_PREFERENCES;
  const candidate = value as Partial<PreferencesV1>;
  if (
    candidate.version !== 1 ||
    (candidate.locale !== "zh-CN" && candidate.locale !== "en") ||
    typeof candidate.audioMuted !== "boolean" ||
    typeof candidate.audioVolume !== "number" ||
    !Number.isFinite(candidate.audioVolume) ||
    candidate.audioVolume < 0 ||
    candidate.audioVolume > 1
  ) {
    return DEFAULT_PREFERENCES;
  }
  return {
    version: 1,
    locale: candidate.locale,
    audioMuted: candidate.audioMuted,
    audioVolume: candidate.audioVolume
  };
}

function isValidPreferences(value: unknown): value is PreferencesV1 {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<PreferencesV1>;
  return (
    candidate.version === 1 &&
    (candidate.locale === "zh-CN" || candidate.locale === "en") &&
    typeof candidate.audioMuted === "boolean" &&
    typeof candidate.audioVolume === "number" &&
    Number.isFinite(candidate.audioVolume) &&
    candidate.audioVolume >= 0 &&
    candidate.audioVolume <= 1
  );
}

function validatePreferencesV2(value: unknown): PreferencesV2 {
  if (!value || typeof value !== "object") {
    return DEFAULT_PREFERENCES_V2;
  }
  const candidate = value as Partial<PreferencesV2> & {
    readonly musicAvailable?: unknown;
  };
  if (
    candidate.version !== 2 ||
    (candidate.locale !== "zh-CN" && candidate.locale !== "en") ||
    (candidate.renderProfile !== "window" &&
      candidate.renderProfile !== "1920x1080") ||
    typeof candidate.masterMuted !== "boolean" ||
    typeof candidate.masterVolume !== "number" ||
    !isUnit(candidate.masterVolume) ||
    typeof candidate.sfxMuted !== "boolean" ||
    typeof candidate.sfxVolume !== "number" ||
    !isUnit(candidate.sfxVolume) ||
    typeof candidate.musicMuted !== "boolean" ||
    typeof candidate.musicVolume !== "number" ||
    !isUnit(candidate.musicVolume) ||
    candidate.musicAvailable !== false
  ) {
    return DEFAULT_PREFERENCES_V2;
  }
  return {
    version: 2,
    locale: candidate.locale,
    renderProfile: candidate.renderProfile,
    masterMuted: candidate.masterMuted,
    masterVolume: candidate.masterVolume,
    sfxMuted: candidate.sfxMuted,
    sfxVolume: candidate.sfxVolume,
    musicMuted: candidate.musicMuted,
    musicVolume: candidate.musicVolume,
    musicAvailable: false,
    keybindings: normalizeCoreKeyBindings(candidate.keybindings)
  };
}

function isValidPreferencesV2(value: unknown): value is PreferencesV2 {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<PreferencesV2> & {
    readonly musicAvailable?: unknown;
  };
  return (
    candidate.version === 2 &&
    (candidate.locale === "zh-CN" || candidate.locale === "en") &&
    (candidate.renderProfile === "window" ||
      candidate.renderProfile === "1920x1080") &&
    typeof candidate.masterMuted === "boolean" &&
    isUnit(candidate.masterVolume) &&
    typeof candidate.sfxMuted === "boolean" &&
    isUnit(candidate.sfxVolume) &&
    typeof candidate.musicMuted === "boolean" &&
    isUnit(candidate.musicVolume) &&
    candidate.musicAvailable === false
  );
}

function migratePreferences(preferences: PreferencesV1): PreferencesV2 {
  return {
    ...DEFAULT_PREFERENCES_V2,
    locale: preferences.locale,
    masterMuted: preferences.audioMuted,
    masterVolume: preferences.audioVolume,
    sfxMuted: preferences.audioMuted,
    sfxVolume: 1
  };
}

function projectLegacyPreferences(
  preferences: PreferencesV2
): PreferencesV1 {
  return {
    version: 1,
    locale: preferences.locale,
    audioMuted: preferences.masterMuted,
    audioVolume: preferences.masterVolume
  };
}

function isUnit(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1
  );
}

function clamp(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}
