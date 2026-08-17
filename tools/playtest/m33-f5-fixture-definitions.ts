import type {
  M33F5FixtureDefinition,
  M33F5TaskId
} from "./m33-f5-fixture-model";

const DEFINITIONS: readonly M33F5FixtureDefinition[] = [
  {
    id: "m33-f5-t1-new-workshop",
    task: "T1",
    title: "基础采集：木与表层金",
    filename: "m33-f5-t1-new-workshop.save.json",
    camera: {
      center: { x: 0, y: 0 },
      zoom: 0.65,
      focusPosition: { x: 0, y: 0 },
      openInspector: false
    },
    initialFacts: [
      "新工坊，无预建建筑、交付、完成目标或专用设备解锁",
      "基础采集器与运输轨由当前内容真实初始解锁",
      "林地 (-6,0) 与唯一金矿 (±13,0) 来自分布 V4"
    ],
    publicAssertions: [
      assertion("t1-empty", "建筑数、交付数和完成目标数均为 0"),
      assertion(
        "t1-initial-unlocks",
        "仅验证基础采集器与运输轨可用，两台当前专用采集器均未解锁"
      ),
      assertion(
        "t1-resource-identity",
        "两个金矿固定教学点共享唯一 resource-node.gold-surface identity"
      )
    ]
  },
  {
    id: "m33-f5-t2-forestry",
    task: "T2",
    title: "林地专用设备与 2×2 占格",
    filename: "m33-f5-t2-forestry.save.json",
    camera: {
      center: { x: -4, y: 0 },
      zoom: 1.2,
      focusPosition: { x: -6, y: 0 },
      openInspector: false
    },
    initialFacts: [
      "R-01 通过真实木材交付完成，林场由领域解锁授予",
      "教学林地及完整 2×2 footprint 未占用",
      "(-4,0) 至 (-2,0) 的运输目标已存在，(-5,0) 留给玩家连接"
    ],
    publicAssertions: [
      assertion(
        "t2-progression",
        "木材目标已完成且林场真实解锁，铁矿目标仍未完成"
      ),
      assertion(
        "t2-clear-footprint",
        "林场 east 放置在 (-6,0) 合法且四个占格为空"
      ),
      assertion(
        "t2-output-target",
        "预建运输目标不占用林场输出格或替玩家完成最终连接"
      )
    ]
  },
  {
    id: "m33-f5-t3-surface-comparison",
    task: "T3",
    title: "基础采集与地表矿机比较",
    filename: "m33-f5-t3-surface-comparison.save.json",
    camera: {
      center: { x: 3, y: 0 },
      zoom: 1.2,
      focusPosition: { x: 5, y: 0 },
      openInspector: false
    },
    initialFacts: [
      "R-01 与 R-02 均通过真实顺序交付完成，地表矿机真实解锁",
      "相邻铁矿 (5,0)/(6,0) 均未占用",
      "(3,0) 至 (2,0) 的公共运输目标存在，(4,0) 留给玩家连接"
    ],
    publicAssertions: [
      assertion(
        "t3-progression",
        "木材与铁矿目标已完成且地表矿机真实解锁"
      ),
      assertion(
        "t3-basic-placement",
        "基础采集器可在 (5,0) 合法朝 west 放置"
      ),
      assertion(
        "t3-dual-placement",
        "地表矿机可在 (5,0) 合法朝 west 覆盖两处铁矿"
      )
    ]
  },
  {
    id: "m33-f5-t4-block-and-recover",
    task: "T4",
    title: "固定故障演练、定位具体格并恢复",
    filename: "m33-f5-t4-block-and-recover.save.json",
    camera: {
      center: { x: 3, y: 0 },
      zoom: 1.25,
      focusPosition: { x: 5, y: 0 },
      openInspector: false
    },
    initialFacts: [
      "单源基础铁采集器与三格直线运输轨已进入真实稳定运行",
      "采集 FIFO 未满，完整路线无拒绝、无首因、无 lastRejection",
      "固定继续窗口持续交付且不会产生伪 blocked 或 disconnected 状态"
    ],
    publicAssertions: [
      assertion(
        "t4-stable-start",
        "起始线继续运行时有新增交付，整条因果链始终没有首因或拒绝"
      ),
      assertion(
        "t4-private-fault-ready",
        "PREP-03 可对干净起点执行一条私有、固定、正常旋转命令并记录结果"
      ),
      assertion(
        "t4-private-oracle-separated",
        "故障格、故障方向、唯一首因和恢复答案不出现在公开 manifest"
      )
    ]
  },
  {
    id: "m33-f5-t6-throughput",
    task: "T6",
    title: "解释理论/实际差距并有效改造",
    filename: "m33-f5-t6-throughput.save.json",
    camera: {
      center: { x: 3, y: 0 },
      zoom: 1.2,
      focusPosition: { x: 5, y: 0 },
      openInspector: false
    },
    initialFacts: [
      "双铁地表矿机与单轨下游已通过真实模拟进入长稳态",
      "固定 60 秒探针实际交付 133，理论上限 133.333/分钟",
      "当前单轨容量高于双源采集上限，因此不存在可修复的正基线首瓶颈"
    ],
    publicAssertions: [
      assertion(
        "t6-stable-baseline",
        "固定 1,200 tick 窗口真实交付 133 件铁矿且无 blocked-output"
      ),
      assertion(
        "t6-no-headroom",
        "当前实际值已达到理论上限的 99% 以上，保持同一机器不可能仅靠下游改造提高 20%"
      ),
      assertion(
        "t6-blocked-honestly",
        "该 fixture 可重放但不具备协议要求的真实首瓶颈，必须保持 qualification=blocked"
      )
    ]
  }
];

export function m33F5FixtureDefinitions():
  readonly M33F5FixtureDefinition[] {
  return DEFINITIONS;
}

export function requiredM33F5FixtureDefinition(
  id: M33F5TaskId
): M33F5FixtureDefinition {
  const definition = DEFINITIONS.find(
    (candidate) => candidate.id === id
  );
  if (!definition) {
    throw new Error(`Missing M3.3 F5 fixture definition ${id}`);
  }
  return definition;
}

function assertion(
  id: string,
  expectation: string
) {
  return { id, expectation } as const;
}
