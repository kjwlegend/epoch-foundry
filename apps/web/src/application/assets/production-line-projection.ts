import type { BuildingSnapshot, GridPosition } from "@fluxloom/sim";
import {
  availableFact,
  buildingKey,
  sourceRef,
  unavailableFact,
  type AssetAuthoritativeEdge,
  type AssetDiagnosticStatus,
  type AssetHeldItem,
  type AssetLineEndpoint,
  type AssetLinePortPath,
  type AssetLineRecord,
  type AssetProjectionInput
} from "./asset-module-model";

interface LinePath {
  readonly buildingKeys: readonly string[];
  readonly edges: readonly AssetAuthoritativeEdge[];
}

class DeterministicUnionFind {
  private readonly parent = new Map<string, string>();

  add(key: string): void {
    if (!this.parent.has(key)) this.parent.set(key, key);
  }

  find(key: string): string {
    const parent = this.parent.get(key);
    if (parent === undefined) {
      this.add(key);
      return key;
    }
    if (parent === key) return key;
    const root = this.find(parent);
    this.parent.set(key, root);
    return root;
  }

  union(left: string, right: string): void {
    const leftRoot = this.find(left);
    const rightRoot = this.find(right);
    if (leftRoot === rightRoot) return;
    const parent = asciiCompare(leftRoot, rightRoot) <= 0 ? leftRoot : rightRoot;
    const child = parent === leftRoot ? rightRoot : leftRoot;
    this.parent.set(child, parent);
  }
}

export async function projectProductionLines(
  input: AssetProjectionInput,
  previous: readonly AssetLineRecord[] = []
): Promise<readonly AssetLineRecord[]> {
  const buildings = [...input.snapshot.buildings].sort(compareBuildings);
  const byKey = new Map(buildings.map((building) => [buildingKey(building), building]));
  const edges = [...input.authoritativeEdges].sort(compareEdges);
  const outgoing = groupEdges(edges, (edge) => edge.sourceKey);
  const incoming = groupEdges(edges, (edge) => edge.targetKey);
  const functionalKeys = new Set(buildings.filter((building) => building.kind !== "belt")
    .map(buildingKey));
  for (const edge of edges) {
    if (!byKey.has(edge.targetKey)) functionalKeys.add(edge.targetKey);
  }

  const unionFind = new DeterministicUnionFind();
  for (const key of byKey.keys()) unionFind.add(key);
  for (const edge of edges) {
    if (byKey.has(edge.targetKey)) unionFind.union(edge.sourceKey, edge.targetKey);
  }

  const paths: LinePath[] = [];
  const coveredEdgeKeys = new Set<string>();
  for (const building of buildings.filter((candidate) => candidate.kind !== "belt")) {
    const key = buildingKey(building);
    if (building.kind === "tuner") {
      const processorEdges = uniqueEdges([
        ...traceIncoming(key, incoming, byKey, functionalKeys),
        ...traceOutgoing(key, outgoing, byKey, functionalKeys)
      ]);
      paths.push(pathFromEdges(key, processorEdges));
      processorEdges.forEach((edge) => coveredEdgeKeys.add(edgeKey(edge)));
      continue;
    }
    const outgoingPaths = traceOutgoingPaths(key, outgoing, byKey, functionalKeys);
    if (outgoingPaths.length === 0) paths.push({ buildingKeys: [key], edges: [] });
    for (const path of outgoingPaths) {
      paths.push(path);
      path.edges.forEach((edge) => coveredEdgeKeys.add(edgeKey(edge)));
    }
  }

  for (const receiverKey of [...functionalKeys].filter((key) => !byKey.has(key))
    .sort(asciiCompare)) {
    const receiverPaths = traceIncomingPaths(receiverKey, incoming, byKey, functionalKeys);
    for (const path of receiverPaths) {
      if (path.edges.every((edge) => coveredEdgeKeys.has(edgeKey(edge)))) continue;
      paths.push(path);
      path.edges.forEach((edge) => coveredEdgeKeys.add(edgeKey(edge)));
    }
  }

  const remaining = edges.filter((edge) => !coveredEdgeKeys.has(edgeKey(edge)));
  const remainingByRoot = new Map<string, AssetAuthoritativeEdge[]>();
  for (const edge of remaining) {
    const root = unionFind.find(edge.sourceKey);
    const group = remainingByRoot.get(root) ?? [];
    group.push(edge);
    remainingByRoot.set(root, group);
  }
  for (const group of [...remainingByRoot.values()].sort((left, right) =>
    compareEdges(left[0]!, right[0]!))) {
    paths.push(pathFromEdges(group[0]!.sourceKey, group));
  }

  const isolatedBelts = buildings.filter((building) => building.kind === "belt" &&
    !(outgoing.get(buildingKey(building))?.length) &&
    !(incoming.get(buildingKey(building))?.length));
  for (const building of isolatedBelts) {
    paths.push({ buildingKeys: [buildingKey(building)], edges: [] });
  }

  const previousKeyByCanonical = new Map(previous.map((line) => [
    lineCanonical(line.domain, line.endpointKeys, line.orderedPortPaths),
    line.projectionKey
  ]));
  const records = await Promise.all(paths.map((path) =>
    projectPath(input, path, byKey, unionFind, previousKeyByCanonical)
  ));
  return records.sort(compareLines);
}

