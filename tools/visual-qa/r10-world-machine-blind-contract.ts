import { createHmac } from "node:crypto";
import {
  R10_BLIND_PAIR_COUNT,
  type R10CapturePlan
} from "./r10-world-machine-capture-config";

export const R10_SCORE_DIMENSIONS = [
  "overall-finish",
  "world-depth",
  "material-region-boundary",
  "grayscale-resource-recognition",
  "hub-mechanical-weight",
  "hub-role-port-readability",
  "flow-readability",
  "terrain-route-safety",
  "material-lighting-grounding",
  "long-session-fit"
] as const;

export type R10ScoreDimension =
  (typeof R10_SCORE_DIMENSIONS)[number];

export const R10_REQUIRED_EVALUATORS = 5;

export function assertR10EvaluatorCount(value: number): number {
  if (!Number.isInteger(value) || value !== R10_REQUIRED_EVALUATORS) {
    throw new Error(
      `R10 blind gate requires exactly ${R10_REQUIRED_EVALUATORS} evaluator slots`
    );
  }
  return value;
}

export const R10_BLIND_SCORE_CONTRACT = {
  schemaVersion: 1,
  sideMapping: { A: "left", B: "right" },
  score: {
    minimum: 0,
    maximum: 5,
    step: 0.5
  },
  confidence: {
    minimum: 1,
    maximum: 5,
    integerOnly: true
  },
  preferenceValues: ["A", "B", "tie"],
  dimensions: R10_SCORE_DIMENSIONS,
  requiredEvidenceFields: [
    "firstFocus",
    "routeAndRoleJudgement",
    "strongestQuality",
    "largestProblem",
    "evidenceLocation",
    "terrainRouteMisread",
    "hubPortOcclusion",
    "hubRolePortsCorrect",
    "leakageDetected",
    "leakageEvidence"
  ],
  sourceIdentityMustRemainUnknown: true
} as const;

export interface R10BlindPairInput {
  readonly pairKey: string;
  readonly playerTask: string;
  readonly plan: R10CapturePlan;
}

export interface R10BlindPairAssignment {
  readonly pairKey: string;
  readonly pairCode: string;
  readonly secondSourceIsLeft: boolean;
}

export interface R10PublicPair {
  readonly pairCode: string;
  readonly task: string;
  readonly A: string;
  readonly B: string;
  readonly composite: string;
  readonly applicableDimensions: readonly R10ScoreDimension[];
  readonly notApplicable: Readonly<
    Partial<Record<R10ScoreDimension, string>>
  >;
}

export interface R10ScoreEntry {
  readonly pairCode: string;
  readonly scores: Readonly<
    Record<"A" | "B", Readonly<Partial<Record<R10ScoreDimension, number | null>>>>
  >;
  readonly notApplicable: Readonly<
    Partial<Record<R10ScoreDimension, string>>
  >;
  readonly preference: "A" | "B" | "tie" | null;
  readonly confidence: number | null;
  readonly firstFocus: string;
  readonly routeAndRoleJudgement: string;
  readonly strongestQuality: string;
  readonly largestProblem: string;
  readonly evidenceLocation: string;
  readonly terrainRouteMisread: Readonly<Record<"A" | "B", boolean | null>>;
  readonly hubPortOcclusion: Readonly<Record<"A" | "B", boolean | null>>;
  readonly hubRolePortsCorrect: Readonly<
    Record<"A" | "B", boolean | null>
  >;
  readonly leakageDetected: boolean | null;
  readonly leakageEvidence: string;
}

export function assertOpaqueR10RoundId(value: string): string {
  if (!/^r-[a-f0-9]{8,32}$/.test(value)) {
    throw new Error(
      "R10 evidence round ID must be opaque lowercase r- plus 8–32 hex characters"
    );
  }
  return value;
}

export function r10EvaluatorCode(
  roundId: string,
  evaluatorIndex: number,
  key: Uint8Array
): string {
  return `E-${opaqueDigest(
    key,
    `${roundId}:evaluator:${evaluatorIndex}`,
    8
  ).toUpperCase()}`;
}

export function createR10BlindAssignments(
  pairs: readonly R10BlindPairInput[],
  options: {
    readonly roundId: string;
    readonly evaluatorCode: string;
    readonly seed: string;
    readonly key: Uint8Array;
  }
): readonly R10BlindPairAssignment[] {
  if (pairs.length !== R10_BLIND_PAIR_COUNT) {
    throw new Error(
      `R10 blind assignment requires ${R10_BLIND_PAIR_COUNT} pairs`
    );
  }
  const ordered = [...pairs].sort((first, second) =>
    seededRank(
      options.seed,
      `${options.evaluatorCode}:order:${first.pairKey}`
    ).localeCompare(
      seededRank(
        options.seed,
        `${options.evaluatorCode}:order:${second.pairKey}`
      )
    )
  );
  const secondLeft = new Set(
    [...ordered]
      .sort((first, second) =>
        seededRank(
          options.seed,
          `${options.evaluatorCode}:side:${first.pairKey}`
        ).localeCompare(
          seededRank(
            options.seed,
            `${options.evaluatorCode}:side:${second.pairKey}`
          )
        )
      )
      .slice(0, Math.floor(ordered.length / 2))
      .map(({ pairKey }) => pairKey)
  );
  return ordered.map(({ pairKey }) => ({
    pairKey,
    pairCode: `P-${opaqueDigest(
      options.key,
      `${options.roundId}:${options.evaluatorCode}:${pairKey}`,
      10
    ).toUpperCase()}`,
    secondSourceIsLeft: secondLeft.has(pairKey)
  }));
}

