import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import {
  open,
  readdir,
  readFile,
  stat
} from "node:fs/promises";
import path from "node:path";
import { resolveAssetAuditDecision } from "./full-asset-audit-decisions";
import {
  FULL_ASSET_AUDIT_ROOTS,
  classifyAssetArea,
  classifyAssetFamily,
  classifyAssetRole,
  type AssetAuditRecord,
  type AssetAuditRunMetadata,
  type AssetAuditRole,
  type AssetDimensions
} from "./full-asset-audit-schema";

export {
  classifyAssetArea,
  classifyAssetFamily,
  classifyAssetRole
} from "./full-asset-audit-schema";
export type { AssetAuditRecord } from "./full-asset-audit-schema";

const IMAGE_EXTENSIONS = new Set([
  ".png",
  ".svg",
  ".webp",
  ".jpg",
  ".jpeg",
  ".gif",
  ".avif"
]);

const CODE_EXTENSIONS = new Set([".ts", ".tsx", ".css", ".html"]);

interface CodeFile {
  readonly relativePath: string;
  readonly text: string;
}

export async function collectFullAssetAudit(
  repositoryRoot: string
): Promise<readonly AssetAuditRecord[]> {
  const imageFiles = (
    await Promise.all(
      FULL_ASSET_AUDIT_ROOTS.map((root) =>
        walkFiles(path.join(repositoryRoot, root))
      )
    )
  )
    .flat()
    .filter((file) => IMAGE_EXTENSIONS.has(path.extname(file).toLowerCase()))
    .sort(codepointCompare);
  const codeFiles = await collectCodeFiles(repositoryRoot);
  const provenanceFiles = await collectProvenanceFiles(repositoryRoot);
  const provisional = await mapWithConcurrency(imageFiles, 8, async (absolutePath) => {
    const relativePath = slash(path.relative(repositoryRoot, absolutePath));
    const fileStat = await stat(absolutePath);
    const role = classifyAssetRole(relativePath);
    const area = classifyAssetArea(relativePath, role);
    const family = classifyAssetFamily(relativePath);
    const runtimeConsumers = findRuntimeConsumers(relativePath, codeFiles);
    const auditDecision = resolveAssetAuditDecision({ role, area, family });
    return {
      relativePath,
      extension: path.extname(relativePath).toLowerCase(),
      bytes: fileStat.size,
      sha256: await sha256File(absolutePath),
      duplicateGroup: null,
      dimensions: await readAssetDimensions(absolutePath),
      thumbnailTreatment: await thumbnailTreatment(absolutePath),
      role,
      area,
      family,
      runtimeConsumers,
      runtimeStatus: runtimeStatus(role, runtimeConsumers),
      provenanceFiles: nearestProvenance(relativePath, provenanceFiles),
      provenanceAliasOf: null,
      ...auditDecision
    } satisfies AssetAuditRecord;
  });
  const duplicateCounts = new Map<string, number>();
  for (const record of provisional) {
    duplicateCounts.set(
      record.sha256,
      (duplicateCounts.get(record.sha256) ?? 0) + 1
    );
  }
  return provisional.map((record) => {
    const provenanceAlias = resolveProvenanceAlias(record, provisional);
    return {
      ...record,
      duplicateGroup:
        (duplicateCounts.get(record.sha256) ?? 0) > 1
          ? `sha256:${record.sha256.slice(0, 16)}`
          : null,
      provenanceFiles:
        provenanceAlias?.provenanceFiles ?? record.provenanceFiles,
      provenanceAliasOf: provenanceAlias?.relativePath ?? null
    };
  });
}

export async function collectFullAssetAuditRunMetadata(
  repositoryRoot: string,
  records: readonly AssetAuditRecord[],
  roundId: string,
  generatedAt = new Date().toISOString()
): Promise<AssetAuditRunMetadata> {
  const sourceObservations = await mapWithConcurrency(
    records,
    8,
    async (record) => ({
      relativePath: record.relativePath,
      modifiedAt: (
        await stat(path.join(repositoryRoot, record.relativePath))
      ).mtime.toISOString()
    })
  );
  return {
    schemaVersion: 1,
    roundId,
    generatedAt,
    sourceObservations
  };
}

async function collectCodeFiles(repositoryRoot: string): Promise<readonly CodeFile[]> {
  const files = await walkFiles(path.join(repositoryRoot, "apps/web/src"));
  return Promise.all(
    files
      .filter((file) => CODE_EXTENSIONS.has(path.extname(file).toLowerCase()))
      .map(async (file) => ({
        relativePath: slash(path.relative(repositoryRoot, file)),
        text: await readFile(file, "utf8")
      }))
  );
}

