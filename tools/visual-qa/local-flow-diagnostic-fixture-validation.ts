import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  decodeSave,
  encodeSave,
  type GridPosition,
  type OutputEdgeInspection,
  type SaveGame
} from "@fluxloom/sim";
import {
  LOCAL_FLOW_FIXTURE_SEED,
  LOCAL_FLOW_FIXTURE_TICK,
  type LocalFlowDiagnosticFixtureDefinition
} from "./local-flow-diagnostic-fixture-model";

export function validateAndCanonicalizeLocalFlowFixture(
  save: SaveGame,
  definition: LocalFlowDiagnosticFixtureDefinition
): string {
  const decoded = decodeSave(
    encodeSave(save),
    SIMULATION_CONTENT
  );
  const simulation = Simulation.fromSave(
    decoded,
    SIMULATION_CONTENT
  );
  assertLocalFlowFixtureGroundTruth(
    simulation,
    definition
  );
  const serialized = simulation.serializeSave();
  const restored = Simulation.fromSave(
    decodeSave(serialized, SIMULATION_CONTENT),
    SIMULATION_CONTENT
  );
  assertLocalFlowFixtureGroundTruth(restored, definition);
  if (restored.serializeSave() !== serialized) {
    throw new Error(
      `${definition.id} does not have a canonical current-schema round trip`
    );
  }
  assertBlockedFixtureStable(restored, definition);
  return serialized;
}

export function assertLocalFlowFixtureGroundTruth(
  simulation: Simulation,
  definition: LocalFlowDiagnosticFixtureDefinition,
  expectedTick = LOCAL_FLOW_FIXTURE_TICK
): void {
  if (
    simulation.seed !== LOCAL_FLOW_FIXTURE_SEED ||
    simulation.tick !== expectedTick
  ) {
    throw new Error(
      `${definition.id} loaded seed/tick does not match the fixed fixture`
    );
  }
  const selected = simulation.buildingSnapshot(
    definition.focusPosition
  );
  const expected = definition.groundTruth;
  if (
    !selected ||
    selected.buildingId !== expected.selectedBuildingId ||
    selected.diagnostic.state !==
      expected.selectedOperatingState ||
    selectedOutputItemId(selected) !== expected.selectedItemId
  ) {
    throw new Error(
      `${definition.id} selected building ground truth mismatch`
    );
  }
  const edge = simulation.inspectOutputEdge(
    definition.focusPosition
  );
  const expectedEdge = expected.expectedConnectionStatuses[0];
  if (!edge || edge.status !== expectedEdge) {
    throw new Error(
      `${definition.id} output edge ${edge?.status ?? "null"}, expected ${expectedEdge}`
    );
  }
  const nextEdgeStatus = projectedNextEdgeStatus(
    simulation,
    edge
  );
  if (
    nextEdgeStatus !== expected.expectedConnectionStatuses[1]
  ) {
    throw new Error(
      `${definition.id} next output edge ${nextEdgeStatus}, expected ${expected.expectedConnectionStatuses[1]}`
    );
  }
  const actualUpstream =
    selected.diagnostic.lastRejection?.otherPosition ?? null;
  if (
    expected.invalidInputUpstream &&
    !samePosition(
      actualUpstream,
      expected.invalidInputUpstream
    )
  ) {
    throw new Error(
      `${definition.id} lost authoritative invalid-input upstream position`
    );
  }
}

function selectedOutputItemId(
  building: NonNullable<
    ReturnType<Simulation["buildingSnapshot"]>
  >
) {
  if (building.kind === "extractor") {
    return building.outputQueue[0]?.itemId ?? null;
  }
  if (building.kind === "splitter-four-phase") {
    const preferred =
      building.nextPreferredInputPortId === "input.left"
        ? building.inputLeftItem
        : building.inputRightItem;
    const fallback =
      building.nextPreferredInputPortId === "input.left"
        ? building.inputRightItem
        : building.inputLeftItem;
    return (preferred ?? fallback)?.itemId ?? null;
  }
  return building.item?.itemId ?? null;
}

function assertBlockedFixtureStable(
  simulation: Simulation,
  definition: LocalFlowDiagnosticFixtureDefinition
): void {
  if (
    definition.groundTruth.selectedOperatingState !==
    "blocked-output"
  ) {
    return;
  }
  simulation.tickSteps(1);
  assertLocalFlowFixtureGroundTruth(
    simulation,
    definition,
    LOCAL_FLOW_FIXTURE_TICK + 1
  );
}

function projectedNextEdgeStatus(
  simulation: Simulation,
  edge: OutputEdgeInspection
): string {
  if (edge.target.kind === "hub") return "terminal";
  if (edge.target.kind === "empty") return "unknown";
  return (
    simulation.inspectOutputEdge(edge.target.position)
      ?.status ?? "unknown"
  );
}

function samePosition(
  first: GridPosition | null,
  second: GridPosition | null
): boolean {
  return (
    first !== null &&
    second !== null &&
    first.x === second.x &&
    first.y === second.y
  );
}
