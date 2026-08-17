import {
  mkdir,
  readFile,
  rename,
  rm,
  writeFile
} from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import { Simulation, decodeSave } from "@fluxloom/sim";
import { createM33F5FixturePack } from "./m33-f5-fixture-pack";
import { createT4PrivateOracle } from "./m33-f5-t4-recovery-probe";

const roundId = requiredEnvironment(
  "FLUXLOOM_PLAYTEST_ROUND_ID"
);
const privateSeed = requiredEnvironment(
  "FLUXLOOM_PLAYTEST_PRIVATE_SEED"
);
if (!/^[a-zA-Z0-9._-]+$/.test(roundId)) {
  throw new Error(
    "FLUXLOOM_PLAYTEST_ROUND_ID contains unsupported characters"
  );
}

const pack = createM33F5FixturePack();
const artifact = pack.artifacts.find(
  ({ id }) => id === "m33-f5-t4-block-and-recover"
);
if (!artifact) throw new Error("T4 public fixture is missing");
const source = Simulation.fromSave(
  decodeSave(artifact.serialized, SIMULATION_CONTENT),
  SIMULATION_CONTENT
);
const oracle = createT4PrivateOracle(
  source,
  artifact.sha256,
  privateSeed
);
const serialized = `${JSON.stringify(oracle, null, 2)}\n`;
const privateDirectory = join(
  fileURLToPath(
    new URL("../../artifacts/playtests/", import.meta.url)
  ),
  roundId,
  "fixture-private-manifest"
);
const destination = join(privateDirectory, "t4-oracle.json");
const temporary = join(
  privateDirectory,
  `.t4-oracle.${process.pid}.tmp`
);

await mkdir(privateDirectory, { recursive: true });
try {
  await writeFile(temporary, serialized, {
    encoding: "utf8",
    mode: 0o600
  });
  await rename(temporary, destination);
  if ((await readFile(destination, "utf8")) !== serialized) {
    throw new Error("T4 private oracle verification failed");
  }
} finally {
  await rm(temporary, { force: true });
}

process.stdout.write(
  `Published one private T4 oracle under ${privateDirectory}\n`
);

function requiredEnvironment(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}
