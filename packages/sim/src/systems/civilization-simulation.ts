import type { CivilizationDefinitionPort, CivilizationScenarioInitialization } from "../domain/civilization-definition";
import type {
  CivilizationCommand,
  CivilizationCommandFailureReason,
  CivilizationCommandResult,
  CivilizationEvent,
  CivilizationEventEnvelope,
  CivilizationSnapshot,
  CivilizationState,
  CivilizationTechnologyId,
  ConstructionProjectId,
  EraId,
  SupplyTargetId,
  TargetedDeliveryResultOrFailure
} from "../domain/civilization-model";
import { authorizeConstruction, contributeToProject, advanceConstruction, findProjectByTarget } from "./civilization-construction";
import { authorizeEraTransition, refreshEraQualification } from "./civilization-era";
import { projectSnapshot } from "./civilization-queries";
import { acceptSustainedDelivery, advanceSupply, normalizeSupplyTarget } from "./civilization-supply";
import { cloneCivilizationState, createCivilizationState, type MutableCivilizationState } from "./civilization-state";
import { validateCivilizationDefinition } from "./civilization-definition-validation";
import { isValidatedCivilizationState, validateCivilizationState, type ValidatedCivilizationState } from "./civilization-state-validation";

const EMPTY_EVENTS: readonly [] = [];

interface MutationSuccess {
  readonly ok: true;
  readonly state: MutableCivilizationState;
  readonly events: readonly CivilizationEvent[];
}

interface MutationFailure {
  readonly ok: false;
  readonly reason: CivilizationCommandFailureReason;
}

type Mutation = MutationSuccess | MutationFailure;

/** Deterministic civilization facade. Product values enter only through the definition port. */
export class CivilizationSimulation {
  private stateValue: CivilizationState;
  private bufferedEvents: CivilizationEventEnvelope[] = [];

  constructor(
    private readonly definition: CivilizationDefinitionPort,
    seed: number,
    initialization?: CivilizationScenarioInitialization
  ) {
    validateCivilizationDefinition(definition);
    this.stateValue = createCivilizationState(seed, definition, initialization);
  }

  static fromValidatedState(
    definition: CivilizationDefinitionPort,
    state: ValidatedCivilizationState
  ): CivilizationSimulation {
    const simulation = new CivilizationSimulation(definition, state.seed);
    if (!isValidatedCivilizationState(state, definition)) {
      throw new Error("Civilization restore requires validator output");
    }
    const revalidated = validateCivilizationState(state, definition);
    simulation.stateValue = cloneCivilizationState(revalidated);
    return simulation;
  }

  static fromScenarioInitialization(
    definition: CivilizationDefinitionPort,
    seed: number,
    initialization: CivilizationScenarioInitialization
  ): CivilizationSimulation {
    return new CivilizationSimulation(definition, seed, initialization);
  }

  get tick(): number {
    return this.stateValue.tick;
  }

  get nextEventId(): number {
    return this.stateValue.nextEventId;
  }

  state(): CivilizationState {
    return cloneCivilizationState(this.stateValue);
  }

  snapshot(): CivilizationSnapshot {
    return projectSnapshot(this.stateValue, this.definition);
  }

  requirements(): CivilizationSnapshot["requirements"] {
    return this.snapshot().requirements;
  }

  supplyTarget(targetId: SupplyTargetId): CivilizationSnapshot["supplyTargets"][number] | null {
    return this.snapshot().supplyTargets.find((target) => target.targetId === targetId) ?? null;
  }

  authorizeConstruction(
    projectId: ConstructionProjectId,
    targetId: SupplyTargetId
  ): CivilizationCommandResult {
    return this.applyCommand({ type: "construction.authorize", projectId, targetId });
  }

  authorizeEraTransition(
    fromEraId: EraId = this.definition.transition.fromEraId,
    toEraId: EraId = this.definition.transition.toEraId
  ): CivilizationCommandResult {
    return this.applyCommand({ type: "era.transition-authorize", fromEraId, toEraId });
  }

