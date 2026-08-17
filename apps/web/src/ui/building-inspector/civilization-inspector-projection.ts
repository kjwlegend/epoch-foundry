import type {
  BridgeDeliveryDiagnostic,
  CivilizationSnapshot
} from "@fluxloom/sim";
import {
  MVP_CIVILIZATION_DEFINITION,
  MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION
} from "@fluxloom/content";
import type { MvpPhysicalReceiver } from "../hud/mvp-civilization-panel-model";

export type CivilizationInspectorKind = "headquarters" | "outpost";
export type CivilizationInspectorProject = NonNullable<
  CivilizationSnapshot["headquarters"]["project"]
>;
export type CivilizationInspectorSupply =
  CivilizationSnapshot["supplyTargets"][number];

export interface CivilizationInspectorProjection {
  readonly project: CivilizationInspectorProject | null;
  readonly supply: CivilizationInspectorSupply | null;
  readonly bridgeFailure: BridgeDeliveryDiagnostic | null;
  /** Content-owned physical receiver; null when the public composition cannot resolve it. */
  readonly receiver: MvpPhysicalReceiver | null;
}

/**
 * Narrows the public civilization snapshot to the selected structure. The
 * inspector does not infer a BuildingSnapshot for HQ or outpost; it renders
 * only the authoritative project/supply/bridge query rows that are present.
 */
export function projectCivilizationInspector(
  snapshot: CivilizationSnapshot,
  diagnostics: readonly BridgeDeliveryDiagnostic[],
  kind: CivilizationInspectorKind
): CivilizationInspectorProjection {
  const project = kind === "headquarters"
    ? snapshot.headquarters.project
    : snapshot.settlement.project;
  const targetId = kind === "headquarters"
    ? snapshot.headquarters.project?.targetId ??
      MVP_CIVILIZATION_DEFINITION.headquarters.project.targetId
    : snapshot.settlement.project?.targetId ??
      MVP_CIVILIZATION_DEFINITION.settlement.sustainedSupply.targetId;
  const supply = snapshot.supplyTargets.find(
    (target) => target.targetId === targetId
  ) ?? null;
  const bridgeFailure = diagnostics.find(
    (diagnostic) =>
      !diagnostic.ok &&
      diagnostic.targetId === targetId
  ) ?? null;
  const receiver = projectReceiver(snapshot, kind);
  return { project, supply, bridgeFailure, receiver };
}

function projectReceiver(
  snapshot: CivilizationSnapshot,
  kind: CivilizationInspectorKind
): MvpPhysicalReceiver | null {
  const receiverDefinitionId = kind === "headquarters"
    ? snapshot.headquarters.buildingId
    : snapshot.settlement.definitionId;
  const anchor = kind === "headquarters"
    ? snapshot.headquarters.position
    : snapshot.settlement.position;
  const receiver =
    MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION.receivers.find(
      ({ endpoint }) =>
        endpoint.receiverDefinitionId === receiverDefinitionId &&
        endpoint.inputPortId === receiverPortId(receiverDefinitionId) &&
        samePosition(endpoint.anchor, anchor)
    );
  return receiver
    ? {
        receiverDefinitionId: receiver.endpoint.receiverDefinitionId,
        anchor: { ...receiver.endpoint.anchor },
        position: { ...receiver.position },
        inputPortId: receiver.endpoint.inputPortId,
        inputPortLabel: playerFacingPortLabel(
          receiver.endpoint.inputPortId
        ),
        inputDirection: receiverDirection(
          receiver.position,
          receiver.endpoint.anchor
        )
      }
    : null;
}

function receiverPortId(receiverDefinitionId: string): string | null {
  return (
    MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION.definition.receiverBindings.find(
      (binding) => binding.receiverDefinitionId === receiverDefinitionId
    )?.inputPortId ?? null
  );
}

function playerFacingPortLabel(portId: string): string {
  if (portId === "input.all") return "delivery intake";
  if (portId === "input.primary") return "outpost intake";
  if (portId.startsWith("input.")) return "input port";
  return "receiver input";
}

function receiverDirection(
  position: { readonly x: number; readonly y: number },
  anchor: { readonly x: number; readonly y: number }
): MvpPhysicalReceiver["inputDirection"] {
  const dx = anchor.x - position.x;
  const dy = anchor.y - position.y;
  if (dx > 0 && dy === 0) return "east";
  if (dx < 0 && dy === 0) return "west";
  if (dy > 0 && dx === 0) return "south";
  if (dy < 0 && dx === 0) return "north";
  return "unknown";
}

function samePosition(
  first: { readonly x: number; readonly y: number },
  second: { readonly x: number; readonly y: number }
): boolean {
  return first.x === second.x && first.y === second.y;
}
