import type {
  GameSession,
  SaveExportFile,
  SaveManagementState
} from "./game-session";
import {
  SaveManagementController,
  type SaveOperationOutcome
} from "./save-management-controller";

type OutcomeHandler = (
  outcome: SaveOperationOutcome,
  renderNow?: boolean
) => void;

export class RuntimeSaveActions {
  private readonly controller: SaveManagementController;
  private pendingOperations = 0;

  constructor(
    session: GameSession,
    private readonly handleOutcome: OutcomeHandler
  ) {
    this.controller = new SaveManagementController(session);
  }

  get state(): SaveManagementState {
    return {
      ...this.controller.state,
      operationPending: this.pendingOperations > 0
    };
  }

  create(name: string): void {
    this.beginOperation();
    void this.controller
      .create(name)
      .then((outcome) => this.finishOperation(outcome));
  }

  async switchTo(slotId: string): Promise<SaveOperationOutcome> {
    this.beginOperation();
    const outcome = await this.controller.switchTo(slotId);
    this.finishOperation(outcome);
    return outcome;
  }

  rename(slotId: string, name: string): void {
    this.beginOperation();
    void this.controller
      .rename(slotId, name)
      .then((outcome) =>
        this.finishOperation(outcome, false)
      );
  }

  delete(slotId: string): void {
    this.beginOperation();
    void this.controller
      .delete(slotId)
      .then((outcome) => this.finishOperation(outcome));
  }

  restore(slotId: string): void {
    this.beginOperation();
    void this.controller
      .restore(slotId)
      .then((outcome) => this.finishOperation(outcome));
  }

  async export(slotId: string): Promise<SaveExportFile | null> {
    this.beginOperation();
    const outcome = await this.controller.export(slotId);
    this.finishOperation(
      {
        notice: outcome.notice,
        simulationChanged: false
      },
      false
    );
    return outcome.file;
  }

  async exportProtected(): Promise<SaveExportFile | null> {
    this.beginOperation();
    const outcome = await this.controller.exportProtected();
    this.finishOperation(
      {
        notice: outcome.notice,
        simulationChanged: false
      },
      false
    );
    return outcome.file;
  }

  async import(serialized: string): Promise<SaveOperationOutcome> {
    this.beginOperation();
    const outcome = await this.controller.import(serialized);
    this.finishOperation(outcome);
    return outcome;
  }

  private beginOperation(): void {
    this.pendingOperations += 1;
    this.handleOutcome(
      {
        notice: { key: "notice.save.pending" },
        simulationChanged: false
      },
      false
    );
  }

  private finishOperation(
    outcome: SaveOperationOutcome,
    renderNow = true
  ): void {
    this.pendingOperations = Math.max(
      0,
      this.pendingOperations - 1
    );
    this.handleOutcome(outcome, renderNow);
  }
}
