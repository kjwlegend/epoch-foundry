export const RESEARCH_CORE_VISIBLE_PORT_LENGTH = 14;

export interface ResearchCoreVisiblePortModel {
  readonly direction: "east" | "south" | "west" | "north";
  readonly startX: number;
  readonly startY: number;
  readonly endX: number;
  readonly endY: number;
}

/**
 * Projects the final four receiver throats drawn above all analysis hardware.
 * These are presentation-only coordinates and never change delivery rules.
 */
export function projectResearchCoreVisiblePorts(
  centerX: number,
  centerY: number,
  proceduralBase: boolean
): readonly ResearchCoreVisiblePortModel[] {
  const start = proceduralBase ? 23 : 40;
  const end = start + RESEARCH_CORE_VISIBLE_PORT_LENGTH;
  return ([
    ["east", 1, 0],
    ["south", 0, 1],
    ["west", -1, 0],
    ["north", 0, -1]
  ] as const).map(([direction, dx, dy]) => ({
    direction,
    startX: centerX + dx * start,
    startY: centerY + dy * start,
    endX: centerX + dx * end,
    endY: centerY + dy * end
  }));
}
