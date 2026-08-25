import { describe, expect, it } from "vitest";
import {
  saveSlotCanEnter,
  saveSlotLoadability
} from "../src/ui/settings/SaveLoadPanel";

describe("save slot switch gate", () => {
  it("allows a validated slot while its optional facts are still refreshing", () => {
    expect(saveSlotCanEnter({
      hasSelection: true,
      loadable: true,
      protected: false,
      storageAvailable: true,
      operationPending: false
    })).toBe(true);
  });

  it("keeps a persisted canonical actionable while validation is pending", () => {
    expect(saveSlotLoadability({
      active: false,
      protected: false,
      hasData: true,
      validatedLoadable: undefined
    })).toBe("pending-validation");
  });

  it("fails closed after validation rejects a canonical", () => {
    expect(saveSlotLoadability({
      active: false,
      protected: false,
      hasData: true,
      validatedLoadable: false
    })).toBe("unavailable");
  });

  it.each([
    ["no selection", { hasSelection: false }],
    ["unloadable canonical", { loadable: false }],
    ["protected save", { protected: true }],
    ["storage unavailable", { storageAvailable: false }],
    ["operation pending", { operationPending: true }]
  ] as const)("fails closed for %s", (_label, override) => {
    expect(saveSlotCanEnter({
      hasSelection: true,
      loadable: true,
      protected: false,
      storageAvailable: true,
      operationPending: false,
      ...override
    })).toBe(false);
  });
});