function findRuntimeConsumers(
  relativePath: string,
  codeFiles: readonly CodeFile[]
): readonly string[] {
  const direct = codeFiles
    .filter((file) => file.text.includes(relativePath))
    .map((file) => file.relativePath);
  if (
    relativePath.startsWith(
      "assets/generated/symbols/material-symbols-completion-v1/svg/"
    )
  ) {
    direct.push("apps/web/src/ui/material-symbols/material-symbol-registry.ts");
  }
  return [...new Set(direct)].sort(codepointCompare);
}

function runtimeStatus(
  role: AssetAuditRole,
  consumers: readonly string[]
): AssetAuditRecord["runtimeStatus"] {
  if (consumers.length > 0) {
    return consumers.includes(
      "apps/web/src/ui/material-symbols/material-symbol-registry.ts"
    )
      ? "glob-import"
      : "direct-import";
  }
  if (role === "source-master") return "source-only";
  if (role === "qa-derivative" || role === "rejected-history") return "qa-only";
  if (role === "concept") return "concept-only";
  return "not-directly-loaded";
}

async function collectProvenanceFiles(repositoryRoot: string): Promise<readonly string[]> {
  const files = await walkFiles(path.join(repositoryRoot, "assets"));
  return files
    .map((file) => slash(path.relative(repositoryRoot, file)))
    .filter((file) =>
      /(?:provenance|source-map|manifest|export-spec|license)/i.test(
        path.basename(file)
      )
    )
    .sort(codepointCompare);
}

function nearestProvenance(
  relativePath: string,
  provenanceFiles: readonly string[]
): readonly string[] {
  let directory = path.posix.dirname(relativePath);
  while (directory !== "." && directory !== "/") {
    const matches = provenanceFiles.filter(
      (file) => path.posix.dirname(file) === directory
    );
    if (matches.length > 0) return matches.slice(0, 8);
    const parent = path.posix.dirname(directory);
    if (parent === directory) break;
    directory = parent;
  }
  return [];
}

function resolveProvenanceAlias(
  record: AssetAuditRecord,
  records: readonly AssetAuditRecord[]
): AssetAuditRecord | null {
  if (
    record.provenanceFiles.length > 0 ||
    !record.relativePath.startsWith("docs/art/export/")
  ) {
    return null;
  }
  return records.find((candidate) =>
    candidate.sha256 === record.sha256 &&
    candidate.relativePath.startsWith("assets/source/concepts/") &&
    candidate.provenanceFiles.length > 0
  ) ?? null;
}

async function readAssetDimensions(absolutePath: string): Promise<AssetDimensions> {
  const extension = path.extname(absolutePath).toLowerCase();
  if (extension === ".png") {
    const handle = await open(absolutePath, "r");
    try {
      const header = Buffer.alloc(24);
      await handle.read(header, 0, header.length, 0);
      if (header.toString("ascii", 1, 4) === "PNG") {
        return {
          width: header.readUInt32BE(16),
          height: header.readUInt32BE(20),
          source: "png-ihdr"
        };
      }
    } finally {
      await handle.close();
    }
  }
  if (extension === ".svg") {
    const source = await readFile(absolutePath, "utf8");
    const viewBox = source.match(/viewBox=["']\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)\s*["']/i);
    if (viewBox?.[1] && viewBox[2]) {
      return {
        width: Number(viewBox[1]),
        height: Number(viewBox[2]),
        source: "svg-viewbox"
      };
    }
    const width = source.match(/\bwidth=["']([\d.]+)/i)?.[1];
    const height = source.match(/\bheight=["']([\d.]+)/i)?.[1];
    if (width && height) {
      return { width: Number(width), height: Number(height), source: "svg-size" };
    }
  }
  return { width: null, height: null, source: "unknown" };
}

async function thumbnailTreatment(
  absolutePath: string
): Promise<AssetAuditRecord["thumbnailTreatment"]> {
  if (path.extname(absolutePath).toLowerCase() !== ".svg") {
    return "source-colors";
  }
  return /currentColor/i.test(await readFile(absolutePath, "utf8"))
    ? "current-color-dual-contrast"
    : "source-colors";
}

async function sha256File(file: string): Promise<string> {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
}

async function walkFiles(root: string): Promise<string[]> {
  const result: string[] = [];
  let entries;
  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return result;
    throw error;
  }
  for (const entry of entries) {
    const file = path.join(root, entry.name);
    if (entry.isDirectory()) result.push(...await walkFiles(file));
    else if (entry.isFile()) result.push(file);
  }
  return result;
}

async function mapWithConcurrency<T, R>(
  values: readonly T[],
  concurrency: number,
  transform: (value: T) => Promise<R>
): Promise<R[]> {
  const result = new Array<R>(values.length);
  let cursor = 0;
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (cursor < values.length) {
        const index = cursor;
        cursor += 1;
        const value = values[index];
        if (value !== undefined) result[index] = await transform(value);
      }
    })
  );
  return result;
}

function slash(value: string): string {
  return value.split(path.sep).join("/");
}

function codepointCompare(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
