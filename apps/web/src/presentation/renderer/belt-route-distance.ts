import { CELL_SIZE } from "../camera/world-camera";
import {
  createBeltPathGeometry,
  type BeltPathBranch
} from "./belt-path-geometry";
import {
  createBeltPathMetric,
  type BeltPathMetric
} from "./belt-path-metrics";
import type { BeltTopologySegment } from "./belt-topology";

export interface BeltRouteDistanceBranch {
  readonly id: string;
  readonly cellKey: string;
  readonly branchIndex: number;
  readonly routeId: string;
  readonly routeDistanceAtStart: number;
  readonly routeLength: number;
  readonly centerX: number;
  readonly centerY: number;
  readonly metric: BeltPathMetric;
}

export interface BeltRouteDistanceProjection {
  readonly branches: readonly BeltRouteDistanceBranch[];
  readonly branchesByCell: ReadonlyMap<
    string,
    readonly BeltRouteDistanceBranch[]
  >;
}

/**
 * Preserves the effective distance of overlapping branches when a windowed
 * topology expands or shifts with the camera. Newly revealed routes use their
 * deterministic local origin; already visible routes keep their phase.
 */
export function alignBeltRouteDistanceOffsets(
  next: BeltRouteDistanceProjection,
  previous: BeltRouteDistanceProjection | null,
  previousOffsets: ReadonlyMap<string, number> = new Map()
): ReadonlyMap<string, number> {
  const result = new Map<string, number>();
  if (!previous) {
    for (const branch of next.branches) {
      if (!result.has(branch.routeId)) result.set(branch.routeId, 0);
    }
    return result;
  }
  const previousEffectiveDistance = new Map(
    previous.branches.map((branch) => [
      branch.id,
      branch.routeDistanceAtStart +
        (previousOffsets.get(branch.routeId) ?? 0)
    ])
  );
  const previousById = new Map(
    previous.branches.map((branch) => [branch.id, branch])
  );
  const nextRoutes = new Map<string, BeltRouteDistanceBranch[]>();
  for (const branch of next.branches) {
    const current = nextRoutes.get(branch.routeId) ?? [];
    current.push(branch);
    nextRoutes.set(branch.routeId, current);
  }
  for (const [routeId, branches] of nextRoutes) {
    const sorted = [...branches]
      .sort((first, second) => first.id.localeCompare(second.id));
    const overlap =
      sorted.find((branch) => {
        const prior = previousById.get(branch.id);
        return prior && sameBranchGeometry(prior, branch);
      }) ??
      sorted.find(({ id }) => previousEffectiveDistance.has(id));
    result.set(
      routeId,
      overlap
        ? (previousEffectiveDistance.get(overlap.id) ?? 0) -
            overlap.routeDistanceAtStart
        : 0
    );
  }
  return result;
}

function sameBranchGeometry(
  first: BeltRouteDistanceBranch,
  second: BeltRouteDistanceBranch
): boolean {
  const firstBranch = first.metric.branch;
  const secondBranch = second.metric.branch;
  return (
    firstBranch.role === secondBranch.role &&
    firstBranch.start.x === secondBranch.start.x &&
    firstBranch.start.y === secondBranch.start.y &&
    firstBranch.end.x === secondBranch.end.x &&
    firstBranch.end.y === secondBranch.end.y &&
    firstBranch.control?.x === secondBranch.control?.x &&
    firstBranch.control?.y === secondBranch.control?.y
  );
}

interface PendingBranch {
  readonly id: string;
  readonly cellKey: string;
  readonly branchIndex: number;
  readonly centerX: number;
  readonly centerY: number;
  readonly branch: BeltPathBranch;
  readonly metric: BeltPathMetric;
  readonly startNode: string;
  readonly endNode: string;
}

interface AssignedBranch {
  readonly branch: PendingBranch;
  readonly routeId: string;
  readonly distanceAtStart: number;
}

/**
 * Converts cell-local belt paths into stable directed routes. Geometry and arc
 * lengths are rebuilt only when the topology map changes, never per frame.
 * Merges terminate each incoming route and start one deterministic output
 * route, so upstream branches keep their own cadence without claiming extra
 * downstream throughput.
 */
