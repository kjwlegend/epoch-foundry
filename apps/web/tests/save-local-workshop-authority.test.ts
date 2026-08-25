import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { translate } from "../src/localization/messages";

describe("local workshop save hierarchy", () => {
  it("keeps canonical continuation primary and exposes backup restore as a secondary action", async () => {
    const source = await read("../src/ui/settings/SaveLoadPanel.tsx");

    expect(source).toContain('data-save-action-id="save.continue-selected-canonical"');
    expect(source).toContain('class="save-load-v3__primary-label"');
    expect(source).toContain('class="save-load-v3__facts"');
    expect(source).toContain("save-summary.duration");
    expect(source).toContain("save-summary.era");
    expect(source).toContain("save-summary.buildings");
    expect(source).toContain("save-summary.resources");
    expect(source).toContain("ui.save-load.created");
    expect(source).toContain("ui.save-load.updated");
    expect(source).toContain('data-save-action-id="save.restore-previous-backup"');
    expect(source).not.toContain("onRestoreBackup");
    expect(source).toContain("selectedSlot.hasBackup");
    expect(source).toContain("ui.settings.restore-confirm");
  });

  it("labels cumulative delivery truthfully", () => {
    expect(translate("ui.settings.save-summary.resources", "zh-CN"))
      .toBe("累计交付资源");
    expect(translate("ui.settings.save-summary.resources", "en"))
      .toBe("Cumulative delivered resources");
  });

  it("places compact workshop creation actions before the save list", async () => {
    const source = await read("../src/ui/settings/SaveLoadPanel.tsx");
    const actionsIndex = source.indexOf('class="save-load-v3__list-actions"');
    const listIndex = source.indexOf('class="save-load-v3__slot-list"');

    expect(actionsIndex).toBeGreaterThan(-1);
    expect(listIndex).toBeGreaterThan(actionsIndex);
    expect(source).toContain('class="save-load-v3__list-action"');
    expect(source).toContain(
      'class={`save-load-v3__import save-load-v3__list-action${importing ? " is-pending" : ""}`}',
    );
  });

  it("awaits imported workshop publication and selects the newly active slot", async () => {
    const panel = await read("../src/ui/settings/SaveLoadPanel.tsx");
    const runtimeActions = await read(
      "../src/application/session/runtime-save-actions.ts",
    );

    expect(panel).toContain("await onImportSlot(await file.text())");
    expect(panel).toContain("previousActiveSlotId.current !== saveManagement.activeSlotId");
    expect(panel).toContain('setImportResult(imported ? "success" : "failure")');
    expect(runtimeActions).toContain(
      "async import(serialized: string): Promise<SaveOperationOutcome>",
    );
    expect(runtimeActions).toContain("return outcome;");
  });

  it("does not block a validated slot while optional summary facts refresh", async () => {
    const panel = await read("../src/ui/settings/SaveLoadPanel.tsx");

    expect(panel).toContain("const canEnter = saveSlotCanEnter({");
    expect(panel).not.toContain("selectedFacts &&\n      selectedLoadable");
    expect(panel).toContain("selectedLoadability !== \"unavailable\"");
    expect(panel).toContain(
      "data-save-slot-loadability={selectedLoadability}"
    );
  });
});

function read(relativePath: string): Promise<string> {
  return readFile(new URL(relativePath, import.meta.url), "utf8");
}