  acceptTargetedDelivery(
    targetId: SupplyTargetId,
    itemId: string,
    amount = 1
  ): TargetedDeliveryResultOrFailure {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return this.deliveryFailure("invalid-delivery-amount");
    }
    const working = cloneCivilizationState(this.stateValue) as MutableCivilizationState;
    const events: CivilizationEvent[] = [];
    const project = findProjectByTarget(working, targetId);
    const result = project
      ? contributeToProject(working, targetId, itemId, amount)
      : acceptSustainedDelivery(working, this.definition, targetId, itemId, amount);
    if (!result.ok) return this.deliveryFailure(result.reason);
    events.push({
      type: "item.delivered",
      targetId,
      itemId: itemId as CivilizationState["supplyTargets"][number]["itemId"],
      amount
    });
    this.commit(working, events);
    return {
      ok: true,
      events: this.lastEvents(events),
      snapshot: this.snapshot()
    };
  }

  tickSteps(count: number): void {
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new Error("Civilization tick count must be a non-negative integer");
    }
    if (!Number.isSafeInteger(this.stateValue.tick + count)) {
      throw new Error("Civilization tick count exceeds the safe range");
    }
    for (let index = 0; index < count; index += 1) this.tickOnce();
  }

  drainEvents(): readonly CivilizationEventEnvelope[] {
    const events = this.bufferedEvents;
    this.bufferedEvents = [];
    return events;
  }

  normalizeForSave(): CivilizationState {
    const normalized = cloneCivilizationState(this.stateValue) as MutableCivilizationState;
    normalized.supplyTargets = normalized.supplyTargets.map((target) =>
      normalizeSupplyTarget(target, normalized.tick)
    );
    return normalized;
  }

  private applyCommand(command: CivilizationCommand): CivilizationCommandResult {
    const working = cloneCivilizationState(this.stateValue) as MutableCivilizationState;
    const events: CivilizationEvent[] = [];
    const result = this.applyInternalCommand(working, command, events);
    if (!result.ok) {
      return {
        ok: false,
        reason: result.reason,
        events: EMPTY_EVENTS,
        snapshot: this.snapshot()
      };
    }
    this.commit(working, events);
    return { ok: true, events: this.lastEvents(events), snapshot: this.snapshot() };
  }

  private applyInternalCommand(
    state: MutableCivilizationState,
    command: CivilizationCommand,
    events: CivilizationEvent[]
  ): Mutation {
    if (command.type === "construction.authorize") {
      const result = authorizeConstruction(
        state,
        this.definition,
        command.projectId,
        command.targetId
      );
      return result.ok
        ? { ok: true, state, events }
        : result;
    }
    const result = authorizeEraTransition(
      state,
      this.definition,
      command.fromEraId,
      command.toEraId,
      events
    );
    return result.ok ? { ok: true, state, events } : result;
  }

  private tickOnce(): void {
    const working = cloneCivilizationState(this.stateValue) as MutableCivilizationState;
    working.tick += 1;
    const events: CivilizationEvent[] = [];
    advanceSupply(working, this.definition, events);
    advanceConstruction(working, this.definition, events);
    refreshEraQualification(working, this.definition, events);
    this.commit(working, events);
  }

  private commit(
    state: MutableCivilizationState,
    events: readonly CivilizationEvent[]
  ): void {
    const envelopes: CivilizationEventEnvelope[] = [];
    for (const [sequenceInTick, event] of events.entries()) {
      envelopes.push({
        eventId: state.nextEventId,
        tick: state.tick,
        sequenceInTick,
        event
      });
      state.nextEventId += 1;
    }
    this.stateValue = state;
    this.bufferedEvents.push(...envelopes);
    this.lastCommitEvents = envelopes;
  }

  private lastCommitEvents: readonly CivilizationEventEnvelope[] = [];

  private lastEvents(
    events: readonly CivilizationEvent[]
  ): readonly CivilizationEventEnvelope[] {
    if (events.length !== this.lastCommitEvents.length) {
      throw new Error("Civilization event commit length mismatch");
    }
    return this.lastCommitEvents;
  }

  private deliveryFailure(reason: CivilizationCommandFailureReason): TargetedDeliveryResultOrFailure {
    return { ok: false, reason, events: EMPTY_EVENTS, snapshot: this.snapshot() };
  }
}

export type { CivilizationTechnologyId };
