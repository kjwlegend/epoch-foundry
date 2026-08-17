import type {
  AchievementEventEnvelope,
  AchievementLocalizedText,
  AchievementSnapshot
} from "@fluxloom/sim";

export const ACHIEVEMENT_COMPLETION_VISIBLE_MS = 5_000;
export const ACHIEVEMENT_COMPLETION_QUEUE_LIMIT = 3;

export interface RuntimeAchievementCompletionItem {
  /** False means the paired snapshot could not safely disclose every required field. */
  readonly disclosed: boolean;
  readonly label: AchievementLocalizedText | null;
  readonly chronicleText: AchievementLocalizedText | null;
  readonly categoryLocalizationKey: string | null;
  readonly eraLocalizationKey: string | null;
}

export interface RuntimeAchievementCompletionGroup {
  readonly id: string;
  readonly kind: "tick" | "overflow";
  readonly tick: number | null;
  readonly total: number;
  readonly presentation: "single" | "multiple" | "summary";
  readonly first: RuntimeAchievementCompletionItem | null;
}

export interface RuntimeAchievementCompletionQueueView {
  readonly groups: readonly RuntimeAchievementCompletionGroup[];
  readonly current: RuntimeAchievementCompletionGroup | null;
  readonly pendingGroupCount: number;
}

export const EMPTY_ACHIEVEMENT_COMPLETION_QUEUE:
  RuntimeAchievementCompletionQueueView = Object.freeze({
    groups: Object.freeze([]),
    current: null,
    pendingGroupCount: 0
  });

interface MatchedCompletion {
  readonly eventId: number;
  readonly tick: number;
  readonly sequenceInTick: number;
  readonly item: RuntimeAchievementCompletionItem;
}

interface InternalTickGroup {
  readonly kind: "tick";
  readonly tick: number;
  readonly completions: readonly MatchedCompletion[];
}

interface InternalOverflowGroup {
  readonly kind: "overflow";
  readonly firstEventId: number;
  readonly total: number;
}

type InternalGroup = InternalTickGroup | InternalOverflowGroup;

/**
 * Presentation-only queue for root-public completion envelopes. It never
 * evaluates an achievement condition and never persists outside a Runtime
 * session.
 */
export class AchievementCompletionQueue {
  private groups: InternalGroup[] = [];
  private readonly seenEventIds = new Set<number>();
  private readonly seenCompletionKeys = new Set<string>();
  private currentStartedAtMs: number | null = null;

  enqueue(
    events: readonly AchievementEventEnvelope[],
    snapshot: AchievementSnapshot | null,
    nowMs: number
  ): RuntimeAchievementCompletionQueueView {
    this.expireCurrent(nowMs);
    const incoming = new Map<number, MatchedCompletion[]>();
    for (const envelope of events) {
      const completionKey = [
        envelope.tick,
        envelope.sequenceInTick,
        envelope.event.achievementId
      ].join(":");
      if (
        this.seenEventIds.has(envelope.eventId) ||
        this.seenCompletionKeys.has(completionKey)
      ) {
        continue;
      }
      this.seenEventIds.add(envelope.eventId);
      this.seenCompletionKeys.add(completionKey);
      const completion: MatchedCompletion = {
        eventId: envelope.eventId,
        tick: envelope.tick,
        sequenceInTick: envelope.sequenceInTick,
        item: matchSnapshotItem(envelope, snapshot)
      };
      const tickGroup = incoming.get(envelope.tick) ?? [];
      tickGroup.push(completion);
      incoming.set(envelope.tick, tickGroup);
    }

    for (const [tick, completions] of [...incoming].sort(
      ([firstTick], [secondTick]) => firstTick - secondTick
    )) {
      this.mergeTickGroup(tick, completions);
    }
    this.collapseOverflow();
    return this.view(nowMs);
  }

  markPresented(
    groupId: string,
    nowMs: number
  ): RuntimeAchievementCompletionQueueView {
    this.expireCurrent(nowMs);
    const current = this.groups[0];
    if (
      current &&
      projectGroup(current).id === groupId &&
      this.currentStartedAtMs === null
    ) {
      this.currentStartedAtMs = nowMs;
    }
    return this.view(nowMs);
  }

  view(nowMs: number): RuntimeAchievementCompletionQueueView {
    this.expireCurrent(nowMs);
    if (this.groups.length === 0) {
      return EMPTY_ACHIEVEMENT_COMPLETION_QUEUE;
    }
    const groups = Object.freeze(this.groups.map(projectGroup));
    return Object.freeze({
      groups,
      current: groups[0] ?? null,
      pendingGroupCount: Math.max(0, groups.length - 1)
    });
  }

  clear(): void {
    this.groups = [];
    this.seenEventIds.clear();
    this.seenCompletionKeys.clear();
    this.currentStartedAtMs = null;
  }

  /** Suppression consumes presentation only; already-seen event identities remain seen. */
  discardAll(): void {
    this.groups = [];
    this.currentStartedAtMs = null;
  }

