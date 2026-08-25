import { describe, expect, it } from "vitest";
import {
  advanceLoadingPrologueScene,
  completeLoadingPrologueEntry,
  createLoadingPrologueFlow,
  LOADING_PROLOGUE_SCENE_DURATION_MS,
  requestLoadingPrologueEntry,
  setLoadingPrologueAssetsReady,
  startLoadingPrologue
} from "../src/application/loading/loading-prologue-flow";

describe("loading prologue flow", () => {
  it("waits on assets after all cards finish first", () => {
    let flow = startLoadingPrologue(createLoadingPrologueFlow(8));
    for (let index = 0; index < 8; index += 1) {
      flow = advanceLoadingPrologueScene(flow);
    }
    expect(flow).toMatchObject({
      cardIndex: 7,
      prologueComplete: true,
      assetsReady: false,
      phase: "prologueCompleteWaitingAssets"
    });
    flow = setLoadingPrologueAssetsReady(flow);
    expect(flow.phase).toBe("enterReady");
  });

  it("does not truncate the story when assets finish first", () => {
    let flow = startLoadingPrologue(createLoadingPrologueFlow(8));
    flow = setLoadingPrologueAssetsReady(flow);
    expect(flow.phase).toBe("assetsReadyWaitingPrologue");
    expect(flow.cardIndex).toBe(0);
    for (let index = 0; index < 8; index += 1) {
      flow = advanceLoadingPrologueScene(flow);
    }
    expect(flow.phase).toBe("enterReady");
    expect(flow.cardIndex).toBe(7);
  });

  it("requires an explicit entry transition after both gates", () => {
    let flow = startLoadingPrologue(createLoadingPrologueFlow(1));
    flow = setLoadingPrologueAssetsReady(flow);
    expect(requestLoadingPrologueEntry(flow).phase).not.toBe("entering");

    // A one-card fixture represents its final card as presented at start.
    flow = advanceLoadingPrologueScene(flow);
    flow = requestLoadingPrologueEntry(flow);
    expect(flow.phase).toBe("entering");
    expect(completeLoadingPrologueEntry(flow).phase).toBe("worldActive");
  });

  it("uses the frozen five-second autoplay cadence", () => {
    expect(LOADING_PROLOGUE_SCENE_DURATION_MS).toBe(5_000);
  });
});
