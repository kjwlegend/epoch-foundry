import type { SimulationSummarySnapshot } from "@fluxloom/sim";

const HINT_THRESHOLDS_MS = [
  15_000,
  30_000,
  45_000,
  60_000
] as const;

export class TutorialCoordinator {
  private stepId: string;
  private stepStartedAt: number;

  constructor(snapshot: SimulationSummarySnapshot, now: number) {
    this.stepId = snapshot.progression.tutorialStepId;
    this.stepStartedAt = now;
  }

  reset(snapshot: SimulationSummarySnapshot, now: number): void {
    this.stepId = snapshot.progression.tutorialStepId;
    this.stepStartedAt = now;
  }

  hintLevel(
    snapshot: SimulationSummarySnapshot,
    now: number
  ): 0 | 1 | 2 | 3 | 4 {
    if (snapshot.progression.tutorialStepId !== this.stepId) {
      this.reset(snapshot, now);
      return 0;
    }
    const elapsed = now - this.stepStartedAt;
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    for (const threshold of HINT_THRESHOLDS_MS) {
      if (elapsed >= threshold) {
        level = (level + 1) as 1 | 2 | 3 | 4;
      }
    }
    return level;
  }
}