  private mergeTickGroup(
    tick: number,
    completions: readonly MatchedCompletion[]
  ): void {
    const existingIndex = this.groups.findIndex(
      (group) => group.kind === "tick" && group.tick === tick
    );
    if (existingIndex < 0) {
      this.groups.push({
        kind: "tick",
        tick,
        completions: stableCompletions(completions)
      });
      return;
    }
    const existing = this.groups[existingIndex];
    if (!existing || existing.kind !== "tick") return;
    this.groups[existingIndex] = {
      kind: "tick",
      tick,
      completions: stableCompletions([
        ...existing.completions,
        ...completions
      ])
    };
  }

  private collapseOverflow(): void {
    if (this.groups.length <= ACHIEVEMENT_COMPLETION_QUEUE_LIMIT) return;
    const overflowed = this.groups.slice(
      ACHIEVEMENT_COMPLETION_QUEUE_LIMIT - 1
    );
    this.groups = [
      ...this.groups.slice(0, ACHIEVEMENT_COMPLETION_QUEUE_LIMIT - 1),
      {
        kind: "overflow",
        firstEventId: Math.min(...overflowed.map(firstEventId)),
        total: overflowed.reduce(
          (sum, group) => sum + completionTotal(group),
          0
        )
      }
    ];
  }

  private expireCurrent(nowMs: number): void {
    if (
      this.groups.length === 0 ||
      this.currentStartedAtMs === null ||
      nowMs - this.currentStartedAtMs <
        ACHIEVEMENT_COMPLETION_VISIBLE_MS
    ) {
      return;
    }
    this.groups.shift();
    this.currentStartedAtMs = null;
  }
}

function matchSnapshotItem(
  envelope: AchievementEventEnvelope,
  snapshot: AchievementSnapshot | null
): RuntimeAchievementCompletionItem {
  if (!snapshot || envelope.tick > snapshot.revision.tick) {
    return unavailableItem();
  }
  const rows = snapshot.rows.filter(
    ({ achievementId }) =>
      achievementId === envelope.event.achievementId
  );
  if (rows.length !== 1) return unavailableItem();
  const row = rows[0];
  const completion = row?.completed;
  const visibility = (row as unknown as { readonly visibility?: unknown })
    ?.visibility;
  if (
    !row ||
    row.status !== "completed" ||
    (visibility !== undefined && visibility !== "revealed") ||
    !completion ||
    completion.achievementId !== envelope.event.achievementId ||
    completion.completedTick !== envelope.tick ||
    completion.sequenceInTick !== envelope.sequenceInTick ||
    completion.metricId !== envelope.event.metricId ||
    completion.provenance !== envelope.event.provenance
  ) {
    return unavailableItem();
  }
  const categories = snapshot.categories.filter(
    ({ categoryId }) => categoryId === row.categoryId
  );
  const categoryLocalizationKey =
    categories.length === 1 &&
    typeof categories[0]?.localizationKey === "string" &&
    categories[0].localizationKey.trim().length > 0
      ? categories[0].localizationKey
      : null;
  const label = validLabel(row.label)
    ? Object.freeze({ zhCN: row.label.zhCN, en: row.label.en })
    : null;
  const chronicleText = validLabel(row.chronicleText)
    ? Object.freeze({
        zhCN: row.chronicleText.zhCN,
        en: row.chronicleText.en
      })
    : null;
  const eraLocalizationKey = eraKey(row.eraId);
  if (!label || !categoryLocalizationKey || !eraLocalizationKey) {
    return unavailableItem();
  }
  return Object.freeze({
    disclosed: true,
    label,
    chronicleText,
    categoryLocalizationKey,
    eraLocalizationKey
  });
}

function validLabel(value: AchievementLocalizedText): boolean {
  return typeof value.zhCN === "string" && value.zhCN.trim().length > 0 &&
    (value.en === null || typeof value.en === "string");
}

function unavailableItem(): RuntimeAchievementCompletionItem {
  return Object.freeze({
    disclosed: false,
    label: null,
    chronicleText: null,
    categoryLocalizationKey: null,
    eraLocalizationKey: null
  });
}

function eraKey(eraId: string): string | null {
  switch (eraId) {
    case "era.fireseed":
      return "ui.mvp.era.fireseed";
    case "era.frontier":
      return "ui.mvp.era.frontier";
    default:
      return null;
  }
}

function stableCompletions(
  completions: readonly MatchedCompletion[]
): readonly MatchedCompletion[] {
  return Object.freeze([...completions].sort((first, second) =>
    first.sequenceInTick - second.sequenceInTick ||
    first.eventId - second.eventId
  ));
}

function projectGroup(
  group: InternalGroup
): RuntimeAchievementCompletionGroup {
  if (group.kind === "overflow") {
    return Object.freeze({
      id: `achievement-completion-overflow-${group.firstEventId}`,
      kind: "overflow",
      tick: null,
      total: group.total,
      presentation: "summary",
      first: null
    });
  }
  const total = group.completions.length;
  return Object.freeze({
    id: `achievement-completion-${firstEventId(group)}`,
    kind: "tick",
    tick: group.tick,
    total,
    presentation:
      total === 1 ? "single" : total <= 4 ? "multiple" : "summary",
    first: total <= 4 ? group.completions[0]?.item ?? null : null
  });
}

function firstEventId(group: InternalGroup): number {
  return group.kind === "overflow"
    ? group.firstEventId
    : group.completions[0]?.eventId ?? 0;
}

function completionTotal(group: InternalGroup): number {
  return group.kind === "overflow"
    ? group.total
    : group.completions.length;
}
