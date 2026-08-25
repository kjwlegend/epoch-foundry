import { useTranslation } from "../../localization/localization-context";
import { formatResourceQuantity } from "../format-resource-quantity";
import {
  buildingLabelKey,
  constructionStatusKey,
  failurePhaseKey,
  failureReasonKey,
  itemLabelKey,
  projectStatusKey,
  recoveryActionKey,
  type MvpCivilizationFailure,
  type MvpConstructionAuthorization,
  type MvpItemStack,
  type MvpPhysicalReceiver,
  supplyStatusKey,
  type MvpCivilizationPanelModel,
  type MvpCivilizationPanelInput,
  type MvpEraRequirement,
  type MvpRequirementModel
} from "./mvp-civilization-panel-model";

export function MvpCivilizationDetails({
  presentation,
  model,
  onAuthorizeHeadquartersConstruction,
  onAuthorizeOutpostConstruction,
  onLocateWorldCell
}: {
  readonly presentation: Extract<
    MvpCivilizationPanelInput,
    { readonly status: "available" }
  >;
  readonly model: MvpCivilizationPanelModel;
  readonly onAuthorizeHeadquartersConstruction?: (() => void) | undefined;
  readonly onAuthorizeOutpostConstruction?: (() => void) | undefined;
  /** Optional world focus seam supplied by the shell that owns runtime input. */
  readonly onLocateWorldCell?:
    ((position: { readonly x: number; readonly y: number }) => void) | undefined;
}) {
  const t = useTranslation();
  const { civilization, scenario } = presentation;
  return (
    <details class="mvp-civilization-details">
      <summary>{t("ui.mvp.details")}</summary>
      {model.boundary.state === "inside" && (
        <p
          class="mvp-boundary-details is-inside"
          role="status"
          data-boundary-status="inside"
        >
          <span class="mvp-state-symbol" aria-hidden="true">
            ✓
          </span>
          {t("ui.mvp.boundary.inside")}
        </p>
      )}
      <div
        class="mvp-civilization-diagnostics"
        data-scenario-id={scenario.scenarioId}
        data-scenario-version={scenario.scenarioVersion}
        data-seed={scenario.seed}
      >
        <span>
          {t("ui.mvp.scenario-version", {
            value: scenario.scenarioVersion
          })}
        </span>
        <span>{t("ui.mvp.seed-details", { value: scenario.seed })}</span>
      </div>
      <p class="mvp-boundary-details">
        {t("ui.mvp.boundary-details", {
          minX: scenario.playableBounds.minX,
          maxX: scenario.playableBounds.maxX,
          minY: scenario.playableBounds.minY,
          maxY: scenario.playableBounds.maxY
        })}
      </p>
      <dl
        class="mvp-civilization-facts"
        data-headquarters-project-status={
          civilization.headquarters.projectStatus
        }
        data-headquarters-progress={
          civilization.headquarters.projectProgressTicks ?? undefined
        }
        data-headquarters-completion={
          civilization.headquarters.projectCompletionTicks ?? undefined
        }
        data-outpost-project-status={
          civilization.settlement.projectStatus
        }
        data-outpost-progress={
          civilization.settlement.projectProgressTicks ?? undefined
        }
        data-outpost-completion={
          civilization.settlement.projectCompletionTicks ?? undefined
        }
        data-supply-status={civilization.settlement.supply.status}
        data-supply-rate={
          civilization.settlement.supply.requiredPerMinute ?? undefined
        }
        data-supply-window-ticks={
          civilization.settlement.supply.measurementWindowTicks ?? undefined
        }
        data-supply-qualification-ticks={
          civilization.settlement.supply.qualificationTargetTicks ?? undefined
        }
        data-supply-qualified-ticks={
          civilization.settlement.supply.qualifiedTicks ?? undefined
        }
        data-supply-grace-ticks={
          civilization.settlement.supply.graceTicks ?? undefined
        }
        data-supply-grace-limit-ticks={
          civilization.settlement.supply.graceLimitTicks ?? undefined
        }
      >
        <FactRow
          label={t("ui.mvp.headquarters")}
          value={t(buildingLabelKey(civilization.headquarters.buildingId))}
          detail={projectProgress(
            civilization.headquarters.projectStatus,
            civilization.headquarters.projectProgressTicks,
            civilization.headquarters.projectCompletionTicks,
            t
          )}
          dataId={civilization.headquarters.buildingId}
        />
        <FactRow
          label={t("ui.mvp.outpost")}
          value={t("ui.mvp.outpost-name")}
          detail={projectProgress(
            civilization.settlement.projectStatus,
            civilization.settlement.projectProgressTicks,
            civilization.settlement.projectCompletionTicks,
            t
          )}
          dataId={civilization.settlement.id}
        />
        <FactRow
          label={t("ui.mvp.supply")}
          value={t(itemLabelKey(civilization.settlement.supply.itemId))}
          detail={supplyProgress(civilization.settlement.supply, t)}
          dataId={civilization.settlement.supply.targetId}
        />
      </dl>
      {civilization.headquarters.projectWaitingMaterials === true && (
        <MvpDeliveryReceiver
          receiver={civilization.headquarters.receiver ?? null}
          remainingItems={civilization.headquarters.remainingItems ?? []}
          failure={failureForReceiver(
            model.firstFailure,
            civilization.headquarters.receiver ?? null
          )}
          onLocateWorldCell={onLocateWorldCell}
          testId="mvp-hq-delivery-target"
        />
      )}
      {(civilization.settlement.projectStatus !== "unavailable" ||
        civilization.settlement.supply.status !== "unavailable") && (
        <MvpDeliveryReceiver
          receiver={civilization.settlement.receiver ?? null}
          remainingItems={[]}
          failure={failureForReceiver(
            model.firstFailure,
            civilization.settlement.receiver ?? null
          )}
          onLocateWorldCell={onLocateWorldCell}
          testId="mvp-outpost-delivery-target"
        />
      )}
      <MvpConstructionControls
        headquarters={model.construction.headquarters}
        outpost={model.construction.outpost}
        onAuthorizeHeadquarters={onAuthorizeHeadquartersConstruction}
        onAuthorizeOutpost={onAuthorizeOutpostConstruction}
      />
      <ol
        class="mvp-all-requirements"
        aria-label={t("ui.mvp.requirements")}
      >
        {model.requirements.map((requirement) => (
          <MvpRequirementRow
            key={requirement.id}
            requirement={requirement}
          />
        ))}
      </ol>
    </details>
  );
}

