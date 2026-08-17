import type {
  GridPosition,
  SaveGame,
  TransferRejection
} from "@fluxloom/sim";
import {
  LOCAL_FLOW_FIXTURE_TICK
} from "./local-flow-diagnostic-fixture-model";

export function withLocalFlowFixtureRejection(
  save: SaveGame,
  position: GridPosition,
  reason: TransferRejection["reason"],
  otherPosition: GridPosition
): SaveGame {
  const lastRejection: TransferRejection = {
    reason,
    tick: LOCAL_FLOW_FIXTURE_TICK - 10,
    otherPosition: { ...otherPosition }
  };
  return {
    ...save,
    buildingRuntime: save.buildingRuntime.map((runtime) =>
      samePosition(runtime.position, position)
        ? { ...runtime, lastRejection }
        : runtime
    )
  };
}

function samePosition(
  first: GridPosition,
  second: GridPosition
): boolean {
  return (
    first.x === second.x && first.y === second.y
  );
}
