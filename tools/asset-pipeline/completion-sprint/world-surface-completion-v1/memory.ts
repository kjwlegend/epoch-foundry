import type { PackedGrayAtlas, PackedRgbAtlas } from "./model";

export function createMemoryReport(
  materials1x: PackedRgbAtlas,
  materials2x: PackedRgbAtlas,
  masks1x: PackedGrayAtlas,
  masks2x: PackedGrayAtlas,
  fileBytes: Readonly<Record<string, number>>
): object {
  const lowNative = materials1x.width * materials1x.height * 3 + masks1x.width * masks1x.height;
  const highNative = materials2x.width * materials2x.height * 3 + masks2x.width * masks2x.height;
  const lowRgba = (materials1x.width * materials1x.height + masks1x.width * masks1x.height) * 4;
  const highRgba = (materials2x.width * materials2x.height + masks2x.width * masks2x.height) * 4;
  const mib = (value: number) => Number((value / 1048576).toFixed(4));
  return {
    schemaVersion: 1,
    candidateOnly: true,
    runtimeApproved: false,
    assumptions: {
      materials: "RGB8, 3 decoded bytes per pixel",
      masksAndWarp: "R8 linear coverage, 1 decoded byte per pixel",
      runtimeUploadProofCompleted: false
    },
    low: {
      atlasFiles: ["world-surface-materials@1x.png", "world-surface-masks@1x.png"],
      nativeChannelDecodedBytes: lowNative,
      nativeChannelDecodedMiB: mib(lowNative),
      conservativeRgba8Bytes: lowRgba,
      conservativeRgba8MiB: mib(lowRgba),
      budgetMiB: 4,
      nativeChannelBudgetPass: lowNative <= 4 * 1048576,
      conservativeRgba8BudgetPass: lowRgba <= 4 * 1048576
    },
    high: {
      atlasFiles: ["world-surface-materials@2x.png", "world-surface-masks@2x.png"],
      nativeChannelDecodedBytes: highNative,
      nativeChannelDecodedMiB: mib(highNative),
      conservativeRgba8Bytes: highRgba,
      conservativeRgba8MiB: mib(highRgba),
      budgetMiB: 14,
      nativeChannelBudgetPass: highNative <= 14 * 1048576,
      conservativeRgba8BudgetPass: highRgba <= 14 * 1048576
    },
    switchingPeak: {
      nativeChannelDecodedBytes: lowNative + highNative,
      nativeChannelDecodedMiB: mib(lowNative + highNative),
      budgetMiB: 18,
      nativeChannelBudgetPass: lowNative + highNative <= 18 * 1048576
    },
    fileBytes,
    runtimeMemoryGatePassed: false,
    note: "Native-channel staging fits the budgets; runtime upload format and release memory remain unapproved."
  };
}
