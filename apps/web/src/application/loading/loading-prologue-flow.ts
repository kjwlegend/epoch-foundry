export type LoadingProloguePhase =
  | "boot"
  | "prologuePlaying"
  | "prologueCompleteWaitingAssets"
  | "assetsReadyWaitingPrologue"
  | "enterReady"
  | "entering"
  | "worldActive";

export interface LoadingPrologueFlow {
  readonly phase: LoadingProloguePhase;
  readonly cardIndex: number;
  readonly cardCount: number;
  readonly assetsReady: boolean;
  readonly prologueComplete: boolean;
}

export const LOADING_PROLOGUE_SCENE_DURATION_MS = 5_000;

export function createLoadingPrologueFlow(
  cardCount: number
): LoadingPrologueFlow {
  assertCardCount(cardCount);
  return freeze({
    phase: "boot",
    cardIndex: 0,
    cardCount,
    assetsReady: false,
    prologueComplete: false
  });
}

export function startLoadingPrologue(
  flow: LoadingPrologueFlow
): LoadingPrologueFlow {
  if (flow.phase !== "boot") return flow;
  return freeze({ ...flow, phase: "prologuePlaying" });
}

export function setLoadingPrologueAssetsReady(
  flow: LoadingPrologueFlow
): LoadingPrologueFlow {
  if (flow.assetsReady || flow.phase === "worldActive") return flow;
  return freeze({
    ...flow,
    assetsReady: true,
    phase: flow.prologueComplete
      ? "enterReady"
      : "assetsReadyWaitingPrologue"
  });
}

export function advanceLoadingPrologueScene(
  flow: LoadingPrologueFlow
): LoadingPrologueFlow {
  if (!isStoryPhase(flow.phase) || flow.prologueComplete) return flow;
  const finalCardIndex = flow.cardCount - 1;
  const alreadyOnFinalCard = flow.cardIndex === finalCardIndex;
  const cardIndex = alreadyOnFinalCard
    ? finalCardIndex
    : flow.cardIndex + 1;
  const prologueComplete = alreadyOnFinalCard;
  return freeze({
    ...flow,
    cardIndex,
    prologueComplete,
    phase: prologueComplete
      ? flow.assetsReady
        ? "enterReady"
        : "prologueCompleteWaitingAssets"
      : flow.assetsReady
        ? "assetsReadyWaitingPrologue"
        : "prologuePlaying"
  });
}

export function requestLoadingPrologueEntry(
  flow: LoadingPrologueFlow
): LoadingPrologueFlow {
  if (flow.phase !== "enterReady") return flow;
  return freeze({ ...flow, phase: "entering" });
}

export function failLoadingPrologueEntry(
  flow: LoadingPrologueFlow
): LoadingPrologueFlow {
  if (flow.phase !== "entering") return flow;
  return freeze({ ...flow, phase: "enterReady" });
}

export function completeLoadingPrologueEntry(
  flow: LoadingPrologueFlow
): LoadingPrologueFlow {
  if (flow.phase !== "entering") return flow;
  return freeze({ ...flow, phase: "worldActive" });
}

function isStoryPhase(phase: LoadingProloguePhase): boolean {
  return phase === "prologuePlaying" ||
    phase === "assetsReadyWaitingPrologue" ||
    phase === "prologueCompleteWaitingAssets" ||
    phase === "enterReady";
}

function assertCardCount(cardCount: number): void {
  if (!Number.isSafeInteger(cardCount) || cardCount < 1) {
    throw new Error("loading prologue card count must be a positive integer");
  }
}

function freeze(flow: LoadingPrologueFlow): LoadingPrologueFlow {
  return Object.freeze(flow);
}
