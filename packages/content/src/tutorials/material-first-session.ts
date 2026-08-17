import type { TutorialStepDefinition } from "../content-model";

export const MATERIAL_FIRST_SESSION:
  readonly TutorialStepDefinition[] = [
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
      "tutorial.material.deliver-wood",
      "hub",
      { kind: "delivery.total", itemId: "item.wood", amount: 1 }
    ),
    step(
      "tutorial.material.research-wood",
      "hub",
      {
        kind: "objective.completed",
        objectiveId: "objective.research.wood"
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
