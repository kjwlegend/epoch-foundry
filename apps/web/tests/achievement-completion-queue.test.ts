import { describe, expect, it } from "vitest";
import type {
  AchievementEventEnvelope,
  AchievementId,
  AchievementSnapshot
} from "@fluxloom/sim";
import {
  ACHIEVEMENT_COMPLETION_VISIBLE_MS,
  AchievementCompletionQueue
} from "../src/application/achievements/achievement-completion-queue";

describe("AchievementCompletionQueue", () => {
  it("groups one authoritative tick in stable sequence order", () => {
    const first = event(10, 8, 0, "achievement.first.alpha");
    const second = event(11, 8, 1, "achievement.first.beta");
    const queue = new AchievementCompletionQueue();
    const view = queue.enqueue(
      [second, first],
      snapshot([first, second]),
      100
    );

    expect(view.groups).toHaveLength(1);
    expect(view.current).toMatchObject({
      kind: "tick",
      tick: 8,
      total: 2,
      presentation: "multiple",
      first: {
        disclosed: true,
        label: { zhCN: "成就 10", en: "Achievement 10" },
        chronicleText: { zhCN: "纪事", en: "Chronicle" },
        categoryLocalizationKey: "achievement.category.first-spark",
        eraLocalizationKey: "ui.mvp.era.fireseed"
      }
    });
  });

  it("deduplicates repeated envelopes and completion identities", () => {
    const original = event(10, 8, 0, "achievement.first.alpha");
    const repeatedWithAnotherEventId = {
      ...original,
      eventId: 99
    };
    const queue = new AchievementCompletionQueue();
    queue.enqueue([original], snapshot([original]), 0);
    const view = queue.enqueue(
      [original, repeatedWithAnotherEventId],
      snapshot([original]),
      10
    );

    expect(view.current?.total).toBe(1);
    expect(view.groups).toHaveLength(1);
  });

  it("collapses overflow after three queued groups without duplicating Journal facts", () => {
    const events = [
      event(1, 1, 0, "achievement.first.one"),
      event(2, 2, 0, "achievement.first.two"),
      event(3, 3, 0, "achievement.first.three"),
      event(4, 4, 0, "achievement.first.four")
    ];
    const queue = new AchievementCompletionQueue();
    const view = queue.enqueue(events, snapshot(events), 0);

    expect(view.groups).toHaveLength(3);
    expect(view.groups[0]).toMatchObject({ tick: 1, total: 1 });
    expect(view.groups[1]).toMatchObject({ tick: 2, total: 1 });
    expect(view.groups[2]).toMatchObject({
      kind: "overflow",
      tick: null,
      total: 2,
      presentation: "summary"
    });
  });

  it("summarizes more than four completions from one authoritative tick", () => {
    const events = Array.from({ length: 5 }, (_, index) =>
      event(
        index + 1,
        3,
        index,
        `achievement.first.${index}` as AchievementId
      )
    );
    const view = new AchievementCompletionQueue().enqueue(
      [...events].reverse(),
      snapshot(events),
      0
    );

    expect(view.current).toMatchObject({
      kind: "tick",
      tick: 3,
      total: 5,
      presentation: "summary",
      first: null
    });
  });

  it("gives each queued group a full five-second visible interval", () => {
    const first = event(1, 1, 0, "achievement.first.one");
    const second = event(2, 2, 0, "achievement.first.two");
    const queue = new AchievementCompletionQueue();
    const firstView = queue.enqueue(
      [first, second],
      snapshot([first, second]),
      50
    );
    queue.markPresented(firstView.current?.id ?? "", 50);

    expect(queue.view(50 + ACHIEVEMENT_COMPLETION_VISIBLE_MS - 1)
      .current?.tick).toBe(1);
    const secondView = queue.view(
      50 + ACHIEVEMENT_COMPLETION_VISIBLE_MS
    );
    expect(secondView.current?.tick).toBe(2);
    queue.markPresented(
      secondView.current?.id ?? "",
      50 + ACHIEVEMENT_COMPLETION_VISIBLE_MS
    );
    expect(queue.view(50 + ACHIEVEMENT_COMPLETION_VISIBLE_MS * 2 - 1)
      .current?.tick).toBe(2);
    expect(queue.view(50 + ACHIEVEMENT_COMPLETION_VISIBLE_MS * 2)
      .current).toBeNull();
  });

  it("does not spend the five-second interval before the active group is presented", () => {
    const completion = event(1, 1, 0, "achievement.first.one");
    const queue = new AchievementCompletionQueue();
    const view = queue.enqueue([completion], snapshot([completion]), 0);

    expect(queue.view(ACHIEVEMENT_COMPLETION_VISIBLE_MS * 3).current?.id)
      .toBe(view.current?.id);
    queue.markPresented(
      view.current?.id ?? "",
      ACHIEVEMENT_COMPLETION_VISIBLE_MS * 3
    );
    expect(queue.view(ACHIEVEMENT_COMPLETION_VISIBLE_MS * 4 - 1).current)
      .not.toBeNull();
    expect(queue.view(ACHIEVEMENT_COMPLETION_VISIBLE_MS * 4).current)
      .toBeNull();
  });

  it("fails closed for a mismatched or hidden snapshot row", () => {
    const completion = event(1, 1, 0, "achievement.first.hidden");
    const authoritative = snapshot([completion]);
    const hidden = {
      ...authoritative,
      rows: authoritative.rows.map((row) => ({
        ...row,
        visibility: "hidden"
      }))
    } as AchievementSnapshot;
    const queue = new AchievementCompletionQueue();
    const view = queue.enqueue([completion], hidden, 0);

    expect(view.current?.first).toEqual({
      disclosed: false,
      label: null,
      chronicleText: null,
      categoryLocalizationKey: null,
      eraLocalizationKey: null
    });
  });

  it("suppresses resident celebrations without making duplicate events new", () => {
    const completion = event(1, 1, 0, "achievement.first.one");
    const queue = new AchievementCompletionQueue();
    queue.enqueue([completion], snapshot([completion]), 0);
    queue.discardAll();

    expect(queue.view(1).current).toBeNull();
    expect(queue.enqueue([completion], snapshot([completion]), 2).current)
      .toBeNull();
  });

  it("clears presentation history when the Runtime session changes", () => {
    const completion = event(1, 1, 0, "achievement.first.one");
    const queue = new AchievementCompletionQueue();
    queue.enqueue([completion], snapshot([completion]), 0);
    queue.clear();

    expect(queue.view(1)).toMatchObject({ current: null, groups: [] });
    expect(queue.enqueue([completion], snapshot([completion]), 2)
      .current?.total).toBe(1);
  });
});