export function MvpFailureDiagnostic({
  failure
}: {
  readonly failure: MvpCivilizationFailure;
}) {
  const t = useTranslation();
  return (
    <section
      class="mvp-failure-diagnostic"
      role="alert"
      aria-live="polite"
      data-testid="mvp-civilization-failure"
      data-reason-code={failure.reasonCode}
      data-phase={failure.phase}
      data-receiver-definition-id={
        failure.receiver?.receiverDefinitionId ?? undefined
      }
      data-input-port-id={failure.receiver?.inputPortId ?? undefined}
      data-source-port-id={failure.source?.portId ?? undefined}
      data-receiver-position={
        failure.receiver
          ? `${failure.receiver.position.x},${failure.receiver.position.y}`
          : undefined
      }
    >
      <span class="mvp-state-symbol" aria-hidden="true">
        ×
      </span>
      <div class="mvp-failure-copy">
        <strong>{t("ui.mvp.failure.title")}</strong>
        <span>
          {t(failureReasonKey(failure.reason))} · {t(
            failurePhaseKey(failure.phase)
          )}
        </span>
        {failure.receiver && (
          <small>
            {t("ui.mvp.failure.receiver", {
              x: failure.receiver.position.x,
              y: failure.receiver.position.y,
              direction: receiverDirectionLabel(failure.receiver, t),
              input: failure.receiver.inputPortLabel
            })}
          </small>
        )}
        {failure.source && (
          <small>
            {t("ui.mvp.failure.source", {
              x: failure.source.position.x,
              y: failure.source.position.y,
              port: failure.source.portLabel
            })}
          </small>
        )}
        <small>
          {t("ui.mvp.failure.recovery", {
            action: t(recoveryActionKey(failure.recoveryAction))
          })}
        </small>
      </div>
    </section>
  );
}

