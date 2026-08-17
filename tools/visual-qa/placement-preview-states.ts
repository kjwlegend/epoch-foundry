import type {
  BuildingDefinitionId,
  GridPosition
} from "@fluxloom/sim";

export type PlacementPreviewStateId =
  | "belt-empty"
  | "belt-reorient"
  | "extractor-resource"
  | "extractor-ground"
  | "occupied"
  | "hub-protected"
  | "demolish-building"
  | "demolish-empty"
  | "locked-tool";

export type PlacementPreviewSelection =
  | {
      readonly type: "building";
      readonly buildingId: BuildingDefinitionId;
    }
  | {
      readonly type: "operation";
      readonly tool: "demolish";
    };

export interface WorldPreviewState {
  readonly id: Exclude<PlacementPreviewStateId, "locked-tool">;
  readonly label: string;
  readonly authority: "placement-preview";
  readonly categoryName: "采集" | "物流";
  readonly toolName: "基础采集器" | "运输轨" | "回收";
  readonly selection: PlacementPreviewSelection;
  readonly position: GridPosition;
  readonly expected: {
    readonly mode: "place" | "reorient" | "demolish";
    readonly allowed: boolean;
    readonly reason:
      | "none"
      | "occupied"
      | "hub"
      | "extractor-needs-resource"
      | "nothing-to-demolish";
    readonly messageIncludes: string;
  };
}

export interface LockedToolState {
  readonly id: "locked-tool";
  readonly label: string;
  readonly authority: "locked-tool";
  readonly categoryName: "生产";
  readonly buildingId: BuildingDefinitionId;
  readonly expectedNoticeIncludes: "材料转换器尚未解锁";
}

export type PlacementPreviewState =
  | WorldPreviewState
  | LockedToolState;

export const PLACEMENT_PREVIEW_STATES:
  readonly PlacementPreviewState[] = [
    worldState(
      "belt-empty",
      "运输轨空地放置",
      "物流",
      "运输轨",
      buildingSelection("building.belt"),
      { x: -5, y: -2 },
      {
        mode: "place",
        allowed: true,
        reason: "none",
        messageIncludes: "可以放置运输轨"
      }
    ),
    worldState(
      "belt-reorient",
      "运输轨原位改向",
      "物流",
      "运输轨",
      buildingSelection("building.belt"),
      { x: -4, y: 0 },
      {
        mode: "reorient",
        allowed: true,
        reason: "none",
        messageIncludes: "调整运输轨方向"
      }
    ),
    worldState(
      "extractor-resource",
      "采集器资源点放置",
      "采集",
      "基础采集器",
      buildingSelection("building.extractor"),
      { x: -6, y: 0 },
      {
        mode: "place",
        allowed: true,
        reason: "none",
        messageIncludes: "可以放置基础采集器"
      }
    ),
    worldState(
      "extractor-ground",
      "采集器普通地面拒绝",
      "采集",
      "基础采集器",
      buildingSelection("building.extractor"),
      { x: -5, y: 0 },
      {
        mode: "place",
        allowed: false,
        reason: "extractor-needs-resource",
        messageIncludes: "请选择林地或地表矿点"
      }
    ),
    worldState(
      "occupied",
      "已有建筑占用",
      "采集",
      "基础采集器",
      buildingSelection("building.extractor"),
      { x: -4, y: 0 },
      {
        mode: "place",
        allowed: false,
        reason: "occupied",
        messageIncludes: "先回收"
      }
    ),
    worldState(
      "hub-protected",
      "研究核心保护",
      "物流",
      "运输轨",
      buildingSelection("building.belt"),
      { x: 0, y: 0 },
      {
        mode: "place",
        allowed: false,
        reason: "hub",
        messageIncludes: "研究核心不能被覆盖"
      }
    ),
    worldState(
      "demolish-building",
      "回收已有建筑",
      "物流",
      "回收",
      { type: "operation", tool: "demolish" },
      { x: -4, y: 0 },
      {
        mode: "demolish",
        allowed: true,
        reason: "none",
        messageIncludes: "将回收：运输轨"
      }
    ),
    worldState(
      "demolish-empty",
      "回收空地拒绝",
      "物流",
      "回收",
      { type: "operation", tool: "demolish" },
      { x: -5, y: 0 },
      {
        mode: "demolish",
        allowed: false,
        reason: "nothing-to-demolish",
        messageIncludes: "没有可回收组件"
      }
    ),
    {
      id: "locked-tool",
      label: "锁定工具入口",
      authority: "locked-tool",
      categoryName: "生产",
      buildingId: "building.processor.material-converter",
      expectedNoticeIncludes: "材料转换器尚未解锁"
    }
  ];

function worldState(
  id: WorldPreviewState["id"],
  label: string,
  categoryName: WorldPreviewState["categoryName"],
  toolName: WorldPreviewState["toolName"],
  selection: WorldPreviewState["selection"],
  position: GridPosition,
  expected: WorldPreviewState["expected"]
): WorldPreviewState {
  return {
    id,
    label,
    authority: "placement-preview",
    categoryName,
    toolName,
    selection,
    position,
    expected
  };
}

function buildingSelection(
  buildingId: BuildingDefinitionId
): PlacementPreviewSelection {
  return { type: "building", buildingId };
}
