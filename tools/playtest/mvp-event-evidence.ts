import {
  MVP_EVENT_SEQUENCE,
  type MvpEventEvidence,
  type MvpEventPathEvidence
} from "./mvp-era-transition-contract";
import type { RequirementObservation } from "./mvp-evidence-assertions";

export function observeEventSequence(
  observation: RequirementObservation,
  events: readonly MvpEventEvidence[],
  label: string
): void {
  if (events.length !== MVP_EVENT_SEQUENCE.length) {
    observation.missing.push(`${label} event sequence`);
    return;
  }
  let previousSequenceInTick: number | null = null;
  for (const [index, expectedType] of MVP_EVENT_SEQUENCE.entries()) {
    const event = events[index];
    if (!event || event.type !== expectedType) {
      observation.violations.push(`${label} event order at index=${index}`);
      continue;
    }
    if (!event.eventId || event.tick === null || event.sequenceInTick === null) {
      observation.missing.push(
        `${label} eventId/tick/sequenceInTick at index=${index}`
      );
    } else if (
      previousSequenceInTick !== null &&
      event.sequenceInTick <= previousSequenceInTick
    ) {
      observation.violations.push(
        `${label} sequenceInTick is not strictly increasing at index=${index}`
      );
    }
    if (event.sequenceInTick !== null) previousSequenceInTick = event.sequenceInTick;
  }
  const ticks = events.map(({ tick }) => tick);
  if (!ticks.every((tick) => tick !== null && tick === ticks[0])) {
    observation.violations.push(`${label} events are not same-tick`);
  }
}

export function evaluateEventPathStability(
  observation: RequirementObservation,
  paths: readonly MvpEventPathEvidence[]
): void {
  if (paths.length === 0) return;
  const signatures = paths.map(({ events }) => eventSignature(events));
  if (!signatures.every((signature) => signature === signatures[0])) {
    observation.violations.push(
      "eventId/tick/sequenceInTick changed across replay paths"
    );
  }
}

export function sameEvents(
  left: readonly MvpEventEvidence[],
  right: readonly MvpEventEvidence[]
): boolean {
  return eventSignature(left) === eventSignature(right);
}

export function eventSignature(
  events: readonly MvpEventEvidence[]
): string {
  return JSON.stringify(
    events.map(({ type, eventId, tick, sequenceInTick }) => ({
      type,
      eventId,
      tick,
      sequenceInTick
    }))
  );
}
