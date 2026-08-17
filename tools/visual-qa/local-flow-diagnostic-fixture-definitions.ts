import type {
  BuildingDefinitionId,
  BuildingOperatingState,
  GridPosition,
  ItemId
} from "@fluxloom/sim";
import {
  LOCAL_FLOW_BELT_POSITION,
  LOCAL_FLOW_EXTRACTOR_POSITION,
  LOCAL_FLOW_INVALID_INPUT_UPSTREAM,
  LOCAL_FLOW_PROCESSOR_POSITION,
  type LocalFlowDiagnosticFixtureDefinition,
  type LocalFlowDiagnosticFixtureId,
  type LocalFlowFailureReason,
  type LocalFlowFixtureGroundTruth
} from "./local-flow-diagnostic-fixture-model";

export const LOCAL_FLOW_DIAGNOSTIC_FIXTURE_DEFINITIONS:
  readonly LocalFlowDiagnosticFixtureDefinition[] = [
    definition(
      "extractor-regrowing",
      "林地采集器再生中",
      "extractor",
      LOCAL_FLOW_EXTRACTOR_POSITION,
      groundTruth(
        "building.extractor",
        "regrowing",
        null,
        ["building", "building", "building"],
        ["unknown", "unknown"]
      )
    ),
    definition(
      "extractor-ready-to-output",
      "采集器等待输出",
      "extractor",
      LOCAL_FLOW_EXTRACTOR_POSITION,
      groundTruth(
        "building.extractor",
        "ready-to-output",
        "item.wood",
        ["building", "building", "building"],
        ["accepting", "unknown"]
      )
    ),
    definition(
      "extractor-disconnected-output",
      "采集器出口未连接",
      "extractor",
      LOCAL_FLOW_EXTRACTOR_POSITION,
      groundTruth(
        "building.extractor",
        "disconnected-output",
        "item.wood",
        ["building", "empty", "unknown"],
        ["disconnected", "unknown"],
        1,
        "no-receiver"
      )
    ),
    definition(
      "extractor-blocked-output",
      "采集器出口阻塞",
      "extractor",
      LOCAL_FLOW_EXTRACTOR_POSITION,
      groundTruth(
        "building.extractor",
        "blocked-output",
        "item.wood",
        ["building", "building", "building"],
        ["rejected", "rejected"],
        1,
        "target-full"
      )
    ),
    definition(
      "belt-ready",
      "运输轨空闲",
      "belt",
      LOCAL_FLOW_BELT_POSITION,
      groundTruth(
        "building.belt",
        "ready",
        null,
        ["building", "building", "building"],
        ["unknown", "unknown"]
      )
    ),
    definition(
      "belt-moving",
      "运输轨运输中",
      "belt",
      LOCAL_FLOW_BELT_POSITION,
      groundTruth(
        "building.belt",
        "moving",
        "item.wood",
        ["building", "building", "building"],
        ["unknown", "unknown"]
      )
    ),
    definition(
      "belt-disconnected-output",
      "运输轨出口未连接",
      "belt",
      LOCAL_FLOW_BELT_POSITION,
      groundTruth(
        "building.belt",
        "disconnected-output",
        "item.wood",
        ["building", "empty", "unknown"],
        ["disconnected", "unknown"],
        1,
        "no-receiver"
      )
    ),
    definition(
      "belt-blocked-output",
      "运输轨出口阻塞",
      "belt",
      LOCAL_FLOW_BELT_POSITION,
      groundTruth(
        "building.belt",
        "blocked-output",
        "item.wood",
        ["building", "building", "building"],
        ["rejected", "rejected"],
        1,
        "target-full"
      )
    ),
    definition(
      "processor-waiting-input",
      "材料转换器等待输入",
      "processor",
      LOCAL_FLOW_PROCESSOR_POSITION,
      groundTruth(
        "building.processor.material-converter",
        "waiting-input",
        null,
        ["building", "building", "building"],
        ["unknown", "unknown"],
        0,
        "missing-input"
      )
    ),
    definition(
      "processor-processing",
      "材料转换器加工中",
      "processor",
      LOCAL_FLOW_PROCESSOR_POSITION,
      groundTruth(
        "building.processor.material-converter",
        "processing",
        "item.wood",
        ["building", "building", "building"],
        ["unknown", "unknown"]
      )
    ),
    definition(
      "processor-invalid-input",
      "材料转换器拒绝错误材料",
      "processor",
      LOCAL_FLOW_PROCESSOR_POSITION,
      groundTruth(
        "building.processor.material-converter",
        "invalid-input",
        null,
        ["building", "building", "building"],
        ["unknown", "unknown"],
        0,
        "unsupported-item",
        LOCAL_FLOW_INVALID_INPUT_UPSTREAM
      )
    ),
    definition(
      "processor-blocked-output",
      "材料转换器出口阻塞",
      "processor",
      LOCAL_FLOW_PROCESSOR_POSITION,
      groundTruth(
        "building.processor.material-converter",
        "blocked-output",
        "item.wood-plank",
        ["building", "building", "building"],
        ["rejected", "rejected"],
        1,
        "target-full"
      )
    )
  ];

function definition(
  id: LocalFlowDiagnosticFixtureId,
  label: string,
  family: LocalFlowDiagnosticFixtureDefinition["family"],
  focusPosition: GridPosition,
  groundTruthValue: LocalFlowFixtureGroundTruth
): LocalFlowDiagnosticFixtureDefinition {
  return {
    id,
    label,
    family,
    focusPosition: { ...focusPosition },
    groundTruth: groundTruthValue
  };
}

function groundTruth(
  selectedBuildingId: BuildingDefinitionId,
  selectedOperatingState: BuildingOperatingState,
  selectedItemId: ItemId | null,
  expectedSlotEntityKinds:
    LocalFlowFixtureGroundTruth["expectedSlotEntityKinds"],
  expectedConnectionStatuses:
    LocalFlowFixtureGroundTruth["expectedConnectionStatuses"],
  firstFailureIndex: 0 | 1 | 2 | null = null,
  failureReason: LocalFlowFailureReason | null = null,
  invalidInputUpstream: GridPosition | null = null
): LocalFlowFixtureGroundTruth {
  return {
    selectedBuildingId,
    selectedOperatingState,
    selectedItemId,
    expectedSlotEntityKinds,
    expectedConnectionStatuses,
    firstFailureIndex,
    failureReason,
    invalidInputUpstream: invalidInputUpstream
      ? { ...invalidInputUpstream }
      : null
  };
}
