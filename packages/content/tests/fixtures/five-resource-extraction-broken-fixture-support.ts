import type {
  BuildingDefinition,
  ContentCatalog,
  ResourceNodeDefinition
} from "../../src/content-model";
import { CONTENT_CATALOG } from "../../src/catalog";

export const EXTRACTION_CATALOG = CONTENT_CATALOG;

export interface BrokenCatalogFixture {
  readonly name: string;
  readonly catalog: ContentCatalog;
  readonly error: string | RegExp;
}

export function buildingFixture(
  name: string,
  id: string,
  mutate: (building: BuildingDefinition) => BuildingDefinition,
  error: string | RegExp
): BrokenCatalogFixture {
  return {
    name,
    catalog: {
      ...EXTRACTION_CATALOG,
      buildings: EXTRACTION_CATALOG.buildings.map((building) =>
        building.id === id ? mutate(building) : building
      )
    },
    error
  };
}

export function nodeFixture(
  name: string,
  id: string,
  mutate: (
    resourceNode: ResourceNodeDefinition
  ) => ResourceNodeDefinition,
  error: string | RegExp
): BrokenCatalogFixture {
  return {
    name,
    catalog: {
      ...EXTRACTION_CATALOG,
      resourceNodes: EXTRACTION_CATALOG.resourceNodes.map((node) =>
        node.id === id ? mutate(node) : node
      )
    },
    error
  };
}

export function requiredOutput(building: BuildingDefinition) {
  const output = building.ports.find(
    (port) => port.kind === "output"
  );
  if (!output) throw new Error(`${building.id} has no output`);
  return output;
}

export function requiredCoverage(
  building: BuildingDefinition
) {
  if (!building.extractionCoverage) {
    throw new Error(`${building.id} has no extraction coverage`);
  }
  return building.extractionCoverage;
}