function MvpDeliveryReceiver({
  receiver,
  remainingItems,
  failure,
  onLocateWorldCell,
  testId
}: {
  readonly receiver: MvpPhysicalReceiver | null;
  readonly remainingItems: readonly MvpItemStack[];
  readonly failure: MvpCivilizationFailure | null;
  readonly onLocateWorldCell?:
    ((position: { readonly x: number; readonly y: number }) => void) | undefined;
  readonly testId: string;
}) {
  const t = useTranslation();
  if (!receiver) return null;
  const remaining = remainingItems
    .filter((stack) => stack.amount > 0)
    .map(
      (stack) =>
        `${t(itemLabelKey(stack.itemId))} ×${formatResourceQuantity(stack.amount)}`
    )
    .join(" · ");
  return (
    <section
      class="mvp-delivery-receiver"
      data-testid={testId}
      data-receiver-position={`${receiver.position.x},${receiver.position.y}`}
      data-receiver-port={receiver.inputPortId}
    >
      <strong>{t("ui.mvp.receiver.title")}</strong>
      {remaining && (
        <span>
          {t("ui.mvp.receiver.remaining", { items: remaining })}
        </span>
      )}
      <small>
        {t("ui.mvp.receiver.position", {
          x: receiver.position.x,
          y: receiver.position.y,
          direction: receiverDirectionLabel(receiver, t),
          input: receiver.inputPortLabel
        })}
      </small>
      <small>
        {failure
          ? t("ui.mvp.receiver.last-failure", {
              reason: t(failureReasonKey(failure.reason))
            })
          : t("ui.mvp.receiver.connection-waiting")}
      </small>
      {onLocateWorldCell && (
        <button
          type="button"
          class="mvp-receiver-locate"
          onClick={() => onLocateWorldCell(receiver.position)}
        >
          {t("ui.mvp.receiver.locate")}
        </button>
      )}
    </section>
  );
}

function failureForReceiver(
  failure: MvpCivilizationFailure | null,
  receiver: MvpPhysicalReceiver | null
): MvpCivilizationFailure | null {
  if (!failure || !receiver) return null;
  return failure.receiver?.receiverDefinitionId ===
      receiver.receiverDefinitionId
    ? failure
    : null;
}

function receiverDirectionLabel(
  receiver: MvpPhysicalReceiver,
  t: ReturnType<typeof useTranslation>
): string {
  const key = {
    north: "ui.mvp.receiver.direction.north",
    east: "ui.mvp.receiver.direction.east",
    south: "ui.mvp.receiver.direction.south",
    west: "ui.mvp.receiver.direction.west",
    unknown: "ui.mvp.receiver.direction.unknown"
  }[receiver.inputDirection] as Parameters<typeof t>[0];
  return t(key);
}

function MvpConstructionControls({
  headquarters,
  outpost,
  onAuthorizeHeadquarters,
  onAuthorizeOutpost
}: {
  readonly headquarters: MvpConstructionAuthorization;
  readonly outpost: MvpConstructionAuthorization;
  readonly onAuthorizeHeadquarters?: (() => void) | undefined;
  readonly onAuthorizeOutpost?: (() => void) | undefined;
}) {
  const t = useTranslation();
  if (!onAuthorizeHeadquarters && !onAuthorizeOutpost) return null;
  return (
    <section
      class="mvp-construction-controls"
      aria-labelledby="mvp-construction-controls-title"
    >
      <h3 id="mvp-construction-controls-title">
        {t("ui.mvp.construction.title")}
      </h3>
      {onAuthorizeHeadquarters ? (
        <ConstructionControl
          label={t("ui.mvp.headquarters")}
          authorization={headquarters}
          actionLabel={t("ui.mvp.construction.authorize-headquarters")}
          onAuthorize={onAuthorizeHeadquarters}
        />
      ) : null}
      {onAuthorizeOutpost ? (
        <ConstructionControl
          label={t("ui.mvp.outpost")}
          authorization={outpost}
          actionLabel={t("ui.mvp.construction.authorize-outpost")}
          onAuthorize={onAuthorizeOutpost}
        />
      ) : null}
    </section>
  );
}

function ConstructionControl({
  label,
  authorization,
  actionLabel,
  onAuthorize
}: {
  readonly label: string;
  readonly authorization: MvpConstructionAuthorization;
  readonly actionLabel: string;
  readonly onAuthorize?: (() => void) | undefined;
}) {
  const t = useTranslation();
  return (
    <div
      class="mvp-construction-control"
      data-construction-status={authorization.status}
      data-project-id={authorization.projectId ?? undefined}
      data-reason-code={authorization.reasonCode ?? undefined}
    >
      <div>
        <strong>{label}</strong>
        <small>{t(constructionStatusKey(authorization.status))}</small>
      </div>
      <button
        type="button"
        class="mvp-construction-authorize"
        disabled={!authorization.canAuthorize || onAuthorize === undefined}
        onClick={onAuthorize}
      >
        {actionLabel}
      </button>
    </div>
  );
}

export function MvpRequirementSummary({
  requirement
}: {
  readonly requirement: MvpRequirementModel;
}) {
  return (
    <ul class="mvp-first-condition-list">
      <MvpRequirementRow requirement={requirement} />
    </ul>
  );
}

