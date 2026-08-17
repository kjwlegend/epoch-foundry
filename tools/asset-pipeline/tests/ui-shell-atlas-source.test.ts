import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  readValidatedUiShellSourceSet,
  validateUiShellExportSpecValue
} from "../ui-shell-atlas-source";

const SPEC_PATH = path.resolve(
  "assets/source/ui/fullscreen-shell-v1/export-spec.json"
);

describe("UI shell atlas source validation", () => {
  it("accepts only the 15 independently approved source assets", async () => {
    const sourceSet = await readValidatedUiShellSourceSet();
    expect(sourceSet.assets).toHaveLength(15);
    expect(sourceSet.assets.map(({ definition }) => definition.assetId)).toEqual(
      [...sourceSet.assets.map(({ definition }) => definition.assetId)].sort((a, b) =>
        a < b ? -1 : a > b ? 1 : 0
      )
    );
    expect(sourceSet.spec.runtimeApproved).toBe(false);
  });

  it("fails closed when source approval or fixed definitions are changed", async () => {
    const accepted = JSON.parse(await readFile(SPEC_PATH, "utf8")) as Record<string, unknown>;
    expect(() =>
      validateUiShellExportSpecValue({ ...accepted, runtimeApproved: true })
    ).toThrow(/runtimeApproved/);

    const changed = structuredClone(accepted);
    const frames = changed.frames as Array<Record<string, unknown>>;
    const first = frames[0];
    if (!first) throw new Error("Missing source frame fixture");
    first.centerMode = "stretch";
    expect(() => validateUiShellExportSpecValue(changed)).toThrow(
      /accepted source contract/
    );
  });
});
