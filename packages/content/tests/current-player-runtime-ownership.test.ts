import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as publicApi from "../src";
import {
  CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
  CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,
  CURRENT_PLAYER_OBJECTIVE_TECHNOLOGY_MAPPING,
  CURRENT_PLAYER_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  CURRENT_PLAYER_SIMULATION_CONTENT,
  CURRENT_PLAYER_SIMULATION_TECHNOLOGY_OPTIONS
} from "../src/bridges/current-simulation-options";
import {
  CURRENT_PLAYER_CIVILIZATION_DEFINITION,
  CURRENT_PLAYER_CONTENT_PROFILE_ID,
  CURRENT_PLAYER_CONTENT_VERSION,
  CURRENT_PLAYER_DECLARED_STABLE_IDS,
  CURRENT_PLAYER_FRONTIER_ERA_METADATA,
  CURRENT_PLAYER_FRONTIER_FACTS,
  CURRENT_PLAYER_RULESET_VERSION,
  CURRENT_PLAYER_SCENARIO_ID,
  CURRENT_PLAYER_TRANSITION_TECHNOLOGY,
  CURRENT_PLAYER_WORLD_GENERATION_VERSION
} from "../src/runtime/current-player-content";
import { CURRENT_PLAYER_SCENARIO } from "../src/scenarios/current-player-scenario";
import * as legacyBridge from "../src/mvp/fireseed-frontier-mvp-bridge";
import * as legacyContent from "../src/mvp/fireseed-frontier-mvp-content";
import * as legacyScenario from "../src/mvp/fireseed-frontier-mvp-scenario";

const CONTENT_COMPATIBILITY_SOURCE = [
  "export {",
  "  CURRENT_PLAYER_CIVILIZATION_DEFINITION as MVP_CIVILIZATION_DEFINITION,",
  "  CURRENT_PLAYER_CONTENT_PROFILE_ID as MVP_CONTENT_PROFILE_ID,",
  "  CURRENT_PLAYER_CONTENT_VERSION as MVP_CONTENT_VERSION,",
  "  CURRENT_PLAYER_DECLARED_STABLE_IDS as MVP_DECLARED_STABLE_IDS,",
  "  CURRENT_PLAYER_FRONTIER_ERA_METADATA as MVP_FRONTIER_ERA_METADATA,",
  "  CURRENT_PLAYER_FRONTIER_FACTS as MVP_FRONTIER_FACTS,",
  "  CURRENT_PLAYER_RULESET_VERSION as MVP_RULESET_VERSION,",
  "  CURRENT_PLAYER_SCENARIO_ID as MVP_SCENARIO_ID,",
  "  CURRENT_PLAYER_TRANSITION_TECHNOLOGY as MVP_TECHNOLOGY,",
  "  CURRENT_PLAYER_WORLD_GENERATION_VERSION as MVP_WORLD_GENERATION_VERSION",
  '} from "../runtime/current-player-content";'
].join("\n");

const SCENARIO_COMPATIBILITY_SOURCE = [
  "export {",
  "  CURRENT_PLAYER_SCENARIO as MVP_SCENARIO",
  '} from "../scenarios/current-player-scenario";',
  "export type {",
  "  CurrentPlayerScenarioFixture as MvpScenarioFixture,",
  "  CurrentPlayerScenarioGeometry as MvpScenarioGeometry,",
  "  CurrentPlayerScenarioValidationEvidence as MvpScenarioValidationEvidence",
  '} from "../scenarios/current-player-scenario";'
].join("\n");

const BRIDGE_COMPATIBILITY_SOURCE = [
  "export {",
  "  CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION as MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,",
  "  CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION as MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION,",
  "  CURRENT_PLAYER_OBJECTIVE_TECHNOLOGY_MAPPING as MVP_OBJECTIVE_TECHNOLOGY_MAPPING,",
  "  CURRENT_PLAYER_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS as MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,",
  "  CURRENT_PLAYER_SIMULATION_CONTENT as MVP_SIMULATION_CONTENT,",
  "  CURRENT_PLAYER_SIMULATION_TECHNOLOGY_OPTIONS as MVP_SIMULATION_TECHNOLOGY_OPTIONS",
  '} from "../bridges/current-simulation-options";'
].join("\n");

