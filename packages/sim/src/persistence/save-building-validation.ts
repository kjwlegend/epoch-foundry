import {
  ITEM_PROGRESS_MAX,
  type BuildingDefinitionId,
  type BuildingState,
  type SimulationContent
} from "../domain/simulation-model";
import {
  findProcessorRecipe,
  findProcessorRecipeById,
  findProcessorRecipes,
  requireSimBuildingDefinition,
  type CompiledSimulationContent
} from "../domain/simulation-content";
import { cloneAndValidateSavedExtractor } from "./save-extractor-state-validation";
import {
  cloneAndValidateItem,
  isRecord,
  requireDirection,
  requireArray,
  requireExactFields,
  requireGridPosition,
  requireNonNegativeInteger
} from "./save-value-validation";

export function cloneAndValidateBuilding(
  value: unknown,
  content: SimulationContent,
  compiledContent: CompiledSimulationContent,
  seed: number
): BuildingState {
  if (
    !isRecord(value) ||
    typeof value.buildingId !== "string" ||
    typeof value.kind !== "string"
  ) {
    throw new Error("Invalid saved building");
  }
  const buildingId = value.buildingId as BuildingDefinitionId;
  const definition = requireSimBuildingDefinition(
    compiledContent,
    buildingId,
    "save.buildings"
  );
  if (
    !definition.placeable ||
    definition.runtimeKind !== value.kind
  ) {
    throw new Error(
      `Save building ${buildingId} does not match runtime kind ${value.kind}`
    );
  }

  const position = requireGridPosition(
    value.position,
    "building position"
  );
  const direction = requireDirection(value.direction);
  if (value.kind === "extractor") {
    requireExactFields(
      value,
      [
        "buildingId",
        "kind",
        "position",
        "direction",
        "sourceStates",
        "outputQueue"
      ],
      `saved extractor ${buildingId}`
    );
    return cloneAndValidateSavedExtractor({
      buildingId,
      definition,
      position,
      direction,
      sourceStates: value.sourceStates,
      outputQueue: value.outputQueue,
      seed,
      content,
      compiledContent
    });
  }
  if (value.kind === "splitter") {
    requireExactFields(
      value,
      [
        "buildingId",
        "kind",
        "position",
        "direction",
        "item",
        "nextOutputPortId"
      ],
      `saved splitter ${buildingId}`
    );
    const item = cloneAndValidateItem(
      value.item,
      content,
      "save.buildings.item"
    );
    if (
      value.nextOutputPortId !== "output.left" &&
      value.nextOutputPortId !== "output.right"
    ) {
      throw new Error(
        `Invalid splitter output cursor ${String(
          value.nextOutputPortId
        )}`
      );
    }
    const outputPortIds = definition.ports
      .filter((port) => port.kind === "output")
      .map((port) => port.id);
    if (
      outputPortIds.length !== 2 ||
      !outputPortIds.includes(value.nextOutputPortId)
    ) {
      throw new Error(
        `Saved splitter ${buildingId} cursor does not match definition ports`
      );
    }
    return {
      buildingId,
      kind: "splitter",
      position,
      direction,
      item,
      nextOutputPortId: value.nextOutputPortId
    };
  }
  if (value.kind === "splitter-four-phase") {
    requireExactFields(
      value,
      [
        "buildingId",
        "kind",
        "position",
        "direction",
        "inputLeftItem",
        "inputRightItem",
        "nextPreferredInputPortId",
        "distributionPhaseIndex"
      ],
      `saved four-phase splitter ${buildingId}`
    );
    const inputLeftItem = cloneAndValidateItem(
      value.inputLeftItem,
      content,
      "save.buildings.inputLeftItem"
    );
    const inputRightItem = cloneAndValidateItem(
      value.inputRightItem,
      content,
      "save.buildings.inputRightItem"
    );
    if (
      value.nextPreferredInputPortId !== "input.left" &&
      value.nextPreferredInputPortId !== "input.right"
    ) {
      throw new Error(
        `Invalid four-phase splitter input cursor ${String(value.nextPreferredInputPortId)}`
      );
    }
    if (
      value.distributionPhaseIndex !== 0 &&
      value.distributionPhaseIndex !== 1 &&
      value.distributionPhaseIndex !== 2 &&
      value.distributionPhaseIndex !== 3
    ) {
      throw new Error(
        `Invalid four-phase splitter distribution phase ${String(value.distributionPhaseIndex)}`
      );
    }
    return {
      buildingId,
      kind: "splitter-four-phase",
      position,
      direction,
      inputLeftItem,
      inputRightItem,
      nextPreferredInputPortId: value.nextPreferredInputPortId,
      distributionPhaseIndex: value.distributionPhaseIndex
    };
  }
  if (value.kind === "passive") {
    requireExactFields(
      value,
      ["buildingId", "kind", "position", "direction", "item"],
      `saved passive ${buildingId}`
    );
    const item = cloneAndValidateItem(
      value.item,
      content,
      "save.buildings.passive.item"
    );
    if (item !== null) {
      throw new Error(`Saved passive ${buildingId} cannot contain an item`);
    }
    return {
      buildingId,
      kind: "passive",
      position,
      direction,
      item: null
    };
  }
  requireExactFields(
    value,
    value.kind === "tuner"
      ? Object.hasOwn(value, "selectedRecipeId")
        ? [
            "buildingId",
            "kind",
            "position",
            "direction",
            "item",
            "processingTicks",
            "selectedRecipeId",
            "activeRecipeId",
            "inputBuffer",
            "activeInputItems",
            "outputQueue"
          ]
        : [
          "buildingId",
          "kind",
          "position",
          "direction",
          "item",
          "processingTicks"
        ]
      : [
          "buildingId",
          "kind",
          "position",
          "direction",
          "item"
        ],
    `saved ${value.kind} ${buildingId}`
  );
  const path = "save.buildings.item";
  const item = cloneAndValidateItem(value.item, content, path);
  if (value.kind === "tuner") {
    if (Object.hasOwn(value, "selectedRecipeId")) {
      requireExactFields(
        value,
        [
          "buildingId",
          "kind",
          "position",
          "direction",
          "item",
          "processingTicks",
          "selectedRecipeId",
          "activeRecipeId",
          "inputBuffer",
          "activeInputItems",
          "outputQueue"
        ],
        `saved buffered tuner ${buildingId}`
      );
      if (item !== null) {
        throw new Error(`Saved buffered processor ${buildingId} cannot use legacy item`);
      }
      const processingTicks = requireNonNegativeInteger(
        value.processingTicks,
        "buffered tuner processing ticks"
      );
      const selectedRecipeId = requireNullableRecipeId(
        value.selectedRecipeId,
        buildingId,
        compiledContent,
        "selected"
      );
      const activeRecipeId = requireNullableRecipeId(
        value.activeRecipeId,
        buildingId,
        compiledContent,
        "active"
      );
      const inputBuffer = cloneItemArray(
        value.inputBuffer,
        content,
        "save.buildings.inputBuffer"
      );
      const activeInputItems = cloneItemArray(
        value.activeInputItems,
        content,
        "save.buildings.activeInputItems"
      );
      const outputQueue = cloneItemArray(
        value.outputQueue,
        content,
        "save.buildings.outputQueue"
      );
      validateBufferedProcessorState(
        buildingId,
        selectedRecipeId,
        activeRecipeId,
        inputBuffer,
        activeInputItems,
        outputQueue,
        processingTicks,
        compiledContent
      );
      return {
        buildingId,
        kind: "tuner",
        position,
        direction,
        item: null,
        processingTicks,
        selectedRecipeId,
        activeRecipeId,
        inputBuffer,
        activeInputItems,
        outputQueue
      };
    }
    const processingTicks = requireNonNegativeInteger(
      value.processingTicks,
      "tuner processing ticks"
    );
    validateProcessorState(
      buildingId,
      item,
      processingTicks,
      compiledContent
    );
    return {
      buildingId,
      kind: "tuner",
      position,
      direction,
      item,
      processingTicks
    };
  }
  if (value.kind !== "belt") {
    throw new Error(`Invalid building kind ${value.kind}`);
  }
  return {
    buildingId,
    kind: "belt",
    position,
    direction,
    item
  };
}

