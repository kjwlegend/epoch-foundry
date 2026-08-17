import type {
  CompiledSimulationContent
} from "./compiled-simulation-content";
import {
  resolveBuildingSpatialLayout,
  type ResolvedBuildingSpatialLayout
} from "./building-spatial-layout";
import type {
  GridPosition,
  SimBuildingDefinition
} from "./simulation-model";

/**
 * Derived, read-only spatial facts for the non-placeable headquarters.
 *
 * The headquarters is still a normal Content building definition.  This
 * projection exists so command, transport, diagnostics and persistence code
 * all consume the same resolved footprint and input receiver cells instead of
 * carrying a second set of coordinates in the simulation.
 */
export interface HubSpatialAuthority {
  readonly buildingId: SimBuildingDefinition["id"];
  readonly anchor: GridPosition;
  readonly layout: ResolvedBuildingSpatialLayout;
  readonly footprint: readonly GridPosition[];
  readonly receiverPositions: readonly GridPosition[];
  readonly receiverPortIds: readonly string[];
}

export function deriveHubSpatialAuthority(
  compiledContent: CompiledSimulationContent,
  anchor: GridPosition = { x: 0, y: 0 }
): HubSpatialAuthority {
  const hubs = [...compiledContent.buildingDefinitionById.values()].filter(
    (definition) => definition.runtimeKind === "hub"
  );
  if (hubs.length !== 1 || !hubs[0]) {
    throw new Error(
      `Simulation content must contain exactly one hub definition; found ${hubs.length}`
    );
  }
  const definition = hubs[0];
  const resolved = resolveBuildingSpatialLayout(
    definition,
    anchor,
    0
  );
  if (!resolved.ok) {
    throw new Error(
      `Hub definition ${definition.id} resolves unsafe spatial layout`
    );
  }
  const inputPorts = resolved.layout.portTargets.filter(
    (port) => port.kind === "input"
  );
  const aggregateInputPortIds = new Set(
    definition.ports
      .filter((port) => port.kind === "input" && port.side === "all")
      .map((port) => port.id)
  );
  const receiverPositions = inputPorts.some((port) =>
    aggregateInputPortIds.has(port.portId)
  )
    ? resolved.layout.footprint
    : inputPorts.map((port) => port.position);
  return freezeDeep({
    buildingId: definition.id,
    anchor: Object.freeze({ ...resolved.layout.anchor }),
    layout: Object.freeze({
      ...resolved.layout,
      anchor: Object.freeze({ ...resolved.layout.anchor }),
      footprint: Object.freeze(
        resolved.layout.footprint.map((position) =>
          Object.freeze({ ...position })
        )
      ),
      portTargets: Object.freeze(
        resolved.layout.portTargets.map((port) =>
          Object.freeze({ ...port, position: Object.freeze({ ...port.position }) })
        )
      )
    }),
    footprint: Object.freeze(
      resolved.layout.footprint.map((position) =>
        Object.freeze({ ...position })
      )
    ),
    receiverPositions: Object.freeze(
      receiverPositions.map((position) => Object.freeze({ ...position }))
    ),
    receiverPortIds: Object.freeze(inputPorts.map((port) => port.portId))
  });
}

const HUB_SPATIAL_CACHE = new WeakMap<
  CompiledSimulationContent,
  HubSpatialAuthority
>();

/**
 * A side=all hub input is an aggregate receiver surface. Its one logical port
 * keeps civilization accounting singular while every cell in the declared
 * footprint remains a valid physical delivery target.
 */
export function cachedHubSpatialAuthority(
  compiledContent: CompiledSimulationContent
): HubSpatialAuthority {
  const cached = HUB_SPATIAL_CACHE.get(compiledContent);
  if (cached) return cached;
  const authority = deriveHubSpatialAuthority(compiledContent);
  HUB_SPATIAL_CACHE.set(compiledContent, authority);
  return authority;
}

export function isHubReceiverPositionForContent(
  position: GridPosition,
  compiledContent: CompiledSimulationContent
): boolean {
  return isHubReceiverPosition(
    position,
    cachedHubSpatialAuthority(compiledContent)
  );
}

export function isHubFootprintPosition(
  position: GridPosition,
  authority: HubSpatialAuthority
): boolean {
  return authority.footprint.some(
    (cell) => cell.x === position.x && cell.y === position.y
  );
}

export function isHubReceiverPosition(
  position: GridPosition,
  authority: HubSpatialAuthority
): boolean {
  return authority.receiverPositions.some(
    (cell) => cell.x === position.x && cell.y === position.y
  );
}

export function isPositionInsideBounds(
  position: GridPosition,
  bounds: { readonly minX: number; readonly maxX: number; readonly minY: number; readonly maxY: number }
): boolean {
  return Number.isSafeInteger(position.x) &&
    Number.isSafeInteger(position.y) &&
    position.x >= bounds.minX &&
    position.x <= bounds.maxX &&
    position.y >= bounds.minY &&
    position.y <= bounds.maxY;
}

function freezeDeep<T>(value: T): T {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) {
    return value;
  }
  Object.freeze(value);
  for (const child of Object.values(value as Record<string, unknown>)) {
    freezeDeep(child);
  }
  return value;
}
