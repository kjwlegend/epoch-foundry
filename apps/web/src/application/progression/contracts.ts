import {
  CONTENT_CATALOG,
  type ObjectiveDefinition
} from "@fluxloom/content";
import type {
  ObjectiveId,
  SimulationSummarySnapshot
} from "@fluxloom/sim";
import { translate } from "../../localization/messages";
import type { Locale } from "../../localization/messages";
import {
  notice,
  type RuntimeNotice
} from "../runtime-notice";

export type ContractId = ObjectiveId;

export interface ContractView {
  readonly id: ContractId;
  readonly code: `R-0${1 | 2 | 3 | 4 | 5}`;
  readonly title: string;
  readonly copy: string;
  readonly progressLabel: string;
  readonly progress: number;
  readonly goal: number;
  readonly progressText: string;
  readonly finished: boolean;
  readonly ratePerMinute: number | null;
  readonly requiredRatePerMinute: number | null;
  readonly graceTicks: number;
}

export function currentContract(
  snapshot: SimulationSummarySnapshot,
  locale: Locale = "zh-CN"
): ContractView {
  const progress = snapshot.progression.currentObjective;
  const definition = requiredObjective(progress.id);
  const code = contractCode(definition.order);

  if (progress.kind === "delivery.total") {
    return {
      id: progress.id,
      code,
      title: translate(definition.titleKey, locale),
      copy: translate(definition.descriptionKey, locale),
      progressLabel: translate(definition.progressKey, locale),
      progress: progress.progress,
      goal: progress.goal,
      progressText: `${progress.progress} / ${progress.goal}`,
      finished: progress.finished,
      ratePerMinute: null,
      requiredRatePerMinute: null,
      graceTicks: 0
    };
  }

  return {
    id: progress.id,
    code,
    title: translate(definition.titleKey, locale),
    copy: translate(definition.descriptionKey, locale),
    progressLabel: translate(definition.progressKey, locale),
    progress: progress.progress,
    goal: progress.goal,
    progressText: translate("ui.inspector.seconds", locale, {
      value: `${(progress.qualifiedTicks / 20).toFixed(
        1
      )} / ${(progress.goal / 20).toFixed(0)}`
    }),
    finished: progress.finished,
    ratePerMinute: progress.ratePerMinute,
    requiredRatePerMinute: progress.requiredRatePerMinute,
    graceTicks: progress.graceTicks
  };
}

export function contractStartedMessage(
  contract: ContractView
): RuntimeNotice {
  return notice("notice.contract.a");
}

function requiredObjective(id: string): ObjectiveDefinition {
  const objective = CONTENT_CATALOG.objectives.find(
    (candidate) => candidate.id === id
  );
  if (!objective) throw new Error(`Unknown objective ${id}`);
  return objective;
}

function contractCode(
  order: number
): `R-0${1 | 2 | 3 | 4 | 5}` {
  const safe = Math.min(5, Math.max(1, order)) as
    | 1
    | 2
    | 3
    | 4
    | 5;
  return `R-0${safe}`;
}