function requireNullableRecipeId(
  value: unknown,
  buildingId: BuildingDefinitionId,
  compiledContent: CompiledSimulationContent,
  label: string
): string | null {
  if (value === null) return null;
  if (
    typeof value !== "string" ||
    !findProcessorRecipeById(compiledContent, buildingId, value)
  ) {
    throw new Error(`Saved processor ${buildingId} has invalid ${label} recipe`);
  }
  return value;
}

function cloneItemArray(
  value: unknown,
  content: SimulationContent,
  label: string
) {
  return requireArray(value, label).map((entry, index) => {
    const item = cloneAndValidateItem(entry, content, `${label}[${index}]`);
    if (!item) throw new Error(`${label}[${index}] cannot be null`);
    return item;
  });
}

function validateBufferedProcessorState(
  buildingId: BuildingDefinitionId,
  selectedRecipeId: string | null,
  activeRecipeId: string | null,
  inputBuffer: readonly NonNullable<ReturnType<typeof cloneAndValidateItem>>[],
  activeInputItems: readonly NonNullable<ReturnType<typeof cloneAndValidateItem>>[],
  outputQueue: readonly NonNullable<ReturnType<typeof cloneAndValidateItem>>[],
  processingTicks: number,
  compiledContent: CompiledSimulationContent
): void {
  const recipes = findProcessorRecipes(compiledContent, buildingId);
  if (recipes.length === 0) {
    throw new Error(`Saved processor ${buildingId} has no recipes`);
  }
  const selected = selectedRecipeId
    ? findProcessorRecipeById(compiledContent, buildingId, selectedRecipeId)
    : null;
  const active = activeRecipeId
    ? findProcessorRecipeById(compiledContent, buildingId, activeRecipeId)
    : null;
  if (!selected && (inputBuffer.length > 0 || outputQueue.length > 0)) {
    throw new Error(`Saved processor ${buildingId} has buffered items without a recipe`);
  }
  if (activeRecipeId !== null && activeRecipeId !== selectedRecipeId) {
    throw new Error(`Saved processor ${buildingId} active recipe differs from selection`);
  }
  validateStackItems(inputBuffer, selected?.input ?? [], false, `${buildingId} input buffer`);
  if (inputBuffer.some((item) => item.progress !== 0)) {
    throw new Error(`Saved processor ${buildingId} input buffer is not stationary`);
  }
  if (active) {
    if (processingTicks <= 0 || processingTicks >= active.durationTicks) {
      throw new Error(`Saved processor ${buildingId} has invalid active progress`);
    }
    validateStackItems(activeInputItems, active.input, true, `${buildingId} active input`);
    const expectedProgress = Math.floor(
      (processingTicks * ITEM_PROGRESS_MAX) / active.durationTicks
    );
    if (activeInputItems.some((item) => item.progress !== expectedProgress)) {
      throw new Error(`Saved processor ${buildingId} active progress is inconsistent`);
    }
  } else if (processingTicks !== 0 || activeInputItems.length !== 0) {
    throw new Error(`Saved processor ${buildingId} has orphaned active state`);
  }
  validateStackItems(outputQueue, selected?.output ?? [], false, `${buildingId} output queue`);
  if (outputQueue.some((item) => item.progress !== ITEM_PROGRESS_MAX)) {
    throw new Error(`Saved processor ${buildingId} output is not ready`);
  }
}

