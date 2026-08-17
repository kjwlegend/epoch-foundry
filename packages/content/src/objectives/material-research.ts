import type {
  ObjectiveDefinition,
  UnlockDefinition
} from "../content-model";

export const MATERIAL_RESEARCH_OBJECTIVES:
  readonly ObjectiveDefinition[] = [
    total("objective.research.wood", "item.wood", 6, 1),
    total("objective.research.iron", "item.iron-ore", 8, 2),
    total("objective.research.copper", "item.copper-ore", 6, 3),
    total("objective.research.coal", "item.coal", 9, 4),
    total("objective.research.gold", "item.gold-ore", 3, 5)
  ];

export const MATERIAL_RESEARCH_UNLOCKS:
  readonly UnlockDefinition[] = [
    {
      id: "unlock.logistics-foundation",
      afterObjectiveId: "objective.research.iron",
      grantedContentIds: ["tech.logistics-foundation"]
    },
    {
      id: "unlock.precision-routing",
      afterObjectiveId: "objective.research.copper",
      grantedContentIds: ["tech.precision-routing"]
    },
    {
      id: "unlock.batch-storage",
      afterObjectiveId: "objective.research.coal",
      grantedContentIds: ["tech.batch-storage"]
    },
    {
      id: "unlock.advanced-automation",
      afterObjectiveId: "objective.research.gold",
      grantedContentIds: ["tech.advanced-automation"]
    }
  ];

function total(
  id: `objective.${string}`,
  itemId: `item.${string}`,
  amount: number,
  order: number
): ObjectiveDefinition {
  const slug = id.replace("objective.research.", "");
  return {
    id,
    kind: "delivery.total",
    itemId,
    amount,
    titleKey: `content.objective.research.${slug}.title`,
    descriptionKey:
      `content.objective.research.${slug}.description`,
    progressKey: `content.objective.research.${slug}.progress`,
    order
  };
}
