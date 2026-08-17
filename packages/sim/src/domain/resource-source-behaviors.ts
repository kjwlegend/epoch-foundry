import type {
  ResourceExtractionProfile,
  ResourceSourceBehaviorId,
  ResourceSourceState,
  SimResourceNodeDefinition
} from "./simulation-model";

export const RESOURCE_SOURCE_BEHAVIOR_IDS = Object.freeze([
  "source.continuous",
  "source.renewing-batch",
  "source.fixed-batch",
  "source.deep"
] as const satisfies readonly ResourceSourceBehaviorId[]);

interface ResourceSourceAdvanceResult {
  readonly state: ResourceSourceState;
  readonly producedAmount: number;
}

export function createResourceSourceState(
  _definition: SimResourceNodeDefinition
): ResourceSourceState {
  return { cycleTicks: 0 };
}

export function advanceResourceSource(
  state: ResourceSourceState,
  definition: SimResourceNodeDefinition,
  profile: ResourceExtractionProfile,
  outputCapacity: number,
  effectiveIntervalTicks: number = profile.intervalTicks
): ResourceSourceAdvanceResult {
  const current = validateResourceSourceState(
    state,
    definition,
    profile
  );
  if (!Number.isInteger(outputCapacity) || outputCapacity < 0) {
    throw new Error("resource source outputCapacity is invalid");
  }
  if (
    !Number.isSafeInteger(effectiveIntervalTicks) ||
    effectiveIntervalTicks < 1 ||
    effectiveIntervalTicks > profile.intervalTicks
  ) {
    throw new Error("resource source effectiveIntervalTicks is invalid");
  }

  const available = profile.outputAmount;
  if (outputCapacity < available) {
    return { state: current, producedAmount: 0 };
  }

  const cycleTicks = current.cycleTicks + 1;
  if (cycleTicks < effectiveIntervalTicks) {
    return {
      state: { ...current, cycleTicks },
      producedAmount: 0
    };
  }

  return {
    state: {
      cycleTicks: cycleTicks - effectiveIntervalTicks
    },
    producedAmount: available
  };
}

export function validateResourceSourceState(
  state: ResourceSourceState,
  definition: SimResourceNodeDefinition,
  profile?: ResourceExtractionProfile
): ResourceSourceState {
  if (!Number.isInteger(state.cycleTicks) || state.cycleTicks < 0) {
    throw new Error(
      `${definition.id}.state.cycleTicks is invalid`
    );
  }
  if (
    profile &&
    state.cycleTicks >= profile.intervalTicks
  ) {
    throw new Error(
      `${definition.id}.state.cycleTicks must be less than intervalTicks`
    );
  }
  return { cycleTicks: state.cycleTicks };
}