function event(
  eventId: number,
  tick: number,
  sequenceInTick: number,
  achievementId: AchievementId
): AchievementEventEnvelope {
  return {
    eventId,
    tick,
    sequenceInTick,
    event: {
      type: "achievement.completed",
      achievementId,
      scope: "world",
      metricId: `metric.${eventId}`,
      provenance: "live-event"
    }
  };
}

function snapshot(
  events: readonly AchievementEventEnvelope[]
): AchievementSnapshot {
  return {
    revision: {
      tick: Math.max(0, ...events.map(({ tick }) => tick)),
      catalogVersion: "achievement.current-executable.v1",
      stateVersion: 1
    },
    summary: {
      completedTotal: events.length,
      revealedTotal: events.length,
      disclosedTotal: events.length,
      hiddenDenominatorDisclosed: false
    },
    categories: [{
      categoryId: "achievement-category.first-spark",
      localizationKey: "achievement.category.first-spark",
      deterministicOrder: 1,
      definitionCount: events.length
    }],
    rows: events.map((envelope) => ({
      achievementId: envelope.event.achievementId,
      deterministicOrder: envelope.eventId,
      localizationKey: `achievement.${envelope.eventId}.name`,
      chronicleEntryKey: `achievement.${envelope.eventId}.chronicle`,
      label: {
        zhCN: `成就 ${envelope.eventId}`,
        en: `Achievement ${envelope.eventId}`
      },
      chronicleText: { zhCN: "纪事", en: "Chronicle" },
      categoryId: "achievement-category.first-spark",
      eraId: "era.fireseed",
      status: "completed",
      progress: null,
      completed: {
        achievementId: envelope.event.achievementId,
        completedTick: envelope.tick,
        sequenceInTick: envelope.sequenceInTick,
        metricId: envelope.event.metricId,
        provenance: envelope.event.provenance
      },
      unavailableReason: null
    }))
  };
}
