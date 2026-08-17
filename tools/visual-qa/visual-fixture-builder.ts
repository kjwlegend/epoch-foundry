import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  ITEM_PROGRESS_MAX,
  Simulation,
  type BuildingOperatingState,
  type BuildingState,
  type Direction,
  type ItemState,
  type ItemId,
  type SaveGame,
  type SavedBuildingRuntimeState
} from "@fluxloom/sim";

const BASE_TICK = 2_400;

export interface DeliveredFixtureTotals {
  readonly wood?: number;
  readonly iron?: number;
  readonly copper?: number;
  readonly coal?: number;
  readonly gold?: number;
  readonly plank?: number;
}

export class VisualFixtureBuilder {
  private readonly buildings: BuildingState[] = [];
  private readonly runtime: SavedBuildingRuntimeState[] = [];
  private nextItemId = 1;

  constructor(private readonly seed: number) {}

  addBelt(
    x: number,
    y: number,
    direction: Direction,
    itemId: ItemId | null = null,
    progress = ITEM_PROGRESS_MAX,
    state: BuildingOperatingState = itemId ? "moving" : "ready"
  ): void {
    this.add(
      {
        buildingId: "building.belt",
        kind: "belt",
        position: { x, y },
        direction,
        item: this.item(itemId, progress)
      },
      state
    );
  }

  addExtractor(
    x: number,
    y: number,
    direction: Direction,
    itemId: ItemId | null,
    state: BuildingOperatingState = "collecting"
  ): void {
    this.add(
      {
        buildingId: "building.extractor",
        kind: "extractor",
        position: { x, y },
        direction,
        sourceStates: [
          {
            position: { x, y },
            cycleTicks: itemId ? 0 : 12
          }
        ],
        outputQueue: itemId
          ? [this.requiredItem(itemId, ITEM_PROGRESS_MAX)]
          : []
      },
      state
    );
  }

  addConverter(
    x: number,
    y: number,
    direction: Direction,
    itemId: ItemId | null,
    processingTicks: number,
    state: BuildingOperatingState
  ): void {
    this.add(
      {
        buildingId: "building.processor.material-converter",
        kind: "tuner",
        position: { x, y },
        direction,
        item: this.item(
          itemId,
          itemId === "item.wood"
            ? Math.round(
                (processingTicks / 40) * ITEM_PROGRESS_MAX
              )
            : ITEM_PROGRESS_MAX
        ),
        processingTicks
      },
      state
    );
  }

  save(delivered: DeliveredFixtureTotals): SaveGame {
    const base = new Simulation(
      this.seed,
      SIMULATION_CONTENT
    ).toSave();
    const deliveredByItem: Record<string, number> = {
      ...base.deliveredByItem,
      "item.wood": delivered.wood ?? 0,
      "item.iron-ore": delivered.iron ?? 0,
      "item.copper-ore": delivered.copper ?? 0,
      "item.coal": delivered.coal ?? 0,
      "item.gold-ore": delivered.gold ?? 0,
      "item.wood-plank": delivered.plank ?? 0
    };
    const completedObjectiveIds =
      SIMULATION_CONTENT.objectives
        .filter((objective) => {
          if (objective.kind !== "delivery.total") return false;
          return (
            (deliveredByItem[objective.itemId] ?? 0) >=
            objective.amount
          );
        })
        .map((objective) => objective.id);
    const completed = new Set(completedObjectiveIds);
    const currentObjectiveId =
      SIMULATION_CONTENT.objectives.find(
        (objective) => !completed.has(objective.id)
      )?.id ??
      SIMULATION_CONTENT.objectives.at(-1)?.id ??
      "";
    const unlockedContentIds = new Set(
      SIMULATION_CONTENT.initiallyUnlockedContentIds
    );
    for (const unlock of SIMULATION_CONTENT.unlocks) {
      if (!completed.has(unlock.afterObjectiveId)) continue;
      for (const contentId of unlock.grantedContentIds) {
        unlockedContentIds.add(contentId);
      }
    }

    return {
      ...base,
      tick: BASE_TICK,
      delivered: Object.values(deliveredByItem).reduce(
        (sum, count) => sum + count,
        0
      ),
      deliveredByItem,
      nextItemId: this.nextItemId,
      buildings: [...this.buildings],
      buildingRuntime: [...this.runtime],
      progression: {
        currentObjectiveId,
        completedObjectiveIds,
        unlockedContentIds: [...unlockedContentIds].sort(),
        tutorialStepId: "tutorial.material.explore",
        tutorialFacts: [
          {
            type: "building.selected",
            buildingId: "building.extractor"
          },
          {
            type: "building.inspected",
            buildingId: "building.extractor"
          },
          {
            type: "recipe.inspected",
            recipeId: "recipe.saw-wood-plank"
          }
        ],
        sustainedObjectives: []
      }
    };
  }

  private item(
    itemId: ItemId | null,
    progress: number
  ): ItemState | null {
    if (!itemId) return null;
    return {
      id: this.nextItemId++,
      itemId,
      progress
    };
  }

  private requiredItem(
    itemId: ItemId,
    progress: number
  ): ItemState {
    const item = this.item(itemId, progress);
    if (!item) {
      throw new Error("Visual fixture item is required");
    }
    return item;
  }

  private add(
    building: BuildingState,
    operatingState: BuildingOperatingState
  ): void {
    if (
      this.buildings.some(
        (candidate) =>
          candidate.position.x === building.position.x &&
          candidate.position.y === building.position.y
      )
    ) {
      throw new Error(
        `Duplicate visual fixture building at ${building.position.x},${building.position.y}`
      );
    }
    this.buildings.push(building);
    this.runtime.push({
      position: { ...building.position },
      blockedTicks:
        operatingState === "blocked-output" ? 80 : 0,
      operatingState,
      stateSinceTick: BASE_TICK - 120,
      lastRejection:
        operatingState === "invalid-input"
          ? {
              reason: "unsupported-item",
              tick: BASE_TICK - 20,
              otherPosition: null
            }
          : null,
      outputTicks: []
    });
  }
}
