import type { EraTransitionSlice } from "../../catalog/era-content-slice";
import { currentEraTransitionFrom } from "../../civilization/current-era-transitions";

const transition = currentEraTransitionFrom("era.steam");
if (!transition || transition.contract !== "civilization-advanced") {
  throw new Error("Current transition graph is missing Steam to Electric");
}
export const ELECTRIC_ERA_TRANSITION =
  transition satisfies EraTransitionSlice;
