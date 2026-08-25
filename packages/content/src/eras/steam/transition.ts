import type { EraTransitionSlice } from "../../catalog/era-content-slice";
import { currentEraTransitionFrom } from "../../civilization/current-era-transitions";

const transition = currentEraTransitionFrom("era.frontier");
if (!transition || transition.contract !== "civilization-advanced") {
  throw new Error("Current transition graph is missing Frontier to Steam");
}
export const STEAM_ERA_TRANSITION =
  transition satisfies EraTransitionSlice;
