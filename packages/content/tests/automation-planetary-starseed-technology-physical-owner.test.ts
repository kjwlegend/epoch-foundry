import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as publicApi from "../src";
import {
  CONTENT_CATALOG,
  CURRENT_ERA_CATALOG,
  SIMULATION_CONTENT
} from "../src/catalog";
import { CURRENT_ERA_IDS } from "../src/catalog/era-registry";
import { CURRENT_ERA_TRANSITION_GRAPH } from "../src/civilization/current-era-transitions";
import { AUTOMATION_ERA_CONTENT_SLICE } from "../src/eras/automation";
import {
  AUTOMATION_CURRENT_EXECUTABLE_SHA256,
  AUTOMATION_INITIAL_SELECTED_TECHNOLOGY_ID,
  AUTOMATION_TECHNOLOGY_DEFINITIONS
} from "../src/eras/automation/technology-current-executable";
import { AUTOMATION_TECHNOLOGY_PATH_NODES } from "../src/eras/automation/technology-path-authority";
import { AUTOMATION_ERA_TECHNOLOGIES } from "../src/eras/automation/technologies";
import { PLANETARY_ERA_CONTENT_SLICE } from "../src/eras/planetary";
import {
  PLANETARY_CURRENT_EXECUTABLE_SHA256,
  PLANETARY_HELD_TECHNOLOGY_IDS,
  PLANETARY_INITIAL_SELECTED_TECHNOLOGY_ID,
  PLANETARY_TECHNOLOGY_DEFINITIONS
} from "../src/eras/planetary/technology-current-executable";
import { PLANETARY_TECHNOLOGY_PATH_NODES } from "../src/eras/planetary/technology-path-authority";
import { PLANETARY_ERA_TECHNOLOGIES } from "../src/eras/planetary/technologies";
import { STARSEED_ERA_CONTENT_SLICE } from "../src/eras/starseed";
import {
  STARSEED_CURRENT_EXECUTABLE_SHA256,
  STARSEED_HELD_TECHNOLOGY_IDS,
  STARSEED_INITIAL_SELECTED_TECHNOLOGY_ID,
  STARSEED_TECHNOLOGY_DEFINITIONS
} from "../src/eras/starseed/technology-current-executable";
import { STARSEED_TECHNOLOGY_PATH_NODES } from "../src/eras/starseed/technology-path-authority";
import { STARSEED_ERA_TECHNOLOGIES } from "../src/eras/starseed/technologies";
import { TECHNOLOGY_PATH_AUTHORITY_V1 } from "../src/technologies/technology-path-authority-v1";
import {
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG
} from "../src/technologies/technology-path-catalog";

const ERA_CASES = [
  {
    era: "automation",
    firstOrder: 112,
    raw: AUTOMATION_TECHNOLOGY_PATH_NODES,
    definitions: AUTOMATION_TECHNOLOGY_DEFINITIONS,
    technologies: AUTOMATION_ERA_TECHNOLOGIES,
    counts: [18, 2, 8],
    hashes: {
      raw: "a89842b0ab64b6fdd029981d1bae58880f3cbb6ff8833baece6c11b5cf3a61c2",
      owner: "d4caf76d686e00256bb2056e7b9c17a30fb7e5268f0e3fc3dfbf346beacec63d",
      path: "553b6bc92be48e4ea87f7b39aeb35187dd75fa7892d3b4050b7ec9ab6fcb0e16",
      research: "c96965280780063dab2c1a551592f9c51049e251eba95750e4a006d7c462d55a",
      era: "a86bbd1807d1b0ba7ae7ae2bde1f9c4ef2bcd2b5aad995d87343b2a99859ca01"
    }
  },
  {
    era: "planetary",
    firstOrder: 140,
    raw: PLANETARY_TECHNOLOGY_PATH_NODES,
    definitions: PLANETARY_TECHNOLOGY_DEFINITIONS,
    technologies: PLANETARY_ERA_TECHNOLOGIES,
    counts: [18, 0, 10],
    hashes: {
      raw: "20bfe64aa6bb277e9581180539f83b0961453d9e39e025258ed24d7d29ba143a",
      owner: "36ba43a8549f95e4380dba94e53c508caea81c5678d3ed64420098a77e72471a",
      path: "ed45e54476e266fbcedfc76efd6a0d5c503def1c336e9763e2c01c1ec625a047",
      research: "6410fd776dd8021d9c8752f635970bd25ddfbff7ef383b6cae697b915c32c98f",
      era: "b60827fbb5ef220f8961aab38eb94d5d0ef07cd58723e6f1a9ef05eaf80ed189"
    }
  },
  {
    era: "starseed",
    firstOrder: 168,
    raw: STARSEED_TECHNOLOGY_PATH_NODES,
    definitions: STARSEED_TECHNOLOGY_DEFINITIONS,
    technologies: STARSEED_ERA_TECHNOLOGIES,
    counts: [20, 0, 8],
    hashes: {
      raw: "94ec03a4654ddd8c460a7e9f8ccb75a00eb2ed45dd49ef8c9bcace44e90f2dff",
      owner: "27cf50044679cbd04321c2f33e1d0a11555dd2fb1be9b138a7b0c4f5fa1b89d1",
      path: "2b77a510e7d124e85c3ce6ab2c32e499b86a03d7a386e9500fef350971c21d3f",
      research: "d08dd9e06c511c2f2599632a847e348fbe5be83bc9c737902cb130d09c3de5df",
      era: "125ddd2185caf664ea7f973271c41459bcf8350384eb660d89d1968b16986eb9"
    }
  }
] as const;

