const PRIVATE_ORACLE_FIELDS = [
  "faultCommand",
  "expectedRoot",
  "recoveryCommand",
  "uniqueRootSource",
  "uniqueRootTarget",
  "roundPrivateSeed",
  "expectedTimeline"
] as const;

const CONCRETE_ANSWER_PATTERNS = [
  /(?:故障格|故障坐标|首因坐标|恢复答案)\s*[:：=]\s*(?:\{|\[|\(|-?\d)/u,
  /(?:故障方向|恢复方向)\s*[:：=]\s*(?:north|south|east|west|[0-3])/iu,
  /(?:fault|root|recovery)\s+(?:position|coordinate|direction)\s*[:=]\s*(?:\{|\[|\(|-?\d|north|south|east|west)/iu
] as const;

export function assertM33F5PublicBoundary(
  label: string,
  text: string,
  privateValues: readonly string[] = []
): void {
  for (const field of PRIVATE_ORACLE_FIELDS) {
    const fieldPattern = new RegExp(
      `(?:^|[{"'\\s])${field}(?:["'\\s:]|$)`,
      "u"
    );
    if (fieldPattern.test(text)) {
      throw new Error(
        `${label} exposes private oracle field ${field}`
      );
    }
  }
  for (const pattern of CONCRETE_ANSWER_PATTERNS) {
    if (pattern.test(text)) {
      throw new Error(`${label} exposes a concrete T4 answer`);
    }
  }
  for (const value of privateValues) {
    if (value && text.includes(value)) {
      throw new Error(`${label} exposes a round-private value`);
    }
  }
}
