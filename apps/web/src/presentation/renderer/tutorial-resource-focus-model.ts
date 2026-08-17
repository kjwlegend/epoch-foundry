import type {
  ResourceNodeId,
  ResourceNodeSnapshot
} from "@fluxloom/sim";
import {
  CELL_SIZE,
  type VisibleCells
} from "../camera/world-camera";
import {
  canonicalResourceNodesForPresentation
} from "./resource-node-presentation-order";

export interface TutorialResourceFocusPresentation {
  readonly timeSeconds: number;
  readonly reducedMotion: boolean;
}

export interface TutorialResourceFocusModel {
  readonly resourceNodeId: ResourceNodeId;
  readonly x: number;
  readonly y: number;
  readonly extent: number;
  readonly bracketLength: number;
  readonly alpha: number;
  readonly lineWidth: number;
  readonly markerOffset: number;
}

/**
 * Selects one actual, visible deposit as the tutorial target. The projection
 * never creates a resource position and does not affect extraction authority.
 */
export function projectTutorialResourceFocus(
  nodes: readonly ResourceNodeSnapshot[],
  visible: VisibleCells,
  stepId: string,
  presentation: TutorialResourceFocusPresentation
): TutorialResourceFocusModel | null {
  const visibleNodes = canonicalResourceNodesForPresentation(nodes).filter(
    ({ position }) =>
      position.x >= visible.minX &&
      position.x <= visible.maxX &&
      position.y >= visible.minY &&
      position.y <= visible.maxY
  );
  if (visibleNodes.length === 0) return null;

  const preferredId = preferredResourceForStep(stepId);
  const preferred = preferredId
    ? visibleNodes.filter(
        ({ resourceNodeId }) => resourceNodeId === preferredId
      )
    : visibleNodes;
  const candidates = preferred.length > 0 ? preferred : visibleNodes;
  const centerX = (visible.minX + visible.maxX) / 2;
  const centerY = (visible.minY + visible.maxY) / 2;
  const target = [...candidates].sort((left, right) => {
    const leftDistance = squaredDistance(
      left.position.x,
      left.position.y,
      centerX,
      centerY
    );
    const rightDistance = squaredDistance(
      right.position.x,
      right.position.y,
      centerX,
      centerY
    );
    return (
      leftDistance - rightDistance ||
      left.position.y - right.position.y ||
      left.position.x - right.position.x ||
      left.resourceNodeId.localeCompare(right.resourceNodeId)
    );
  })[0];
  if (!target) return null;

  const phase = presentation.reducedMotion
    ? 0.5
    : (Math.sin(presentation.timeSeconds * Math.PI * 1.25) + 1) / 2;

  return {
    resourceNodeId: target.resourceNodeId,
    x: target.position.x * CELL_SIZE,
    y: target.position.y * CELL_SIZE,
    extent: 27 + phase * 2.5,
    bracketLength: 9,
    alpha: 0.64 + phase * 0.24,
    lineWidth: 1.8,
    markerOffset: 8 + phase * 1.5
  };
}

function preferredResourceForStep(
  stepId: string
): ResourceNodeId | null {
  if (
    stepId.includes("choose-extractor") ||
    stepId.includes("place-extractor") ||
    stepId.includes("deliver-wood")
  ) {
    return "resource-node.forest";
  }
  return null;
}

function squaredDistance(
  x: number,
  y: number,
  targetX: number,
  targetY: number
): number {
  const deltaX = x - targetX;
  const deltaY = y - targetY;
  return deltaX * deltaX + deltaY * deltaY;
}
