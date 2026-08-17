import type { RouteBuildingExpectation } from "./m33-f5-fact-assertions";

export const T2_ROUTE: readonly RouteBuildingExpectation[] =
  beltRoute([-4, -3, -2], 1);

export const T3_ROUTE: readonly RouteBuildingExpectation[] =
  beltRoute([3, 2], 3);

export const T4_ROUTE: readonly RouteBuildingExpectation[] = [
  {
    buildingId: "building.extractor",
    position: { x: 5, y: 0 },
    direction: 3,
    allowedStates: ["collecting"]
  },
  ...beltRoute([4, 3, 2], 3)
];

export const T6_ROUTE: readonly RouteBuildingExpectation[] = [
  {
    buildingId: "building.extractor.surface-mine",
    position: { x: 5, y: 0 },
    direction: 3,
    allowedStates: ["collecting"]
  },
  ...beltRoute([4, 3, 2], 3)
];

function beltRoute(
  xs: readonly number[],
  direction: 1 | 3
): readonly RouteBuildingExpectation[] {
  return xs.map((x) => ({
    buildingId: "building.belt",
    position: { x, y: 0 },
    direction,
    allowedStates: ["ready", "moving"]
  }));
}