export function r10AnonymousMediaDigest(
  key: Uint8Array,
  context: {
    readonly roundId: string;
    readonly evaluatorCode: string;
    readonly pairCode: string;
    readonly side: "A" | "B";
  },
  bytes: Uint8Array
): string {
  return createHmac("sha256", key)
    .update(
      `${context.roundId}:${context.evaluatorCode}:${context.pairCode}:${context.side}:`
    )
    .update(bytes)
    .digest("hex")
    .slice(0, 14);
}

export function applicableR10Dimensions(
  plan: R10CapturePlan
): readonly R10ScoreDimension[] {
  const applicable = new Set<R10ScoreDimension>([
    "overall-finish",
    "world-depth",
    "flow-readability",
    "terrain-route-safety",
    "material-lighting-grounding",
    "long-session-fit"
  ]);
  if (plan.sceneId === "extraction" || plan.sceneId === "factory") {
    applicable.add("material-region-boundary");
  }
  if (plan.visionProfile === "achromatopsia") {
    applicable.add("grayscale-resource-recognition");
  }
  if (
    plan.sceneId === "extraction" ||
    plan.sceneId === "processing" ||
    plan.sceneId === "junction" ||
    plan.sceneId === "research" ||
    plan.sceneId === "factory"
  ) {
    applicable.add("hub-mechanical-weight");
    applicable.add("hub-role-port-readability");
  }
  return R10_SCORE_DIMENSIONS.filter((dimension) =>
    applicable.has(dimension)
  );
}

export function r10NotApplicableDimensions(
  applicable: readonly R10ScoreDimension[]
): Readonly<Partial<Record<R10ScoreDimension, string>>> {
  const allowed = new Set(applicable);
  return Object.fromEntries(
    R10_SCORE_DIMENSIONS.filter((dimension) => !allowed.has(dimension)).map(
      (dimension) => [
        dimension,
        "The assigned frame does not contain the required role or viewing profile."
      ]
    )
  );
}

export function createR10ScoreEntry(
  pair: R10PublicPair
): R10ScoreEntry {
  const emptyScores = Object.fromEntries(
    pair.applicableDimensions.map((dimension) => [dimension, null])
  );
  return {
    pairCode: pair.pairCode,
    scores: { A: { ...emptyScores }, B: { ...emptyScores } },
    notApplicable: pair.notApplicable,
    preference: null,
    confidence: null,
    firstFocus: "",
    routeAndRoleJudgement: "",
    strongestQuality: "",
    largestProblem: "",
    evidenceLocation: "",
    terrainRouteMisread: { A: null, B: null },
    hubPortOcclusion: { A: null, B: null },
    hubRolePortsCorrect: { A: null, B: null },
    leakageDetected: null,
    leakageEvidence: ""
  };
}

export function isPristineR10ScoreSubmission(value: unknown): boolean {
  if (!isRecord(value) || !Array.isArray(value.entries)) return false;
  return value.entries.every((entry) => {
    if (!isRecord(entry) || !isRecord(entry.scores)) return false;
    if (
      entry.preference !== null ||
      entry.confidence !== null ||
      entry.leakageDetected !== null
    ) {
      return false;
    }
    for (const side of ["A", "B"] as const) {
      const scores = entry.scores[side];
      if (!isRecord(scores)) return false;
      if (Object.values(scores).some((score) => score !== null)) return false;
    }
    for (const field of [
      "firstFocus",
      "routeAndRoleJudgement",
      "strongestQuality",
      "largestProblem",
      "evidenceLocation",
      "leakageEvidence"
    ]) {
      if (entry[field] !== "") return false;
    }
    return (
      isNullSideRecord(entry.terrainRouteMisread) &&
      isNullSideRecord(entry.hubPortOcclusion) &&
      isNullSideRecord(entry.hubRolePortsCorrect)
    );
  });
}

export function r10EvaluatorInstructions(pairCount: number): string {
  return `# 匿名游戏画面评价\n\n- 本目录包含 ${pairCount} 个来源未知的 A/B 配对。A 始终是左图，B 始终是右图。\n- 先看 5 秒记录第一焦点，再用 25 秒判断生产路线、中央设备角色和地表层次。\n- 每项按 0–5 分、0.5 步进评分；只填写模板已经列出的维度。\n- 必须填写偏好、1–5 信心、路线判断、最大优点、最大问题及具体位置。\n- 分别标记地表是否像道路或另一套物流，以及中央设备是否遮挡端口。\n- 对含 Hub 角色评分的配对，分别填写 A/B 是否正确表达四向收料口；其他配对保持 null 或 false。\n- 完成全部配对后，将 scores.json 顶层 status 改为 completed-independent-evaluation。\n- 不要查看其他目录、实现文件、版本信息、私有映射或其他评价者答案。\n- 若发现名称、路径、版本、作者或目标答案泄漏，停止评分并记录证据。\n`;
}

function opaqueDigest(
  key: Uint8Array,
  value: string,
  length: number
): string {
  return createHmac("sha256", key)
    .update(value)
    .digest("hex")
    .slice(0, length);
}

function seededRank(seed: string, value: string): string {
  return createHmac("sha256", seed).update(value).digest("hex");
}

function isNullSideRecord(value: unknown): boolean {
  return (
    isRecord(value) && value.A === null && value.B === null
  );
}

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
