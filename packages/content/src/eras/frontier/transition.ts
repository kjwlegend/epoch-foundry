import type { EraTransitionSlice } from "../../catalog/era-content-slice";
import { CURRENT_FIRESEED_TO_FRONTIER_TRANSITION } from "../../civilization/current-era-transitions";

export const FRONTIER_ERA_TRANSITION = Object.freeze({
  contract: "civilization-primary",
  definition: CURRENT_FIRESEED_TO_FRONTIER_TRANSITION
} as const satisfies EraTransitionSlice);
