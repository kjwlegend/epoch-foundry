import type { EraTransitionSlice } from "../../catalog/era-content-slice";
import { currentEraTransitionFrom } from "../../civilization/current-era-transitions";

const transition = currentEraTransitionFrom("era.planetary");
if (!transition || transition.contract !== "civilization-advanced") {
  throw new Error("Current transition graph is missing Planetary to Starseed");
}
export const STARSEED_ERA_TRANSITION =
  transition satisfies EraTransitionSlice;
