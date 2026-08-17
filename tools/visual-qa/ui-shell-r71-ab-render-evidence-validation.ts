const RENDER_EDGE_KEYS = [
  "toolDock",
  "firstControl",
  "lastControl"
] as const;
const EDGE_COORDINATES = ["left", "top", "right", "bottom"] as const;

export function validateUiShellR71AbRenderEvidence(
  value: unknown,
  label: string
): void {
  invariant(
    Array.isArray(value) && value.length === 3,
    `${label}: three-stage render evidence differs`
  );
  const observations = value.map((entry, index) => {
    const observation = exactRecord(entry, [
      "deviceScaleFactor",
      "toolDockDescendantHoverCount",
      "transforms",
      "hardCornerBorderRadii",
      "edges"
    ], `${label}: render observation ${index + 1}`);
    const transforms = exactRecord(observation.transforms, [
      "catalogToggle",
      "rotateButton"
    ], `${label}: render transforms`);
    const hardCorners = exactRecord(
      observation.hardCornerBorderRadii,
      ["brandSigil", "catalogToggle", "toolButton", "rotateButton"],
      `${label}: production hard corners`
    );
    invariant(
      observation.deviceScaleFactor === 1 &&
        observation.toolDockDescendantHoverCount === 0 &&
        transforms.catalogToggle === "none" &&
        transforms.rotateButton === "none" &&
        Object.values(hardCorners).every((radius) => radius === "0px"),
      `${label}: hover, transform, hard corner, or DPR render evidence differs`
    );
    const edges = exactRecord(
      observation.edges,
      [...RENDER_EDGE_KEYS],
      `${label}: render edges`
    );
    for (const key of RENDER_EDGE_KEYS) {
      validateEdge(edges[key], `${label}: ${key}`);
    }
    return observation;
  });
  invariant(
    observations.every((observation) =>
      canonical(observation) === canonical(observations[0])
    ),
    `${label}: beforeWarm/afterWarm/afterFinal render evidence differs`
  );
}

function validateEdge(value: unknown, label: string): void {
  const edge = exactRecord(value, [
    "descriptor",
    "cssEdges",
    "physicalEdges",
    "integerAligned"
  ], `${label}: edge observation`);
  invariant(nonEmpty(edge.descriptor), `${label}: descriptor is missing`);
  const css = exactRecord(
    edge.cssEdges,
    [...EDGE_COORDINATES],
    `${label}: CSS edges`
  );
  const physical = exactRecord(
    edge.physicalEdges,
    [...EDGE_COORDINATES],
    `${label}: physical edges`
  );
  const aligned = exactRecord(
    edge.integerAligned,
    [...EDGE_COORDINATES],
    `${label}: integer alignment`
  );
  for (const coordinate of EDGE_COORDINATES) {
    invariant(
      finite(css[coordinate]) && physical[coordinate] === css[coordinate] &&
        aligned[coordinate] === Number.isInteger(physical[coordinate]),
      `${label}: ${coordinate} edge evidence differs`
    );
  }
  invariant(
    Number(css.left) <= Number(css.right) &&
      Number(css.top) <= Number(css.bottom),
    `${label}: edge order differs`
  );
}

function exactRecord(
  value: unknown,
  keys: readonly string[],
  label: string
): Record<string, unknown> {
  invariant(isRecord(value), `${label} must be an object`);
  invariant(
    canonical(Object.keys(value).sort()) === canonical([...keys].sort()),
    `${label} fields differ`
  );
  return value;
}

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (isRecord(value)) {
    return `{${Object.keys(value).sort().map((key) =>
      `${JSON.stringify(key)}:${canonical(value[key])}`
    ).join(",")}}`;
  }
  return JSON.stringify(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
