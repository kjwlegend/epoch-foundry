import { fileURLToPath } from "node:url";
import { publishM33F5FixturePack } from "./m33-f5-artifact-publisher";
import { createM33F5FixturePack } from "./m33-f5-fixture-pack";

const outputDirectory = fileURLToPath(
  new URL("./fixtures/m3-3-f5/", import.meta.url)
);
const pack = createM33F5FixturePack();

await publishM33F5FixturePack(pack, outputDirectory);

process.stdout.write(
  `Published ${pack.artifacts.length} verified fixtures to ${outputDirectory}\n`
);
