import type {
  GridOffset,
  RelativePortDefinition,
  SimBuildingDefinition
} from "./simulation-model";

export function validateSplitterFootprint(
  definition: SimBuildingDefinition,
  path: string
): void {
  const fourPhase = definition.runtimeKind === "splitter-four-phase";
  const expected = fourPhase
    ? ["0,0", "1,0"]
    : ["0,0"];
  const actual = definition.footprint.map(offsetKey).sort();
  if (!definition.placeable ||
      JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      fourPhase
        ? `${path}.footprint four-phase splitter must be exactly 0,0 and 1,0`
        : `${path}.footprint splitter must be exactly anchor 0,0`
    );
  }
}

export function validateSplitterPorts(
  definition: SimBuildingDefinition,
  path: string,
  footprint: ReadonlySet<string>,
  outputs: readonly RelativePortDefinition[]
): void {
  validateSplitterFootprint(definition, path);
  const fourPhase = definition.runtimeKind === "splitter-four-phase";
  const expectedPortCount = fourPhase ? 4 : 3;
  if (definition.ports.length !== expectedPortCount) {
    throw new Error(
      fourPhase
        ? `${path}.ports four-phase splitter requires input.left/right and output.left/right`
        : `${path}.ports splitter requires exactly input.back, output.left, and output.right`
    );
  }
  const inputs = definition.ports.filter(
    (port) => port.kind === "input"
  );
  if (inputs.length !== (fourPhase ? 2 : 1) || outputs.length !== 2) {
    throw new Error(
      `${path}.ports splitter requires ${fourPhase ? "two" : "one"} input${fourPhase ? "s" : ""} and two outputs`
    );
  }
  if (fourPhase) {
    requireExactSplitterPort(definition.ports, path, "input.left", "input", "back", { right: 0, back: 1 });
    requireExactSplitterPort(definition.ports, path, "input.right", "input", "back", { right: 1, back: 1 });
  } else {
    requireExactSplitterPort(definition.ports, path, "input.back", "input", "back", { right: 0, back: 1 });
  }
  requireExactSplitterPort(
    definition.ports,
    path,
    "output.left",
    "output",
    fourPhase ? "front" : "left",
    { right: fourPhase ? 0 : -1, back: fourPhase ? -1 : 0 }
  );
  requireExactSplitterPort(
    definition.ports,
    path,
    "output.right",
    "output",
    fourPhase ? "front" : "right",
    { right: 1, back: fourPhase ? -1 : 0 }
  );

  const portOffsets = new Set<string>();
  for (const port of definition.ports) {
    const key = offsetKey(port.offset);
    if (footprint.has(key)) {
      throw new Error(
        `${path}.ports(${port.id}).offset is inside footprint`
      );
    }
    if (portOffsets.has(key)) {
      throw new Error(
        `${path}.ports has overlapping offset ${key}`
      );
    }
    portOffsets.add(key);
  }
}

function requireExactSplitterPort(
  ports: readonly RelativePortDefinition[],
  path: string,
  id: "input.back" | "input.left" | "input.right" |
    "output.left" | "output.right",
  kind: RelativePortDefinition["kind"],
  side: RelativePortDefinition["side"],
  offset: GridOffset
): void {
  const port = ports.find((candidate) => candidate.id === id);
  if (!port) {
    throw new Error(`${path}.ports is missing ${id}`);
  }
  if (port.kind !== kind) {
    throw new Error(
      `${path}.ports(${id}).kind must be ${kind}`
    );
  }
  if (port.side !== side) {
    throw new Error(
      `${path}.ports(${id}).side must be ${side}`
    );
  }
  if (
    port.offset.right !== offset.right ||
    port.offset.back !== offset.back
  ) {
    throw new Error(
      `${path}.ports(${id}).offset must be ${offset.right},${offset.back}`
    );
  }
}

function offsetKey(offset: GridOffset): string {
  return `${offset.right},${offset.back}`;
}
