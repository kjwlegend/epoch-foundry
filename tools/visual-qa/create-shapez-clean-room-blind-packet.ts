import path from "node:path";
import { buildShapezCleanRoomBlindPacket } from "./shapez-clean-room-blind-packet";
import { currentShapezCleanRoomEvidence } from "./shapez-clean-room-current-evidence";

const workspaceRoot = process.cwd();
const roundId = requiredEnv("FLUXLOOM_SHAPEZ_BLIND_ROUND");
const seed = requiredEnv("FLUXLOOM_SHAPEZ_BLIND_SEED");
const evaluatorCount = integerEnv("FLUXLOOM_SHAPEZ_BLIND_EVALUATORS", 3);
const shuffleSides = booleanEnv("FLUXLOOM_SHAPEZ_BLIND_SHUFFLE", true);
const keyText = process.env.FLUXLOOM_CLEAN_ROOM_PACKET_KEY ?? null;
const outputRoot = path.resolve(
  process.env.FLUXLOOM_SHAPEZ_BLIND_OUTPUT ??
    path.join(workspaceRoot, "artifacts", "visual-qa", roundId)
);

const result = await buildShapezCleanRoomBlindPacket(
  await currentShapezCleanRoomEvidence(workspaceRoot),
  {
    roundId,
    seed,
    evaluatorCount,
    shuffleSides,
    outputRoot,
    hmacKey: keyText ? new TextEncoder().encode(keyText) : null
  }
);

console.log(
  JSON.stringify(
    {
      roundId: result.roundId,
      status: result.status,
      outputRoot,
      evaluatorSlots: result.evaluatorCount,
      eligiblePairs: result.eligiblePairCount,
      requiredPairs: result.requiredPairCount,
      formalBenchmarkEligible: result.formalBenchmarkEligible,
      publicLeakFree: result.publicLeakFree,
      hashedFiles: result.hashedFileCount,
      scoresCollected: 0
    },
    null,
    2
  )
);

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function integerEnv(name: string, fallback: number): number {
  const value = process.env[name];
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 3) {
    throw new Error(`${name} must be an integer of at least 3`);
  }
  return parsed;
}

function booleanEnv(name: string, fallback: boolean): boolean {
  const value = process.env[name];
  if (value === undefined) return fallback;
  if (value === "true") return true;
  if (value === "false") return false;
  throw new Error(`${name} must be true or false`);
}
