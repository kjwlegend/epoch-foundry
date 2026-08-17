import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  type GridPosition,
  type OutputEdgeInspection
} from "@fluxloom/sim";

export function cloneSimulation(
  simulation: Simulation
): Simulation {
  return Simulation.fromSave(
    simulation.toSave(),
    SIMULATION_CONTENT
  );
}

export function t4Route(
  simulation: Simulation
): readonly [
  GridPosition,
  GridPosition,
  GridPosition,
  GridPosition
] {
  const extractor = simulation
    .snapshot()
    .buildings.find(
      ({ buildingId }) => buildingId === "building.extractor"
    );
  if (!extractor || extractor.kind !== "extractor") {
    throw new Error("T4 needs one basic extractor");
  }

  const route: GridPosition[] = [{ ...extractor.position }];
  let current = extractor.position;
  for (let index = 0; index < 5; index += 1) {
    const edge = simulation.inspectOutputEdge(current);
    if (!edge) throw new Error("T4 route edge is missing");
    if (edge.target.kind === "hub") break;
    if (
      edge.target.kind !== "building" ||
      edge.target.buildingId !== "building.belt"
    ) {
      throw new Error("T4 route is not a straight belt chain");
    }
    route.push({ ...edge.target.position });
    current = edge.target.position;
  }
  const last = route[3];
  if (
    route.length !== 4 ||
    !last ||
    simulation.inspectOutputEdge(last)?.target.kind !== "hub"
  ) {
    throw new Error("T4 route must contain one extractor and three belts");
  }
  return route as [
    GridPosition,
    GridPosition,
    GridPosition,
    GridPosition
  ];
}

export function assertCleanT4Route(
  simulation: Simulation
): void {
  for (const position of t4Route(simulation)) {
    const building = simulation.buildingSnapshot(position);
    const edge = simulation.inspectOutputEdge(position);
    if (
      !building ||
      building.diagnostic.reason !== null ||
      building.diagnostic.lastRejection !== null ||
      ["blocked-output", "disconnected-output", "invalid-input"].includes(
        building.diagnostic.state
      ) ||
      edge?.status === "rejected" ||
      edge?.status === "disconnected"
    ) {
      throw new Error(
        `T4 route is not clean at ${position.x},${position.y}`
      );
    }
  }
}

export function t4DisconnectedRoots(
  simulation: Simulation,
  route: readonly GridPosition[] = t4Route(simulation)
): readonly Extract<
  OutputEdgeInspection,
  { readonly status: "disconnected" }
>[] {
  return route
    .map((position) => simulation.inspectOutputEdge(position))
    .filter(
      (
        edge
      ): edge is Extract<
        OutputEdgeInspection,
        { readonly status: "disconnected" }
      > => edge?.status === "disconnected"
    );
}

export function requiredT4Extractor(
  simulation: Simulation,
  position: GridPosition = t4Route(simulation)[0]
) {
  const building = simulation.getBuilding(position);
  if (!building || building.kind !== "extractor") {
    throw new Error("T4 basic extractor is missing");
  }
  return building;
}

export function samePosition(
  first: GridPosition,
  second: GridPosition
): boolean {
  return first.x === second.x && first.y === second.y;
}
