export const CLEAN_ROOM_SCENES = [
  {
    sceneId: "cr-01-extraction",
    matchGrade: "task-match",
    playerTask: "判断资源从哪里进入生产系统，并追踪它到交付端。"
  },
  {
    sceneId: "cr-02-belt-continuity",
    matchGrade: "task-match",
    playerTask: "判断运输方向，并检查直线、转角与端口之间是否连续。"
  },
  {
    sceneId: "cr-03-processing",
    matchGrade: "semantic-match",
    playerTask: "辨认加工设备的输入、处理过程与输出。"
  },
  {
    sceneId: "cr-04-junction",
    matchGrade: "semantic-match",
    playerTask: "在密集线路中追踪分支、汇入与主物流方向。"
  },
  {
    sceneId: "cr-05-fault",
    matchGrade: "semantic-match",
    playerTask: "辨认线路中的堵塞、停滞或断开位置。"
  },
  {
    sceneId: "cr-06-factory",
    matchGrade: "semantic-match",
    playerTask: "判断完整工坊的生产层级与主要物流路线。"
  }
] as const;

export type CleanRoomSceneId =
  (typeof CLEAN_ROOM_SCENES)[number]["sceneId"];
export type CleanRoomMatchGrade =
  (typeof CLEAN_ROOM_SCENES)[number]["matchGrade"];
export type CleanRoomMediaType = "static" | "motion";

export const STATIC_SCORE_DIMENSIONS = [
  "commercial-finish",
  "original-cohesion",
  "world-depth",
  "machine-credibility",
  "material-lighting-grounding",
  "single-frame-route-readability",
  "static-state-feedback",
  "composition-density",
  "resource-item-recognition",
  "long-view-comfort"
] as const;

export const MOTION_SCORE_DIMENSIONS = [
  "direction-in-two-seconds",
  "cross-grid-continuity",
  "turn-merge-port-continuity",
  "moving-item-traceability",
  "machine-handoff",
  "running-starved-blocked-readability",
  "causal-response",
  "rhythm-weight-vitality",
  "frame-stability-aliasing",
  "motion-comfort-play-intent"
] as const;

export type StaticScoreDimension =
  (typeof STATIC_SCORE_DIMENSIONS)[number];
export type MotionScoreDimension =
  (typeof MOTION_SCORE_DIMENSIONS)[number];
export type CleanRoomScoreDimension =
  | StaticScoreDimension
  | MotionScoreDimension;

export const CLEAN_ROOM_SCORE_CONTRACT = {
  schemaVersion: 1,
  sideMapping: { A: "left", B: "right" },
  score: {
    minimum: 0,
    maximum: 5,
    step: 0.5,
    notApplicableToken: "N/A",
    notApplicableMustBePredeclared: true,
    asymmetricNotApplicableInvalidatesPair: true
  },
  confidence: { minimum: 1, maximum: 5, integerOnly: true },
  preferenceValues: ["A", "B", "tie"],
  mediaContracts: {
    static: {
      dimensions: STATIC_SCORE_DIMENSIONS,
      requiredFormat: "png",
      requiredWidth: 1440,
      requiredHeight: 900
    },
    motion: {
      dimensions: MOTION_SCORE_DIMENSIONS,
      requiredFormat: "webm",
      requiredWidth: 1440,
      requiredHeight: 900,
      requiredDurationSeconds: 10,
      requiredFps: 30
    }
  },
  requiredEvidenceFields: [
    "firstFocus",
    "routeJudgement",
    "strongestQuality",
    "largestProblem",
    "evidenceLocation",
    "priorityFindings"
  ],
  sourceIdentityMustRemainUnknown: true
} as const;

export const PUBLIC_LEAK_MARKERS = [
  "fluxloom",
  "shapez",
  "流光织造",
  "tobspr",
  "kjwlabs",
  "candidate",
  "baseline",
  "reference-game",
  "official-reference",
  "source-a",
  "source-b",
  "first-source",
  "second-source",
  "pair-mapping",
  "reference-manifest",
  "source-captures",
  "http://",
  "https://",
  "/users/",
  "\\users\\"
] as const;

export function scoreDimensions(
  mediaType: CleanRoomMediaType
): readonly CleanRoomScoreDimension[] {
  return mediaType === "static"
    ? STATIC_SCORE_DIMENSIONS
    : MOTION_SCORE_DIMENSIONS;
}