export function MvpRequirementRow({
  requirement
}: {
  readonly requirement: MvpRequirementModel;
}) {
  const t = useTranslation();
  const complete = requirement.state === "complete";
  return (
    <li
      class={`mvp-requirement-row is-${requirement.state}`}
      data-requirement-id={requirement.id}
      data-requirement-status={requirement.status}
      data-reason-code={requirement.reasonCode ?? undefined}
    >
      <span class="mvp-state-symbol" aria-hidden="true">
        {complete
          ? "✓"
          : requirement.state === "blocked"
            ? "×"
            : requirement.state === "unavailable"
              ? "?"
              : "·"}
      </span>
      <div class="mvp-requirement-content">
        <strong>{t(requirement.labelKey)}</strong>
        <small>
          {t(requirementStatusKey(requirement.state))}
          {formatRequirementProgress(requirement, t)}
        </small>
        {requirement.progressBar !== null && (
          <div
            class="mvp-requirement-progress"
            role="progressbar"
            aria-label={t(requirement.labelKey)}
            aria-valuemin={requirement.progressBar.min}
            aria-valuemax={requirement.progressBar.max}
            aria-valuenow={requirement.progressBar.now}
            aria-valuetext={formatRequirementProgress(requirement, t)}
          >
            <span
              style={{ width: `${requirement.progressPercent}%` }}
            />
          </div>
        )}
      </div>
    </li>
  );
}

function FactRow({
  label,
  value,
  detail,
  dataId
}: {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
  readonly dataId: string | null;
}) {
  return (
    <div data-identity-id={dataId ?? undefined}>
      <dt>{label}</dt>
      <dd>
        <strong>{value}</strong>
        <small>{detail}</small>
      </dd>
    </div>
  );
}

function requirementStatusKey(
  state: MvpRequirementModel["state"]
): string {
  switch (state) {
    case "complete":
      return "ui.mvp.condition.complete";
    case "blocked":
      return "ui.mvp.condition.blocked";
    case "pending":
      return "ui.mvp.condition.pending";
    default:
      return "ui.mvp.condition.unavailable";
  }
}

function formatRequirementProgress(
  requirement: MvpEraRequirement | MvpRequirementModel,
  t: ReturnType<typeof useTranslation>
): string {
  if (
    requirement.current !== null &&
    requirement.target !== null
  ) {
    return ` · ${formatNumber(requirement.current)} / ${formatNumber(
      requirement.target
    )}`;
  }
  return ` · ${t("ui.mvp.progress-unavailable")}`;
}

function projectProgress(
  status: string,
  progress: number | null,
  target: number | null,
  t: ReturnType<typeof useTranslation>
): string {
  if (progress !== null && target !== null) {
    return `${formatNumber(progress)} / ${formatNumber(target)} ${t(
      "ui.mvp.unit.tick"
    )}`;
  }
  return t(projectStatusKey(status));
}

function supplyProgress(
  supply: {
    readonly status: string;
    readonly currentPerMinute: number | null;
    readonly requiredPerMinute: number | null;
    readonly qualifiedTicks: number | null;
    readonly qualificationTargetTicks?: number | null;
    readonly measurementWindowTicks: number | null;
    readonly graceTicks: number | null;
    readonly graceLimitTicks: number | null;
  },
  t: ReturnType<typeof useTranslation>
): string {
  const rate =
    supply.currentPerMinute !== null &&
    supply.requiredPerMinute !== null
      ? `${formatNumber(supply.currentPerMinute)} / ${formatNumber(
          supply.requiredPerMinute
        )} ${t("ui.mvp.unit.per-minute")}`
      : t("ui.mvp.progress-unavailable");
  const facts = [rate];
  if (supply.measurementWindowTicks !== null) {
    facts.push(
      t("ui.mvp.supply.window", {
        value: formatNumber(supply.measurementWindowTicks),
        unit: t("ui.mvp.unit.tick")
      })
    );
  }
  if (
    supply.qualifiedTicks !== null &&
    supply.qualificationTargetTicks !== null &&
    supply.qualificationTargetTicks !== undefined
  ) {
    facts.push(
      t("ui.mvp.supply.qualification", {
        current: formatNumber(supply.qualifiedTicks),
        target: formatNumber(supply.qualificationTargetTicks),
        unit: t("ui.mvp.unit.tick")
      })
    );
  }
  if (supply.graceTicks !== null && supply.graceLimitTicks !== null) {
    facts.push(
      t("ui.mvp.grace", {
        current: formatNumber(supply.graceTicks),
        target: formatNumber(supply.graceLimitTicks),
        unit: t("ui.mvp.unit.tick")
      })
    );
  }
  if (facts.length === 1) {
    facts.push(t(supplyStatusKey(supply.status)));
  }
  return facts.join(" · ");
}

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
