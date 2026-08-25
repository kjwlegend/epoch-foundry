import {
  CONTENT_CATALOG,
  MVP_CIVILIZATION_DEFINITION,
} from "@fluxloom/content";
import { Fragment } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import {
  type BuildingSnapshot,
  type GridPosition,
  type SimulationSummarySnapshot
} from "@fluxloom/sim";
import { translate } from "../../localization/messages";
import {
  useLocale,
  useTranslation
} from "../../localization/localization-context";
import {
  DiagnosticSummary,
  stateLabel
} from "./DiagnosticSummary";
import { MaterialGlyph } from "../materials/MaterialGlyph";
import { PortSummary } from "./PortSummary";
import {
  HUB_BUILDING_ID
} from "../../application/controllers/build-catalog";
import type {
  LocalFlowDiagnostic as LocalFlowDiagnosticModel,
  LocalFlowSlotIndex
} from "../../application/inspection/local-flow-diagnostic";
import type { RuntimeCivilizationView } from "../../application/runtime-view";
import { InspectionLocatorBar } from "./InspectionLocatorBar";
import { LocalFlowDiagnostic } from "./LocalFlowDiagnostic";
import { SplitterFlowDiagnostic } from "./SplitterFlowDiagnostic";
import { formatResourceQuantity } from "../format-resource-quantity";
import type {
  SplitterFlowDiagnostic as SplitterFlowDiagnosticModel
} from "../../application/inspection/splitter-flow-model";
import { ExtractorSpatialSummary } from "./ExtractorSpatialSummary";
import {
  projectExtractorSpatialSummary
} from "./extractor-spatial-summary-model";
import {
  createInspectionLocatorState,
  isInspectionLocatorCurrent,
  type InspectionLocatorState
} from "./inspection-locator-state";
import {
  failureActionKey
} from "./diagnostic-copy";
import {
  projectCivilizationInspector,
  type CivilizationInspectorProject
} from "./civilization-inspector-projection";
import type { MvpPhysicalReceiver } from "../hud/mvp-civilization-panel-model";
import type {
  BridgeDeliveryDiagnostic,
  CivilizationSnapshot,
  CivilizationSupplySnapshot
} from "@fluxloom/sim";
import type {
  RuntimeLightingPresentation
} from "../../application/lighting-presentation-model";
import type {
  RuntimeHeadquartersStockpileView
} from "../../application/stockpile/headquarters-stockpile-view";

type CivilizationProject = CivilizationInspectorProject;

interface BuildingInspectorProps {
  readonly snapshot: SimulationSummarySnapshot;
  readonly civilization?: RuntimeCivilizationView;
  readonly lighting: RuntimeLightingPresentation;
  readonly headquartersStockpile: RuntimeHeadquartersStockpileView;
  readonly building: BuildingSnapshot | null;
  readonly position: GridPosition | null;
  readonly localFlowDiagnostic: LocalFlowDiagnosticModel | null;
  readonly splitterFlowDiagnostic: SplitterFlowDiagnosticModel | null;
  readonly onSelectRecipe: (position: GridPosition, recipeId: string) => void;
  readonly onClose: () => void;
  readonly onFocusCell: (position: GridPosition | null) => void;
}