export async function sha256ProjectionKey(canonical: string): Promise<string> {
  if (typeof crypto === "undefined" || !crypto.subtle) {
    throw new Error("Asset line projection requires Web Crypto SHA-256");
  }
  const bytes = new TextEncoder().encode(canonical);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await crypto.subtle.digest("SHA-256", copy);
  const hex = [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return `asset-line.v1.sha256:${hex}`;
}

export function lengthPrefixedCanonical(parts: readonly string[]): string {
  return parts.map((part) => `${new TextEncoder().encode(part).byteLength}:${part}`)
    .join("");
}

function traceOutgoingPaths(
  startKey: string,
  outgoing: ReadonlyMap<string, readonly AssetAuthoritativeEdge[]>,
  byKey: ReadonlyMap<string, BuildingSnapshot>,
  functionalKeys: ReadonlySet<string>
): LinePath[] {
  const startingEdges = outgoing.get(startKey) ?? [];
  return startingEdges.map((edge) => {
    const traced = traceOneOutgoing(edge, outgoing, byKey, functionalKeys);
    return pathFromEdges(startKey, traced);
  });
}

function traceOutgoing(
  startKey: string,
  outgoing: ReadonlyMap<string, readonly AssetAuthoritativeEdge[]>,
  byKey: ReadonlyMap<string, BuildingSnapshot>,
  functionalKeys: ReadonlySet<string>
): AssetAuthoritativeEdge[] {
  return traceOutgoingPaths(startKey, outgoing, byKey, functionalKeys)
    .flatMap((path) => path.edges);
}

function traceOneOutgoing(
  first: AssetAuthoritativeEdge,
  outgoing: ReadonlyMap<string, readonly AssetAuthoritativeEdge[]>,
  byKey: ReadonlyMap<string, BuildingSnapshot>,
  functionalKeys: ReadonlySet<string>
): AssetAuthoritativeEdge[] {
  const result: AssetAuthoritativeEdge[] = [];
  const visited = new Set<string>();
  let edge: AssetAuthoritativeEdge | undefined = first;
  while (edge && !visited.has(edgeKey(edge))) {
    visited.add(edgeKey(edge));
    result.push(edge);
    if (functionalKeys.has(edge.targetKey) || !byKey.has(edge.targetKey)) break;
    const candidates: readonly AssetAuthoritativeEdge[] =
      outgoing.get(edge.targetKey) ?? [];
    if (candidates.length !== 1) break;
    edge = candidates[0];
  }
  return result;
}

function traceIncomingPaths(
  endKey: string,
  incoming: ReadonlyMap<string, readonly AssetAuthoritativeEdge[]>,
  byKey: ReadonlyMap<string, BuildingSnapshot>,
  functionalKeys: ReadonlySet<string>
): LinePath[] {
  return (incoming.get(endKey) ?? []).map((edge) => {
    const traced = traceOneIncoming(edge, incoming, byKey, functionalKeys);
    return pathFromEdges(endKey, traced);
  });
}

function traceIncoming(
  endKey: string,
  incoming: ReadonlyMap<string, readonly AssetAuthoritativeEdge[]>,
  byKey: ReadonlyMap<string, BuildingSnapshot>,
  functionalKeys: ReadonlySet<string>
): AssetAuthoritativeEdge[] {
  return traceIncomingPaths(endKey, incoming, byKey, functionalKeys)
    .flatMap((path) => path.edges);
}

function traceOneIncoming(
  first: AssetAuthoritativeEdge,
  incoming: ReadonlyMap<string, readonly AssetAuthoritativeEdge[]>,
  byKey: ReadonlyMap<string, BuildingSnapshot>,
  functionalKeys: ReadonlySet<string>
): AssetAuthoritativeEdge[] {
  const reversed: AssetAuthoritativeEdge[] = [];
  const visited = new Set<string>();
  let edge: AssetAuthoritativeEdge | undefined = first;
  while (edge && !visited.has(edgeKey(edge))) {
    visited.add(edgeKey(edge));
    reversed.push(edge);
    if (functionalKeys.has(edge.sourceKey) || !byKey.has(edge.sourceKey)) break;
    const candidates: readonly AssetAuthoritativeEdge[] =
      incoming.get(edge.sourceKey) ?? [];
    if (candidates.length !== 1) break;
    edge = candidates[0];
  }
  return reversed.reverse();
}

function pathFromEdges(anchorKey: string, edges: readonly AssetAuthoritativeEdge[]): LinePath {
  const keys = new Set([anchorKey]);
  edges.forEach((edge) => {
    keys.add(edge.sourceKey);
    keys.add(edge.targetKey);
  });
  return { buildingKeys: [...keys].sort(asciiCompare), edges: uniqueEdges(edges) };
}

async function projectPath(
  input: AssetProjectionInput,
  path: LinePath,
  byKey: ReadonlyMap<string, BuildingSnapshot>,
  unionFind: DeterministicUnionFind,
  previousKeyByCanonical: ReadonlyMap<string, string>
): Promise<AssetLineRecord> {
  const buildings = path.buildingKeys.flatMap((key) => {
    const building = byKey.get(key);
    return building ? [building] : [];
  }).sort(compareBuildings);
  const simulationSource = sourceRef(input, "simulation", "snapshot.buildings");
  const diagnosticSource = sourceRef(input, "diagnostic", "inspectOutputPort");
  const contentSource = sourceRef(input, "content", "catalog.recipes");
  const preferenceSource = sourceRef(input, "preference", "pinnedLineKeys");
  const endpoints = projectEndpoints(path, buildings, byKey);
  const endpointKeys = endpoints.map((endpoint) => endpoint.key).sort(asciiCompare);
  const orderedPortPaths = path.edges.map<AssetLinePortPath>((edge) => ({
    sourceKey: edge.sourceKey,
    sourcePortId: edge.sourcePortId,
    targetKey: edge.targetKey,
    status: edge.status
  }));
  const recipes = [...new Set(buildings.flatMap((building) =>
    building.diagnostic.recipeId ? [building.diagnostic.recipeId] : []
  ))].sort(asciiCompare);
  const recipeDefinitions = recipes.map((recipeId) =>
    input.content.recipes.find((recipe) => recipe.id === recipeId)
  ).filter((recipe): recipe is NonNullable<typeof recipe> => recipe !== undefined);
  const inputItemIds = [...new Set(recipeDefinitions.flatMap((recipe) =>
    recipe.input.map((stack) => stack.itemId)
  ))].sort(asciiCompare);
  const outputItemIds = [...new Set([
    ...recipeDefinitions.flatMap((recipe) => recipe.output.map((stack) => stack.itemId)),
    ...path.edges.flatMap((edge) => edge.itemId ? [edge.itemId] : [])
  ])].sort(asciiCompare);
  const domain = projectDomain(input, buildings, outputItemIds, path.edges);
  const canonical = lineCanonical(domain, endpointKeys, orderedPortPaths);
  const projectionKey = previousKeyByCanonical.get(canonical) ??
    await sha256ProjectionKey(canonical);
  const componentRoot = buildings[0] ? unionFind.find(buildingKey(buildings[0])) :
    path.buildingKeys[0] ?? "empty";
  const componentKey = `asset-component.v1:${componentRoot}`;
  const targetKey = `production-line:${projectionKey}`;
  const focus = buildings[0]?.position ?? endpoints[0]?.position;
  const status = projectStatus(buildings, path.edges);
  const evidence = projectStatusEvidence(buildings, path.edges);
  const processors = buildings.filter((building) => building.kind === "tuner");
  const throughput = projectThroughput(input, processors, outputItemIds, path.edges);
  const utilization = projectUtilization(processors);
  const bottleneckReason = firstBottleneckReason(buildings, path.edges);

  return {
    kind: "production-line",
    projectionKey,
    domId: `asset-line-${projectionKey.slice("asset-line.v1.sha256:".length)}`,
    componentKey,
    targetKey,
    domain,
    orderedPortPaths,
    components: availableFact([{
      componentKey,
      buildingKeys: buildings.map(buildingKey),
      endpointKeys
    }], [simulationSource, diagnosticSource]),
    endpointKeys,
    buildingKeys: buildings.map(buildingKey),
    buildingIds: availableFact(
      [...new Set(buildings.map((building) => building.buildingId))].sort(asciiCompare),
      simulationSource
    ),
    recipeIds: availableFact(recipes, [simulationSource, contentSource]),
    inputItemIds: availableFact(inputItemIds, contentSource),
    outputItemIds: availableFact(outputItemIds, [contentSource, diagnosticSource]),
    heldItems: availableFact(projectHeldItems(buildings), simulationSource),
    focusPosition: focus
      ? availableFact(focus, simulationSource)
      : unavailableFact("ambiguous-focus", simulationSource),
    endpoints: availableFact(endpoints, [simulationSource, diagnosticSource]),
    status: status === null
      ? unavailableFact("live-query-unavailable", [simulationSource, diagnosticSource])
      : availableFact(status, [simulationSource, diagnosticSource]),
    statusEvidence: evidence.length === 0
      ? unavailableFact("live-query-unavailable", [simulationSource, diagnosticSource])
      : availableFact(evidence, [simulationSource, diagnosticSource]),
    bottleneck: bottleneckReason
      ? availableFact(bottleneckReason, [simulationSource, diagnosticSource])
      : unavailableFact("not-modeled", [simulationSource, diagnosticSource]),
    throughputPerMinute: throughput === null
      ? unavailableFact("not-modeled", simulationSource)
      : availableFact(throughput, simulationSource),
    utilizationPermille: utilization === null
      ? unavailableFact("not-modeled", simulationSource)
      : availableFact(utilization, simulationSource),
    bufferDurationSeconds: unavailableFact("not-modeled", simulationSource),
    history30m: unavailableFact("history-unavailable", simulationSource),
    pinned: availableFact(input.pinnedLineKeys.has(projectionKey), preferenceSource)
  };
}

function projectEndpoints(
  path: LinePath,
  buildings: readonly BuildingSnapshot[],
  byKey: ReadonlyMap<string, BuildingSnapshot>
): AssetLineEndpoint[] {
  const endpoints: AssetLineEndpoint[] = buildings.flatMap((building) => {
    if (building.kind === "belt") return [];
    return [{
      key: buildingKey(building),
      kind: building.kind === "extractor" ? "extractor" as const
        : building.kind === "tuner" ? "processor" as const : "splitter" as const,
      buildingId: building.buildingId,
      position: building.position
    }];
  });
  for (const edge of path.edges) {
    if (byKey.has(edge.targetKey)) continue;
    const kind = edge.targetKey.startsWith("headquarters:") ? "headquarters" as const
      : edge.targetKey.startsWith("outpost:") ? "outpost" as const
        : "disconnected" as const;
    endpoints.push({ key: edge.targetKey, kind, buildingId: null,
      position: edge.targetPosition });
  }
  if (endpoints.length === 0 && buildings[0]) {
    const anchor = buildings[0];
    endpoints.push({ key: buildingKey(anchor), kind: "disconnected",
      buildingId: anchor.buildingId, position: anchor.position });
  }
  return [...new Map(endpoints.map((endpoint) => [endpoint.key, endpoint])).values()]
    .sort((left, right) => comparePosition(left.position, right.position) ||
      asciiCompare(left.key, right.key));
}

function projectDomain(
  input: AssetProjectionInput,
  buildings: readonly BuildingSnapshot[],
  outputItemIds: readonly string[],
  edges: readonly AssetAuthoritativeEdge[]
): AssetLineRecord["domain"] {
  if (edges.some((edge) => edge.targetKey.startsWith("headquarters:") ||
    edge.targetKey.startsWith("outpost:"))) return "civilization-supply";
  if (buildings.some((building) => building.kind === "tuner")) {
    const outputs = outputItemIds.map((itemId) =>
      input.content.items.find((item) => item.id === itemId)
    );
    return outputs.some((item) => item?.tags.includes("component"))
      ? "component-production" : "material-processing";
  }
  if (buildings.some((building) => building.kind === "extractor")) return "extraction";
  return "logistics";
}

function projectStatus(
  buildings: readonly BuildingSnapshot[],
  edges: readonly AssetAuthoritativeEdge[]
): AssetDiagnosticStatus | null {
  if (buildings.some((building) => building.diagnostic.state === "invalid-input") ||
    edges.some((edge) => edge.reason === "wrong-input-side" ||
      edge.reason === "unsupported-item")) return "invalid-input";
  if (buildings.some((building) => building.diagnostic.state === "blocked-output") ||
    edges.some((edge) => edge.reason === "target-full")) return "blocked";
  if (buildings.some((building) => building.diagnostic.state === "disconnected-output") ||
    edges.some((edge) => edge.status === "disconnected" || edge.reason === "no-receiver")) {
    return "disconnected";
  }
  if (buildings.some((building) => building.diagnostic.state === "waiting-input")) {
    return "waiting-input";
  }
  const runningStates = new Set([
    "ready", "collecting", "regrowing", "deep-extracting", "moving",
    "processing", "ready-to-output"
  ]);
  return buildings.length > 0 && buildings.every((building) =>
    runningStates.has(building.diagnostic.state))
    ? "running" : null;
}

function projectStatusEvidence(
  buildings: readonly BuildingSnapshot[],
  edges: readonly AssetAuthoritativeEdge[]
): string[] {
  return [...new Set([
    ...buildings.map((building) =>
      `building:${buildingKey(building)}:${building.diagnostic.state}:${
        building.diagnostic.reason ?? "none"}`),
    ...edges.map((edge) =>
      `port:${edge.sourceKey}:${edge.sourcePortId}:${edge.status}:${edge.reason ?? "none"}`)
  ])].sort(asciiCompare);
}

function firstBottleneckReason(
  buildings: readonly BuildingSnapshot[],
  edges: readonly AssetAuthoritativeEdge[]
): string | null {
  const status = projectStatus(buildings, edges);
  if (status === "running" || status === null) return null;
  const edge = edges.find((candidate) => candidate.reason !== null ||
    candidate.status === "disconnected");
  if (edge?.reason) return edge.reason;
  const building = buildings.find((candidate) =>
    candidate.diagnostic.state === "invalid-input" ||
    candidate.diagnostic.state === "blocked-output" ||
    candidate.diagnostic.state === "disconnected-output" ||
    candidate.diagnostic.state === "waiting-input");
  return building?.diagnostic.reason ?? building?.diagnostic.state ?? null;
}

function projectThroughput(
  input: AssetProjectionInput,
  processors: readonly BuildingSnapshot[],
  outputItemIds: readonly string[],
  edges: readonly AssetAuthoritativeEdge[]
): number | null {
  if (processors.length === 1) return processors[0]!.diagnostic.currentRatePerMinute;
  if (outputItemIds.length === 1 && edges.some((edge) =>
    edge.targetKey.startsWith("headquarters:"))) {
    return input.snapshot.deliveryRatePerMinuteByItem[outputItemIds[0]!] ?? 0;
  }
  return null;
}

function projectUtilization(processors: readonly BuildingSnapshot[]): number | null {
  if (processors.length !== 1) return null;
  const current = processors[0]!.diagnostic.currentRatePerMinute;
  const theoretical = processors[0]!.diagnostic.theoreticalRatePerMinute;
  return theoretical && theoretical > 0 ? Math.round(current / theoretical * 1_000) : null;
}

function projectHeldItems(buildings: readonly BuildingSnapshot[]): AssetHeldItem[] {
  const held = new Map<string, { amount: number; locations: Set<string> }>();
  for (const building of buildings) {
    const itemIds = heldItemIds(building);
    for (const itemId of itemIds) {
      const current = held.get(itemId) ?? { amount: 0, locations: new Set<string>() };
      current.amount += 1;
      current.locations.add(buildingKey(building));
      held.set(itemId, current);
    }
  }
  return [...held.entries()].sort(([left], [right]) => asciiCompare(left, right))
    .map(([itemId, value]) => ({
      itemId,
      amount: value.amount,
      locationCount: value.locations.size
    }));
}

function heldItemIds(building: BuildingSnapshot): readonly string[] {
  if (building.kind === "extractor") {
    return building.outputQueue.map((item) => item.itemId);
  }
  if (building.kind === "splitter-four-phase") {
    return [building.inputLeftItem, building.inputRightItem]
      .flatMap((item) => item ? [item.itemId] : []);
  }
  if (building.kind === "passive") return [];
  return building.item ? [building.item.itemId] : [];
}

function groupEdges(
  edges: readonly AssetAuthoritativeEdge[],
  keyOf: (edge: AssetAuthoritativeEdge) => string
): ReadonlyMap<string, readonly AssetAuthoritativeEdge[]> {
  const groups = new Map<string, AssetAuthoritativeEdge[]>();
  for (const edge of edges) {
    const key = keyOf(edge);
    const group = groups.get(key) ?? [];
    group.push(edge);
    groups.set(key, group);
  }
  return groups;
}

function uniqueEdges(edges: readonly AssetAuthoritativeEdge[]): AssetAuthoritativeEdge[] {
  return [...new Map(edges.map((edge) => [edgeKey(edge), edge])).values()]
    .sort(compareEdges);
}

function edgeKey(edge: AssetAuthoritativeEdge): string {
  return lengthPrefixedCanonical([
    edge.sourceKey, edge.sourcePortId, edge.targetKey, edge.status
  ]);
}

function lineCanonical(
  domain: AssetLineRecord["domain"],
  endpointKeys: readonly string[],
  paths: readonly AssetLinePortPath[]
): string {
  return lengthPrefixedCanonical([
    domain,
    ...endpointKeys,
    ...paths.flatMap((edge) => [
      edge.sourceKey, edge.sourcePortId, edge.targetKey
    ])
  ]);
}

function compareLines(left: AssetLineRecord, right: AssetLineRecord): number {
  return asciiCompare(left.domain, right.domain) ||
    compareFactPosition(left.focusPosition, right.focusPosition) ||
    asciiCompare(left.projectionKey, right.projectionKey);
}

function compareFactPosition(
  left: AssetLineRecord["focusPosition"],
  right: AssetLineRecord["focusPosition"]
): number {
  if (left.status !== "available") return right.status === "available" ? 1 : 0;
  if (right.status !== "available") return -1;
  return comparePosition(left.value, right.value);
}

function compareBuildings(left: BuildingSnapshot, right: BuildingSnapshot): number {
  return comparePosition(left.position, right.position) ||
    asciiCompare(left.buildingId, right.buildingId);
}

function compareEdges(left: AssetAuthoritativeEdge, right: AssetAuthoritativeEdge): number {
  return asciiCompare(left.sourceKey, right.sourceKey) ||
    asciiCompare(left.sourcePortId, right.sourcePortId) ||
    asciiCompare(left.targetKey, right.targetKey);
}

function comparePosition(left: GridPosition, right: GridPosition): number {
  return left.y - right.y || left.x - right.x;
}

export function asciiCompare(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
