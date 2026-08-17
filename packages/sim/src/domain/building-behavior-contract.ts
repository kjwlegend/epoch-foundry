export type BuildingBehaviorId =
  | "transport.single-lane"
  | "transport.round-robin-splitter-v1"
  | "transport.dual-input-four-phase-splitter-v1"
  | "extract.resource"
  | "process.recipe"
  | "passive.presentation"
  | "passive.infrastructure"
  | "passive.era-project"
  | "deliver.all";

export type BuildingDefinitionRuntimeKind =
  | "belt"
  | "extractor"
  | "tuner"
  | "splitter"
  | "splitter-four-phase"
  | "passive"
  | "hub";

const BEHAVIOR_BY_RUNTIME_KIND: Readonly<
  Record<BuildingDefinitionRuntimeKind, BuildingBehaviorId>
> = Object.freeze({
  belt: "transport.single-lane",
  extractor: "extract.resource",
  tuner: "process.recipe",
  splitter: "transport.round-robin-splitter-v1",
  "splitter-four-phase":
    "transport.dual-input-four-phase-splitter-v1",
  passive: "passive.presentation",
  hub: "deliver.all"
});

const BUILDING_BEHAVIORS = new Set<string>(
  [
    ...Object.values(BEHAVIOR_BY_RUNTIME_KIND),
    "passive.infrastructure",
    "passive.era-project"
  ]
);

export function expectedBuildingBehavior(
  runtimeKind: BuildingDefinitionRuntimeKind
): BuildingBehaviorId {
  return BEHAVIOR_BY_RUNTIME_KIND[runtimeKind];
}

export function validateBuildingBehaviorContract(
  definition: {
    readonly runtimeKind: unknown;
    readonly behavior: unknown;
  },
  path: string
): void {
  if (
    typeof definition.runtimeKind !== "string" ||
    !Object.hasOwn(
      BEHAVIOR_BY_RUNTIME_KIND,
      definition.runtimeKind
    )
  ) {
    throw new Error(
      `${path}.runtimeKind has unknown behavior ${String(
        definition.runtimeKind
      )}`
    );
  }
  if (
    typeof definition.behavior !== "string" ||
    !BUILDING_BEHAVIORS.has(definition.behavior)
  ) {
    throw new Error(
      `${path}.behavior has unknown behavior ${String(
        definition.behavior
      )}`
    );
  }
  const runtimeKind =
    definition.runtimeKind as BuildingDefinitionRuntimeKind;
  const expected = expectedBuildingBehavior(runtimeKind);
  if (
    definition.behavior !== expected &&
    !(
      runtimeKind === "passive" &&
      (
        definition.behavior === "passive.infrastructure" ||
        definition.behavior === "passive.era-project"
      )
    )
  ) {
    throw new Error(
      `${path}.behavior ${definition.behavior} does not match runtimeKind ${runtimeKind}; expected ${expected}`
    );
  }
}
