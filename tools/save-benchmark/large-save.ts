import { performance } from "node:perf_hooks";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  decodeSave
} from "@fluxloom/sim";
import { BrowserSaveAdapter } from "../../apps/web/src/application/session/browser-save-adapter";
import { measureBrowserStorage } from "./browser-storage-capacity";

const SEED = 0x50_00_00;
const SCENARIOS = [10_000, 20_000] as const;

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();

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

const results = [];
let integrityPassed = true;

for (const buildingTarget of SCENARIOS) {
  const simulation = buildWorld(buildingTarget);
  const encodeStarted = performance.now();
  const serialized = simulation.serializeSave();
  const encodeMs = performance.now() - encodeStarted;

  const decodeStarted = performance.now();
  const restored = Simulation.fromSave(
    decodeSave(serialized, SIMULATION_CONTENT),
    SIMULATION_CONTENT
  );
  const decodeMs = performance.now() - decodeStarted;
  const canonicalRoundTrip =
    restored.serializeSave() === serialized;
  const restoredBuildings =
    restored.snapshot().buildings.length;

  const storage = new MemoryStorage();
  const adapter = BrowserSaveAdapter.fromStorage(storage);
  const firstAdapterMs = measure(() => adapter.write(serialized));
  const secondAdapterMs = measure(() => adapter.write(serialized));
  const browser = await measureBrowserStorage(serialized);
  const byteLength = new TextEncoder().encode(serialized).byteLength;

  const scenarioIntegrity =
    canonicalRoundTrip &&
    restoredBuildings === buildingTarget &&
    browser.localStorage.canonicalPreservedAfterFailure &&
    browser.indexedDb.canonicalMatches &&
    browser.indexedDb.backupMatches;
  integrityPassed &&= scenarioIntegrity;
  results.push({
    scenario: `save-${buildingTarget / 1_000}k`,
    seed: `0x${SEED.toString(16)}`,
    buildings: buildingTarget,
    bytes: byteLength,
    encodeMs: round(encodeMs),
    decodeAndConstructMs: round(decodeMs),
    memoryAdapterFirstWriteMs: round(firstAdapterMs),
    memoryAdapterSecondWriteMs: round(secondAdapterMs),
    stagedPeakUtf8Bytes: byteLength * 3,
    canonicalRoundTrip,
    restoredBuildings,
    browser: {
      localStorage: {
        firstWrite: {
          ...browser.localStorage.firstWrite,
          durationMs: round(
            browser.localStorage.firstWrite.durationMs
          )
        },
        secondWrite: {
          ...browser.localStorage.secondWrite,
          durationMs: round(
            browser.localStorage.secondWrite.durationMs
          )
        },
        canonicalPreservedAfterFailure:
          browser.localStorage.canonicalPreservedAfterFailure
      },
      indexedDb: {
        firstWrite: {
          ...browser.indexedDb.firstWrite,
          durationMs: round(
            browser.indexedDb.firstWrite.durationMs
          )
        },
        secondWrite: {
          ...browser.indexedDb.secondWrite,
          durationMs: round(
            browser.indexedDb.secondWrite.durationMs
          )
        },
        canonicalMatches: browser.indexedDb.canonicalMatches,
        backupMatches: browser.indexedDb.backupMatches
      },
    },
    exceedsStorageDecisionLine:
      !browser.localStorage.firstWrite.ok ||
      !browser.localStorage.secondWrite.ok,
    exceedsWriteLatencyDecisionLine:
      browser.indexedDb.firstWrite.durationMs > 100 ||
      browser.indexedDb.secondWrite.durationMs > 100,
    indexedDbMeetsTarget:
      browser.indexedDb.firstWrite.ok &&
      browser.indexedDb.secondWrite.ok &&
      browser.indexedDb.canonicalMatches &&
      browser.indexedDb.backupMatches,
    exceedsLoadFeedbackDecisionLine: decodeMs > 1_000,
    integrityPassed: scenarioIntegrity
  });
}

const localStorageTriggersMigrationDecision = results.some(
  (result) =>
    result.scenario === "save-10k" &&
    result.exceedsStorageDecisionLine
);
const indexedDbMeetsTarget = results.every(
  (result) => result.indexedDbMeetsTarget
);

console.log(
  JSON.stringify(
    {
      measuredAt: new Date().toISOString(),
      note:
        "Single development-machine samples; compare fixed scenarios, not devices.",
      results,
      localStorageTriggersMigrationDecision,
      indexedDbMeetsTarget,
      integrityPassed
    },
    null,
    2
  )
);

if (!integrityPassed) process.exitCode = 1;

function buildWorld(buildingTarget: number): Simulation {
  const simulation = new Simulation(SEED, SIMULATION_CONTENT);
  const width = 250;
  let placed = 0;
  for (let index = 0; placed < buildingTarget; index += 1) {
    const position = {
      x: (index % width) - Math.floor(width / 2),
      y: Math.floor(index / width) + 1
    };
    const result = simulation.placeBuilding(
      "building.belt",
      position,
      1
    );
    if (result.ok) placed += 1;
  }
  simulation.tickSteps(2);
  return simulation;
}

function measure(operation: () => void): number {
  const startedAt = performance.now();
  operation();
  return performance.now() - startedAt;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
