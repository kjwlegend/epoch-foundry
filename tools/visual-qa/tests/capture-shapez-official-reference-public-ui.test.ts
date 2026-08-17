import { describe, expect, it } from "vitest";
import { isOfficialPublicUiReady } from
  "../capture-shapez-official-reference-public-ui";
import type { PublicUiSnapshot } from
  "../capture-shapez-official-reference-types";

describe("official black-box public UI readiness", () => {
  it("accepts only the stable public game surface", () => {
    expect(isOfficialPublicUiReady(readySnapshot())).toBe(true);
  });

  it("rejects a full-screen loading overlay even when the canvas exists", () => {
    const snapshot = readySnapshot();
    expect(isOfficialPublicUiReady({
      ...snapshot,
      visibleLoadingOverlays: [{
        classTokens: ["gameLoadingOverlay"],
        textPreview: "download",
        visible: true,
        pointerEvents: "all",
        opacity: "1",
        zIndex: "9999"
      }],
      toolHitTarget: {
        ...snapshot.toolHitTarget!,
        classTokens: ["gameLoadingOverlay"]
      }
    })).toBe(false);
  });

  it("rejects the transient gap where neither overlay nor toolbar is hit", () => {
    const snapshot = readySnapshot();
    expect(isOfficialPublicUiReady({
      ...snapshot,
      toolHitTarget: {
        ...snapshot.toolHitTarget!,
        tagName: "html",
        classTokens: []
      }
    })).toBe(false);
  });
});

function readySnapshot(): PublicUiSnapshot {
  return {
    elapsedMs: 1_200,
    bodyId: "state_InGameState",
    bodyClassTokens: ["gameState", "arrived", "active"],
    viewportCanvasCount: 1,
    visibleLoadingOverlays: [],
    toolHitTarget: {
      tagName: "div",
      id: "",
      classTokens: ["icon"],
      role: null,
      ariaLabel: null,
      textPreview: "",
      rect: { x: 629, y: 811, width: 68, height: 68 },
      visible: true,
      pointerEvents: "all",
      zIndex: "auto"
    },
    worldHitTarget: {
      tagName: "canvas",
      id: "ingame_Canvas",
      classTokens: ["smoothed"],
      role: null,
      ariaLabel: null,
      textPreview: "",
      rect: { x: 0, y: 0, width: 1440, height: 900 },
      visible: true,
      pointerEvents: "all",
      zIndex: "100"
    }
  };
}
