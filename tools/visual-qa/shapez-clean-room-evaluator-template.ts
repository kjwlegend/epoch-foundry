import type {
  CleanRoomMediaType,
  CleanRoomScoreDimension
} from "./shapez-clean-room-blind-contract";

export function createCleanRoomRawResponseEntry(pair: {
  readonly pairCode: string;
  readonly applicableDimensions: readonly CleanRoomScoreDimension[];
  readonly notApplicable: Readonly<
    Partial<Record<CleanRoomScoreDimension, string>>
  >;
}) {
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
    routeJudgement: "",
    strongestQuality: "",
    largestProblem: "",
    evidenceLocation: "",
    priorityFindings: { P0: [], P1: [], P2: [] },
    leakageDetected: null,
    leakageEvidence: ""
  };
}

export function cleanRoomEvaluatorInstructions(
  mediaType: CleanRoomMediaType,
  pairCount: number
): string {
  if (pairCount === 0) {
    return `# 匿名视觉评价槽\n\n本轨没有通过预检的可评分配对。不要填写分数，也不要推断缺失媒体的质量。\n`;
  }
  const viewing =
    mediaType === "static"
      ? "先观看 5 秒记录首印象，再观看 25 秒完成诊断。"
      : "完整观看每段动态媒体；不要通过单帧推断运输连续性。";
  return `# 匿名视觉评价槽\n\n${viewing}\n\n- 只读取本目录，不查看其他评价槽、实现文件或解盲材料。\n- A 永远表示左侧，B 永远表示右侧。\n- 每项按 0–5、0.5 步进评分；只使用预先锁定的 N/A。\n- 填写偏好、信心、首个焦点、路线判断、最大优点、最大问题及具体位置。\n- 若发现名称、水印、URL、路径或其他身份泄漏，停止评分并记录泄漏证据。\n- 保存原始答案后不得根据其他人的答案改分。\n`;
}
