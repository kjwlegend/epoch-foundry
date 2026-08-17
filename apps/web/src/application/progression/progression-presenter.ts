import type { SimulationSummarySnapshot } from "@fluxloom/sim";
import {
  contractStartedMessage,
  currentContract,
  type ContractId
} from "./contracts";
import {
  notice,
  type RuntimeNotice
} from "../runtime-notice";

export class ProgressionPresenter {
  private lastContractId: ContractId;

  constructor(snapshot: SimulationSummarySnapshot) {
    this.lastContractId = currentContract(snapshot).id;
  }

  reset(snapshot: SimulationSummarySnapshot): void {
    this.lastContractId = currentContract(snapshot).id;
  }

  consumeStartedMessage(
    snapshot: SimulationSummarySnapshot
  ): RuntimeNotice | null {
    const contract = currentContract(snapshot);
    if (contract.id === this.lastContractId) return null;
    this.lastContractId = contract.id;
    return contractStartedMessage(contract);
  }

  resolveMessage(
    snapshot: SimulationSummarySnapshot,
    currentMessage: RuntimeNotice
  ): RuntimeNotice {
    return currentContract(snapshot).finished
      ? notice("notice.contract.complete")
      : currentMessage;
  }
}
