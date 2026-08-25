import {
  resourceAt,
  type GridPosition,
  type SimulationContent
} from "@fluxloom/sim";
import type {
  CurrentPlayerScenarioFixture as MvpScenarioFixture,
  CurrentPlayerScenarioGeometry as MvpScenarioGeometry,
  CurrentPlayerScenarioValidationEvidence as MvpScenarioValidationEvidence
} from "../scenarios/current-player-scenario";
import {
  assertPositionInside,
  positionKey,
  samePosition
} from "./mvp-scenario-validation";

export function validateMvpClearance(
  scenario: MvpScenarioFixture,
  geometry: MvpScenarioGeometry,
  simulationContent: SimulationContent
): MvpScenarioValidationEvidence {
  assertClearance(
    scenario.hub.position,
    scenario.hub.clearanceRadius,
    geometry.bounds,
    scenario.seed,
    simulationContent,
    "scenario.hub.clearance"
  );
  if (
    resourceAt(
      scenario.hub.inputPortPosition,
      scenario.seed,
      simulationContent
    ) !== null
  ) {
    throw new Error("scenario.hub.inputPortPosition is not resource-clear");
  }

  for (const position of geometry.footprint) {
    if (resourceAt(position, scenario.seed, simulationContent) !== null) {
      throw new Error(
        `scenario.outpost.footprint has a resource at ${positionKey(position)}`
      );
    }
  }
  assertClearance(
    scenario.outpost.anchor,
    scenario.outpost.clearanceRadius,
    geometry.bounds,
    scenario.seed,
    simulationContent,
    "scenario.outpost.clearance"
  );
  if (
    resourceAt(
      scenario.outpost.inputPortPosition,
      scenario.seed,
      simulationContent
    ) !== null
  ) {
    throw new Error("scenario.outpost.inputPortPosition is not resource-clear");
  }

  const woodSource = scenario.requiredWoodSource;
  assertPositionInside(
    woodSource.position,
    geometry.bounds,
    "scenario.requiredWoodSource.position"
  );
  const resourceNodeId = resourceAt(
    woodSource.position,
    scenario.seed,
    simulationContent
  );
  if (resourceNodeId !== woodSource.resourceNodeId) {
    throw new Error(
      `scenario.requiredWoodSource expected ${woodSource.resourceNodeId}, got ${resourceNodeId ?? "none"}`
    );
  }
  const woodNode = simulationContent.resourceNodes.find(
    (node) => node.id === woodSource.resourceNodeId
  );
  if (!woodNode || woodNode.outputItemId !== "item.wood") {
    throw new Error(
      "scenario.requiredWoodSource must resolve to a wood-producing node"
    );
  }

  const woodRoute = findWoodRoute(
    woodSource.position,
    scenario.outpost.inputPortPosition,
    scenario.hub.position,
    scenario.hub.clearanceRadius,
    geometry.footprint,
    geometry.bounds,
    scenario.seed,
    simulationContent
  );
  if (!woodRoute) {
    throw new Error(
      "scenario.requiredWoodSource has no deterministic resource-clear route to the outpost input port"
    );
  }

  return freezeEvidence({
    scenarioId: scenario.id,
    seed: scenario.seed,
    cellCount: geometry.cellCount,
    bounds: geometry.bounds,
    hubPosition: scenario.hub.position,
    hubInputPortPosition: scenario.hub.inputPortPosition,
    outpostAnchor: scenario.outpost.anchor,
    outpostInputPortPosition: scenario.outpost.inputPortPosition,
    woodSourcePosition: woodSource.position,
    woodRoute
  });
}

function assertClearance(
  center: GridPosition,
  radius: number,
  bounds: MvpScenarioFixture["playableBounds"],
  seed: number,
  simulationContent: SimulationContent,
  path: string
): void {
  for (let y = center.y - radius; y <= center.y + radius; y += 1) {
    for (let x = center.x - radius; x <= center.x + radius; x += 1) {
      const position = { x, y };
      assertPositionInside(position, bounds, `${path}.cell`);
      const resourceNodeId = resourceAt(
        position,
        seed,
        simulationContent
      );
      if (resourceNodeId !== null) {
        throw new Error(
          `${path} is blocked by ${resourceNodeId} at ${positionKey(position)}`
        );
      }
    }
  }
}

function findWoodRoute(
  start: GridPosition,
  target: GridPosition,
  hubPosition: GridPosition,
  hubClearanceRadius: number,
  footprint: readonly GridPosition[],
  bounds: MvpScenarioFixture["playableBounds"],
  seed: number,
  simulationContent: SimulationContent
): readonly GridPosition[] | null {
  const blocked = new Set(
    footprint.map((position) => positionKey(position))
  );
  const queue: GridPosition[] = [start];
  const visited = new Set<string>([positionKey(start)]);
  const previous = new Map<string, string>();
  const directions = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 }
  ] as const;

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (samePosition(current, target)) {
      return reconstructRoute(target, previous);
    }
    for (const direction of directions) {
      const next = {
        x: current.x + direction.x,
        y: current.y + direction.y
      };
      const nextKey = positionKey(next);
      if (
        next.x < bounds.minX ||
        next.x > bounds.maxX ||
        next.y < bounds.minY ||
        next.y > bounds.maxY ||
        visited.has(nextKey) ||
        blocked.has(nextKey) ||
        isWithinChebyshev(next, hubPosition, hubClearanceRadius)
      ) {
        continue;
      }
      const resourceNodeId = resourceAt(
        next,
        seed,
        simulationContent
      );
      if (resourceNodeId !== null && !samePosition(next, start)) {
        continue;
      }
      visited.add(nextKey);
      previous.set(nextKey, positionKey(current));
      queue.push(next);
    }
  }
  return null;
}

function reconstructRoute(
  target: GridPosition,
  previous: ReadonlyMap<string, string>
): readonly GridPosition[] {
  const route: GridPosition[] = [];
  let key = positionKey(target);
  while (true) {
    const coordinateParts = key.split(",");
    if (coordinateParts.length !== 2) {
      throw new Error(`Invalid route coordinate shape ${key}`);
    }
    const x = Number(coordinateParts[0]);
    const y = Number(coordinateParts[1]);
    if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y)) {
      throw new Error(`Invalid route coordinate value ${key}`);
    }
    route.push({ x, y });
    const previousKey = previous.get(key);
    if (!previousKey) break;
    key = previousKey;
  }
  return route.reverse();
}

function isWithinChebyshev(
  position: GridPosition,
  center: GridPosition,
  radius: number
): boolean {
  return (
    Math.max(
      Math.abs(position.x - center.x),
      Math.abs(position.y - center.y)
    ) <= radius
  );
}

function freezeEvidence(
  evidence: MvpScenarioValidationEvidence
): MvpScenarioValidationEvidence {
  return Object.freeze({
    ...evidence,
    bounds: Object.freeze({ ...evidence.bounds }),
    hubPosition: Object.freeze({ ...evidence.hubPosition }),
    hubInputPortPosition: Object.freeze({ ...evidence.hubInputPortPosition }),
    outpostAnchor: Object.freeze({ ...evidence.outpostAnchor }),
    outpostInputPortPosition: Object.freeze({
      ...evidence.outpostInputPortPosition
    }),
    woodSourcePosition: Object.freeze({
      ...evidence.woodSourcePosition
    }),
    woodRoute: Object.freeze(
      evidence.woodRoute.map((position) =>
        Object.freeze({ ...position })
      )
    )
  });
}
