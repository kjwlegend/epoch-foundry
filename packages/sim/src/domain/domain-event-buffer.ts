import type {
  DomainEvent,
  DomainEventEnvelope
} from "./simulation-model";

const MAX_BUFFERED_EVENTS = 256;

export class DomainEventBuffer {
  private bufferedEvents: DomainEventEnvelope[] = [];
  private nextEventId = 1;
  private sequenceInTick = 0;

  beginTick(): void {
    this.sequenceInTick = 0;
  }

  emit(tick: number, event: DomainEvent): void {
    this.bufferedEvents.push({
      eventId: this.nextEventId,
      tick,
      sequenceInTick: this.sequenceInTick,
      event
    });
    this.nextEventId += 1;
    this.sequenceInTick += 1;
    if (this.bufferedEvents.length > MAX_BUFFERED_EVENTS) {
      this.bufferedEvents.splice(
        0,
        this.bufferedEvents.length - MAX_BUFFERED_EVENTS
      );
    }
  }

  drain(): readonly DomainEventEnvelope[] {
    const events = this.bufferedEvents;
    this.bufferedEvents = [];
    return events;
  }

  clear(): void {
    this.bufferedEvents = [];
  }
}
