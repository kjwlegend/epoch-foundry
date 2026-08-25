import type {
  CivilizationDefinitionPort,
  GridBounds,
  GridPosition
} from "@fluxloom/sim";
import type {
  CurrentPlayerScenarioFixture as MvpScenarioFixture,
  CurrentPlayerScenarioGeometry as MvpScenarioGeometry
} from "../scenarios/current-player-scenario";
import {
  CURRENT_PLAYER_SCENARIO as MVP_SCENARIO
} from "../scenarios/current-player-scenario";
import {
  MVP_HUB_ID,
  MVP_OUTPOST_ID
} from "./mvp-identity-validation";

export function validateMvpScenarioStructure(
  definition: CivilizationDefinitionPort,
  scenario: MvpScenarioFixture
): MvpScenarioGeometry {
  if (scenario.id !== definition.scenarioId) {
    throw new Error(
      `scenario.id ${scenario.id} does not match definition.scenarioId ${definition.scenarioId}`
    );
  }
  if (
    definition.scenarioVersion !== 9 ||
    scenario.version !== definition.scenarioVersion ||
    scenario.contentVersion !== definition.contentVersion ||
    scenario.rulesetVersion !== definition.rulesetVersion ||
    scenario.worldGenerationVersion !== definition.worldGenerationVersion
  ) {
    throw new Error("scenario version fields do not match the CivilizationDefinitionPort");
  }
  if (
    !Number.isSafeInteger(scenario.seed) ||
    scenario.seed !== MVP_SCENARIO.seed
  ) {
    throw new Error(
      `scenario.seed must remain the approved frozen seed ${MVP_SCENARIO.seed}`
    );
  }

  const bounds = scenario.playableBounds;
  if (
    bounds.minX !== -50 ||
    bounds.maxX !== 49 ||
    bounds.minY !== -50 ||
    bounds.maxY !== 49
  ) {
    throw new Error(
      `scenario.playableBounds must be x/y[-50,49], got ${formatBounds(bounds)}`
    );
  }
  if (bounds !== definition.worldBounds && !sameBounds(bounds, definition.worldBounds)) {
    throw new Error("scenario.playableBounds must reuse definition.worldBounds");
  }
  const cellCount =
    (bounds.maxX - bounds.minX + 1) *
    (bounds.maxY - bounds.minY + 1);
  if (cellCount !== 10_000) {
    throw new Error(
      `scenario.playableBounds must contain exactly 10000 cells, got ${cellCount}`
    );
  }

  const headquarters = definition.headquarters;
  if (
    headquarters.id !== MVP_HUB_ID ||
    scenario.hub.buildingId !== headquarters.buildingId ||
    !samePosition(scenario.hub.position, headquarters.position) ||
    scenario.hub.inputPortId !== "input.all" ||
    !samePosition(
      scenario.hub.inputPortPosition,
      MVP_SCENARIO.hub.inputPortPosition
    ) ||
    scenario.hub.position.x !== 0 ||
    scenario.hub.position.y !== 0 ||
    scenario.hub.clearanceRadius !== 3
  ) {
    throw new Error(
      "scenario.hub must derive the centered building.hub at (0,0) with aggregate input.all and clearance 3"
    );
  }
  assertPositionInside(scenario.hub.position, bounds, "scenario.hub.position");
  assertPositionInside(
    scenario.hub.inputPortPosition,
    bounds,
    "scenario.hub.inputPortPosition"
  );
  if (!samePosition(scenario.hub.inputPortPosition, scenario.hub.position)) {
    throw new Error("scenario.hub.inputPortPosition must identify the 3x3 aggregate receiver anchor");
  }

  const settlement = definition.settlement;
  if (
    settlement.id !== MVP_OUTPOST_ID ||
    scenario.outpost.settlementId !== settlement.id ||
    !samePosition(scenario.outpost.anchor, settlement.position) ||
    scenario.outpost.anchor.x !== 12 ||
    scenario.outpost.anchor.y !== 8 ||
    scenario.outpost.clearanceRadius !== 1
  ) {
    throw new Error(
      "scenario.outpost must derive settlement.mvp.outpost-01 at (12,8) with clearance 1"
    );
  }
  assertPositionInside(scenario.outpost.anchor, bounds, "scenario.outpost.anchor");
  const footprint = resolveFootprint(
    scenario.outpost.anchor,
    settlement.footprint,
    "scenario.outpost.footprint"
  );
  if (footprint.some((position) => samePosition(position, scenario.hub.position))) {
    throw new Error("scenario.outpost.footprint overlaps scenario.hub");
  }

  const expectedInputPortPosition = {
    x: scenario.outpost.anchor.x - 1,
    y: scenario.outpost.anchor.y
  };
  if (
    scenario.outpost.inputPortId !== "input.primary" ||
    !samePosition(expectedInputPortPosition, scenario.outpost.inputPortPosition)
  ) {
    throw new Error(
      "scenario.outpost.inputPortPosition must be the Content-owned input.primary port at (11,8)"
    );
  }
  assertPositionInside(
    scenario.outpost.inputPortPosition,
    bounds,
    "scenario.outpost.inputPortPosition"
  );
  if (
    footprint.some((position) =>
      samePosition(position, scenario.outpost.inputPortPosition)
    )
  ) {
    throw new Error("scenario.outpost.inputPortPosition overlaps the footprint");
  }

  return Object.freeze({
    bounds,
    cellCount,
    footprint: Object.freeze(footprint.map((position) => Object.freeze(position)))
  });
}

export function assertPositionInside(
  position: GridPosition,
  bounds: GridBounds,
  path: string
): void {
  if (
    !Number.isSafeInteger(position.x) ||
    !Number.isSafeInteger(position.y) ||
    position.x < bounds.minX ||
    position.x > bounds.maxX ||
    position.y < bounds.minY ||
    position.y > bounds.maxY
  ) {
    throw new Error(
      `${path} is outside the scenario bounds at ${positionKey(position)}; reject atomically as scenario.out-of-bounds`
    );
  }
}

export function resolveFootprint(
  anchor: GridPosition,
  offsets: readonly GridPosition[],
  path: string
): readonly GridPosition[] {
  const positions = offsets.map((offset) => ({
    x: anchor.x + offset.x,
    y: anchor.y + offset.y
  }));
  const seen = new Set<string>();
  for (const position of positions) {
    const key = positionKey(position);
    if (seen.has(key)) {
      throw new Error(`${path} duplicates ${key}`);
    }
    seen.add(key);
  }
  if (positions.length === 0) {
    throw new Error(`${path} must not be empty`);
  }
  return positions;
}

export function samePosition(a: GridPosition, b: GridPosition): boolean {
  return a.x === b.x && a.y === b.y;
}

export function positionKey(position: GridPosition): string {
  return `${position.x},${position.y}`;
}

function sameBounds(a: GridBounds, b: GridBounds): boolean {
  return (
    a.minX === b.minX &&
    a.maxX === b.maxX &&
    a.minY === b.minY &&
    a.maxY === b.maxY
  );
}

function formatBounds(bounds: GridBounds): string {
  return `x[${bounds.minX},${bounds.maxX}],y[${bounds.minY},${bounds.maxY}]`;
}
