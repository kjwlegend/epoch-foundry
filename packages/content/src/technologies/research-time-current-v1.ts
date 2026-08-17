import type { TechnologyId } from "@fluxloom/sim";

export const RESEARCH_TIME_SAVE_SEMANTICS_CURRENT_V1_SHA256 =
  "d533f5b147d87e6eba3b1f1f31fa0578ac84e32ae867f4e0a4148df784c7fb6a";

export const CURRENT_RESEARCH_DURATION_TICKS = Object.freeze({
  "technology.fireseed.gather.01-habitat-reading": 600,
  "technology.fireseed.gather.02-hand-sampling": 800,
  "technology.fireseed.gather.03-forestry": 1000,
  "technology.fireseed.gather.04-shallow-extraction": 1200,
  "technology.fireseed.gather.05-resource-marking": 1600,
  "technology.fireseed.basic-construction": 1200,
  "technology.fireseed.build.02-single-line-transport": 1600,
  "technology.fireseed.build.03-timber-structure": 2000,
  "technology.frontier.gather.01-surface-prospecting": 1800,
  "technology.frontier.gather.02-iron-recognition": 2400,
  "technology.frontier.gather.03-limestone-quarrying": 3000,
  "technology.frontier.gather.04-quartz-screening": 3600,
  "technology.frontier.gather.05-sulfur-clay-handling": 4800,
  "technology.frontier.gather.06-hardwood-management": 6000,
  "technology.frontier.gather.07-frontier-resource-atlas": 7200,
  "technology.frontier.build.01-buffered-transport": 1800,
  "technology.frontier.build.02-flow-splitting": 2400,
  "technology.frontier.build.03-roadbed-engineering": 3000,
  "technology.frontier.build.04-settlement-framing": 3600,
  "technology.frontier.build.05-service-conduits": 4800,
  "technology.frontier.build.06-regional-storage": 6000,
  "technology.frontier.build.07-settlement-engineering": 7200,
  "technology.frontier.research.01-ore-refining": 1800,
  "technology.frontier.research.02-lime-burning": 2400,
  "technology.frontier.research.03-glass-forming": 3000,
  "technology.frontier.research.04-mechanical-design": 3600,
  "technology.frontier.research.05-bearings-and-fasteners": 4800,
  "technology.frontier.research.06-water-machinery": 6000,
  "technology.frontier.research.07-frontier-process-integration": 7200
} satisfies Readonly<Record<TechnologyId, number>>);

export function currentResearchDurationTicks(
  technologyId: TechnologyId
): number | null {
  return CURRENT_RESEARCH_DURATION_TICKS[
    technologyId as keyof typeof CURRENT_RESEARCH_DURATION_TICKS
  ] ?? null;
}
