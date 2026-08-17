import {
  type GridPosition,
  type Simulation
} from "@fluxloom/sim";
import {
  notice,
  type RuntimeNotice
} from "../runtime-notice";
import {
  localFlowPositions,
  type LocalFlowDiagnostic
} from "../inspection/local-flow-diagnostic";

export class InspectionController {
  private selectedPositionValue: GridPosition | null = null;
  private focusedPositionValue: GridPosition | null = null;

  get selectedPosition(): GridPosition | null {
    return this.selectedPositionValue
      ? { ...this.selectedPositionValue }
      : null;
  }

  get focusedPosition(): GridPosition | null {
    return this.focusedPositionValue
      ? { ...this.focusedPositionValue }
      : null;
  }

  clear(): void {
    this.selectedPositionValue = null;
    this.focusedPositionValue = null;
  }

  clearFocus(): void {
    this.focusedPositionValue = null;
  }

  focus(
    position: GridPosition | null,
    diagnostic: LocalFlowDiagnostic | null
  ): void {
    if (
      !position ||
      !localFlowPositions(diagnostic).some((candidate) =>
        sameCell(candidate, position)
      )
    ) {
      this.clearFocus();
      return;
    }
    this.focusedPositionValue = { ...position };
  }

  handleWorldChanged(simulation: Simulation): void {
    this.clearFocus();
    const selected = this.selectedPositionValue;
    if (
      selected &&
      !simulation.getBuilding(selected) &&
      !simulation.getResourceNode(selected) &&
      !isCivilizationInspectionPosition(simulation, selected)
    ) {
      this.selectedPositionValue = null;
    }
  }

  inspect(
    simulation: Simulation,
    position: GridPosition,
    resourceNodeHitPosition: GridPosition | null = null
  ): RuntimeNotice {
    this.clearFocus();
    const building = simulation.getBuilding(position);
    const exactResourceNode = building
      ? null
      : simulation.getResourceNode(position);
    const resourceNode = exactResourceNode ?? (
      !building && resourceNodeHitPosition
        ? simulation.getResourceNode(resourceNodeHitPosition)
        : null
    );
    const civilization = simulation.civilizationSnapshot();
    const isHeadquarters = civilization !== null && sameCell(
      position,
      civilization.headquarters.position
    );
    const isSettlement = civilization !== null && sameCell(
      position,
      civilization.settlement.position
    );
    if (!building && !resourceNode && !isHeadquarters && !isSettlement) {
      this.clear();
      return notice("notice.inspect.empty");
    }

    const selectedPosition =
      building?.position ?? resourceNode?.position ?? position;
    this.selectedPositionValue = { ...selectedPosition };
    if (building) {
      simulation.recordTutorialAction({
        type: "building.inspected",
        buildingId: building.buildingId
      });
      const diagnostic =
        simulation.buildingSnapshot(selectedPosition)?.diagnostic;
      if (diagnostic?.recipeId) {
        simulation.recordTutorialAction({
          type: "recipe.inspected",
          recipeId: diagnostic.recipeId
        });
      }
    }
    if (building) return notice("notice.inspect.building");
    if (resourceNode) return notice("notice.inspect.resource-node");
    return isSettlement
      ? notice("notice.inspect.outpost")
      : notice("notice.inspect.hub");
  }
}

function isCivilizationInspectionPosition(
  simulation: Simulation,
  position: GridPosition
): boolean {
  const civilization = simulation.civilizationSnapshot();
  if (!civilization) return false;
  return (
    sameCell(position, civilization.headquarters.position) ||
    sameCell(position, civilization.settlement.position)
  );
}

function sameCell(
  a: GridPosition,
  b: GridPosition
): boolean {
  return a.x === b.x && a.y === b.y;
}
