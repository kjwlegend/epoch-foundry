import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  SINGLE_OUTPUT_V6_COVERAGE,
  buildSingleOutputV6Gameplay
} from "./fixtures/single-output-v6-oracle-scenarios";
import {
  sha256Canonical
} from "./fixtures/single-output-v6-oracle-projection";

const FIXTURE_PATH = fileURLToPath(
  new URL(
    "./fixtures/replay/single-output-v6-oracle.json",
    import.meta.url
  )
);

const LOCKED_LITERAL_FIXTURE_SHA256 =
  "ae1995fbd2aa1bb102f07e828037b7fbae6d2c6d7b73a33e385dbc925af4f7f0";
const LOCKED_GAMEPLAY_SHA256 =
  "91139ed99e1c0c48b5cb542c0fc2cc79bce073328092fb8eecfdd673542f9c28";

interface SingleOutputV6OracleFixture {
  readonly fixtureVersion: 1;
  readonly id: "single-output-v6-oracle";
  readonly frozenFrom: {
    readonly schemaVersion: 6;
    readonly productionContentVersion: "materials.1.2.0";
    readonly productionRulesetVersion: "materials.1.2.0";
    readonly scenarioContentVersion: "test.simulation.1.0.0";
    readonly scenarioRulesetVersion: "test.simulation.1.0.0";
  };
  readonly coverage: readonly string[];
  readonly gameplaySha256: string;
  readonly gameplay: unknown;
}

describe("frozen V6 single-output topology oracle", () => {
  it("keeps the literal fixture bytes locked independently of gameplay execution", () => {
    const bytes = readFileSync(FIXTURE_PATH);
    expect(sha256(bytes)).toBe(LOCKED_LITERAL_FIXTURE_SHA256);
  });

  it("replays every frozen V6 single-output scenario exactly", () => {
    const fixture = readFixture();
    const actualGameplay = buildSingleOutputV6Gameplay();

    expect(fixture.fixtureVersion).toBe(1);
    expect(fixture.id).toBe("single-output-v6-oracle");
    expect(fixture.frozenFrom).toEqual({
      schemaVersion: 6,
      productionContentVersion: "materials.1.2.0",
      productionRulesetVersion: "materials.1.2.0",
      scenarioContentVersion: "test.simulation.1.0.0",
      scenarioRulesetVersion: "test.simulation.1.0.0"
    });
    expect(fixture.coverage).toEqual(SINGLE_OUTPUT_V6_COVERAGE);
    expect(fixture.gameplaySha256).toBe(
      LOCKED_GAMEPLAY_SHA256
    );
    expect(sha256Canonical(fixture.gameplay)).toBe(
      LOCKED_GAMEPLAY_SHA256
    );
    expect(sha256Canonical(actualGameplay)).toBe(
      LOCKED_GAMEPLAY_SHA256
    );
    expect(actualGameplay).toEqual(fixture.gameplay);
  });

  it("does not put schema, content, or ruleset versions into the gameplay digest", () => {
    const fixture = readFixture();
    const changedProvenance = {
      ...fixture,
      frozenFrom: {
        schemaVersion: 9,
        productionContentVersion: "future-content",
        productionRulesetVersion: "future-rules",
        scenarioContentVersion: "future-scenario",
        scenarioRulesetVersion: "future-scenario-rules"
      }
    };

    expect(sha256Canonical(changedProvenance.gameplay)).toBe(
      LOCKED_GAMEPLAY_SHA256
    );
  });
});

function readFixture(): SingleOutputV6OracleFixture {
  return JSON.parse(
    readFileSync(FIXTURE_PATH, "utf8")
  ) as SingleOutputV6OracleFixture;
}

function sha256(value: Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}
