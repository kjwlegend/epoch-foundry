import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { translate } from "../src/localization/messages";

describe("local workshop save hierarchy", () => {
  it("keeps canonical continuation primary and removes backup concepts from load UI", async () => {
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
    expect(source).not.toContain("restore-previous-backup");
    expect(source).not.toContain("onRestoreBackup");
    expect(source).not.toContain("hasBackup");
  });

  it("labels cumulative delivery truthfully", () => {
    expect(translate("ui.settings.save-summary.resources", "zh-CN"))
      .toBe("累计交付资源");
    expect(translate("ui.settings.save-summary.resources", "en"))
      .toBe("Cumulative delivered resources");
  });
});

function read(relativePath: string): Promise<string> {
  return readFile(new URL(relativePath, import.meta.url), "utf8");
}
