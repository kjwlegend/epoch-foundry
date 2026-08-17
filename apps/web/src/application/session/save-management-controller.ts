import {
  GameSession,
  SaveOperationError,
  type SaveExportFile,
  type SaveManagementState,
  type SaveOperationErrorCode
} from "./game-session";
import {
  notice,
  type RuntimeNotice
} from "../runtime-notice";

export interface SaveOperationOutcome {
  readonly notice: RuntimeNotice;
  readonly simulationChanged: boolean;
}

export interface SaveExportOutcome {
  readonly notice: RuntimeNotice;
  readonly file: SaveExportFile | null;
}

export class SaveManagementController {
  constructor(private readonly session: GameSession) {}

  get state(): SaveManagementState {
    return this.session.saveManagement;
  }

  create(name: string): Promise<SaveOperationOutcome> {
    return this.perform(
      () => this.session.createSlot(name),
      notice("notice.slot.created", { name: name.trim() }),
      true
    );
  }

  switchTo(slotId: string): Promise<SaveOperationOutcome> {
    const slot = this.state.slots.find(
      (candidate) => candidate.id === slotId
    );
    return this.perform(
      () => this.session.switchSlot(slotId),
      notice("notice.slot.switched", {
        name: slot?.name ?? slotId
      }),
      true
    );
  }

  rename(
    slotId: string,
    name: string
  ): Promise<SaveOperationOutcome> {
    return this.perform(
      () => this.session.renameSlot(slotId, name),
      notice("notice.slot.renamed", { name: name.trim() }),
      false
    );
  }

  delete(slotId: string): Promise<SaveOperationOutcome> {
    const simulationChanged = slotId === this.state.activeSlotId;
    return this.perform(
      () => this.session.deleteSlot(slotId),
      notice("notice.slot.deleted"),
      simulationChanged
    );
  }

  restore(slotId: string): Promise<SaveOperationOutcome> {
    const simulationChanged = slotId === this.state.activeSlotId;
    return this.perform(
      () => this.session.restoreBackup(slotId),
      notice("notice.slot.restored"),
      simulationChanged
    );
  }

  async export(slotId: string): Promise<SaveExportOutcome> {
    try {
      return {
        file: await this.session.exportSlot(slotId),
        notice: notice("notice.slot.exported")
      };
    } catch (error) {
      return {
        file: null,
        notice: errorNotice(error)
      };
    }
  }

  async exportProtected(): Promise<SaveExportOutcome> {
    try {
      return {
        file: await this.session.exportProtectedSave(),
        notice: notice("notice.save.protected-exported")
      };
    } catch (error) {
      return {
        file: null,
        notice: errorNotice(error)
      };
    }
  }

  import(serialized: string): Promise<SaveOperationOutcome> {
    return this.perform(
      () => this.session.importSlot(serialized),
      notice("notice.slot.imported"),
      true
    );
  }

  private async perform(
    operation: () => Promise<void>,
    success: RuntimeNotice,
    simulationChanged: boolean
  ): Promise<SaveOperationOutcome> {
    try {
      await operation();
      return { notice: success, simulationChanged };
    } catch (error) {
      return {
        notice: errorNotice(error),
        simulationChanged: false
      };
    }
  }
}

function errorNotice(error: unknown): RuntimeNotice {
  const code: SaveOperationErrorCode =
    error instanceof SaveOperationError
      ? error.code
      : "write-failed";
  return notice(`notice.slot.error.${code}`);
}
