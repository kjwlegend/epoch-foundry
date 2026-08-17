import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { verifyUiShellR6CatalogDeterminism } from
  "./ui-shell-r6-catalog-determinism";

const args = parseArgs(process.argv.slice(2));
const result = await verifyUiShellR6CatalogDeterminism(
  required(args, "first"),
  required(args, "second")
);
const serialized = `${JSON.stringify(result, null, 2)}\n`;
const outputPath = args.get("out");
if (outputPath) {
  const absolutePath = path.resolve(outputPath);
  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, serialized);
  await writeFile(
    `${absolutePath}.sha256`,
    `${createHash("sha256").update(serialized).digest("hex")}  ${path.basename(absolutePath)}\n`
  );
}
console.log(serialized.trimEnd());

function parseArgs(values: readonly string[]): Map<string, string> {
  const result = new Map<string, string>();
  for (let index = 0; index < values.length; index += 2) {
    const key = values[index];
    const value = values[index + 1];
    if (!key?.startsWith("--") || value === undefined) {
      throw new Error("Arguments use --first, --second, and optional --out");
    }
    result.set(key.slice(2), value);
  }
  return result;
}

function required(
  values: ReadonlyMap<string, string>,
  key: string
): string {
  const value = values.get(key);
  if (!value) throw new Error(`Missing --${key}`);
  return value;
}
