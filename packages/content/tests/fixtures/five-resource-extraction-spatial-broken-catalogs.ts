import type { BuildingDefinition } from "../../src/content-model";
import {
  buildingFixture,
  requiredOutput,
  type BrokenCatalogFixture
} from "./five-resource-extraction-broken-fixture-support";

export const FIVE_RESOURCE_EXTRACTION_SPATIAL_BROKEN_CATALOGS:
  readonly BrokenCatalogFixture[] = [
    buildingFixture(
      "empty footprint",
      "building.extractor.forestry",
      (building) => ({ ...building, footprint: [] }),
      "building.extractor.forestry.footprint must not be empty"
    ),
    buildingFixture(
      "duplicate footprint offset",
      "building.extractor.surface-mine",
      (building) => ({
        ...building,
        footprint: [
          ...building.footprint,
          { right: 0, back: 0 }
        ]
      }),
      "building.extractor.surface-mine.footprint duplicates offset 0,0"
    ),
    buildingFixture(
      "footprint without anchor",
      "building.extractor.surface-mine",
      (building) => ({
        ...building,
        footprint: [{ right: 0, back: 1 }]
      }),
      "building.extractor.surface-mine.footprint must contain anchor 0,0"
    ),
    buildingFixture(
      "unsafe footprint offset",
      "building.extractor.surface-mine",
      (building) => ({
        ...building,
        footprint: [
          { right: 0, back: 0 },
          { right: Number.MAX_SAFE_INTEGER + 1, back: 1 }
        ]
      }),
      /footprint\[1\] must use safe integer coordinates/
    ),
    buildingFixture(
      "output target inside footprint",
      "building.extractor",
      (building) => ({
        ...building,
        ports: building.ports.map((port) =>
          port.kind === "output"
            ? {
                ...port,
                offset: { right: 0, back: 0 }
              }
            : port
        )
      }),
      /ports\[0\]\.offset is inside footprint/
    ),
    buildingFixture(
      "multiple output ports",
      "building.extractor",
      (building) => ({
        ...building,
        ports: [
          ...building.ports,
          {
            ...requiredOutput(building),
            id: "output.second",
            offset: { right: 1, back: -1 }
          }
        ]
      }),
      "building.extractor.ports has multiple output ports"
    ),
    buildingFixture(
      "missing extractor output",
      "building.extractor.forestry",
      (building) => ({
        ...building,
        ports: building.ports.filter(
          (port) => port.kind !== "output"
        )
      }),
      "building.extractor.forestry.ports requires one output port"
    ),
    buildingFixture(
      "extractor output on wrong side",
      "building.extractor.surface-mine",
      (building) => ({
        ...building,
        ports: building.ports.map((port) =>
          port.kind === "output"
            ? { ...port, side: "back" }
            : port
        )
      }),
      /building\.extractor\.surface-mine\.ports extractor output must target a footprint-aligned front offset/
    ),
    buildingFixture(
      "duplicate port id",
      "building.extractor",
      (building) => ({
        ...building,
        ports: [
          ...building.ports,
          {
            ...requiredOutput(building),
            kind: "input",
            side: "back",
            offset: { right: 0, back: 1 }
          }
        ]
      }),
      "building.extractor.ports duplicates output.front"
    ),
    buildingFixture(
      "unknown port kind",
      "building.extractor",
      (building) => ({
        ...building,
        ports: building.ports.map((port) => ({
          ...port,
          kind: "teleport"
        }))
      }) as unknown as BuildingDefinition,
      /building\.extractor\.ports\[0\]\.kind is invalid/
    ),
    buildingFixture(
      "unknown port side",
      "building.extractor",
      (building) => ({
        ...building,
        ports: building.ports.map((port) => ({
          ...port,
          side: "diagonal"
        }))
      }) as unknown as BuildingDefinition,
      /building\.extractor\.ports\[0\]\.side is invalid/
    ),
    buildingFixture(
      "zero queue capacity",
      "building.extractor",
      (building) => ({
        ...building,
        stats: { ...building.stats, outputQueueCapacity: 0 }
      }),
      /outputQueueCapacity must be a positive integer/
    ),
    buildingFixture(
      "fractional queue capacity",
      "building.extractor",
      (building) => ({
        ...building,
        stats: { ...building.stats, outputQueueCapacity: 1.5 }
      }),
      /outputQueueCapacity must be a positive integer/
    ),
    buildingFixture(
      "queue smaller than compatible batch",
      "building.extractor.forestry",
      (building) => ({
        ...building,
        stats: { ...building.stats, outputQueueCapacity: 2 }
      }),
      /outputAmount exceeds building\.extractor\.forestry output queue capacity 2/
    )
  ];
