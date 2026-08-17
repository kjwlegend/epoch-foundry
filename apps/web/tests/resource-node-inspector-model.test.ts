import { CONTENT_CATALOG } from "@fluxloom/content";
import { describe, expect, it } from "vitest";
import {
  projectResourceNodeInspector
} from "../src/application/inspection/resource-node-inspector-model";

describe("projectResourceNodeInspector", () => {
  it("projects authoritative node, item, extractor and technology facts", () => {
    const model = projectResourceNodeInspector({
      position: { x: 6, y: 0 },
      resourceNodeId: "resource-node.fireseed.river-clay",
      extractionUnlocked: false
    }, CONTENT_CATALOG);

    expect(model).toMatchObject({
      nameKey: "content.resource-node.fireseed.river-clay.name",
      behavior: "source.continuous",
      extractionUnlocked: false,
      outputItem: {
        nameKey: "content.item.fireseed.river-clay.name",
        tone: "clay"
      },
      unlockTechnology: {
        technologyId: "technology.fireseed.gather.02-hand-sampling"
      },
      extractionProfiles: [{
        buildingNameKey:
          "content.building.fireseed.extractor-river-clay.name",
        intervalTicks: 60,
        outputAmount: 1
      }]
    });
  });

  it("fails closed for an unknown public resource-node ID", () => {
    expect(projectResourceNodeInspector({
      position: { x: 0, y: 0 },
      resourceNodeId: "resource-node.unknown"
    }, CONTENT_CATALOG)).toBeNull();
  });
});
