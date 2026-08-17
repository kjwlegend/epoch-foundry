import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  encodeSave
} from "@fluxloom/sim";
import { VisualFixtureBuilder } from "./visual-fixture-builder";
import { PLACEMENT_PREVIEW_STATES } from "./placement-preview-states";

export interface PlacementPreviewFixture {
  readonly id: "placement-preview-matrix";
  readonly seed: number;
  readonly tick: number;
  readonly serialized: string;
}

const PLACEMENT_PREVIEW_SEED = 0;

export function createPlacementPreviewFixture():
  PlacementPreviewFixture {
  const builder = new VisualFixtureBuilder(
    PLACEMENT_PREVIEW_SEED
  );
  builder.addBelt(-4, 0, 0);
  const save = builder.save({});
  const simulation = Simulation.fromSave(
    save,
    SIMULATION_CONTENT
  );
  assertFixtureFacts(simulation);
  return {
    id: "placement-preview-matrix",
    seed: PLACEMENT_PREVIEW_SEED,
    tick: save.tick,
    serialized: encodeSave(save)
  };
}

function assertFixtureFacts(simulation: Simulation): void {
  const resource = PLACEMENT_PREVIEW_STATES.find(
    ({ id }) => id === "extractor-resource"
  );
  const ground = PLACEMENT_PREVIEW_STATES.find(
    ({ id }) => id === "extractor-ground"
  );
  if (
    resource?.authority !== "placement-preview" ||
    !simulation.getResourceNode(resource.position)
  ) {
    throw new Error(
      "Placement preview fixture resource target is not a resource node"
    );
  }
  if (
    ground?.authority !== "placement-preview" ||
    simulation.getResourceNode(ground.position)
  ) {
    throw new Error(
      "Placement preview fixture ground target unexpectedly has a resource"
    );
  }
  if (
    simulation.getBuilding({ x: -4, y: 0 })?.buildingId !==
    "building.belt"
  ) {
    throw new Error(
      "Placement preview fixture occupied target is not a belt"
    );
  }
  if (
    simulation.isContentUnlocked(
      "building.processor.material-converter"
    )
  ) {
    throw new Error(
      "Placement preview fixture must keep the material converter locked"
    );
  }
}
