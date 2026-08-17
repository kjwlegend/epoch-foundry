import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  encodeSave
} from "@fluxloom/sim";
import {
  VisualFixtureBuilder
} from "./visual-fixture-builder";
import {
  buildVisualSceneLayout
} from "./visual-scene-layouts";

export const VISUAL_SCENE_IDS = [
  "extraction",
  "processing",
  "junction",
  "research",
  "fault",
  "factory"
] as const;

export const VISUAL_DIAGNOSTIC_SCENE_IDS = [
  "extractor-cardinals",
  "extractor-states",
  "belt-topology-evidence"
] as const;

export const ALL_VISUAL_SCENE_IDS = [
  ...VISUAL_SCENE_IDS,
  ...VISUAL_DIAGNOSTIC_SCENE_IDS
] as const;

export type VisualSceneId =
  (typeof ALL_VISUAL_SCENE_IDS)[number];

export interface VisualSceneFixture {
  readonly id: VisualSceneId;
  readonly title: string;
  readonly purpose: string;
  readonly focusPosition: {
    readonly x: number;
    readonly y: number;
  } | null;
  readonly serialized: string;
  readonly seed: number;
  readonly tick: number;
  readonly buildingCount: number;
  readonly itemCount: number;
}

export interface VisualSceneFixtureOptions {
  /**
   * Presentation-only evidence may sample additional deterministic seeds.
   * Omitting this option preserves the frozen scene seed contract.
   */
  readonly seed?: number;
}

const VISUAL_SEED = 0x56_51_41;
const EXTRACTOR_CARDINALS_SEED = 37;
const BELT_TOPOLOGY_EVIDENCE_SEED = 1;
const SCENE_COPY: Readonly<
  Record<
    VisualSceneId,
    { readonly title: string; readonly purpose: string }
  >
> = {
  extraction: {
    title: "五资源采集",
    purpose: "资源地表、采集方向、批次和主干接入"
  },
  processing: {
    title: "木材加工",
    purpose: "输入、加工进度、输出和材料变化"
  },
  junction: {
    title: "高密度物流",
    purpose: "密集线路、流向、物品追踪和遮挡"
  },
  research: {
    title: "多材料研究",
    purpose: "五资源进度、研究核心和目标层级"
  },
  fault: {
    title: "堵塞与错误输入",
    purpose: "故障优先级、诊断状态和恢复路径"
  },
  factory: {
    title: "中期工坊",
    purpose: "近中远层次、整体规模和帧稳定"
  },
  "extractor-cardinals": {
    title: "采集器四方向专项",
    purpose: "同镜头验证四方向实体接头、固定世界光和单格尺度"
  },
  "extractor-states": {
    title: "采集器状态矩阵",
    purpose: "同方向验证采集中、待输出、断开、堵塞和选中"
  },
  "belt-topology-evidence": {
    title: "连续运输带绝对核验",
    purpose:
      "同镜头验证直线、完整直角、真实汇入、端头、资源近邻、机器接缝与三种运行状态"
  }
};

export function createVisualSceneFixture(
  id: VisualSceneId,
  options: VisualSceneFixtureOptions = {}
): VisualSceneFixture {
  const defaultSeed =
    id === "belt-topology-evidence"
      ? BELT_TOPOLOGY_EVIDENCE_SEED
      : id === "extractor-cardinals" || id === "extractor-states"
        ? EXTRACTOR_CARDINALS_SEED
        : VISUAL_SEED;
  const seed = options.seed ?? defaultSeed;
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffff_ffff) {
    throw new Error(
      "Visual scene seed must be an unsigned 32-bit integer"
    );
  }
  const builder = new VisualFixtureBuilder(seed);
  const focusPosition = buildVisualSceneLayout(id, builder);

  const save = builder.save(
    id === "research"
      ? {
          wood: 6,
          iron: 8,
          copper: 6,
          coal: 9,
          gold: 2
        }
      : { wood: 6 }
  );
  Simulation.fromSave(save, SIMULATION_CONTENT);
  const itemCount = save.buildings.reduce(
    (count, building) =>
      count +
      (building.kind === "extractor"
        ? building.outputQueue.length
        : building.kind === "splitter-four-phase"
          ? Number(building.inputLeftItem !== null) +
            Number(building.inputRightItem !== null)
          : building.item
            ? 1
            : 0),
    0
  );

  return {
    id,
    ...SCENE_COPY[id],
    focusPosition,
    serialized: encodeSave(save),
    seed,
    tick: save.tick,
    buildingCount: save.buildings.length,
    itemCount
  };
}
