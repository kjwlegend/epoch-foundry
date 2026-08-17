import { readFile } from "node:fs/promises";
import path from "node:path";
import type { MachineExportSpec } from "./machine-candidate-types";

export async function readMachineExportSpec(
  sourceRoot: string
): Promise<{
  readonly spec: MachineExportSpec;
  readonly sourcePath: string;
  readonly sourceBytes: Buffer;
}> {
  const specPath = path.join(sourceRoot, "export-spec.json");
  const value = JSON.parse(
    await readFile(specPath, "utf8")
  ) as MachineExportSpec;
  validateMachineExportSpec(value);
  const sourcePath = path.resolve(sourceRoot, value.source);
  const relativeSource = path.relative(sourceRoot, sourcePath);
  if (
    relativeSource.startsWith("..") ||
    path.isAbsolute(relativeSource)
  ) {
    throw new Error("Machine source must remain inside its source set");
  }
  return {
    spec: value,
    sourcePath,
    sourceBytes: await readFile(sourcePath)
  };
}

function validateMachineExportSpec(
  value: MachineExportSpec
): void {
  if (
    value.schemaVersion !== 1 ||
    value.sourceGrid.columns < 1 ||
    value.sourceGrid.rows < 1 ||
    value.assets.length === 0
  ) {
    throw new Error("Machine export spec is invalid");
  }
  const quadrants =
    value.sourceGrid.columns * value.sourceGrid.rows;
  const ids = new Set<string>();
  for (const asset of value.assets) {
    if (
      ids.has(asset.id) ||
      asset.quadrant < 0 ||
      asset.quadrant >= quadrants ||
      asset.logicalSize.some((size) => size <= 0) ||
      asset.outputPixels.some((size) => size <= 0) ||
      asset.contentPixels.some((size) => size <= 0) ||
      asset.contentPixels.some(
        (size, index) => size > asset.outputPixels[index]!
      ) ||
      asset.anchor.some(
        (coordinate) => coordinate < 0 || coordinate > 1
      )
    ) {
      throw new Error(`Invalid machine export ${asset.id}`);
    }
    ids.add(asset.id);
  }
}