describe("Automation, Planetary, and Starseed technology physical ownership", () => {
  it("makes each era own its 28 raw nodes in root order and identity", () => {
    for (const { era, firstOrder, raw, hashes } of ERA_CASES) {
      const rootNodes = TECHNOLOGY_PATH_AUTHORITY_V1.nodes.filter(
        ({ eraId }) => eraId === `era.${era}`
      );
      expect(raw).toHaveLength(28);
      expect(rootNodes).toHaveLength(28);
      expect(rootNodes.every((node, index) => node === raw[index])).toBe(true);
      expect(raw.map(({ deterministicOrder }) => deterministicOrder)).toEqual(
        Array.from({ length: 28 }, (_, index) => firstOrder + index)
      );
      expect(hash(raw)).toBe(hashes.raw);
    }
    expect(hash(TECHNOLOGY_PATH_AUTHORITY_V1)).toBe(
      "eafdfdbdd3d1d68d0a9be3ead1faf8c4169397691cef079f777811ed8b1bad0b"
    );
    expect(TECHNOLOGY_PATH_AUTHORITY_V1.deterministicOrder.era).toBe(
      CURRENT_ERA_IDS
    );
  });

  it("preserves executable identities, costs, durations, prerequisites, and grants", () => {
    for (const { era, definitions, hashes } of ERA_CASES) {
      expect(hash(definitions)).toBe(hashes.owner);
      const rootDefinitions = TECHNOLOGY_RESEARCH_CATALOG.definitions.filter(
        ({ eraId }) => eraId === `era.${era}`
      );
      for (const ownerDefinition of definitions) {
        const rootDefinition = rootDefinitions.find(
          ({ id }) => id === ownerDefinition.id
        );
        expect(rootDefinition?.materialCosts).toBe(
          ownerDefinition.materialCosts
        );
        expect(rootDefinition?.prerequisiteIds).toEqual(
          ownerDefinition.prerequisiteIds
        );
        expect(rootDefinition?.durationTicks).toBe(
          ownerDefinition.durationTicks
        );
        expect(rootDefinition?.grants).toBe(ownerDefinition.grants);
        expect(rootDefinition?.authorityTier).toBe(
          ownerDefinition.authorityTier
        );
      }
    }
  });

  it("freezes CURRENT, ROADMAP, HOLD, and long-term publication boundaries", () => {
    for (const { technologies, counts } of ERA_CASES) {
      const boundary = technologies.publicationBoundary;
      expect([
        boundary.currentExecutableTechnologyIds.length,
        boundary.roadmapVisibleTechnologyIds.length,
        boundary.holdTechnologyIds.length
      ]).toEqual(counts);
      expect(boundary.runtimePublishedTechnologyIds).toEqual(
        boundary.currentExecutableTechnologyIds
      );
      expect(boundary.runtimeWithheldTechnologyIds).toEqual([
        ...boundary.roadmapVisibleTechnologyIds,
        ...boundary.holdTechnologyIds
      ]);
    }

    expect(AUTOMATION_ERA_TECHNOLOGIES.publicationBoundary
      .roadmapVisibleTechnologyIds).toEqual([
      "technology.automation.build.01-programmable-sorting",
      "technology.automation.build.05-blueprint-construction"
    ]);
    expect(PLANETARY_ERA_TECHNOLOGIES.publicationBoundary
      .holdTechnologyIds).toEqual(PLANETARY_HELD_TECHNOLOGY_IDS);
    expect(STARSEED_ERA_TECHNOLOGIES.publicationBoundary
      .holdTechnologyIds).toEqual(STARSEED_HELD_TECHNOLOGY_IDS);
    expect(hash(PLANETARY_HELD_TECHNOLOGY_IDS)).toBe(
      "72fdacb02e604e3dbf88c2212484ad1c9d05acedc5cc49855b6d4ab260cdcd81"
    );
    expect(hash(STARSEED_HELD_TECHNOLOGY_IDS)).toBe(
      "163f48fee4122e467282aab3e2a4f9c10e667ef045bc3e058899d7ac7a0663dd"
    );
  });

  it("keeps executable tuples and initial selections byte-for-byte", () => {
    expect([
      AUTOMATION_CURRENT_EXECUTABLE_SHA256,
      PLANETARY_CURRENT_EXECUTABLE_SHA256,
      STARSEED_CURRENT_EXECUTABLE_SHA256
    ]).toEqual([
      "ef9846b559e81372b84db548e960e80e7f1e3c0754c4b245684b9c2821c2f971",
      "196feee3d360663f57ce085823d2797f159e6ffbe39647e95aed8a3e13524148",
      "ee2055f1cbc5203b977ea947bdf20e7d1dd9159da6f541bc318f7db27091a38b"
    ]);
    expect([
      AUTOMATION_INITIAL_SELECTED_TECHNOLOGY_ID,
      PLANETARY_INITIAL_SELECTED_TECHNOLOGY_ID,
      STARSEED_INITIAL_SELECTED_TECHNOLOGY_ID
    ]).toEqual([
      "technology.automation.gather.01-deep-scanning",
      "technology.planetary.gather.01-remote-survey",
      "technology.starseed.gather.01-regolith-harvesting"
    ]);
  });

  it("preserves Planetary continuity and Starseed terminal semantics", () => {
    expect(PLANETARY_TECHNOLOGY_DEFINITIONS.find(
      ({ id }) => id ===
        "technology.planetary.build.07-planetary-network-engineering"
    )?.grants).toMatchObject({
      buildingIds: ["building.planetary.orbital-yard"],
      recipeIds: ["recipe.planetary.continuity-charter"],
      itemIds: ["item.planetary.continuity-charter"]
    });
    expect(CURRENT_ERA_TRANSITION_GRAPH.getByFromEraId(
      "era.planetary"
    )?.definition).toMatchObject({
      transitionId: "era-transition.planetary-to-starseed-v1",
      automaticFacts: expect.arrayContaining([
        {
          kind: "headquarters.cumulative-delivered-at-least",
          itemId: "item.planetary.continuity-charter",
          amount: 1
        }
      ])
    });
    expect(hash(CURRENT_ERA_TRANSITION_GRAPH.getByFromEraId(
      "era.automation"
    )?.definition)).toBe(
      "a44b1abc065ac0999db9f7ebb5daaec652fca64ab3882526e518a398b2a896b4"
    );
    expect(hash(CURRENT_ERA_TRANSITION_GRAPH.getByFromEraId(
      "era.planetary"
    )?.definition)).toBe(
      "ff75a35ac42ec2677979ad49fe848c7af01b11b9667080b4a6930466087a569c"
    );
    expect(STARSEED_ERA_CONTENT_SLICE.era.nextEraId).toBeNull();
    expect(CURRENT_ERA_TRANSITION_GRAPH.getByFromEraId(
      "era.starseed"
    )).toBeNull();
  });

  it("keeps incoming transitions and all executable content grants closed", () => {
    expect(AUTOMATION_ERA_CONTENT_SLICE.transition?.definition).toBe(
      CURRENT_ERA_TRANSITION_GRAPH.transitions[3]?.definition
    );
    expect(PLANETARY_ERA_CONTENT_SLICE.transition?.definition).toBe(
      CURRENT_ERA_TRANSITION_GRAPH.transitions[4]?.definition
    );
    expect(STARSEED_ERA_CONTENT_SLICE.transition?.definition).toBe(
      CURRENT_ERA_TRANSITION_GRAPH.transitions[5]?.definition
    );

    const known = {
      building: new Set<string>(
        CONTENT_CATALOG.buildings.map(({ id }) => id)
      ),
      recipe: new Set<string>(
        CONTENT_CATALOG.recipes.map(({ id }) => id)
      ),
      item: new Set<string>(CONTENT_CATALOG.items.map(({ id }) => id))
    };
    for (const { definitions } of ERA_CASES) {
      for (const definition of definitions) {
        for (const buildingId of definition.grants.buildingIds) {
          expect(known.building.has(buildingId), buildingId).toBe(true);
        }
        for (const recipeId of definition.grants.recipeIds) {
          expect(known.recipe.has(recipeId), recipeId).toBe(true);
        }
        for (const itemId of definition.grants.itemIds) {
          expect(known.item.has(itemId), itemId).toBe(true);
        }
      }
    }
  });

  it("keeps stable public exports on the owner objects", () => {
    expect(publicApi.AUTOMATION_TECHNOLOGY_DEFINITIONS).toBe(
      AUTOMATION_TECHNOLOGY_DEFINITIONS
    );
    expect(publicApi.PLANETARY_TECHNOLOGY_DEFINITIONS).toBe(
      PLANETARY_TECHNOLOGY_DEFINITIONS
    );
    expect(publicApi.STARSEED_TECHNOLOGY_DEFINITIONS).toBe(
      STARSEED_TECHNOLOGY_DEFINITIONS
    );
  });

  it("preserves all era projections and root technology/content bytes", () => {
    for (const { era, technologies, hashes } of ERA_CASES) {
      const pathNodes = TECHNOLOGY_PATH_CATALOG.nodes.filter(
        ({ eraId }) => eraId === `era.${era}`
      );
      const researchDefinitions =
        TECHNOLOGY_RESEARCH_CATALOG.definitions.filter(
          ({ eraId }) => eraId === `era.${era}`
        );
      expect(hash(pathNodes)).toBe(hashes.path);
      expect(hash(researchDefinitions)).toBe(hashes.research);
      expect(hash(technologies)).toBe(hashes.era);
    }

    expect({
      technologyPath: hash(TECHNOLOGY_PATH_CATALOG),
      technologyResearch: hash(TECHNOLOGY_RESEARCH_CATALOG),
      currentEraCatalog: hash(CURRENT_ERA_CATALOG),
      contentCatalog: hash(CONTENT_CATALOG),
      simulationContent: hash(SIMULATION_CONTENT)
    }).toEqual({
      technologyPath: "67561095d3c612eab996ad93ff623a9a183b1b084212ca5eab45d25b2f74b56a",
      technologyResearch: "38c49aa28d499f05ae2b1e01d8cafd66584c7e4d63e214ef68aa2872efc7deed",
      currentEraCatalog: "d0f70eb99ea44da45d88a200feeeffab3d811416471da7111f9cd29c34406d16",
      contentCatalog: "4e1766188a94588cbba442a64ddbcc1b69b75f52c937258efff7d024d7077c07",
      simulationContent: "c97d479ae0f2d417d5f854bbd218bb27555f71fd3eb4a271355f3f94cb407bc6"
    });
  });

  it("leaves roots as composers without era literals, factories, or back-references", () => {
    const authoritySource = source(
      "../src/technologies/technology-path-authority-v1.ts"
    );
    const catalogSource = source(
      "../src/technologies/technology-path-catalog.ts"
    );
    for (const era of ["automation", "planetary", "starseed"] as const) {
      expect(authoritySource).toContain(
        `from "../eras/${era}/technology-path-authority"`
      );
      expect(authoritySource).not.toContain(
        `"technologyId": "technology.${era}.`
      );
      expect(catalogSource).toContain(
        `from "../eras/${era}/technology-current-executable"`
      );
      expect(source(
        `../src/eras/${era}/technology-path-authority.ts`
      )).not.toContain("technology-path-authority-v1");
      expect(source(
        `../src/eras/${era}/technology-current-executable.ts`
      )).not.toContain("technology-path-catalog");
      expect(catalogSource).not.toContain(
        `from "./${era}-current-executable-v1"`
      );
    }
    expect(authoritySource).toContain(
      "...AUTOMATION_TECHNOLOGY_PATH_NODES"
    );
    expect(authoritySource).toContain(
      "...PLANETARY_TECHNOLOGY_PATH_NODES"
    );
    expect(authoritySource).toContain(
      "...STARSEED_TECHNOLOGY_PATH_NODES"
    );
  });
});

function source(path: string): string {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
