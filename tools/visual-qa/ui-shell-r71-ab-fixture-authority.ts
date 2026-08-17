import { SIMULATION_CONTENT } from "@fluxloom/content";
import { decodeSave } from "@fluxloom/sim";
import { createHash } from "node:crypto";
import {
  UI_SHELL_R71_AB_FIXTURE_ID,
  UI_SHELL_R71_AB_INSPECTION_POSITION
} from "./ui-shell-r71-ab-capture-config";
import { createVisualSceneFixture } from "./visual-scenarios";

const INSPECTION_BUILDING_ID =
  "building.processor.material-converter" as const;
export const UI_SHELL_R71_AB_CAPTURE_FIXTURE = createVisualSceneFixture(
  UI_SHELL_R71_AB_FIXTURE_ID
);
const FIXTURE_SHA256 = createHash("sha256")
  .update(Buffer.from(UI_SHELL_R71_AB_CAPTURE_FIXTURE.serialized))
  .digest("hex");

export interface UiShellR71AbFixtureAuthority {
  readonly id: "factory";
  readonly canonicalSha256: string;
  readonly inspectionPosition: typeof UI_SHELL_R71_AB_INSPECTION_POSITION;
  readonly inspectionBuildingDefinitionId: typeof INSPECTION_BUILDING_ID;
}

export function uiShellR71AbFixtureAuthority():
  UiShellR71AbFixtureAuthority {
  const save = decodeSave(
    UI_SHELL_R71_AB_CAPTURE_FIXTURE.serialized,
    SIMULATION_CONTENT
  );
  const building = save.buildings.find(
    ({ position }) =>
      position.x === UI_SHELL_R71_AB_INSPECTION_POSITION.x &&
      position.y === UI_SHELL_R71_AB_INSPECTION_POSITION.y
  );
  invariant(
    building?.buildingId === INSPECTION_BUILDING_ID,
    "factory fixture -2,-1 is not the stable material-converter inspection target"
  );
  return {
    id: UI_SHELL_R71_AB_FIXTURE_ID,
    canonicalSha256: FIXTURE_SHA256,
    inspectionPosition: UI_SHELL_R71_AB_INSPECTION_POSITION,
    inspectionBuildingDefinitionId: INSPECTION_BUILDING_ID
  };
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
