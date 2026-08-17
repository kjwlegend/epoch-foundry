import type {
  BuildingOperatingState,
  ItemId,
  SaveGame
} from "@fluxloom/sim";
import {
  LOCAL_FLOW_BELT_POSITION,
  LOCAL_FLOW_EXTRACTOR_POSITION,
  LOCAL_FLOW_FIXTURE_SEED,
  LOCAL_FLOW_INVALID_INPUT_UPSTREAM,
  LOCAL_FLOW_PROCESSOR_POSITION,
  type LocalFlowDiagnosticFixtureId
} from "./local-flow-diagnostic-fixture-model";
import {
  withLocalFlowFixtureRejection
} from "./local-flow-diagnostic-runtime-fixture";
import { VisualFixtureBuilder } from "./visual-fixture-builder";

export function createLocalFlowDiagnosticFixtureSave(
  id: LocalFlowDiagnosticFixtureId
): SaveGame {
  const builder = new VisualFixtureBuilder(
    LOCAL_FLOW_FIXTURE_SEED
  );

  if (id === "extractor-regrowing") {
    builder.addExtractor(-6, 0, 1, null, "regrowing");
    builder.addBelt(-5, 0, 1);
    builder.addBelt(-4, 0, 1);
    return builder.save({});
  }
  if (id === "extractor-ready-to-output") {
    builder.addExtractor(
      -6,
      0,
      1,
      "item.wood",
      "ready-to-output"
    );
    builder.addBelt(-5, 0, 1);
    builder.addBelt(-4, 0, 1);
    return builder.save({});
  }
  if (id === "extractor-disconnected-output") {
    builder.addExtractor(
      -6,
      0,
      1,
      "item.wood",
      "disconnected-output"
    );
    return withLocalFlowFixtureRejection(
      builder.save({}),
      LOCAL_FLOW_EXTRACTOR_POSITION,
      "no-receiver",
      { x: -5, y: 0 }
    );
  }
  if (id === "extractor-blocked-output") {
    builder.addExtractor(
      -6,
      0,
      1,
      "item.wood",
      "blocked-output"
    );
    builder.addBelt(
      -5,
      0,
      1,
      "item.iron-ore",
      1_000,
      "blocked-output"
    );
    builder.addBelt(
      -4,
      0,
      1,
      "item.coal",
      1_000,
      "blocked-output"
    );
    builder.addBelt(
      -3,
      0,
      1,
      "item.copper-ore",
      1_000,
      "disconnected-output"
    );
    return withLocalFlowFixtureRejection(
      builder.save({}),
      LOCAL_FLOW_EXTRACTOR_POSITION,
      "target-full",
      { x: -5, y: 0 }
    );
  }
  if (id === "belt-ready") {
    addThreeCellBeltLine(builder, null, 1_000, "ready");
    return builder.save({});
  }
  if (id === "belt-moving") {
    addThreeCellBeltLine(
      builder,
      "item.wood",
      500,
      "moving"
    );
    return builder.save({});
  }
  if (id === "belt-disconnected-output") {
    builder.addBelt(
      -5,
      2,
      1,
      "item.wood",
      1_000,
      "disconnected-output"
    );
    return withLocalFlowFixtureRejection(
      builder.save({}),
      LOCAL_FLOW_BELT_POSITION,
      "no-receiver",
      { x: -4, y: 2 }
    );
  }
  if (id === "belt-blocked-output") {
    builder.addBelt(
      -5,
      2,
      1,
      "item.wood",
      1_000,
      "blocked-output"
    );
    builder.addBelt(
      -4,
      2,
      1,
      "item.coal",
      1_000,
      "blocked-output"
    );
    builder.addBelt(
      -3,
      2,
      1,
      "item.iron-ore",
      1_000,
      "blocked-output"
    );
    builder.addBelt(
      -2,
      2,
      1,
      "item.copper-ore",
      1_000,
      "disconnected-output"
    );
    return withLocalFlowFixtureRejection(
      builder.save({}),
      LOCAL_FLOW_BELT_POSITION,
      "target-full",
      { x: -4, y: 2 }
    );
  }
  if (id === "processor-waiting-input") {
    addProcessorOutputLine(
      builder,
      null,
      0,
      "waiting-input"
    );
    return builder.save({});
  }
  if (id === "processor-processing") {
    addProcessorOutputLine(
      builder,
      "item.wood",
      20,
      "processing"
    );
    return builder.save({});
  }
  if (id === "processor-invalid-input") {
    builder.addBelt(
      -5,
      4,
      1,
      "item.iron-ore",
      1_000,
      "ready-to-output"
    );
    addProcessorOutputLine(
      builder,
      null,
      0,
      "invalid-input"
    );
    return withLocalFlowFixtureRejection(
      builder.save({}),
      LOCAL_FLOW_PROCESSOR_POSITION,
      "unsupported-item",
      LOCAL_FLOW_INVALID_INPUT_UPSTREAM
    );
  }

  addProcessorOutputLine(
    builder,
    "item.wood-plank",
    40,
    "blocked-output",
    true
  );
  return withLocalFlowFixtureRejection(
    builder.save({}),
    LOCAL_FLOW_PROCESSOR_POSITION,
    "target-full",
    { x: -3, y: 4 }
  );
}

function addThreeCellBeltLine(
  builder: VisualFixtureBuilder,
  itemId: ItemId | null,
  progress: number,
  state: BuildingOperatingState
): void {
  builder.addBelt(-5, 2, 1, itemId, progress, state);
  builder.addBelt(-4, 2, 1);
  builder.addBelt(-3, 2, 1);
}

function addProcessorOutputLine(
  builder: VisualFixtureBuilder,
  itemId: ItemId | null,
  processingTicks: number,
  state: BuildingOperatingState,
  blockedTarget = false
): void {
  builder.addConverter(
    -4,
    4,
    1,
    itemId,
    processingTicks,
    state
  );
  builder.addBelt(
    -3,
    4,
    1,
    blockedTarget ? "item.coal" : null,
    1_000,
    blockedTarget ? "blocked-output" : "ready"
  );
  builder.addBelt(
    -2,
    4,
    1,
    blockedTarget ? "item.iron-ore" : null,
    1_000,
    blockedTarget ? "blocked-output" : "ready"
  );
  if (blockedTarget) {
    builder.addBelt(
      -1,
      4,
      1,
      "item.copper-ore",
      1_000,
      "disconnected-output"
    );
  }
}
