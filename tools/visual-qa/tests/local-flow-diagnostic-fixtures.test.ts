import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  Simulation,
  decodeSave
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  createLocalFlowDiagnosticFixtures
} from "../local-flow-diagnostic-fixtures";

describe("local-flow diagnostic current-schema fixtures", () => {
  it("creates canonical deterministic fixtures with current IDs and states", () => {
    const fixtures = createLocalFlowDiagnosticFixtures();
    const repeated = createLocalFlowDiagnosticFixtures();

    expect(fixtures).toHaveLength(12);
    expect(fixtures.map(({ id }) => id)).toEqual([
      "extractor-regrowing",
      "extractor-ready-to-output",
      "extractor-disconnected-output",
      "extractor-blocked-output",
      "belt-ready",
      "belt-moving",
      "belt-disconnected-output",
      "belt-blocked-output",
      "processor-waiting-input",
      "processor-processing",
      "processor-invalid-input",
      "processor-blocked-output"
    ]);
    expect(fixtures.map(({ family }) => family)).toEqual([
      "extractor",
      "extractor",
      "extractor",
      "extractor",
      "belt",
      "belt",
      "belt",
      "belt",
      "processor",
      "processor",
      "processor",
      "processor"
    ]);
    expect(
      repeated.map(({ serialized }) => serialized)
    ).toEqual(fixtures.map(({ serialized }) => serialized));
    expect(
      repeated.map(({ saveSha256 }) => saveSha256)
    ).toEqual(fixtures.map(({ saveSha256 }) => saveSha256));

    for (const fixture of fixtures) {
      const save = decodeSave(
        fixture.serialized,
        SIMULATION_CONTENT
      );
      const simulation = Simulation.fromSave(
        save,
        SIMULATION_CONTENT
      );
      const selected = simulation.buildingSnapshot(
        fixture.focusPosition
      );
      expect(save.schemaVersion).toBe(
        CURRENT_SAVE_SCHEMA_VERSION
      );
      expect(fixture.seed).toBe(0);
      expect(fixture.tick).toBe(2_400);
      expect(selected?.buildingId).toBe(
        fixture.groundTruth.selectedBuildingId
      );
      expect(selected?.diagnostic.state).toBe(
        fixture.groundTruth.selectedOperatingState
      );
      expect(
        selected?.kind === "extractor"
          ? selected.outputQueue[0]?.itemId ?? null
          : selected?.kind === "splitter-four-phase"
            ? (selected.nextPreferredInputPortId === "input.left"
                ? selected.inputLeftItem ?? selected.inputRightItem
                : selected.inputRightItem ?? selected.inputLeftItem
              )?.itemId ?? null
            : selected?.item?.itemId ?? null
      ).toBe(
        fixture.groundTruth.selectedItemId
      );
      expect(
        simulation.inspectOutputEdge(fixture.focusPosition)
          ?.status
      ).toBe(
        fixture.groundTruth.expectedConnectionStatuses[0]
      );
      expect(
        save.buildings.every(
          ({ buildingId }) =>
            buildingId === "building.extractor" ||
            buildingId === "building.belt" ||
            buildingId ===
              "building.processor.material-converter"
        )
      ).toBe(true);
    }
  });

  it("keeps all blocked fixtures stable through a real simulation step", () => {
    const fixtures = createLocalFlowDiagnosticFixtures().filter(
      ({ groundTruth }) =>
        groundTruth.selectedOperatingState ===
        "blocked-output"
    );

    expect(fixtures).toHaveLength(3);
    for (const fixture of fixtures) {
      const simulation = Simulation.fromSave(
        decodeSave(
          fixture.serialized,
          SIMULATION_CONTENT
        ),
        SIMULATION_CONTENT
      );
      const edgeBefore = simulation.inspectOutputEdge(
        fixture.focusPosition
      );
      expect(edgeBefore?.status).toBe("rejected");
      expect(edgeBefore?.target.kind).toBe("building");
      if (edgeBefore?.target.kind !== "building") {
        throw new Error("Blocked fixture target is missing");
      }
      expect(
        simulation.inspectOutputEdge(
          edgeBefore.target.position
        )?.status
      ).toBe("rejected");

      simulation.tickSteps(1);

      expect(
        simulation.buildingSnapshot(fixture.focusPosition)
          ?.diagnostic.state
      ).toBe("blocked-output");
      expect(
        simulation.inspectOutputEdge(fixture.focusPosition)
          ?.status
      ).toBe("rejected");
      expect(
        simulation.inspectOutputEdge(
          edgeBefore.target.position
        )?.status
      ).toBe("rejected");
    }
  });

  it("preserves invalid-input upstream evidence at the selected processor", () => {
    const fixture = createLocalFlowDiagnosticFixtures().find(
      ({ id }) => id === "processor-invalid-input"
    );
    if (!fixture) throw new Error("Missing invalid-input fixture");
    const simulation = Simulation.fromSave(
      decodeSave(fixture.serialized, SIMULATION_CONTENT),
      SIMULATION_CONTENT
    );
    const diagnostic = simulation.buildingSnapshot(
      fixture.focusPosition
    )?.diagnostic;

    expect(diagnostic?.state).toBe("invalid-input");
    expect(diagnostic?.reason).toBe("unsupported-item");
    expect(
      diagnostic?.lastRejection?.otherPosition
    ).toEqual({ x: -5, y: 4 });
    expect(fixture.groundTruth.firstFailureIndex).toBe(0);
  });

  it("locks the exact first-failure matrix including waiting-input at A", () => {
    const fixtures = createLocalFlowDiagnosticFixtures();

    expect(
      fixtures.map(({ id, groundTruth }) => ({
        id,
        connections:
          groundTruth.expectedConnectionStatuses,
        firstFailureIndex:
          groundTruth.firstFailureIndex,
        failureReason: groundTruth.failureReason,
        invalidInputUpstream:
          groundTruth.invalidInputUpstream
      }))
    ).toEqual([
      entry("extractor-regrowing"),
      entry(
        "extractor-ready-to-output",
        ["accepting", "unknown"]
      ),
      entry(
        "extractor-disconnected-output",
        ["disconnected", "unknown"],
        1,
        "no-receiver"
      ),
      entry(
        "extractor-blocked-output",
        ["rejected", "rejected"],
        1,
        "target-full"
      ),
      entry("belt-ready"),
      entry("belt-moving"),
      entry(
        "belt-disconnected-output",
        ["disconnected", "unknown"],
        1,
        "no-receiver"
      ),
      entry(
        "belt-blocked-output",
        ["rejected", "rejected"],
        1,
        "target-full"
      ),
      entry(
        "processor-waiting-input",
        ["unknown", "unknown"],
        0,
        "missing-input"
      ),
      entry("processor-processing"),
      {
        ...entry(
          "processor-invalid-input",
          ["unknown", "unknown"],
          0,
          "unsupported-item"
        ),
        invalidInputUpstream: { x: -5, y: 4 }
      },
      entry(
        "processor-blocked-output",
        ["rejected", "rejected"],
        1,
        "target-full"
      )
    ]);
  });
});

function entry(
  id: string,
  connections: readonly [string, string] = [
    "unknown",
    "unknown"
  ],
  firstFailureIndex: 0 | 1 | 2 | null = null,
  failureReason: string | null = null
) {
  return {
    id,
    connections,
    firstFailureIndex,
    failureReason,
    invalidInputUpstream: null
  };
}
