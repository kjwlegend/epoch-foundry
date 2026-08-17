import {
  validateBuildingBehaviorContract,
  validateBuildingSpatialContract,
  type SimBuildingDefinition
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import { CONTENT_CATALOG } from "../src";
import {
  INACTIVE_PRECISION_SPLITTER_DEFINITIONS
} from "../src/target/precision-splitter-candidate";

describe("precision splitter S1 broken spatial fixtures", () => {
  const candidate =
    INACTIVE_PRECISION_SPLITTER_DEFINITIONS.building;

  const cases: readonly {
    readonly name: string;
    readonly definition: SimBuildingDefinition;
    readonly error: string | RegExp;
  }[] = [
    {
      name: "runtime and behavior mismatch",
      definition: { ...candidate, runtimeKind: "belt" },
      error:
        /behavior transport\.round-robin-splitter-v1 does not match runtimeKind belt/
    },
    {
      name: "unknown behavior",
      definition: {
        ...candidate,
        behavior: "transport.remote-script"
      } as unknown as SimBuildingDefinition,
      error: /behavior has unknown behavior transport\.remote-script/
    },
    {
      name: "missing left output",
      definition: {
        ...candidate,
        ports: candidate.ports.filter(
          (port) => port.id !== "output.left"
        )
      },
      error:
        /requires exactly input\.back, output\.left, and output\.right/
    },
    {
      name: "third output",
      definition: {
        ...candidate,
        ports: [
          ...candidate.ports,
          {
            id: "output.front",
            kind: "output",
            side: "front",
            offset: { right: 0, back: -1 }
          }
        ]
      },
      error:
        /requires exactly input\.back, output\.left, and output\.right/
    },
    {
      name: "left output uses front side",
      definition: {
        ...candidate,
        ports: candidate.ports.map((port) =>
          port.id === "output.left"
            ? { ...port, side: "front" as const }
            : port
        )
      },
      error: /ports\(output\.left\)\.side must be left/
    },
    {
      name: "right output uses the wrong offset",
      definition: {
        ...candidate,
        ports: candidate.ports.map((port) =>
          port.id === "output.right"
            ? { ...port, offset: { right: 0, back: -1 } }
            : port
        )
      },
      error: /ports\(output\.right\)\.offset must be 1,0/
    },
    {
      name: "splitter footprint grows beyond the anchor",
      definition: {
        ...candidate,
        footprint: [
          ...candidate.footprint,
          { right: 1, back: 0 }
        ]
      },
      error: /footprint splitter must be exactly anchor 0,0/
    },
    {
      name: "splitter declares extraction coverage",
      definition: {
        ...candidate,
        extractionCoverage: {
          sourceCells: "anchor",
          minSources: 1,
          maxSources: 1,
          requireSameResourceNodeId: true,
          supportedGroupIds: [
            "extraction-group.renewable-forest"
          ]
        }
      },
      error: /extractionCoverage is only valid for extractors/
    },
    {
      name: "existing belt gains a second output",
      definition: {
        ...requiredSimBuilding("building.belt"),
        ports: [
          ...requiredSimBuilding("building.belt").ports,
          {
            id: "output.left",
            kind: "output",
            side: "left",
            offset: { right: -1, back: 0 }
          }
        ]
      },
      error: /ports has multiple output ports/
    }
  ];

  for (const fixture of cases) {
    it(`rejects ${fixture.name}`, () => {
      expect(() => {
        validateBuildingBehaviorContract(
          fixture.definition,
          fixture.definition.id
        );
        validateBuildingSpatialContract(
          fixture.definition,
          fixture.definition.id
        );
      }).toThrow(fixture.error);
    });
  }

  it("rejects behavior mismatches for every current runtime kind", () => {
    const mismatches = [
      ["building.belt", "process.recipe"],
      ["building.extractor", "transport.single-lane"],
      [
        "building.processor.material-converter",
        "extract.resource"
      ],
      ["building.hub", "process.recipe"]
    ] as const;
    for (const [buildingId, behavior] of mismatches) {
      const building = CONTENT_CATALOG.buildings.find(
        (definition) => definition.id === buildingId
      );
      expect(building).toBeDefined();
      expect(() =>
        validateBuildingBehaviorContract(
          { ...building!, behavior },
          buildingId
        )
      ).toThrow(/does not match runtimeKind/);
    }
  });
});

function requiredSimBuilding(
  id: string
): SimBuildingDefinition {
  const building = CONTENT_CATALOG.buildings.find(
    (definition) => definition.id === id
  );
  if (!building) throw new Error(`Missing ${id}`);
  return building;
}
