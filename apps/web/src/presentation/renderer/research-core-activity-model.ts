export const RESEARCH_CORE_ASSAY_THRESHOLD = 20;
export const RESEARCH_CORE_ASSAY_STATION_COUNT = 5;

export interface ResearchCoreActivityModel {
  readonly assayActive: boolean;
  readonly intensity: number;
  /** Scanner motion only; it never advances simulation or progression. */
  readonly scanPhaseRadians: number;
  readonly armSweepRadians: number;
  /** Identifies the instrument station being scanned, not an item type. */
  readonly activeStationIndex: number | null;
}

/**
 * Projects presentation-only research-core feedback from an existing,
 * observable delivery total. The ring communicates that the core has entered
 * sustained analysis; it never claims item diversity or invents an unlock.
 */
export function projectResearchCoreActivity(
  delivered: number,
  simulationTick: number,
  reducedMotion: boolean
): ResearchCoreActivityModel {
  if (!Number.isSafeInteger(delivered) || delivered < 0) {
    throw new Error(
      "Research core delivery total must be a non-negative integer"
    );
  }
  if (!Number.isInteger(simulationTick) || simulationTick < 0) {
    throw new Error("Research core tick must be a non-negative integer");
  }
  const assayActive = delivered >= RESEARCH_CORE_ASSAY_THRESHOLD;
  const scanPhaseRadians =
    assayActive && !reducedMotion
      ? ((simulationTick % 600) / 600) * Math.PI * 2
      : 0;
  return {
    assayActive,
    intensity: assayActive
      ? Math.min(
          1,
          0.72 +
            (delivered - RESEARCH_CORE_ASSAY_THRESHOLD) / 50
        )
      : 0,
    scanPhaseRadians,
    armSweepRadians:
      assayActive && !reducedMotion
        ? Math.sin(scanPhaseRadians) * 0.18
        : 0,
    activeStationIndex: assayActive
      ? reducedMotion
        ? 2
        : Math.floor(
            ((simulationTick % 600) / 600) *
              RESEARCH_CORE_ASSAY_STATION_COUNT
          )
      : null
  };
}
