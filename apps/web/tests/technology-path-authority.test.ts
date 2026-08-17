import { describe, expect, it } from "vitest";
import {
  RETIRED_FIRESEED_COMBAT_TECHNOLOGY_IDS,
  TECHNOLOGY_ERA_BRANCH_POLICY_V3,
  TECHNOLOGY_PATH_CATALOG
} from "@fluxloom/content";
import {
  parseTechnologyPathAuthority
} from "../src/application/technology/technology-path-authority";

const authority = parseTechnologyPathAuthority(TECHNOLOGY_PATH_CATALOG);

describe("Content root-public technology path authority", () => {
  it("adapts the validated root-public DAG without a second Web hash or count authority", () => {
    expect(authority.nodes).toHaveLength(
      TECHNOLOGY_PATH_CATALOG.nodes.length
    );
    expect(authority.tierCounts).toEqual(
      TECHNOLOGY_PATH_CATALOG.authorityTierCounts
    );
    expect(authority.authorityId).toBe("technology-branch-taxonomy.v3");
    expect(authority.nodes).toHaveLength(189);
    expect(authority.eraIds).toEqual([
      "era.fireseed", "era.frontier", "era.steam", "era.electric",
      "era.automation", "era.planetary", "era.starseed"
    ]);
    expect(authority.nodes.every((node) => node.labelEn === null))
      .toBe(true);
    expect(authority.branchIdsByEra).toEqual(
      TECHNOLOGY_ERA_BRANCH_POLICY_V3.branchIdsByEra
    );
    expect(authority.nodes.filter(({ eraId }) => eraId === "era.fireseed"))
      .toHaveLength(21);
    expect(authority.nodes.filter(({ eraId, branchId }) =>
      eraId === "era.fireseed" && branchId === "combat")).toHaveLength(0);
    expect(authority.nodes.some(({ technologyId }) =>
      RETIRED_FIRESEED_COMBAT_TECHNOLOGY_IDS.includes(
        technologyId as typeof RETIRED_FIRESEED_COMBAT_TECHNOLOGY_IDS[number]
      ))).toBe(false);
    const frontier = authority.nodes.filter(
      ({ eraId }) => eraId === "era.frontier"
    );
    expect(frontier.filter(
      ({ authorityTier }) =>
        authorityTier === "CURRENT-EXECUTABLE"
    )).toHaveLength(21);
    expect(frontier.filter(
      ({ authorityTier }) => authorityTier === "HOLD"
    )).toHaveLength(7);
    expect(frontier.filter(
      ({ branchId }) => branchId === "combat"
    ).every(
      ({ authorityTier, runtimePublicationAllowed }) =>
        authorityTier === "HOLD" && !runtimePublicationAllowed
    )).toBe(true);
  });

  it("fails closed on count drift and unresolved prerequisites", () => {
    const countDrift = structuredClone(TECHNOLOGY_PATH_CATALOG) as unknown as {
      nodes: unknown[];
    };
    countDrift.nodes.pop();
    expect(() => parseTechnologyPathAuthority(countDrift))
      .toThrow("Technology path authority header is invalid");

    const prerequisiteDrift = structuredClone(TECHNOLOGY_PATH_CATALOG) as unknown as {
      nodes: { prerequisiteIds: string[] }[];
    };
    prerequisiteDrift.nodes[1]!.prerequisiteIds = ["technology.missing"];
    expect(() => parseTechnologyPathAuthority(prerequisiteDrift))
      .toThrow();
  });
});
