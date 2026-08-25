import type { EraTransitionSlice } from "../../catalog/era-content-slice";
import { currentEraTransitionFrom } from "../../civilization/current-era-transitions";

const transition = currentEraTransitionFrom("era.electric");
if (!transition || transition.contract !== "civilization-advanced") {
  throw new Error("Current transition graph is missing Electric to Automation");
}
export const AUTOMATION_ERA_TRANSITION =
  transition satisfies EraTransitionSlice;