describe("current player runtime ownership", () => {
  it("keeps every legacy deep-path export on the new owner object", () => {
    expect(legacyContent.MVP_CONTENT_PROFILE_ID).toBe(
      CURRENT_PLAYER_CONTENT_PROFILE_ID
    );
    expect(legacyContent.MVP_CONTENT_VERSION).toBe(
      CURRENT_PLAYER_CONTENT_VERSION
    );
    expect(legacyContent.MVP_RULESET_VERSION).toBe(
      CURRENT_PLAYER_RULESET_VERSION
    );
    expect(legacyContent.MVP_WORLD_GENERATION_VERSION).toBe(
      CURRENT_PLAYER_WORLD_GENERATION_VERSION
    );
    expect(legacyContent.MVP_SCENARIO_ID).toBe(CURRENT_PLAYER_SCENARIO_ID);
    expect(legacyContent.MVP_CIVILIZATION_DEFINITION).toBe(
      CURRENT_PLAYER_CIVILIZATION_DEFINITION
    );
    expect(legacyContent.MVP_TECHNOLOGY).toBe(
      CURRENT_PLAYER_TRANSITION_TECHNOLOGY
    );
    expect(legacyContent.MVP_FRONTIER_ERA_METADATA).toBe(
      CURRENT_PLAYER_FRONTIER_ERA_METADATA
    );
    expect(legacyContent.MVP_FRONTIER_FACTS).toBe(
      CURRENT_PLAYER_FRONTIER_FACTS
    );
    expect(legacyContent.MVP_DECLARED_STABLE_IDS).toBe(
      CURRENT_PLAYER_DECLARED_STABLE_IDS
    );
    expect(legacyScenario.MVP_SCENARIO).toBe(CURRENT_PLAYER_SCENARIO);
    expect(legacyBridge.MVP_SIMULATION_CONTENT).toBe(
      CURRENT_PLAYER_SIMULATION_CONTENT
    );
    expect(legacyBridge.MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION).toBe(
      CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION
    );
    expect(legacyBridge.MVP_OBJECTIVE_TECHNOLOGY_MAPPING).toBe(
      CURRENT_PLAYER_OBJECTIVE_TECHNOLOGY_MAPPING
    );
    expect(legacyBridge.MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION).toBe(
      CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION
    );
    expect(legacyBridge.MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS).toBe(
      CURRENT_PLAYER_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
    expect(legacyBridge.MVP_SIMULATION_TECHNOLOGY_OPTIONS).toBe(
      CURRENT_PLAYER_SIMULATION_TECHNOLOGY_OPTIONS
    );
  });

  it("keeps stable root MVP aliases alongside the frozen presentation v1 key", () => {
    expect(publicApi.MVP_CIVILIZATION_DEFINITION).toBe(
      CURRENT_PLAYER_CIVILIZATION_DEFINITION
    );
    expect(publicApi.MVP_DECLARED_STABLE_IDS).toBe(
      CURRENT_PLAYER_DECLARED_STABLE_IDS
    );
    expect(publicApi.MVP_FRONTIER_ERA_METADATA).toBe(
      CURRENT_PLAYER_FRONTIER_ERA_METADATA
    );
    expect(publicApi.MVP_FRONTIER_FACTS).toBe(CURRENT_PLAYER_FRONTIER_FACTS);
    expect(publicApi.MVP_TECHNOLOGY).toBe(
      CURRENT_PLAYER_TRANSITION_TECHNOLOGY
    );
    expect(publicApi.MVP_SCENARIO).toBe(CURRENT_PLAYER_SCENARIO);
    expect(publicApi.MVP_SIMULATION_CONTENT).toBe(
      CURRENT_PLAYER_SIMULATION_CONTENT
    );
    expect(publicApi.MVP_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION).toBe(
      CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_DEFINITION
    );
    expect(publicApi.MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION).toBe(
      CURRENT_PLAYER_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION
    );
    expect(publicApi.MVP_OBJECTIVE_TECHNOLOGY_MAPPING).toBe(
      CURRENT_PLAYER_OBJECTIVE_TECHNOLOGY_MAPPING
    );
    expect(publicApi.MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS).toBe(
      CURRENT_PLAYER_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
    expect(publicApi.MVP_SIMULATION_TECHNOLOGY_OPTIONS).toBe(
      CURRENT_PLAYER_SIMULATION_TECHNOLOGY_OPTIONS
    );
    expect("CURRENT_PLAYER_CIVILIZATION_DEFINITION" in publicApi).toBe(false);
    const publicKeys = Object.keys(publicApi).sort();
    expect(publicKeys).toHaveLength(225);
    expect(hash(publicKeys)).toBe(
      "84511258ddf00636727987e6956b1494d542bdc93bf4648bbd44f3b384e73465"
    );
  });

  it("keeps the compatibility modules as exact thin re-exports", () => {
    expect(source("../src/mvp/fireseed-frontier-mvp-content.ts").trim())
      .toBe(CONTENT_COMPATIBILITY_SOURCE);
    expect(source("../src/mvp/fireseed-frontier-mvp-scenario.ts").trim())
      .toBe(SCENARIO_COMPATIBILITY_SOURCE);
    expect(source("../src/mvp/fireseed-frontier-mvp-bridge.ts").trim())
      .toBe(BRIDGE_COMPATIBILITY_SOURCE);
  });

  it("moves production consumers off the compatibility paths", () => {
    for (const path of [
      "../src/presentation/lighting-presentation-v1.ts",
      "../src/validation/mvp-balance-validation.ts",
      "../src/validation/mvp-civilization-bridge-validation.ts",
      "../src/validation/mvp-civilization-composition-validation.ts",
      "../src/validation/mvp-clearance-validation.ts",
      "../src/validation/mvp-content-validation.ts",
      "../src/validation/mvp-identity-validation.ts",
      "../src/validation/mvp-reference-validation.ts",
      "../src/validation/mvp-scenario-validation.ts"
    ]) {
      expect(source(path)).not.toContain("../mvp/fireseed-frontier-mvp-");
    }
    const publicApiSource = source("../src/public-api.ts");
    expect(publicApiSource).toContain('from "./runtime/current-player-content"');
    expect(publicApiSource).toContain('from "./scenarios/current-player-scenario"');
    expect(publicApiSource).toContain('from "./bridges/current-simulation-options"');
    expect(publicApiSource).not.toContain('from "./mvp/fireseed-frontier-mvp-');
  });

  it("preserves current player and bridge bytes", () => {
    expect({
      content: hash(CURRENT_PLAYER_CIVILIZATION_DEFINITION),
      scenario: hash(CURRENT_PLAYER_SCENARIO),
      simulation: hash(CURRENT_PLAYER_SIMULATION_CONTENT),
      bridge: hash(CURRENT_PLAYER_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS),
      technology: hash(CURRENT_PLAYER_SIMULATION_TECHNOLOGY_OPTIONS)
    }).toEqual({
      content: "524cb7716897df20e543d5898e951c3478cce53e3e954b391c2644ff0b0656f7",
      scenario: "5e54193500fc1172678a2d64c31393b3652868a67bbc5deb584c5bd75fe7bde2",
      simulation: "c97d479ae0f2d417d5f854bbd218bb27555f71fd3eb4a271355f3f94cb407bc6",
      bridge: "22de2d92f2cdfcd275dfda1211ef7bc7babb0d0eadf490157d78be267bde18aa",
      technology: "12f051b589ecb92aad3ac5e9b7476d65fdf079730a2d659fa272315c164ff880"
    });
  });

  it("gives shared definition primitives a cycle-free catalog owner", () => {
    const primitiveSource = source(
      "../src/catalog/content-definition-model.ts"
    );
    const contentModelSource = source("../src/content-model.ts");
    const buildCatalogModelSource = source(
      "../src/build-catalog/build-catalog-model.ts"
    );
    expect(primitiveSource).not.toContain("from ");
    expect(contentModelSource).toContain(
      'from "./catalog/content-definition-model"'
    );
    expect(buildCatalogModelSource).toContain(
      'from "../catalog/content-definition-model"'
    );
    expect(buildCatalogModelSource).not.toContain('from "../content-model"');
  });
});

function source(path: string): string {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
