import type { TutorialStepDefinition } from "../content-model";

export const MATERIAL_FIRST_SESSION:
  readonly TutorialStepDefinition[] = [
    step(
      "tutorial.material.open-build-catalog",
      "hub",
      {
        kind: "tutorial.fact",
        fact: {
          type: "panel.opened",
          panelId: "build-catalog"
        }
      }
    ),
    step(
      "tutorial.material.choose-extractor",
      "resource",
      {
        kind: "tutorial.fact",
        fact: {
          type: "building.selected",
          buildingId: "building.extractor"
        }
      }
    ),
    step(
      "tutorial.material.place-extractor",
      "extractor",
      {
        kind: "building.count",
        buildingId: "building.extractor",
        amount: 1
      }
    ),
    step(
      "tutorial.material.place-belt",
      "extractor",
      {
        kind: "building.count",
        buildingId: "building.belt",
        amount: 1
      }
    ),
    step(
      "tutorial.material.drag-belt",
      "extractor",
      {
        kind: "tutorial.fact",
        fact: {
          type: "belt.dragged",
          buildingId: "building.belt"
        }
      }
    ),
    step(
      "tutorial.material.rotate-building",
      "extractor",
      {
        kind: "tutorial.fact",
        fact: {
          type: "building.rotated",
          buildingId: "building.belt"
        }
      }
    ),
    step(
      "tutorial.material.deliver-wood",
      "hub",
      { kind: "delivery.total", itemId: "item.wood", amount: 1 }
    ),
    step(
      "tutorial.material.open-assets",
      "hub",
      {
        kind: "tutorial.fact",
        fact: {
          type: "panel.opened",
          panelId: "assets"
        }
      }
    ),
    step(
      "tutorial.material.open-technology",
      "hub",
      {
        kind: "tutorial.fact",
        fact: {
          type: "panel.opened",
          panelId: "technology"
        }
      }
    ),
    step(
      "tutorial.material.research-wood",
      "hub",
      {
        kind: "technology.completed",
        technologyId: "technology.fireseed.gather.01-habitat-reading"
      }
    ),
    step(
      "tutorial.material.explore",
      "resource",
      { kind: "none" }
    )
  ];

function step(
  id: `tutorial.${string}`,
  focusTarget: TutorialStepDefinition["focusTarget"],
  completion: TutorialStepDefinition["completion"]
): TutorialStepDefinition {
  return {
    id,
    instructionKey: `content.${id}.instruction`,
    hintKeys: [
      `content.${id}.hint-1`,
      `content.${id}.hint-2`,
      `content.${id}.hint-3`,
      `content.${id}.hint-4`
    ],
    focusTarget,
    completion
  };
}
