import {
  CURRENT_SAVE_SCHEMA_VERSION,
  Simulation,
  decodeSave,
  encodeSave,
  decodeSaveGameV8,
  encodeSaveGameV8,
  CURRENT_MVP_SAVE_SCHEMA_VERSION,
  ACHIEVEMENT_SAVE_SCHEMA_VERSION,
  STOCKPILE_SAVE_SCHEMA_VERSION,
  TIMED_RESEARCH_SAVE_SCHEMA_VERSION,
  TECHNOLOGY_SAVE_SCHEMA_VERSION,
  type CivilizationDefinitionPort,
  type SaveGameV8,
  type SimulationContent
} from "@fluxloom/sim";
import {
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_ACHIEVEMENT_OPTIONS,
  MVP_SIMULATION_CONTENT,
  MVP_SIMULATION_TECHNOLOGY_OPTIONS,
  SIMULATION_CONTENT
} from "@fluxloom/content";
import {
  decodeSaveOperationError,
  SaveOperationError,
  type ProtectedSaveReason,
  type SaveExportFile
} from "./save-management-model";

const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

export interface MvpV8SaveContext {
  readonly definition: CivilizationDefinitionPort;
  readonly content: SimulationContent;
}

export interface SimulationPersistenceProfile {
  readonly schemaVersion: number;
  readonly content: SimulationContent;
  readonly createSimulation: () => Simulation;
  readonly simulationFromSerialized: (serialized: string) => Simulation;
  readonly serializeSimulation: (simulation: Simulation) => string;
  readonly validateSerialized?: (serialized: string) => void;
  readonly createExport: (
    slotName: string,
    serialized: string
  ) => SaveExportFile;
}

export const MVP_V8_SAVE_CONTEXT: MvpV8SaveContext = {
  definition:
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS.composition.definition,
  content: MVP_SIMULATION_CONTENT
};

export const LEGACY_V7_SIMULATION_PROFILE: SimulationPersistenceProfile = {
  schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
  content: SIMULATION_CONTENT,
  createSimulation: () => new Simulation(undefined, SIMULATION_CONTENT),
  simulationFromSerialized: (serialized) =>
    simulationFromSerialized(serialized),
  serializeSimulation: (simulation) =>
    encodeSave(simulation.toSave()),
  createExport: createSaveExport
};

/** V9 remains an explicit migration/source verifier; /play uses V11. */
export const MVP_V9_SIMULATION_PROFILE: SimulationPersistenceProfile = {
  schemaVersion: TECHNOLOGY_SAVE_SCHEMA_VERSION,
  content: MVP_SIMULATION_CONTENT,
  createSimulation: () => new Simulation(
    undefined,
    MVP_SIMULATION_CONTENT,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
    MVP_SIMULATION_TECHNOLOGY_OPTIONS
  ),
  simulationFromSerialized: (serialized) => Simulation.fromSaveGameV9(
    serialized,
    MVP_SIMULATION_CONTENT,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
    MVP_SIMULATION_TECHNOLOGY_OPTIONS
  ),
  serializeSimulation: (simulation) => {
    const serialized = simulation.serializeSaveGameV9();
    if (serialized === null) throw new Error("MVP V9 simulation is missing technology or civilization state");
    return serialized;
  },
  validateSerialized: (serialized) => {
    Simulation.fromSaveGameV9(
      serialized,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS
    );
  },
  createExport: (slotName, serialized) => createSaveExportEnvelope(slotName, serialized)
};

export const MVP_V10_SIMULATION_PROFILE: SimulationPersistenceProfile = {
  schemaVersion: ACHIEVEMENT_SAVE_SCHEMA_VERSION,
  content: MVP_SIMULATION_CONTENT,
  createSimulation: () =>
    new Simulation(
      undefined,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    ),
  simulationFromSerialized: (serialized) =>
    Simulation.fromSaveGameV10(
      serialized,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    ),
  serializeSimulation: (simulation) => {
    const serialized = simulation.serializeSaveGameV10();
    if (serialized === null) {
      throw new Error("MVP V10 simulation is missing achievement, technology, or civilization state");
    }
    return serialized;
  },
  validateSerialized: (serialized) => {
    const simulation = Simulation.fromSaveGameV10(
      serialized,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    );
    if (simulation.serializeSaveGameV10() === null) {
      throw new Error("MVP V10 validation did not produce a canonical save");
    }
  },
  createExport: (slotName, serialized) =>
    createMvpV10SaveExport(slotName, serialized)
};

export const MVP_V11_SIMULATION_PROFILE: SimulationPersistenceProfile = {
  schemaVersion: STOCKPILE_SAVE_SCHEMA_VERSION,
  content: MVP_SIMULATION_CONTENT,
  createSimulation: () =>
    new Simulation(
      undefined,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    ),
  simulationFromSerialized: (serialized) =>
    Simulation.fromSaveGameV11(
      serialized,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    ),
  serializeSimulation: (simulation) => {
    const serialized = simulation.serializeSaveGameV11();
    if (serialized === null) {
      throw new Error(
        "MVP V11 simulation is missing stockpile, achievement, technology, or civilization state"
      );
    }
    return serialized;
  },
  validateSerialized: (serialized) => {
    const simulation = Simulation.fromSaveGameV11(
      serialized,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    );
    if (simulation.serializeSaveGameV11() === null) {
      throw new Error("MVP V11 validation did not produce a canonical save");
    }
  },
  createExport: (slotName, serialized) =>
    createMvpV11SaveExport(slotName, serialized)
};

