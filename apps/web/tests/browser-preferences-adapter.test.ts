import { describe, expect, it, vi } from "vitest";
import {
  BrowserPreferencesAdapter,
  DEFAULT_PREFERENCES,
  DEFAULT_PREFERENCES_V2
} from "../src/application/preferences/browser-preferences-adapter";
import { PlayerPreferencesController } from "../src/application/preferences/player-preferences-controller";

describe("BrowserPreferencesAdapter", () => {
  it("uses safe defaults for missing or malformed preferences", () => {
    const missing = BrowserPreferencesAdapter.fromStorage(
      new MemoryStorage()
    );
    const malformed = BrowserPreferencesAdapter.fromStorage(
      new MemoryStorage({
        "fluxloom.preferences":
          '{"version":1,"locale":"fr","audioMuted":false,"audioVolume":2}'
      })
    );

    expect(missing.read()).toEqual(DEFAULT_PREFERENCES);
    expect(malformed.read()).toEqual(DEFAULT_PREFERENCES);
  });

  it("migrates the previous audio preference without mutating it", () => {
    const storage = new MemoryStorage({
      "fluxloom.audio.v1": '{"volume":0.7,"muted":true}'
    });
    const adapter = BrowserPreferencesAdapter.fromStorage(storage);

    expect(adapter.read()).toEqual({
      version: 1,
      locale: "zh-CN",
      audioMuted: true,
      audioVolume: 0.7
    });
    expect(storage.getItem("fluxloom.audio.v1")).toBe(
      '{"volume":0.7,"muted":true}'
    );
  });

  it("round-trips locale and audio independently of world saves", () => {
    const storage = new MemoryStorage({
      "epoch-foundry.save.g2": "world-evidence"
    });
    const adapter = BrowserPreferencesAdapter.fromStorage(storage);

    expect(
      adapter.write({
        version: 1,
        locale: "en",
        audioMuted: true,
        audioVolume: 0.25
      })
    ).toBe(true);
    expect(adapter.read()).toEqual({
      version: 1,
      locale: "en",
      audioMuted: true,
      audioVolume: 0.25
    });
    expect(storage.getItem("epoch-foundry.save.g2")).toBe("world-evidence");
  });

  it("migrates the stable key into V2 with independent audio buses", () => {
    const storage = new MemoryStorage({
      "fluxloom.preferences":
        '{"version":1,"locale":"en","audioMuted":true,"audioVolume":0.25}'
    });
    const adapter = BrowserPreferencesAdapter.fromStorage(storage);

    expect(adapter.readV2()).toMatchObject({
      version: 2,
      locale: "en",
      masterMuted: true,
      masterVolume: 0.25,
      sfxMuted: true,
      sfxVolume: 1,
      musicAvailable: false,
      renderProfile: "window"
    });
    expect(
      adapter.writeV2({
        ...DEFAULT_PREFERENCES_V2,
        renderProfile: "1920x1080",
        sfxVolume: 0.35
      })
    ).toBe(true);
    expect(adapter.readV2()).toMatchObject({
      renderProfile: "1920x1080",
      sfxVolume: 0.35,
      musicAvailable: false
    });
  });

  it.each([
    ["{", "malformed"],
    ['{"version":99,"future":true}', "future"]
  ] as const)(
    "preserves %s preference bytes during controller create",
    (raw, status) => {
      const storage = new MemoryStorage({
        "fluxloom.preferences": raw
      });
      const adapter = BrowserPreferencesAdapter.fromStorage(storage);
      const create = vi
        .spyOn(BrowserPreferencesAdapter, "create")
        .mockReturnValue(adapter);
      const writeV2 = vi.spyOn(adapter, "writeV2");

      try {
        const controller = PlayerPreferencesController.create(
          () => ({
            muted: false,
            volume: 0.45,
            setVolume: vi.fn(),
            toggleMuted: vi.fn(() => false),
            unlock: vi.fn(),
            playInvalidPlacement: vi.fn(),
            handleEvents: vi.fn(),
            destroy: vi.fn()
          })
        );

        expect(controller.preferenceStatus).toBe(status);
        expect(storage.getItem("fluxloom.preferences")).toBe(raw);
        expect(writeV2).not.toHaveBeenCalled();
      } finally {
        writeV2.mockRestore();
        create.mockRestore();
      }
    }
  );
});

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();

  constructor(initial: Readonly<Record<string, string>> = {}) {
    for (const [key, value] of Object.entries(initial)) {
      this.values.set(key, value);
    }
  }

  get length(): number {
    return this.values.size;
  }

  clear(): void {
    this.values.clear();
  }

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.values.keys()].sort()[index] ?? null;
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}
