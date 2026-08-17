import type {
  ExtractionCoverageDefinition,
  GridOffset,
  RelativePortDefinition,
  SimBuildingDefinition
} from "./simulation-model";
import {
  validateSplitterFootprint,
  validateSplitterPorts
} from "./splitter-spatial-contract";

const STABLE_EXTRACTION_GROUP_ID =
  /^extraction-group\.[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
const STABLE_PORT_ID =
  /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)+$/;

export function validateBuildingSpatialContract(
  definition: SimBuildingDefinition,
  path: string
): void {
  validateFootprint(definition.footprint, `${path}.footprint`);
  validatePorts(definition, path);
  validateExtractionCoverage(definition, path);

  const capacity = definition.stats.outputQueueCapacity;
  if (definition.runtimeKind === "extractor") {
    if (!Number.isSafeInteger(capacity) || (capacity ?? 0) <= 0) {
      throw new Error(
        `${path}.stats.outputQueueCapacity must be a positive integer`
      );
    }
  } else if (capacity !== undefined) {
    throw new Error(
      `${path}.stats.outputQueueCapacity is only valid for extractors`
    );
  }
}

function validateFootprint(
  footprint: readonly GridOffset[],
  path: string
): void {
  if (footprint.length === 0) {
    throw new Error(`${path} must not be empty`);
  }
  const offsets = new Set<string>();
  let hasAnchor = false;
  for (const [index, offset] of footprint.entries()) {
    validateOffset(offset, `${path}[${index}]`);
    const key = offsetKey(offset);
    if (offsets.has(key)) {
      throw new Error(`${path} duplicates offset ${key}`);
    }
    offsets.add(key);
    hasAnchor ||= offset.right === 0 && offset.back === 0;
  }
  if (!hasAnchor) {
    throw new Error(`${path} must contain anchor 0,0`);
  }
}

function validatePorts(
  definition: SimBuildingDefinition,
  path: string
): void {
  if (
    definition.behavior ===
    "transport.round-robin-splitter-v1" ||
    definition.behavior ===
    "transport.dual-input-four-phase-splitter-v1"
  ) {
    validateSplitterFootprint(definition, path);
  }
  if (definition.runtimeKind === "passive") {
    if (definition.ports.length !== 0) {
      throw new Error(`${path}.ports passive building must not have ports`);
    }
    return;
  }
  const portIds = new Set<string>();
  const outputs: RelativePortDefinition[] = [];
  const footprint = new Set(definition.footprint.map(offsetKey));
  for (const [index, port] of definition.ports.entries()) {
    const portPath = `${path}.ports[${index}]`;
    if (!STABLE_PORT_ID.test(port.id)) {
      throw new Error(`${portPath}.id is invalid`);
    }
    if (portIds.has(port.id)) {
      throw new Error(`${path}.ports duplicates ${port.id}`);
    }
    portIds.add(port.id);
    if (port.kind !== "input" && port.kind !== "output") {
      throw new Error(`${portPath}.kind is invalid`);
    }
    if (
      port.side !== "front" &&
      port.side !== "back" &&
      port.side !== "left" &&
      port.side !== "right" &&
      port.side !== "all"
    ) {
      throw new Error(`${portPath}.side is invalid`);
    }
    validateOffset(port.offset, `${portPath}.offset`);
    if (port.kind !== "output") continue;
    outputs.push(port);
    if (footprint.has(offsetKey(port.offset))) {
      throw new Error(`${portPath}.offset is inside footprint`);
    }
  }
  if (
    definition.behavior ===
    "transport.round-robin-splitter-v1" ||
    definition.behavior ===
    "transport.dual-input-four-phase-splitter-v1"
  ) {
    validateSplitterPorts(
      definition,
      path,
      footprint,
      outputs
    );
    return;
  }
  if (outputs.length > 1) {
    throw new Error(`${path}.ports has multiple output ports`);
  }
  if (definition.placeable && outputs.length !== 1) {
    throw new Error(`${path}.ports requires one output port`);
  }
  if (definition.runtimeKind === "hub") {
    const output = outputs[0];
    if (
      outputs.length > 0 &&
      (outputs.length !== 1 ||
        output?.id !== "output.dispatch" ||
        output.side !== "right" ||
        output.offset.right !== 2 ||
        output.offset.back !== 0)
    ) {
      throw new Error(
        `${path}.ports hub requires output.dispatch at local (2,0)`
      );
    }
  }
  if (definition.placeable) {
    const output = outputs[0];
    if (
      !output ||
      output.side !== "front" ||
      output.offset.back !== -1 ||
      !footprint.has(offsetKey({
        right: output.offset.right,
        back: 0
      }))
    ) {
      const owner =
        definition.runtimeKind === "extractor"
          ? "extractor"
          : "placeable";
      throw new Error(
        `${path}.ports ${owner} output must target a footprint-aligned front offset`
      );
    }
  }
}

function validateExtractionCoverage(
  definition: SimBuildingDefinition,
  path: string
): void {
  const coverage = definition.extractionCoverage;
  if (definition.runtimeKind !== "extractor") {
    if (coverage !== undefined) {
      throw new Error(
        `${path}.extractionCoverage is only valid for extractors`
      );
    }
    return;
  }
  if (!coverage) {
    throw new Error(
      `${path}.extractionCoverage is required for extractors`
    );
  }
  const coveragePath = `${path}.extractionCoverage`;
  if (
    coverage.sourceCells !== "anchor" &&
    coverage.sourceCells !== "footprint"
  ) {
    throw new Error(`${coveragePath}.sourceCells is invalid`);
  }
  validateSourceCount(
    coverage.minSources,
    `${coveragePath}.minSources`
  );
  validateSourceCount(
    coverage.maxSources,
    `${coveragePath}.maxSources`
  );
  const availableCells =
    coverage.sourceCells === "anchor"
      ? 1
      : definition.footprint.length;
  if (
    coverage.minSources > coverage.maxSources ||
    coverage.maxSources > availableCells
  ) {
    throw new Error(
      `${coveragePath}.minSources/maxSources exceed source cells`
    );
  }
  if (typeof coverage.requireSameResourceNodeId !== "boolean") {
    throw new Error(
      `${coveragePath}.requireSameResourceNodeId is invalid`
    );
  }
  validateSupportedExtractionGroups(
    coverage,
    `${coveragePath}.supportedGroupIds`
  );
}

function validateSourceCount(value: number, path: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${path} must be a positive integer`);
  }
}

function validateSupportedExtractionGroups(
  coverage: ExtractionCoverageDefinition,
  path: string
): void {
  if (coverage.supportedGroupIds.length === 0) {
    throw new Error(`${path} must not be empty`);
  }
  const ids = new Set<string>();
  for (const [index, groupId] of
    coverage.supportedGroupIds.entries()) {
    if (!STABLE_EXTRACTION_GROUP_ID.test(groupId)) {
      throw new Error(`${path}[${index}] has invalid ID ${groupId}`);
    }
    if (ids.has(groupId)) {
      throw new Error(`${path} duplicates ${groupId}`);
    }
    ids.add(groupId);
  }
}

function validateOffset(offset: GridOffset, path: string): void {
  if (
    !Number.isSafeInteger(offset.right) ||
    !Number.isSafeInteger(offset.back)
  ) {
    throw new Error(`${path} must use safe integer coordinates`);
  }
}

function offsetKey(offset: GridOffset): string {
  return `${offset.right},${offset.back}`;
}