/** Production /play profile. V11 is accepted only through Sim's explicit V12 migration. */
export const MVP_V12_SIMULATION_PROFILE: SimulationPersistenceProfile = {
  schemaVersion: TIMED_RESEARCH_SAVE_SCHEMA_VERSION,
  content: MVP_SIMULATION_CONTENT,
  createSimulation: () =>
    new Simulation(
      undefined,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    ),
  simulationFromSerialized: (serialized) =>
    Simulation.fromSaveGameV12(
      serialized,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    ),
  serializeSimulation: (simulation) => {
    const serialized = simulation.serializeSaveGameV12();
    if (serialized === null) {
      throw new Error(
        "MVP V12 simulation is missing timed research, stockpile, achievement, or civilization state"
      );
    }
    return serialized;
  },
  validateSerialized: (serialized) => {
    const simulation = Simulation.fromSaveGameV12(
      serialized,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
      MVP_SIMULATION_TECHNOLOGY_OPTIONS,
      MVP_SIMULATION_ACHIEVEMENT_OPTIONS
    );
    if (simulation.serializeSaveGameV12() === null) {
      throw new Error("MVP V12 validation did not produce a canonical save");
    }
  },
  createExport: (slotName, serialized) =>
    createMvpV12SaveExport(slotName, serialized)
};

function createMvpV10SaveExport(
  slotName: string,
  serialized: string
): SaveExportFile {
  const simulation = MVP_V10_SIMULATION_PROFILE.simulationFromSerialized(serialized);
  const canonical = MVP_V10_SIMULATION_PROFILE.serializeSimulation(simulation);
  return {
    filename: `${filenameSlug(slotName)}.epoch-foundry.json`,
    serialized: `${JSON.stringify({
      format: "fluxloom-save-export",
      exportVersion: 1,
      slotName,
      save: JSON.parse(canonical) as unknown
    }, null, 2)}\n`
  };
}

function createMvpV11SaveExport(
  slotName: string,
  serialized: string
): SaveExportFile {
  const simulation = MVP_V11_SIMULATION_PROFILE.simulationFromSerialized(
    serialized
  );
  const canonical = MVP_V11_SIMULATION_PROFILE.serializeSimulation(simulation);
  return {
    filename: `${filenameSlug(slotName)}.epoch-foundry.json`,
    serialized: `${JSON.stringify({
      format: "fluxloom-save-export",
      exportVersion: 1,
      slotName,
      save: JSON.parse(canonical) as unknown
    }, null, 2)}\n`
  };
}

function createMvpV12SaveExport(
  slotName: string,
  serialized: string
): SaveExportFile {
  const simulation = MVP_V12_SIMULATION_PROFILE.simulationFromSerialized(
    serialized
  );
  const canonical = MVP_V12_SIMULATION_PROFILE.serializeSimulation(simulation);
  return {
    filename: `${filenameSlug(slotName)}.epoch-foundry.json`,
    serialized: `${JSON.stringify({
      format: "fluxloom-save-export",
      exportVersion: 1,
      slotName,
      save: JSON.parse(canonical) as unknown
    }, null, 2)}\n`
  };
}

function createSaveExportEnvelope(slotName: string, serialized: string): SaveExportFile {
  return {
    filename: `${filenameSlug(slotName)}.epoch-foundry.json`,
    serialized: `${JSON.stringify({
      format: "fluxloom-save-export",
      exportVersion: 1,
      slotName,
      save: JSON.parse(serialized) as unknown
    }, null, 2)}\n`
  };
}

export function newSimulation(): Simulation {
  return LEGACY_V7_SIMULATION_PROFILE.createSimulation();
}

export function simulationFromSerialized(
  serialized: string
): Simulation {
  const candidate = JSON.parse(serialized) as {
    readonly schemaVersion?: unknown;
    readonly contentVersion?: unknown;
    readonly rulesetVersion?: unknown;
  };
  if (
    typeof candidate.schemaVersion === "number" &&
    Number.isSafeInteger(candidate.schemaVersion) &&
    candidate.schemaVersion < CURRENT_SAVE_SCHEMA_VERSION
  ) {
    throw new SaveOperationError("unsupported-older");
  }
  if (
    typeof candidate.schemaVersion === "number" &&
    Number.isSafeInteger(candidate.schemaVersion) &&
    candidate.schemaVersion > CURRENT_SAVE_SCHEMA_VERSION
  ) {
    throw new SaveOperationError("unsupported-newer");
  }
  if (
    candidate.schemaVersion !== CURRENT_SAVE_SCHEMA_VERSION ||
    candidate.contentVersion !==
      SIMULATION_CONTENT.contentVersion ||
    candidate.rulesetVersion !==
      SIMULATION_CONTENT.rulesetVersion
  ) {
    throw new Error("Save belongs to a different development ruleset");
  }
  return Simulation.fromSave(
    decodeSave(serialized, SIMULATION_CONTENT),
    SIMULATION_CONTENT
  );
}