export function projectBeltRouteDistances(
  topology: ReadonlyMap<string, BeltTopologySegment>
): BeltRouteDistanceProjection {
  const pending = createPendingBranches(topology);
  const outgoing = groupByNode(pending, ({ startNode }) => startNode);
  const incoming = groupByNode(pending, ({ endNode }) => endNode);
  const unassigned = new Set(pending.map(({ id }) => id));
  const byId = new Map(pending.map((branch) => [branch.id, branch]));
  const assignments: AssignedBranch[] = [];

  const routeStarts = pending.filter((branch) => {
    const incomingCount = incoming.get(branch.startNode)?.length ?? 0;
    const outgoingCount = outgoing.get(branch.startNode)?.length ?? 0;
    return incomingCount !== 1 || outgoingCount !== 1;
  });
  for (const branch of routeStarts) {
    if (unassigned.has(branch.id)) {
      assignRoute(
        branch,
        outgoing,
        incoming,
        byId,
        unassigned,
        assignments
      );
    }
  }

  // Every remaining edge belongs to a directed 1-in/1-out cycle. The stable
  // lexical minimum edge becomes that cycle's visual origin.
  while (unassigned.size > 0) {
    const firstId = [...unassigned].sort()[0];
    const first = firstId ? byId.get(firstId) : undefined;
    if (!first) break;
    assignRoute(
      first,
      outgoing,
      incoming,
      byId,
      unassigned,
      assignments
    );
  }

  const lengthByRoute = new Map<string, number>();
  for (const assignment of assignments) {
    lengthByRoute.set(
      assignment.routeId,
      Math.max(
        lengthByRoute.get(assignment.routeId) ?? 0,
        assignment.distanceAtStart + assignment.branch.metric.length
      )
    );
  }
  const branches = assignments
    .map(({ branch, routeId, distanceAtStart }) => ({
      id: branch.id,
      cellKey: branch.cellKey,
      branchIndex: branch.branchIndex,
      routeId,
      routeDistanceAtStart: distanceAtStart,
      routeLength: lengthByRoute.get(routeId) ?? branch.metric.length,
      centerX: branch.centerX,
      centerY: branch.centerY,
      metric: branch.metric
    }))
    .sort((first, second) => first.id.localeCompare(second.id));
  const branchesByCell = new Map<
    string,
    BeltRouteDistanceBranch[]
  >();
  for (const branch of branches) {
    const current = branchesByCell.get(branch.cellKey) ?? [];
    current.push(branch);
    branchesByCell.set(branch.cellKey, current);
  }
  return { branches, branchesByCell };
}

function createPendingBranches(
  topology: ReadonlyMap<string, BeltTopologySegment>
): PendingBranch[] {
  const result: PendingBranch[] = [];
  for (const [cellKey, segment] of [...topology.entries()].sort(
    ([left], [right]) => left.localeCompare(right)
  )) {
    const centerX = segment.position.x * CELL_SIZE;
    const centerY = segment.position.y * CELL_SIZE;
    const geometry = createBeltPathGeometry(segment);
    geometry.branches.forEach((branch, branchIndex) => {
      const startX = centerX + branch.start.x;
      const startY = centerY + branch.start.y;
      const endX = centerX + branch.end.x;
      const endY = centerY + branch.end.y;
      result.push({
        id: `${cellKey}:${branch.role}:${branchIndex}`,
        cellKey,
        branchIndex,
        centerX,
        centerY,
        branch,
        metric: createBeltPathMetric(branch),
        startNode: pointKey(startX, startY),
        endNode: pointKey(endX, endY)
      });
    });
  }
  return result.sort((first, second) => first.id.localeCompare(second.id));
}

function assignRoute(
  first: PendingBranch,
  outgoing: ReadonlyMap<string, readonly PendingBranch[]>,
  incoming: ReadonlyMap<string, readonly PendingBranch[]>,
  byId: ReadonlyMap<string, PendingBranch>,
  unassigned: Set<string>,
  assignments: AssignedBranch[]
): void {
  const routeId = `belt-route:${first.id}`;
  let current: PendingBranch | undefined = first;
  let distance = 0;
  while (current && unassigned.delete(current.id)) {
    assignments.push({
      branch: current,
      routeId,
      distanceAtStart: distance
    });
    distance += current.metric.length;
    const endNode: string = current.endNode;
    if (
      (incoming.get(endNode)?.length ?? 0) !== 1 ||
      (outgoing.get(endNode)?.length ?? 0) !== 1
    ) {
      break;
    }
    const nextBranches: readonly PendingBranch[] =
      outgoing.get(endNode) ?? [];
    const nextId: string | undefined = nextBranches[0]?.id;
    current = nextId ? byId.get(nextId) : undefined;
  }
}

function groupByNode(
  branches: readonly PendingBranch[],
  select: (branch: PendingBranch) => string
): ReadonlyMap<string, readonly PendingBranch[]> {
  const result = new Map<string, PendingBranch[]>();
  for (const branch of branches) {
    const key = select(branch);
    const current = result.get(key) ?? [];
    current.push(branch);
    current.sort((first, second) => first.id.localeCompare(second.id));
    result.set(key, current);
  }
  return result;
}

function pointKey(x: number, y: number): string {
  return `${normalizeCoordinate(x)},${normalizeCoordinate(y)}`;
}

function normalizeCoordinate(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}
