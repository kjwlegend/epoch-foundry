import { describe, expect, it } from "vitest";
import {
  readdirSync,
  readFileSync
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type {
  FarFieldResourceDistributionDefinition,
  ResourceNodeId
} from "@fluxloom/sim";
import {
  CONTENT_CATALOG,
  FIVE_RESOURCE_ITEMS,
  FIVE_RESOURCE_NODES,
  SIMULATION_CONTENT,
  validateContentCatalog
} from "../src";

describe("content catalog", () => {
  it("validates all P1 definitions and references", () => {
    expect(() =>
      validateContentCatalog(CONTENT_CATALOG)
    ).not.toThrow();
  });

  it("validates the active six-resource Fireseed foundation", () => {
    expect(FIVE_RESOURCE_ITEMS.map((item) => item.id)).toEqual([
      "item.wood",
      "item.fireseed.fiber-grass",
      "item.fireseed.river-clay",
      "item.fireseed.flint",
      "item.fireseed.moss-gel",
      "item.fireseed.salt-crystal",
      "item.iron-ore",
      "item.copper-ore",
      "item.coal",
      "item.gold-ore",
      "item.wood-plank"
    ]);
    expect(
      FIVE_RESOURCE_NODES.map((node) => [
        node.id,
        node.behavior,
        node.extractionProfiles[0]?.intervalTicks,
        node.extractionProfiles[0]?.outputAmount
      ])
    ).toEqual([
      ["resource-node.forest", "source.renewing-batch", 80, 2],
      ["resource-node.fireseed.fiber-grass", "source.renewing-batch", 80, 2],
      ["resource-node.fireseed.river-clay", "source.continuous", 60, 1],
      ["resource-node.fireseed.flint", "source.continuous", 70, 1],
      ["resource-node.fireseed.moss-gel", "source.renewing-batch", 100, 2],
      ["resource-node.fireseed.salt-crystal", "source.continuous", 120, 1]
    ]);
    expect(SIMULATION_CONTENT.itemIds).toContain("item.wood");
  });

  it("derives simulation rules from the same definitions", () => {
    expect(CONTENT_CATALOG.contentVersion).toBe(
      "materials.8.4.0-fireseed-frontier-steam-electric-automation-planetary-starseed-headquarters-awakening"
    );
    expect(SIMULATION_CONTENT.rulesetVersion).toBe(
      "materials.8.4.0-fireseed-frontier-steam-electric-automation-planetary-starseed-headquarters-awakening"
    );
    expect(SIMULATION_CONTENT.beltProgressPerTick).toBe(145);
    expect(SIMULATION_CONTENT.buildings).toEqual(
      CONTENT_CATALOG.buildings.map(
        ({
          id,
          runtimeKind,
          behavior,
          placeable,
          footprint,
          ports,
          extractionCoverage,
          unlockTechnologyId,
          unlockEraId,
          directional,
          rotatable,
          lightingCarrier,
          explorationRevealRadiusCells,
          supportedRecipeIds,
          buildCost,
          stats
        }) => ({
          id,
          runtimeKind,
          behavior,
          placeable,
          footprint,
          ports: ports.map(
            ({ id: portId, kind, side, offset }) => ({
              id: portId,
              kind,
              side,
              offset
            })
          ),
          ...(extractionCoverage
            ? { extractionCoverage }
            : {}),
          ...(unlockTechnologyId ? { unlockTechnologyId } : {}),
          ...(unlockEraId ? { unlockEraId } : {}),
          ...(directional === undefined ? {} : { directional }),
          ...(rotatable === undefined ? {} : { rotatable }),
          ...(lightingCarrier
            ? { lightingProfileId: lightingCarrier.profileId }
            : {}),
          ...(explorationRevealRadiusCells === undefined
            ? placeable
              ? { explorationRevealRadiusCells: 1 }
              : {}
            : { explorationRevealRadiusCells }),
          supportedRecipeIds,
          ...(buildCost
            ? { buildCost: buildCost.map((stack) => ({ ...stack })) }
            : {}),
          stats:
            stats.outputQueueCapacity === undefined
              ? {}
              : {
                  outputQueueCapacity:
                    stats.outputQueueCapacity
                }
        })
      )
    );
    expect(SIMULATION_CONTENT.resourceNodes).toHaveLength(42);
    expect(
      CONTENT_CATALOG.buildings.filter(({ placeable }) => placeable)
    ).toHaveLength(103);
    expect(
      CONTENT_CATALOG.buildings
        .filter(({ placeable }) => placeable)
        .every(({ buildCost }) => Boolean(buildCost?.length))
    ).toBe(true);
    expect(SIMULATION_CONTENT.resourceNodes[0]).toMatchObject({
      id: "resource-node.forest",
      outputItemId: "item.wood",
      behavior: "source.renewing-batch",
      extractionProfiles: [
        {
          buildingId: "building.extractor",
          intervalTicks: 80,
          outputAmount: 2
        },
        {
          buildingId: "building.extractor.forestry",
          intervalTicks: 60,
          outputAmount: 3
        }
      ]
    });
    expect(SIMULATION_CONTENT.recipes[0]).toMatchObject({
      id: "recipe.saw-wood-plank",
      processorBuildingIds: [
        "building.processor.material-converter"
      ],
      inputItemId: "item.wood",
      outputItemId: "item.wood-plank",
      durationTicks: 40
    });
    expect(SIMULATION_CONTENT.objectives[0]).toMatchObject({
      id: "objective.research.wood",
      amount: 6
    });
  });

  it("requires each placeable building to have one authoritative unlock path", () => {
    expect(() =>
      validateContentCatalog({
        ...CONTENT_CATALOG,
        initiallyUnlockedContentIds:
          CONTENT_CATALOG.initiallyUnlockedContentIds.filter(
            (id) => id !== "building.extractor"
          )
      })
    ).toThrow(
      "building.extractor is placeable without an initial unlock"
    );

    expect(CONTENT_CATALOG.initiallyUnlockedContentIds).toContain(
      "building.processor.material-converter"
    );
  });

  it("keeps the delivery hub outside player unlock grants", () => {
    expect(
      CONTENT_CATALOG.initiallyUnlockedContentIds
    ).not.toContain("building.hub");
    expect(() =>
      validateContentCatalog({
        ...CONTENT_CATALOG,
        initiallyUnlockedContentIds: [
          ...CONTENT_CATALOG.initiallyUnlockedContentIds,
          "building.hub"
        ]
      })
    ).toThrow(
      "initiallyUnlockedContentIds must not grant the hub"
    );
  });

  it("validates structured tutorial actions against the content registry", () => {
    expect(
      CONTENT_CATALOG.tutorialSteps.map((step) => step.id)
    ).toEqual([
      "tutorial.material.open-build-catalog",
      "tutorial.material.choose-extractor",
      "tutorial.material.place-extractor",
      "tutorial.material.place-belt",
      "tutorial.material.drag-belt",
      "tutorial.material.rotate-building",
      "tutorial.material.deliver-wood",
      "tutorial.material.open-assets",
      "tutorial.material.open-technology",
      "tutorial.material.research-wood",
      "tutorial.material.explore"
    ]);
    expect(
      CONTENT_CATALOG.tutorialSteps[1]?.completion
    ).toEqual({
      kind: "tutorial.fact",
      fact: {
        type: "building.selected",
        buildingId: "building.extractor"
      }
    });
    expect(() =>
      validateContentCatalog({
        ...CONTENT_CATALOG,
        tutorialSteps: CONTENT_CATALOG.tutorialSteps.map(
          (tutorial) =>
            tutorial.id === "tutorial.material.choose-extractor"
              ? {
                  ...tutorial,
                  completion: {
                    kind: "tutorial.fact" as const,
                    fact: {
                      type: "building.selected" as const,
                      buildingId: "building.missing" as const
                    }
                  }
                }
              : tutorial
        )
      })
    ).toThrow(
      "tutorial.material.choose-extractor.completion.fact references unknown ID building.missing"
    );
  });

  it("rejects a recipe whose processor ports do not match", () => {
    const tuner = CONTENT_CATALOG.buildings.find(
      (building) =>
        building.id ===
        "building.processor.material-converter"
    );
    expect(tuner).toBeDefined();
    if (!tuner) return;

    expect(() =>
      validateContentCatalog({
        ...CONTENT_CATALOG,
        buildings: CONTENT_CATALOG.buildings.map((building) =>
          building.id === tuner.id
            ? {
                ...building,
                ports: building.ports.map((port) =>
                  port.kind === "input"
                    ? { ...port, acceptsItemIds: [] }
                    : port
                )
              }
            : building
        )
      })
    ).toThrow(/input port is incompatible/);
  });

  it("rejects an unregistered resource behavior with its definition path", () => {
    expect(() =>
      validateContentCatalog({
        ...CONTENT_CATALOG,
        resourceNodes: CONTENT_CATALOG.resourceNodes.map(
          (resourceNode) => ({
            ...resourceNode,
            behavior: "source.remote-script"
          })
        )
      } as unknown as typeof CONTENT_CATALOG)
    ).toThrow(
      "resource-node.forest.behavior has unknown behavior source.remote-script"
    );
  });

  it("rejects a version 4 catalog without explicit far-field generation data", () => {
    const {
      farField: _removedFarField,
      ...distributionWithoutFarField
    } = CONTENT_CATALOG.resourceDistribution;
    expect(() =>
      validateContentCatalog({
        ...CONTENT_CATALOG,
        resourceDistribution: {
          ...distributionWithoutFarField,
          version: 4
        }
      })
    ).toThrow(
      "resourceDistribution.farField is required for version 4"
    );
  });

  it.each([
    ["startRadius", -1, "is invalid"],
    ["blendWidth", 0, "is invalid"],
    ["macroSize", 7, "is invalid"],
    ["generationVersion", 0, "is invalid"]
  ] as const)(
    "rejects invalid catalog far-field %s",
    (field, value, suffix) => {
      const farField: FarFieldResourceDistributionDefinition = {
        startRadius: 52,
        blendWidth: 12,
        macroSize: 16,
        resourceNodeIds: ["resource-node.forest"],
        generationVersion: 1,
        [field]: value
      };
      expect(() =>
        validateContentCatalog({
          ...CONTENT_CATALOG,
          resourceDistribution: {
            ...CONTENT_CATALOG.resourceDistribution,
            version: 4,
            farField
          }
        })
      ).toThrow(`resourceDistribution.farField.${field} ${suffix}`);
    }
  );

  it("rejects duplicate and unknown far-field resource references", () => {
    const withIds = (
      resourceNodeIds: readonly ResourceNodeId[]
    ) => ({
      ...CONTENT_CATALOG,
      resourceDistribution: {
        ...CONTENT_CATALOG.resourceDistribution,
        version: 4,
        farField: {
          startRadius: 52,
          blendWidth: 12,
          macroSize: 16,
          resourceNodeIds,
          generationVersion: 1
        }
      }
    });

    expect(() =>
      validateContentCatalog(
        withIds([
          "resource-node.forest",
          "resource-node.forest"
        ])
      )
    ).toThrow(
      "resourceDistribution.farField.resourceNodeIds duplicates resource-node.forest"
    );
    expect(() =>
      validateContentCatalog(
        withIds(["resource-node.missing"])
      )
    ).toThrow(
      "resourceDistribution.farField.resourceNodeIds[0] references unknown ID resource-node.missing"
    );
  });

  it("depends only on the simulation public API and relative modules", () => {
    const sourceRoot = fileURLToPath(
      new URL("../src", import.meta.url)
    );
    const violations = sourceFilesUnder(sourceRoot).flatMap((file) =>
      moduleSpecifiers(readFileSync(file, "utf8"))
        .filter(
          (specifier) =>
            !specifier.startsWith(".") &&
            specifier !== "@fluxloom/sim"
        )
        .map(
          (specifier) =>
            `${path.relative(sourceRoot, file)} imports ${specifier}`
        )
    );

    expect(violations).toEqual([]);
  });

});

function sourceFilesUnder(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) return sourceFilesUnder(entryPath);
      return entry.isFile() && /\.ts$/.test(entry.name)
        ? [entryPath]
        : [];
    })
    .sort();
}

function moduleSpecifiers(source: string): string[] {
  return [
    ...source.matchAll(
      /(?:from\s+|import\s*\(\s*|import\s+)(["'])([^"']+)\1/g
    )
  ].flatMap((match) => (match[2] ? [match[2]] : []));
}
