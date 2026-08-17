import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LanguageVariant, SyntaxKind } from "typescript/unstable/ast";
import { createScanner } from "typescript/unstable/ast/scanner";
import { describe, expect, it } from "vitest";
import * as packageRoot from "../src";
import * as publicApi from "../src/public-api";

const REPOSITORY_ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const WEB_SOURCE_DIRECTORY = path.join(REPOSITORY_ROOT, "apps/web/src");
const SIM_SOURCE_DIRECTORY = path.join(REPOSITORY_ROOT, "packages/sim/src");

describe("simulation package boundaries", () => {
  it("keeps the package root as a compatibility forwarder to public-api", () => {
    const indexSource = readFileSync(path.join(SIM_SOURCE_DIRECTORY, "index.ts"), "utf8");

    expect(indexSource.trim()).toBe('export * from "./public-api";');
    expect(Object.keys(packageRoot).sort()).toEqual(Object.keys(publicApi).sort());
  });

  it("prevents the web application from importing simulation internals", () => {
    const violations: string[] = [];

    for (const file of sourceFilesUnder(WEB_SOURCE_DIRECTORY)) {
      for (const specifier of moduleSpecifiers(file)) {
        if (specifier.startsWith("@fluxloom/sim/")) {
          violations.push(`${relative(file)} imports ${specifier}`);
          continue;
        }

        if (!specifier.startsWith(".")) continue;
        const resolved = path.resolve(path.dirname(file), specifier);
        if (isWithin(resolved, SIM_SOURCE_DIRECTORY)) {
          violations.push(`${relative(file)} imports ${specifier}`);
        }
      }
    }

    expect(violations, "web code must import @fluxloom/sim only").toEqual([]);
  });

  it("keeps simulation source imports inside the platform-independent package", () => {
    const violations: string[] = [];

    for (const file of sourceFilesUnder(SIM_SOURCE_DIRECTORY)) {
      for (const specifier of moduleSpecifiers(file)) {
        if (!specifier.startsWith(".")) {
          violations.push(`${relative(file)} imports external module ${specifier}`);
          continue;
        }

        const resolved = path.resolve(path.dirname(file), specifier);
        if (!isWithin(resolved, SIM_SOURCE_DIRECTORY)) {
          violations.push(`${relative(file)} imports outside sim: ${specifier}`);
        }
      }
    }

    expect(
      violations,
      "sim source must stay platform-independent and internally relative"
    ).toEqual([]);
  });

  it("recognizes static, dynamic, side-effect, and re-export module specifiers", () => {
    const source = `
      import "@fluxloom/sim";
      import type { SaveGame } from "@fluxloom/sim/internal";
      export { Simulation } from "@fluxloom/sim";
      const module = import("@fluxloom/sim/private");
    `;

    expect(moduleSpecifiersFromSource(source)).toEqual([
      "@fluxloom/sim",
      "@fluxloom/sim/internal",
      "@fluxloom/sim",
      "@fluxloom/sim/private"
    ]);
  });
});

function sourceFilesUnder(directory: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...sourceFilesUnder(entryPath));
    } else if (entry.isFile() && /\.(?:ts|tsx)$/.test(entry.name)) {
      files.push(entryPath);
    }
  }
  return files.sort();
}

function moduleSpecifiers(file: string): string[] {
  return moduleSpecifiersFromSource(readFileSync(file, "utf8"));
}

function moduleSpecifiersFromSource(source: string): string[] {
  const scanner = createScanner(true, LanguageVariant.JSX, source);
  const tokens: Array<{ readonly kind: SyntaxKind; readonly value: string }> = [];
  const specifiers: string[] = [];

  for (
    let kind = scanner.scan();
    kind !== SyntaxKind.EndOfFile;
    kind = scanner.scan()
  ) {
    tokens.push({ kind, value: scanner.getTokenValue() });
  }

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (!token) continue;

    if (token.kind === SyntaxKind.ImportKeyword) {
      const next = tokens[index + 1];
      if (next?.kind === SyntaxKind.StringLiteral) {
        specifiers.push(next.value);
        continue;
      }
      if (
        next?.kind === SyntaxKind.OpenParenToken &&
        tokens[index + 2]?.kind === SyntaxKind.StringLiteral
      ) {
        specifiers.push(tokens[index + 2]?.value ?? "");
        continue;
      }
      const importedFrom = stringAfterFrom(tokens, index + 1);
      if (importedFrom) specifiers.push(importedFrom);
    }

    if (token.kind === SyntaxKind.ExportKeyword) {
      const exportedFrom = stringAfterFrom(tokens, index + 1);
      if (exportedFrom) specifiers.push(exportedFrom);
    }
  }

  return specifiers;
}

function stringAfterFrom(
  tokens: ReadonlyArray<{ readonly kind: SyntaxKind; readonly value: string }>,
  startIndex: number
): string | null {
  for (let index = startIndex; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (!token) return null;
    if (
      token.kind === SyntaxKind.SemicolonToken ||
      token.kind === SyntaxKind.ImportKeyword ||
      token.kind === SyntaxKind.ExportKeyword
    ) {
      return null;
    }
    if (
      token.kind === SyntaxKind.FromKeyword &&
      tokens[index + 1]?.kind === SyntaxKind.StringLiteral
    ) {
      return tokens[index + 1]?.value ?? null;
    }
  }
  return null;
}

function isWithin(candidate: string, directory: string): boolean {
  const relativePath = path.relative(directory, candidate);
  return (
    relativePath === "" ||
    (!relativePath.startsWith(`..${path.sep}`) &&
      relativePath !== ".." &&
      !path.isAbsolute(relativePath))
  );
}

function relative(file: string): string {
  return path.relative(REPOSITORY_ROOT, file);
}