export function createSaveExport(
  slotName: string,
  serialized: string
): SaveExportFile {
  const simulation = simulationFromSerialized(serialized);
  const envelope = {
    format: "fluxloom-save-export",
    exportVersion: 1,
    slotName,
    save: JSON.parse(encodeSave(simulation.toSave())) as unknown
  };
  return {
    filename: `${filenameSlug(slotName)}.epoch-foundry.json`,
    serialized: `${JSON.stringify(envelope, null, 2)}\n`
  };
}

export function createProtectedSaveExport(
  slotName: string,
  reason: ProtectedSaveReason,
  serialized: string
): SaveExportFile {
  return {
    filename:
      `${filenameSlug(slotName)}.protected-${reason}.json`,
    serialized
  };
}

export function readSaveImport(serialized: string): {
  readonly slotName: string;
  readonly simulation: Simulation;
}
export function readSaveImport(
  serialized: string,
  profile: SimulationPersistenceProfile
): {
  readonly slotName: string;
  readonly simulation: Simulation;
};
export function readSaveImport(
  serialized: string,
  profile: SimulationPersistenceProfile = LEGACY_V7_SIMULATION_PROFILE
): {
  readonly slotName: string;
  readonly simulation: Simulation;
} {
  if (new TextEncoder().encode(serialized).byteLength > MAX_IMPORT_BYTES) {
    throw new SaveOperationError("import-too-large");
  }
  let envelope: unknown;
  try {
    envelope = JSON.parse(serialized) as unknown;
  } catch {
    throw new SaveOperationError("import-format");
  }
  if (!isSaveExport(envelope)) {
    throw new SaveOperationError("import-format");
  }
  try {
    return {
      slotName: envelope.slotName,
      simulation: profile.simulationFromSerialized(
        JSON.stringify(envelope.save)
      )
    };
  } catch (error) {
    throw decodeSaveOperationError(error);
  }
}

export function canonicalizeMvpV8Save(
  serialized: string,
  context: MvpV8SaveContext
): string {
  const save = decodeSaveGameV8(
    serialized,
    context.definition,
    context.content
  );
  return encodeSaveGameV8(
    save,
    context.definition,
    context.content
  );
}

export function readMvpV8SaveImport(
  serialized: string,
  context: MvpV8SaveContext
): {
  readonly slotName: string;
  readonly serialized: string;
} {
  const envelope = parseMvpV8SaveImport(serialized);
  return {
    slotName: envelope.slotName,
    serialized: canonicalizeMvpV8Save(
      envelope.serializedSave,
      context
    )
  };
}

export function parseMvpV8SaveImport(serialized: string): {
  readonly slotName: string;
  readonly serializedSave: string;
} {
  const envelope = parseSaveImportEnvelope(serialized);
  return {
    slotName: envelope.slotName,
    serializedSave: JSON.stringify(envelope.save)
  };
}

export function createMvpV8SaveExport(
  slotName: string,
  serialized: string,
  context: MvpV8SaveContext
): SaveExportFile {
  const canonical = canonicalizeMvpV8Save(serialized, context);
  const envelope = {
    format: "fluxloom-save-export",
    exportVersion: 1,
    slotName,
    save: JSON.parse(canonical) as SaveGameV8
  };
  return {
    filename: `${filenameSlug(slotName)}.epoch-foundry.json`,
    serialized: `${JSON.stringify(envelope, null, 2)}\n`
  };
}

function isSaveExport(value: unknown): value is {
  readonly format: "fluxloom-save-export";
  readonly exportVersion: 1;
  readonly slotName: string;
  readonly save: unknown;
} {
  return Boolean(
    value &&
      typeof value === "object" &&
      (value as { format?: unknown }).format ===
        "fluxloom-save-export" &&
      (value as { exportVersion?: unknown }).exportVersion === 1 &&
      typeof (value as { slotName?: unknown }).slotName === "string" &&
      Object.hasOwn(value, "save")
  );
}

function parseSaveImportEnvelope(serialized: string): {
  readonly slotName: string;
  readonly save: unknown;
} {
  if (
    new TextEncoder().encode(serialized).byteLength >
    MAX_IMPORT_BYTES
  ) {
    throw new SaveOperationError("import-too-large");
  }
  let envelope: unknown;
  try {
    envelope = JSON.parse(serialized) as unknown;
  } catch {
    throw new SaveOperationError("import-format");
  }
  if (!isSaveExport(envelope)) {
    throw new SaveOperationError("import-format");
  }
  return {
    slotName: envelope.slotName,
    save: envelope.save
  };
}

function filenameSlug(value: string): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug || "epoch-foundry-workshop";
}