export function BuildingInspector({
  snapshot,
  civilization,
  lighting,
  headquartersStockpile,
  building,
  position,
  localFlowDiagnostic,
  splitterFlowDiagnostic,
  onSelectRecipe,
  onClose,
  onFocusCell
}: BuildingInspectorProps) {
  const locale = useLocale();
  const t = useTranslation();
  const inspector = useRef<HTMLElement | null>(null);
  const locatedSlot = useRef<LocalFlowSlotIndex | null>(null);
  const restoreFocus = useRef<LocalFlowSlotIndex | null>(null);
  const [locator, setLocator] =
    useState<InspectionLocatorState | null>(null);
  const currentLocatorPosition =
    locator && localFlowDiagnostic
      ? localFlowDiagnostic.slots[locator.slotIndex].position
      : null;
  const locatorIsCurrent = isInspectionLocatorCurrent(
    locator,
    position,
    localFlowDiagnostic
  );

  useEffect(() => {
    if (!locator || locatorIsCurrent) return;
    locatedSlot.current = null;
    restoreFocus.current = null;
    setLocator(null);
    onFocusCell(null);
  }, [
    locator,
    locatorIsCurrent,
    position?.x,
    position?.y,
    currentLocatorPosition?.x,
    currentLocatorPosition?.y
  ]);

  if (!position) return null;
  const civilizationSnapshot = civilization?.snapshot ?? null;
  const headquartersPosition = civilizationSnapshot?.headquarters.position ?? null;
  const isHub =
    headquartersPosition !== null &&
    sameCell(position, headquartersPosition);
  const isOutpost =
    !building &&
    civilizationSnapshot !== null &&
    sameCell(position, civilizationSnapshot.settlement.position);
  if (!building && !isHub && !isOutpost) return null;
  const lightingEmitter = lighting.status === "available"
    ? lighting.emitters.find((emitter) =>
        isHub
          ? emitter.carrierKind === "headquarters"
          : isOutpost && emitter.carrierKind === "settlement"
      ) ?? null
    : null;

  const definition = isOutpost
    ? null
    : requiredDefinition(isHub ? HUB_BUILDING_ID : building?.buildingId);
  const diagnostic = building?.diagnostic ?? null;
  const selectedRecipeId = building?.kind === "tuner"
    ? building.activeRecipeId ?? building.selectedRecipeId ?? diagnostic?.recipeId
    : diagnostic?.recipeId;
  const recipe = selectedRecipeId
    ? CONTENT_CATALOG.recipes.find(
        (candidate) => candidate.id === selectedRecipeId
      ) ?? null
    : null;
  const supportedRecipes = definition?.supportedRecipeIds?.map(
    requiredRecipe
  ) ?? [];
  const unlockedContentIds = new Set(
    snapshot.progression.unlockedContentIds
  );
  const recipeInput = recipe?.input[0] ?? null;
  const recipeOutput = recipe?.output[0] ?? null;
  const extractorSummary = building
    ? projectExtractorSpatialSummary(building, snapshot.seed)
    : null;
  const civilizationProjection = civilizationSnapshot
    ? projectCivilizationInspector(
        civilizationSnapshot,
        civilization?.bridgeDiagnostics ?? [],
        isHub ? "headquarters" : "outpost"
      )
    : null;
  const bridgeFailure = civilizationProjection?.bridgeFailure ?? null;
  const receiver = civilizationProjection?.receiver ?? null;
  const project = civilizationProjection?.project ?? null;
  const supply = civilizationProjection?.supply ?? null;
  function locateCell(
    slotIndex: LocalFlowSlotIndex,
    targetPosition: GridPosition
  ): void {
    locatedSlot.current = slotIndex;
    setLocator(
      createInspectionLocatorState(
        slotIndex,
        position!,
        targetPosition
      )
    );
    onFocusCell(targetPosition);
  }

  function returnToDiagnostic(): void {
    if (!locator) return;
    restoreFocus.current = locator.slotIndex;
    locatedSlot.current = null;
    setLocator(null);
    onFocusCell(locator.targetPosition);
    window.requestAnimationFrame(() => {
      const slotIndex = restoreFocus.current;
      restoreFocus.current = null;
      if (slotIndex === null) return;
      inspector.current
        ?.querySelector<HTMLButtonElement>(
          `[data-flow-slot-index="${slotIndex}"]`
        )
        ?.focus();
    });
  }

  function closeInspector(): void {
    locatedSlot.current = null;
    setLocator(null);
    onClose();
  }

  function focusCell(targetPosition: GridPosition | null): void {
    if (!targetPosition && locatedSlot.current !== null) return;
    onFocusCell(targetPosition);
  }

  if (
    locatorIsCurrent &&
    locator &&
    localFlowDiagnostic
  ) {
    return (
      <InspectionLocatorBar
        diagnostic={localFlowDiagnostic}
        slotIndex={locator.slotIndex}
        onReturn={returnToDiagnostic}
        onClose={closeInspector}
      />
    );
  }

  return (
    <aside
      ref={inspector}
      class="building-inspector"
      aria-label={t("ui.inspector.aria")}
      data-inspector-position={`${position.x},${position.y}`}
    >
      <button
        type="button"
        class="inspector-close"
        onClick={closeInspector}
        aria-label={t("ui.inspector.close")}
      >
        ×
      </button>
      <header class="inspector-identity">
        <p class="eyebrow">
          {isHub
            ? t("ui.inspector.headquarters-label")
            : isOutpost
              ? t("ui.inspector.outpost-label")
              : t("ui.inspector.building-label")}
        </p>
        <h2>
          {isOutpost
            ? t("ui.inspector.outpost-title")
            : translate(definition!.nameKey, locale)}
        </h2>
        <p class="inspector-decision" data-testid="inspector-decision">
          {decisionSummary({
            t,
            building,
            isHub,
            isOutpost,
            civilizationSnapshot,
            project,
            supply,
            localFlowDiagnostic,
            splitterFlowDiagnostic
          })}
        </p>
        {!isHub && !isOutpost && definition && (
          <p class="inspector-copy">
            {translate(definition.descriptionKey, locale)}
          </p>
        )}
      </header>

      <div class="inspector-diagnostic-stack">
        {diagnostic && building && (
          <section class="inspector-facts" data-testid="inspector-facts">
            <DiagnosticSummary
              diagnostic={diagnostic}
              building={building}
            />
          </section>
        )}

        {isHub && civilizationSnapshot && (
          <HeadquartersFacts
            snapshot={civilizationSnapshot}
            stockpile={headquartersStockpile}
            project={project}
            bridgeFailure={bridgeFailure}
            receiver={receiver}
            onFocusCell={onFocusCell}
          />
        )}

        {isOutpost && civilizationSnapshot && (
          <OutpostFacts
            snapshot={civilizationSnapshot}
            project={project}
            supply={supply}
            bridgeFailure={bridgeFailure}
            receiver={receiver}
            onFocusCell={onFocusCell}
          />
        )}

        {(isHub || isOutpost) && (
          <section
            class="inspector-lighting-presentation"
            data-testid="inspector-lighting-presentation"
            data-lighting-status={lighting.status}
            data-lighting-active={String(lightingEmitter !== null)}
          >
            <strong>{t("ui.inspector.lighting.title")}</strong>
            <span>
              {lighting.status !== "available"
                ? t("ui.inspector.lighting.unavailable")
                : lightingEmitter
                  ? t("ui.inspector.lighting.active")
                  : t("ui.inspector.lighting.inactive")}
            </span>
            <small>{t("ui.inspector.lighting.presentation-only")}</small>
          </section>
        )}

        {extractorSummary && (
          <ExtractorSpatialSummary
            model={extractorSummary}
            locale={locale}
          />
        )}

        {!extractorSummary && <details class="inspector-details">
          <summary>{t("ui.inspector.details")}</summary>
          {localFlowDiagnostic && building && (
            <LocalFlowDiagnostic
              diagnostic={localFlowDiagnostic}
              onFocusCell={focusCell}
              onLocateCell={locateCell}
            />
          )}
          {splitterFlowDiagnostic && building && (
            <SplitterFlowDiagnostic diagnostic={splitterFlowDiagnostic} />
          )}
          {building?.kind === "tuner" && supportedRecipes.length > 0 && (
            <section
              class="inspector-recipe-selector"
              aria-label={t("ui.inspector.recipe-select")}
              data-testid="inspector-recipe-selector"
            >
              <strong>{t("ui.inspector.recipe-select")}</strong>
              <div class="inspector-recipe-options">
                {supportedRecipes.map((candidate) => {
                  const unlocked = unlockedContentIds.has(candidate.id);
                  const selected = candidate.id === building.selectedRecipeId;
                  return (
                    <button
                      type="button"
                      key={candidate.id}
                      aria-pressed={selected}
                      disabled={!unlocked || selected}
                      data-recipe-id={candidate.id}
                      data-recipe-status={selected
                        ? "selected"
                        : unlocked ? "available" : "locked"}
                      onClick={() => onSelectRecipe(position, candidate.id)}
                    >
                      <span>{recipeName(candidate, locale)}</span>
                      <small>{selected
                        ? t("ui.inspector.recipe-selected")
                        : unlocked
                          ? t("ui.inspector.recipe-choose")
                          : t("ui.inspector.recipe-locked")}</small>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
          {recipe && recipeInput && recipeOutput && (
            <div
              class="recipe-row"
              aria-label={t("ui.inspector.recipe")}
            >
              <MaterialGlyph itemId={recipeInput.itemId} />
              <strong>
                {itemName(recipeInput.itemId, locale)} ×{formatResourceQuantity(recipeInput.amount)}
              </strong>
              <span>→</span>
              <em>
                {t("ui.inspector.seconds", {
                  value: (recipe.durationTicks / 20).toFixed(1)
                })}
              </em>
              <span>→</span>
              <MaterialGlyph itemId={recipeOutput.itemId} />
              <strong>
                {itemName(recipeOutput.itemId, locale)} ×{formatResourceQuantity(recipeOutput.amount)}
              </strong>
            </div>
          )}
          {definition && !isHub && !isOutpost && (
            <PortSummary
              definition={definition}
              direction={building?.direction ?? null}
            />
          )}
        </details>}
      </div>
    </aside>
  );
}

function itemName(
  itemId: (typeof CONTENT_CATALOG.items)[number]["id"],
  locale: ReturnType<typeof useLocale>
): string {
  const item = CONTENT_CATALOG.items.find(
    (candidate) => candidate.id === itemId
  );
  if (!item) throw new Error(`Missing item definition ${itemId}`);
  return translate(item.nameKey, locale);
}

function requiredRecipe(
  recipeId: (typeof CONTENT_CATALOG.recipes)[number]["id"]
) {
  const recipe = CONTENT_CATALOG.recipes.find(
    (candidate) => candidate.id === recipeId
  );
  if (!recipe) throw new Error(`Missing recipe definition ${recipeId}`);
  return recipe;
}

function recipeName(
  recipe: (typeof CONTENT_CATALOG.recipes)[number],
  locale: ReturnType<typeof useLocale>
): string {
  return recipe.output
    .map(({ itemId, amount }) => `${itemName(itemId, locale)} ×${amount}`)
    .join(" + ");
}

function requiredDefinition(
  buildingId:
    | (typeof CONTENT_CATALOG.buildings)[number]["id"]
    | undefined
) {
  const definition = CONTENT_CATALOG.buildings.find(
    (candidate) => candidate.id === buildingId
  );
  if (!definition) {
    throw new Error(
      `Missing building definition ${buildingId ?? "unknown"}`
    );
  }
  return definition;
}

function sameCell(a: GridPosition, b: GridPosition): boolean {
  return a.x === b.x && a.y === b.y;
}

function decisionSummary({
  t,
  building,
  isHub,
  isOutpost,
  civilizationSnapshot,
  project,
  supply,
  localFlowDiagnostic,
  splitterFlowDiagnostic
}: {
  readonly t: ReturnType<typeof useTranslation>;
  readonly building: BuildingSnapshot | null;
  readonly isHub: boolean;
  readonly isOutpost: boolean;
  readonly civilizationSnapshot: CivilizationSnapshot | null;
  readonly project: CivilizationProject | null;
  readonly supply: CivilizationSupplySnapshot | null;
  readonly localFlowDiagnostic: LocalFlowDiagnosticModel | null;
  readonly splitterFlowDiagnostic: SplitterFlowDiagnosticModel | null;
}): string {
  if (isHub) {
    if (!civilizationSnapshot || !project) {
      return t("ui.inspector.decision.hq-ready");
    }
    const progress = projectProgress(project);
    return project.status === "waiting-materials" || project.status === "paused"
      ? t("ui.inspector.decision.hq-blocked", {
          progress: `${progress}%`
        })
      : t("ui.inspector.decision.hq-progress", {
          progress: `${progress}%`
        });
  }
  if (isOutpost) {
    if (!civilizationSnapshot) {
      return t("ui.inspector.decision.outpost-unavailable");
    }
    if (supply?.status === "grace" || supply?.status === "paused") {
      return t("ui.inspector.decision.outpost-recover");
    }
    return civilizationSnapshot.settlement.established
      ? t("ui.inspector.decision.outpost-established")
      : t("ui.inspector.decision.outpost-waiting");
  }
  const failure = localFlowDiagnostic?.firstFailure;
  if (failure) {
    return t("ui.inspector.decision.recover", {
      action: t(failureActionKey(failure.reason))
    });
  }
  const splitterFailure = splitterFlowDiagnostic?.branches.find(
    (branch) =>
      branch.status !== "accepting" &&
      branch.status !== "not-attempted"
  );
  if (splitterFailure) {
    return t("ui.inspector.decision.splitter-recover", {
      port: splitterFailure.portId
    });
  }
  if (building) {
    return t("ui.inspector.decision.operating", {
      state: stateLabel(building.diagnostic.state, t)
    });
  }
  return t("ui.inspector.decision.inspect");
}

function projectProgress(project: CivilizationProject): number {
  if (project.completionTicks <= 0) return 100;
  return Math.min(
    100,
    Math.round((project.progressTicks / project.completionTicks) * 100)
  );
}

function HeadquartersFacts({
  snapshot,
  stockpile,
  project,
  bridgeFailure,
  receiver,
  onFocusCell
}: {
  readonly snapshot: CivilizationSnapshot;
  readonly stockpile: RuntimeHeadquartersStockpileView;
  readonly project: CivilizationProject | null;
  readonly bridgeFailure: BridgeDeliveryDiagnostic | null;
  readonly receiver: MvpPhysicalReceiver | null;
  readonly onFocusCell: (position: GridPosition | null) => void;
}) {
  const t = useTranslation();
  const locale = useLocale();
  return (
    <section class="inspector-facts inspector-civilization-facts" data-testid="inspector-facts">
      <dl class="inspector-fact-list">
        <dt>{t("ui.inspector.project")}</dt>
        <dd>{project ? projectStatusLabel(project.status, t) : t("ui.inspector.project-none")}</dd>
        {project && (
          <>
            <dt>{t("ui.inspector.progress")}</dt>
            <dd>{projectProgress(project)}%</dd>
            <dt>{t("ui.inspector.cost")}</dt>
            <dd>{stackSummary(project.cost, t)}</dd>
            <dt>{t("ui.inspector.contributed")}</dt>
            <dd>{stackSummary(project.contributedItems, t)}</dd>
          </>
        )}
        <dt>{t("ui.inspector.era")}</dt>
        <dd>{civilizationLabel(snapshot.activeEraId, t)}</dd>
        <dt>{t("ui.inspector.level")}</dt>
        <dd>{civilizationLabel(snapshot.headquarters.levelId, t)}</dd>
        <dt>{t("ui.inspector.requirements")}</dt>
        <dd>{requirementSummary(snapshot.requirements)}</dd>
        <dt>{t("ui.inspector.required-technology")}</dt>
        <dd>
          {technologyLabel(MVP_CIVILIZATION_DEFINITION.headquarters.requiredTechnologyId, t)} · {snapshot.requirements.technologyCompleted ? t("ui.inspector.yes") : t("ui.inspector.no")}
        </dd>
        <dt>{t("ui.inspector.stockpile-capacity")}</dt>
        <dd>{t("ui.inspector.stockpile-capacity-unavailable")}</dd>
        <dt>{t("ui.inspector.stockpile-reservations")}</dt>
        <dd>{stockpile.reservations.status === "available"
          ? stockpile.reservations.value.length
          : t("ui.inspector.stockpile-query-unavailable")}</dd>
        <dt>{t("ui.inspector.stockpile-recent-transactions")}</dt>
        <dd>{stockpile.recentTransactions.status === "available"
          ? stockpile.recentTransactions.value.length
          : t("ui.inspector.stockpile-query-unavailable")}</dd>
        {stockpile.status === "available" ? stockpile.balances.map((balance) => (
          <Fragment key={balance.itemId}>
            <dt>{itemName(balance.itemId, locale)}</dt>
            <dd data-stockpile-item-id={balance.itemId}>
              {t("ui.inspector.stockpile-balance", {
                available: formatResourceQuantity(balance.available),
                reserved: formatResourceQuantity(balance.reserved),
                onHand: formatResourceQuantity(balance.onHand),
                delivered: formatResourceQuantity(balance.cumulativeDelivered)
              })}
            </dd>
          </Fragment>
        )) : <>
          <dt>{t("ui.inspector.stockpile")}</dt>
          <dd>{t("ui.inspector.stockpile-query-unavailable")}</dd>
        </>}
      </dl>
      <DeliveryReceiverTarget
        receiver={receiver}
        remainingItems={project ? remainingProjectItems(project) : []}
        bridgeFailure={bridgeFailure}
        visible={project?.status === "waiting-materials"}
        onFocusCell={onFocusCell}
      />
      <BridgeFailure
        diagnostic={bridgeFailure}
        onFocusCell={onFocusCell}
      />
    </section>
  );
}

function OutpostFacts({
  snapshot,
  project,
  supply,
  bridgeFailure,
  receiver,
  onFocusCell
}: {
  readonly snapshot: CivilizationSnapshot;
  readonly project: CivilizationProject | null;
  readonly supply: CivilizationSupplySnapshot | null;
  readonly bridgeFailure: BridgeDeliveryDiagnostic | null;
  readonly receiver: MvpPhysicalReceiver | null;
  readonly onFocusCell: (position: GridPosition | null) => void;
}) {
  const t = useTranslation();
  return (
    <section class="inspector-facts inspector-civilization-facts" data-testid="inspector-facts">
      <dl class="inspector-fact-list">
        <dt>{t("ui.inspector.stage")}</dt>
        <dd>{civilizationLabel(snapshot.settlement.stageId, t)}</dd>
        <dt>{t("ui.inspector.established")}</dt>
        <dd>{snapshot.settlement.established ? t("ui.inspector.yes") : t("ui.inspector.no")}</dd>
        <dt>{t("ui.inspector.project")}</dt>
        <dd>{project ? projectStatusLabel(project.status, t) : t("ui.inspector.project-none")}</dd>
        {supply && (
          <>
            <dt>{t("ui.inspector.supply")}</dt>
            <dd>{supply.currentRatePerMinute.toFixed(1)} / {supply.targetRatePerMinute.toFixed(1)} {t("ui.inspector.rate-unit")}</dd>
            <dt>{t("ui.inspector.supply-status")}</dt>
            <dd>{supplyStatusLabel(supply.status, t)}</dd>
            <dt>{t("ui.inspector.deliveries")}</dt>
            <dd>{supply.deliveryCountInWindow}</dd>
            <dt>{t("ui.inspector.qualification")}</dt>
            <dd>{supply.qualificationTicks}/{supply.qualificationTicksRequired}</dd>
            <dt>{t("ui.inspector.grace")}</dt>
            <dd>{supply.graceTicks}/{supply.graceTicksAllowed}</dd>
          </>
        )}
      </dl>
      {supply && (
        <details class="inspector-fact-details">
          <summary>{t("ui.inspector.details")}</summary>
          <dl class="inspector-fact-list">
            <dt>{t("ui.inspector.last-delivery")}</dt>
            <dd>{supply.lastDeliveryTick ?? t("ui.inspector.none")}</dd>
            <dt>{t("ui.inspector.interruption")}</dt>
            <dd>{interruptionLabel(supply.interruptionReason, t)}</dd>
          </dl>
        </details>
      )}
      <DeliveryReceiverTarget
        receiver={receiver}
        remainingItems={project ? remainingProjectItems(project) : []}
        bridgeFailure={bridgeFailure}
        visible={project !== null || supply !== null}
        onFocusCell={onFocusCell}
      />
      <BridgeFailure
        diagnostic={bridgeFailure}
        onFocusCell={onFocusCell}
      />
    </section>
  );
}

function DeliveryReceiverTarget({
  receiver,
  remainingItems,
  bridgeFailure,
  visible,
  onFocusCell
}: {
  readonly receiver: MvpPhysicalReceiver | null;
  readonly remainingItems: readonly CivilizationProject["cost"][number][];
  readonly bridgeFailure: BridgeDeliveryDiagnostic | null;
  readonly visible: boolean;
  readonly onFocusCell: (position: GridPosition | null) => void;
}) {
  const t = useTranslation();
  if (!visible || !receiver) return null;
  return (
    <section
      class="inspector-delivery-target"
      data-testid="inspector-delivery-target"
      data-receiver-position={`${receiver.position.x},${receiver.position.y}`}
      data-receiver-port={receiver.inputPortId}
    >
      <strong>{t("ui.inspector.delivery-target")}</strong>
      {remainingItems.length > 0 && (
        <span>
          {t("ui.inspector.delivery-remaining", {
            items: stackSummary(remainingItems, t)
          })}
        </span>
      )}
      <span>
        {t("ui.inspector.receiver-position", {
          x: receiver.position.x,
          y: receiver.position.y,
          direction: receiverDirectionLabel(receiver.inputDirection, t),
          port: receiver.inputPortLabel
        })}
      </span>
      <span>
        {bridgeFailure
          ? t("ui.inspector.receiver-last-failure", {
              reason: bridgeReasonLabel(bridgeFailure.reason, t)
            })
          : t("ui.inspector.receiver-connection-waiting")}
      </span>
      <button
        type="button"
        class="inspector-locate"
        onClick={() => onFocusCell(receiver.position)}
      >
        {t("ui.inspector.locate-receiver")}
      </button>
    </section>
  );
}

function BridgeFailure({
  diagnostic,
  onFocusCell
}: {
  readonly diagnostic: BridgeDeliveryDiagnostic | null;
  readonly onFocusCell: (position: GridPosition | null) => void;
}) {
  const t = useTranslation();
  if (!diagnostic) return null;
  return (
    <div class="inspector-failure" data-testid="inspector-bridge-failure">
      <strong>{t("ui.inspector.bridge-failure")}</strong>
      <span>{bridgeReasonLabel(diagnostic.reason, t)}</span>
      <span>{t("ui.inspector.bridge-recovery")}</span>
      {diagnostic.source && (
        <button
          type="button"
          class="inspector-locate"
          onClick={() => onFocusCell(diagnostic.source?.position ?? null)}
        >
          {t("ui.inspector.locate")}
        </button>
      )}
    </div>
  );
}

function requirementSummary(
  requirements: CivilizationSnapshot["requirements"]
): string {
  const flags = [
    requirements.technologyCompleted,
    requirements.headquartersAwakened,
    requirements.settlementOutpost,
    requirements.supplyQualified
  ];
  return `${flags.filter(Boolean).length}/${flags.length}`;
}

function stackSummary(
  stacks: readonly CivilizationProject["cost"][number][],
  t: ReturnType<typeof useTranslation>
): string {
  return stacks.length === 0
    ? "—"
    : stacks
        .map((stack) =>
          `${civilizationItemLabel(stack.itemId, t)} ×${formatResourceQuantity(stack.amount)}`
        )
        .join(" · ");
}

function remainingProjectItems(
  project: CivilizationProject
): readonly CivilizationProject["cost"][number][] {
  const contributed = new Map<string, number>();
  for (const stack of project.contributedItems) {
    contributed.set(
      stack.itemId,
      (contributed.get(stack.itemId) ?? 0) + stack.amount
    );
  }
  return project.cost.flatMap((stack) => {
    const amount = Math.max(
      0,
      stack.amount - (contributed.get(stack.itemId) ?? 0)
    );
    return amount > 0
      ? [{ itemId: stack.itemId, amount }]
      : [];
  });
}

function receiverDirectionLabel(
  direction: MvpPhysicalReceiver["inputDirection"],
  t: ReturnType<typeof useTranslation>
): string {
  const key = {
    north: "ui.inspector.direction.north",
    east: "ui.inspector.direction.east",
    south: "ui.inspector.direction.south",
    west: "ui.inspector.direction.west",
    unknown: "ui.inspector.direction.unknown"
  }[direction] as Parameters<typeof t>[0];
  return t(key);
}

function projectStatusLabel(
  status: CivilizationProject["status"],
  t: ReturnType<typeof useTranslation>
): string {
  const key = {
    authorized: "ui.inspector.project-authorized",
    "waiting-materials": "ui.inspector.project-waiting",
    constructing: "ui.inspector.project-constructing",
    paused: "ui.inspector.project-paused",
    completed: "ui.inspector.project-completed"
  }[status] as Parameters<typeof t>[0];
  return t(key);
}

function supplyStatusLabel(
  status: CivilizationSupplySnapshot["status"],
  t: ReturnType<typeof useTranslation>
): string {
  const key = {
    idle: "ui.inspector.supply-idle",
    qualifying: "ui.inspector.supply-qualifying",
    qualified: "ui.inspector.supply-qualified",
    grace: "ui.inspector.supply-grace",
    paused: "ui.inspector.supply-paused",
    restored: "ui.inspector.supply-restored"
  }[status] as Parameters<typeof t>[0];
  return t(key);
}

function interruptionLabel(
  reason: CivilizationSupplySnapshot["interruptionReason"],
  t: ReturnType<typeof useTranslation>
): string {
  const key = {
    none: "ui.inspector.interruption-none",
    "below-target-rate": "ui.inspector.interruption-below-target",
    "grace-expired": "ui.inspector.interruption-grace-expired"
  }[reason] as Parameters<typeof t>[0];
  return t(key);
}

function bridgeReasonLabel(
  reason: BridgeDeliveryDiagnostic["reason"],
  t: ReturnType<typeof useTranslation>
): string {
  if (!reason) return t("ui.inspector.delivery-rejected");
  const key = {
    "wrong-item": "ui.inspector.bridge-wrong-item",
    "target-unknown": "ui.inspector.bridge-target-unknown",
    "target-missing": "ui.inspector.bridge-target-missing",
    "target-unavailable": "ui.inspector.bridge-target-unavailable",
    overdelivery: "ui.inspector.bridge-overdelivery",
    "item-not-at-source": "ui.inspector.bridge-item-missing"
  }[reason] as Parameters<typeof t>[0] | undefined;
  return key ? t(key) : t("ui.inspector.delivery-rejected");
}

function civilizationLabel(
  id: string,
  t: ReturnType<typeof useTranslation>
): string {
  const key = {
    "era.fireseed": "ui.inspector.era-fireseed",
    "headquarters-level.fireseed-core": "ui.inspector.level-fireseed-core",
    "settlement-stage.dormant": "ui.inspector.stage-dormant",
    "settlement-stage.outpost": "ui.inspector.stage-outpost"
  }[id] as Parameters<typeof t>[0] | undefined;
  return key ? t(key) : t("ui.inspector.unknown");
}

function technologyLabel(
  id: string,
  t: ReturnType<typeof useTranslation>
): string {
  const key = {
    "technology.fireseed.basic-construction": "ui.inspector.tech-basic-construction"
  }[id] as Parameters<typeof t>[0] | undefined;
  return key ? t(key) : t("ui.inspector.unknown");
}

function civilizationItemLabel(
  itemId: CivilizationProject["cost"][number]["itemId"],
  t: ReturnType<typeof useTranslation>
): string {
  const item = CONTENT_CATALOG.items.find((candidate) => candidate.id === itemId);
  return item ? t(item.nameKey) : t("ui.inspector.unknown");
}
