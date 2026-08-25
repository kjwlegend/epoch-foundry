import { useEffect, useRef, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import type { SaveManagementState } from "../../application/session/game-session";
import { useTranslation } from "../../localization/localization-context";
import type { Locale } from "../../localization/messages";
import { SaveLoadPanel } from "./SaveLoadPanel";
import { SettingsWorkbench } from "./SettingsWorkbench";
import {
  InterfaceIcon,
  type InterfaceIconName
} from "../icons/InterfaceIcon";
import {
  CORE_KEY_ACTIONS,
  keyCodeLabel,
  type CoreKeyAction,
  type CoreKeyBindings
} from "../../application/input/core-keybindings";
import type { RenderProfile } from "../../application/preferences/browser-preferences-adapter";

type SettingsCategory =
  | "display"
  | "audio"
  | "controls"
  | "saves";

const SETTINGS_CATEGORIES: readonly SettingsCategory[] = [
  "display",
  "audio",
  "controls",
  "saves"
];

const SETTINGS_CATEGORY_ICONS: Readonly<
  Record<SettingsCategory, InterfaceIconName>
> = {
  display: "display",
  audio: "audio",
  controls: "controls",
  saves: "saves"
};

interface SettingsPanelProps {
  readonly open: boolean;
  readonly locale: Locale;
  readonly saveManagement: SaveManagementState;
  readonly onClose: () => void;
  readonly onLocaleChange: (locale: Locale) => void;
  readonly onCreateSlot: (name: string) => void;
  readonly onSwitchSlot: (slotId: string) => Promise<boolean>;
  readonly onRenameSlot: (slotId: string, name: string) => void;
  readonly onRestoreSlot: (slotId: string) => void;
  readonly onDeleteSlot: (slotId: string) => void;
  readonly onExportSlot: (slotId: string) => void;
  readonly onExportProtected: () => void;
  readonly onImportSlot: (serialized: string) => Promise<boolean>;
  readonly audioMuted?: boolean;
  readonly audioVolume?: number;
  readonly sfxMuted?: boolean;
  readonly sfxVolume?: number;
  readonly musicMuted?: boolean;
  readonly musicVolume?: number;
  readonly musicAvailable?: boolean;
  readonly renderProfile?: RenderProfile;
  readonly coreKeybindings?: CoreKeyBindings;
  readonly onToggleAudioMuted?: () => void;
  readonly onAudioVolumeChange?: (volume: number) => void;
  readonly onToggleSfxMuted?: () => void;
  readonly onSfxVolumeChange?: (volume: number) => void;
  readonly onToggleMusicMuted?: () => void;
  readonly onMusicVolumeChange?: (volume: number) => void;
  readonly onRenderProfileChange:
    | ((profile: RenderProfile) => void)
    | undefined;
  readonly onCoreKeybindingChange?: (
    action: CoreKeyAction,
    code: string
  ) => boolean;
  readonly onResetCoreKeybindings?: () => void;
}

interface SystemPreferences {
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly prefersDark: boolean;
}

export function SettingsPanel({
  open,
  locale,
  saveManagement,
  onClose,
  onLocaleChange,
  onCreateSlot,
  onSwitchSlot,
  onRenameSlot,
  onRestoreSlot,
  onDeleteSlot,
  onExportSlot,
  onExportProtected,
  onImportSlot,
  audioMuted,
  audioVolume,
  sfxMuted,
  sfxVolume,
  musicMuted,
  musicVolume,
  musicAvailable = false,
  renderProfile = "window",
  coreKeybindings,
  onToggleAudioMuted,
  onAudioVolumeChange,
  onToggleSfxMuted,
  onSfxVolumeChange,
  onToggleMusicMuted,
  onMusicVolumeChange,
  onRenderProfileChange,
  onCoreKeybindingChange,
  onResetCoreKeybindings
}: SettingsPanelProps) {
  const t = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const categoryButtons = useRef<
    Array<HTMLButtonElement | null>
  >([]);
  const [activeCategory, setActiveCategory] =
    useState<SettingsCategory>("display");
  const [systemPreferences, setSystemPreferences] =
    useState<SystemPreferences>(readSystemPreferences);
  const audioControlsAvailable =
    audioMuted !== undefined &&
    audioVolume !== undefined &&
    onToggleAudioMuted !== undefined &&
    onAudioVolumeChange !== undefined;

  useEffect(() => {
    const update = () => setSystemPreferences(readSystemPreferences());
    const queries = [
      window.matchMedia("(prefers-color-scheme: dark)")
    ];
    window.addEventListener("resize", update);
    queries.forEach((query) => query.addEventListener("change", update));
    return () => {
      window.removeEventListener("resize", update);
      queries.forEach((query) =>
        query.removeEventListener("change", update)
      );
    };
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    setActiveCategory("display");
    if (!element.open) element.showModal();
    closeButton.current?.focus();
    return () => {
      if (element.open) element.close();
    };
  }, [open]);

  function selectCategory(category: SettingsCategory): void {
    setActiveCategory(category);
  }

  function moveCategoryFocus(
    event: KeyboardEvent,
    category: SettingsCategory
  ): void {
    const index = SETTINGS_CATEGORIES.indexOf(category);
    let targetIndex: number | null = null;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      targetIndex = (index + 1) % SETTINGS_CATEGORIES.length;
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      targetIndex =
        (index - 1 + SETTINGS_CATEGORIES.length) %
        SETTINGS_CATEGORIES.length;
    } else if (event.key === "Home") {
      targetIndex = 0;
    } else if (event.key === "End") {
      targetIndex = SETTINGS_CATEGORIES.length - 1;
    }
    if (targetIndex === null) return;
    event.preventDefault();
    const target = SETTINGS_CATEGORIES[targetIndex];
    if (!target) return;
    selectCategory(target);
    categoryButtons.current[targetIndex]?.focus();
  }

  if (!open) return null;

  return (
    <dialog
      ref={dialog}
      class="settings-dialog settings-dialog--v5"
      data-settings-category={activeCategory}
      aria-labelledby="settings-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header class="settings-header">
        <div>
          <p class="settings-kicker">{t("ui.settings.kicker")}</p>
          <h2 id="settings-title">{t("ui.settings.title")}</h2>
        </div>
        <button
          ref={closeButton}
          type="button"
          class="settings-close"
          aria-label={t("ui.settings.close")}
          onClick={onClose}
        >
          ×
        </button>
      </header>

      <div class="settings-console">
        <nav
          class="settings-category-nav"
          role="tablist"
          aria-label={t("ui.settings.categories")}
          aria-orientation="vertical"
        >
          {SETTINGS_CATEGORIES.map((category, index) => (
            <button
              ref={(element) => {
                categoryButtons.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`settings-tab-${category}`}
              class={
                category === activeCategory ? "is-active" : ""
              }
              aria-selected={category === activeCategory}
              aria-controls={`settings-panel-${category}`}
              tabIndex={category === activeCategory ? 0 : -1}
              onClick={() => selectCategory(category)}
              onKeyDown={(event) =>
                moveCategoryFocus(event, category)
              }
            >
              <span class="settings-category-mark" aria-hidden="true">
                <InterfaceIcon name={SETTINGS_CATEGORY_ICONS[category]} />
              </span>
              <span>{t(`ui.settings.category.${category}`)}</span>
            </button>
          ))}
        </nav>

        <SettingsWorkbench
          id={`settings-panel-${activeCategory}`}
          labelledBy={`settings-tab-${activeCategory}`}
          contentKey={`${activeCategory}:${saveManagement.slots.length}:${
            saveManagement.protectedRecovery?.slotId ?? "none"
          }`}
          moreLabel={t("ui.settings.more-below")}
        >
          {activeCategory === "display" && (
            <DisplaySettings
              locale={locale}
              preferences={systemPreferences}
              renderProfile={renderProfile}
              onLocaleChange={onLocaleChange}
              onRenderProfileChange={onRenderProfileChange}
            />
          )}
          {activeCategory === "audio" && (
            <AudioSettings
              available={audioControlsAvailable}
              muted={audioMuted ?? false}
              volume={audioVolume ?? 0}
              sfxMuted={sfxMuted ?? false}
              sfxVolume={sfxVolume ?? 1}
              musicMuted={musicMuted ?? false}
              musicVolume={musicVolume ?? 0.45}
              musicAvailable={musicAvailable}
              onToggleMuted={onToggleAudioMuted}
              onVolumeChange={onAudioVolumeChange}
              onToggleSfxMuted={onToggleSfxMuted}
              onSfxVolumeChange={onSfxVolumeChange}
              onToggleMusicMuted={onToggleMusicMuted}
              onMusicVolumeChange={onMusicVolumeChange}
            />
          )}
          {activeCategory === "controls" && (
            <ControlsSettings
              keybindings={coreKeybindings}
              onChange={onCoreKeybindingChange}
              onReset={onResetCoreKeybindings}
            />
          )}
          {activeCategory === "saves" && (
            <SaveLoadPanel
              saveManagement={saveManagement}
              onClose={onClose}
              onCreateSlot={onCreateSlot}
              onSwitchSlot={onSwitchSlot}
              onRenameSlot={onRenameSlot}
              onRestoreSlot={onRestoreSlot}
              onDeleteSlot={onDeleteSlot}
              onExportSlot={onExportSlot}
              onExportProtected={onExportProtected}
              onImportSlot={onImportSlot}
            />
          )}
        </SettingsWorkbench>
      </div>
    </dialog>
  );
}

function DisplaySettings({
  locale,
  preferences,
  renderProfile,
  onLocaleChange,
  onRenderProfileChange
}: {
  readonly locale: Locale;
  readonly preferences: SystemPreferences;
  readonly renderProfile: RenderProfile;
  readonly onLocaleChange: (locale: Locale) => void;
  readonly onRenderProfileChange:
    | ((profile: RenderProfile) => void)
    | undefined;
}) {
  const t = useTranslation();
  return (
    <SettingsSection
      title={t("ui.settings.display.title")}
      copy={t("ui.settings.display.copy")}
    >
      <dl class="settings-fact-grid">
        <SettingsFact
          label={t("ui.settings.display.profile")}
          value={t(
            renderProfile === "1920x1080"
              ? "ui.settings.display.profile.recommended"
              : "ui.settings.display.profile.window"
          )}
        />
        <SettingsFact
          label={t("ui.settings.display.viewport")}
          value={t("ui.settings.display.viewport-value", {
            width: preferences.viewportWidth,
            height: preferences.viewportHeight
          })}
        />
        <SettingsFact
          label={t("ui.settings.display.scheme")}
          value={t(
            preferences.prefersDark
              ? "ui.settings.display.scheme-dark"
              : "ui.settings.display.scheme-light"
          )}
        />
      </dl>
      <div class="settings-choice-row" role="group" aria-label={t("ui.settings.display.profile")}>
        {(["window", "1920x1080"] as const).map((profile) => (
          <button
            type="button"
            class={profile === renderProfile ? "is-active" : ""}
            aria-pressed={profile === renderProfile}
            onClick={() => onRenderProfileChange?.(profile)}
          >
            {t(
              profile === "1920x1080"
                ? "ui.settings.display.profile.recommended"
                : "ui.settings.display.profile.window"
            )}
          </button>
        ))}
      </div>
      <p class="settings-system-note">
        {t("ui.settings.display.profile-note")}
      </p>
      <div class="settings-divider" />
      <h3>{t("ui.settings.language")}</h3>
      <div class="locale-options">
        {(["zh-CN", "en"] as const).map((candidate) => (
          <button
            type="button"
            class={candidate === locale ? "is-active" : ""}
            aria-pressed={candidate === locale}
            onClick={() => onLocaleChange(candidate)}
          >
            {t(`ui.settings.language.${candidate}`)}
          </button>
        ))}
      </div>
    </SettingsSection>
  );
}

function AudioSettings({
  available,
  muted,
  volume,
  sfxMuted,
  sfxVolume,
  musicMuted,
  musicVolume,
  musicAvailable,
  onToggleMuted,
  onVolumeChange,
  onToggleSfxMuted,
  onSfxVolumeChange,
  onToggleMusicMuted,
  onMusicVolumeChange
}: {
  readonly available: boolean;
  readonly muted: boolean;
  readonly volume: number;
  readonly sfxMuted: boolean;
  readonly sfxVolume: number;
  readonly musicMuted: boolean;
  readonly musicVolume: number;
  readonly musicAvailable: boolean;
  readonly onToggleMuted: (() => void) | undefined;
  readonly onVolumeChange: ((volume: number) => void) | undefined;
  readonly onToggleSfxMuted: (() => void) | undefined;
  readonly onSfxVolumeChange: ((volume: number) => void) | undefined;
  readonly onToggleMusicMuted: (() => void) | undefined;
  readonly onMusicVolumeChange: ((volume: number) => void) | undefined;
}) {
  const t = useTranslation();
  return (
    <SettingsSection
      title={t("ui.settings.audio.title")}
      copy={t("ui.settings.audio.copy")}
    >
      {!available && (
        <p class="settings-unavailable" role="status">
          {t("ui.settings.audio.unavailable")}
        </p>
      )}
      <div class="settings-control-row">
        <div>
          <h3>{t("ui.settings.audio.master")}</h3>
          <p>
            {muted
              ? t("ui.controls.audio-off")
              : t("ui.controls.audio-on")}
          </p>
        </div>
        <button
          type="button"
          class="settings-action-button"
          disabled={!available}
          aria-pressed={muted}
          onClick={() => onToggleMuted?.()}
        >
          {muted ? t("ui.controls.unmute") : t("ui.controls.mute")}
        </button>
      </div>
      <label class="settings-range-control">
        <span>{t("ui.controls.master-volume")}</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={volume}
          disabled={!available}
          onInput={(event) =>
            onVolumeChange?.(Number(event.currentTarget.value))
          }
        />
        <output>{Math.round(volume * 100)}%</output>
      </label>
      <div class="settings-control-row">
        <div>
          <h3>{t("ui.settings.audio.sfx")}</h3>
          <p>
            {sfxMuted
              ? t("ui.settings.audio.disabled")
              : t("ui.settings.audio.enabled")}
          </p>
        </div>
        <button
          type="button"
          class="settings-action-button"
          disabled={!available}
          aria-pressed={sfxMuted}
          onClick={() => onToggleSfxMuted?.()}
        >
          {sfxMuted
            ? t("ui.controls.unmute")
            : t("ui.controls.mute")}
        </button>
      </div>
      <label class="settings-range-control">
        <span>{t("ui.settings.audio.sfx-volume")}</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={sfxVolume}
          disabled={!available}
          onInput={(event) =>
            onSfxVolumeChange?.(Number(event.currentTarget.value))
          }
        />
        <output>{Math.round(sfxVolume * 100)}%</output>
      </label>
      <div class="settings-control-row is-unavailable">
        <div>
          <h3>{t("ui.settings.audio.music")}</h3>
          <p>{t("ui.settings.audio.music-unavailable")}</p>
        </div>
        <button
          type="button"
          class="settings-action-button"
          disabled={!musicAvailable}
          aria-pressed={musicMuted}
          onClick={() => onToggleMusicMuted?.()}
        >
          {musicMuted
            ? t("ui.controls.unmute")
            : t("ui.controls.mute")}
        </button>
      </div>
      <label class="settings-range-control">
        <span>{t("ui.settings.audio.music-volume")}</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={musicVolume}
          disabled={!musicAvailable}
          onInput={(event) =>
            onMusicVolumeChange?.(Number(event.currentTarget.value))
          }
        />
        <output>{Math.round(musicVolume * 100)}%</output>
      </label>
    </SettingsSection>
  );
}

function ControlsSettings({
  keybindings,
  onChange,
  onReset
}: {
  readonly keybindings: CoreKeyBindings | undefined;
  readonly onChange:
    | ((action: CoreKeyAction, code: string) => boolean)
    | undefined;
  readonly onReset: (() => void) | undefined;
}) {
  const t = useTranslation();
  const [feedback, setFeedback] = useState<string | null>(null);
  const labels: Readonly<Record<CoreKeyAction, string>> = {
    "catalog.toggle": "ui.settings.shortcut.action.catalog",
    "build.1": "ui.settings.shortcut.action.build-1",
    "build.2": "ui.settings.shortcut.action.build-2",
    "build.3": "ui.settings.shortcut.action.build-3",
    "tool.inspect": "ui.settings.shortcut.action.inspect",
    "tool.demolish": "ui.settings.shortcut.action.demolish",
    "tool.pan": "ui.settings.shortcut.action.pan",
    "panel.technology": "ui.settings.shortcut.action.technology",
    "panel.assets": "ui.settings.shortcut.action.assets",
    "panel.chronicle": "ui.settings.shortcut.action.chronicle",
    "selection.rotate": "ui.settings.shortcut.action.rotate",
    "simulation.pause": "ui.settings.shortcut.action.pause",
    "simulation.speed": "ui.settings.shortcut.action.speed",
    "camera.reset": "ui.settings.shortcut.action.camera",
    "cursor.left": "ui.settings.shortcut.action.cursor-left",
    "cursor.right": "ui.settings.shortcut.action.cursor-right",
    "cursor.up": "ui.settings.shortcut.action.cursor-up",
    "cursor.down": "ui.settings.shortcut.action.cursor-down",
    "tool.confirm": "ui.settings.shortcut.action.confirm"
  };
  return (
    <SettingsSection
      title={t("ui.settings.controls.title")}
      copy={t("ui.settings.controls.copy")}
    >
      <p class="settings-system-note">{t("ui.settings.controls.rebind-hint")}</p>
      <dl class="settings-shortcut-list">
        {CORE_KEY_ACTIONS.map((action) => (
          <div key={action}>
            <dt>
              <input
                class="settings-keybinding-input"
                value={keyCodeLabel(keybindings?.[action] ?? "")}
                aria-label={t(labels[action])}
                onKeyDown={(event) => {
                  event.preventDefault();
                  const accepted = onChange?.(action, event.code) ?? false;
                  setFeedback(
                    accepted
                      ? t("ui.settings.controls.saved")
                      : t("ui.settings.controls.conflict")
                  );
                }}
                readOnly
              />
            </dt>
            <dd>{t(labels[action])}</dd>
          </div>
        ))}
      </dl>
      {feedback && (
        <p class="settings-system-note" role="status">
          {feedback}
        </p>
      )}
      <button
        type="button"
        class="settings-action-button"
        onClick={() => {
          onReset?.();
          setFeedback(t("ui.settings.controls.saved"));
        }}
      >
        {t("ui.settings.controls.reset")}
      </button>
    </SettingsSection>
  );
}

function SettingsSection({
  title,
  copy,
  busy = false,
  children
}: {
  readonly title: string;
  readonly copy: string;
  readonly busy?: boolean;
  readonly children: ComponentChildren;
}) {
  return (
    <div class="settings-section" aria-busy={busy}>
      <div class="settings-section-title">
        <h3>{title}</h3>
        <p>{copy}</p>
      </div>
      {children}
    </div>
  );
}

function SettingsFact({
  label,
  value
}: {
  readonly label: string;
  readonly value: string;
}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function readSystemPreferences(): SystemPreferences {
  return {
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    prefersDark: window.matchMedia("(prefers-color-scheme: dark)").matches
  };
}