function validateStackItems(
  items: readonly NonNullable<ReturnType<typeof cloneAndValidateItem>>[],
  stacks: readonly { readonly itemId: string; readonly amount: number }[],
  requireExact: boolean,
  label: string
): void {
  const allowed = new Map(stacks.map((stack) => [stack.itemId, stack.amount]));
  const counts = new Map<string, number>();
  for (const item of items) {
    if (!allowed.has(item.itemId)) {
      throw new Error(`${label} contains unsupported ${item.itemId}`);
    }
    counts.set(item.itemId, (counts.get(item.itemId) ?? 0) + 1);
  }
  for (const [itemId, amount] of allowed) {
    const actual = counts.get(itemId) ?? 0;
    if (actual > amount || (requireExact && actual !== amount)) {
      throw new Error(`${label} has invalid ${itemId} count`);
    }
  }
}

function validateProcessorState(
  buildingId: BuildingDefinitionId,
  item: Extract<BuildingState, { kind: "tuner" }>["item"],
  processingTicks: number,
  compiledContent: CompiledSimulationContent
): void {
  const recipe = findProcessorRecipe(
    compiledContent,
    buildingId
  );
  if (!recipe) {
    throw new Error(`Saved processor ${buildingId} has no recipe`);
  }
  const duration = recipe.durationTicks;
  if (!item) {
    if (processingTicks !== 0 && processingTicks !== duration) {
      throw new Error(
        `Invalid empty processor state for ${buildingId}`
      );
    }
    return;
  }
  if (item.itemId === recipe.inputItemId) {
    const expectedProgress = Math.floor(
      (processingTicks * ITEM_PROGRESS_MAX) / duration
    );
    if (
      processingTicks >= duration ||
      item.progress !== expectedProgress
    ) {
      throw new Error(
        `Invalid processor input state for ${buildingId}`
      );
    }
    return;
  }
  if (item.itemId === recipe.outputItemId) {
    if (
      processingTicks !== duration ||
      item.progress !== ITEM_PROGRESS_MAX
    ) {
      throw new Error(
        `Invalid processor output state for ${buildingId}`
      );
    }
    return;
  }
  throw new Error(
    `Processor ${buildingId} cannot contain ${item.itemId}`
  );
}
