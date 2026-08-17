import { describe, expect, it } from "vitest";
import {
  createUiShellCapturePolicy
} from "../ui-shell-runtime-capture-config";

describe("UI shell evidence capture policy", () => {
  it("keeps atlas-v1 as the backward-compatible default", () => {
    const policy = createUiShellCapturePolicy(undefined);
    expect(policy.variant).toBe("atlas-v1");
    expect(policy.candidateQuery).toContain("ui-shell=atlas-v1");
    expect(policy.loomBeamHeight).toBe(64);
    expect(policy.requiredAssetIds).toContain("ui.frame.loom-beam");
  });

  it("describes the atlas-v2 hybrid surface contract", () => {
    const policy = createUiShellCapturePolicy("atlas-v2");
    expect(policy.candidateQuery).toContain("ui-shell=atlas-v2");
    expect(policy.loomBeamHeight).toBe(94);
    expect(policy.requiredAssetIds).toEqual([
      "ui.frame.panel-docked",
      "ui.frame.modal"
    ]);
    expect(policy.sceneAssetIds.pause).toBe("ui.frame.modal");
  });

  it("fails closed on an unknown evidence variant", () => {
    expect(() => createUiShellCapturePolicy("atlas-v3")).toThrow(
      "Unsupported UI shell evidence variant"
    );
  });
});
