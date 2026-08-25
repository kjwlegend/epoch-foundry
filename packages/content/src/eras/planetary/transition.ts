import type { EraTransitionSlice } from "../../catalog/era-content-slice";
import { currentEraTransitionFrom } from "../../civilization/current-era-transitions";

const transition = currentEraTransitionFrom("era.automation");
if (!transition || transition.contract !== "civilization-advanced") {
  throw new Error("Current transition graph is missing Automation to Planetary");
}
export const PLANETARY_ERA_TRANSITION =
  transition satisfies EraTransitionSlice;
