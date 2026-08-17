import {
  existsSync,
  readdirSync,
  readFileSync
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const WEB_ROOT = fileURLToPath(new URL("../", import.meta.url));
const SOURCE_ROOT = path.join(WEB_ROOT, "src");

describe("web module boundaries", () => {
  it("keeps bootstrap and legacy entrypoints minimal", () => {
    const main = readFileSync(
      path.join(SOURCE_ROOT, "main.tsx"),
      "utf8"
    );

    expect(main).toContain('import { dispatchRoute } from "./bootstrap/route-dispatch";');
    expect(main).toContain("void dispatchRoute();");
    expect(main).not.toContain("mount-app");
    expect(main).not.toContain("styles/index.css");
    expect(main).not.toContain("render(");
    expect(existsSync(path.join(SOURCE_ROOT, "App.tsx"))).toBe(false);
    expect(existsSync(path.join(SOURCE_ROOT, "styles.css"))).toBe(false);
    expect(existsSync(path.join(SOURCE_ROOT, "game"))).toBe(false);
  });

  it("does not retain the removed precision-splitter QA route or profile", () => {
    expect(
      existsSync(path.join(WEB_ROOT, "precision-splitter-qa.html"))
    ).toBe(false);
    expect(
      existsSync(path.join(SOURCE_ROOT, "precision-splitter-qa.ts"))
    ).toBe(false);
    expect(
      existsSync(
        path.join(
          SOURCE_ROOT,
          "application",
          "qa",
          "precision-splitter-qa-profile.ts"
        )
      )
    ).toBe(false);
    const violations = sourceFilesUnder(SOURCE_ROOT).flatMap((file) => {
      const source = readFileSync(file, "utf8");
      return source.includes("@fluxloom/content/qa/precision-splitter")
        ? [path.relative(WEB_ROOT, file)]
        : [];
    });
    expect(violations).toEqual([]);
  });

  it("keeps feature application services free of UI and rendering frameworks", () => {
    const violations = importsMatching(
      path.join(SOURCE_ROOT, "application"),
      (specifier, file) =>
        !file.endsWith("application/game-runtime.ts") &&
        (specifier === "pixi.js" ||
          specifier.startsWith("preact") ||
          specifier.includes("/presentation/") ||
          specifier.includes("/ui/"))
    );

    expect(violations).toEqual([]);
  });

  it("keeps presentation independent of Preact UI", () => {
    const violations = importsMatching(
      path.join(SOURCE_ROOT, "presentation"),
      (specifier) =>
        specifier.startsWith("preact") ||
        specifier.includes("/ui/")
    );

    expect(violations).toEqual([]);
  });

  it("keeps UI independent of Pixi implementation details", () => {
    const violations = importsMatching(
      path.join(SOURCE_ROOT, "ui"),
      (specifier) =>
        specifier === "pixi.js" ||
        specifier.includes("/presentation/")
    );

    expect(violations).toEqual([]);
  });
});

function importsMatching(
  directory: string,
  matches: (specifier: string, file: string) => boolean
): string[] {
  const violations: string[] = [];
  for (const file of sourceFilesUnder(directory)) {
    for (const specifier of moduleSpecifiers(file)) {
      if (matches(specifier, file)) {
        violations.push(
          `${path.relative(WEB_ROOT, file)} imports ${specifier}`
        );
      }
    }
  }
  return violations;
}

function sourceFilesUnder(directory: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(directory, {
    withFileTypes: true
  })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...sourceFilesUnder(entryPath));
    } else if (
      entry.isFile() &&
      /\.(?:ts|tsx)$/.test(entry.name)
    ) {
      files.push(entryPath);
    }
  }
  return files.sort();
}

function moduleSpecifiers(file: string): string[] {
  const source = readFileSync(file, "utf8");
  const specifiers: string[] = [];
  const pattern =
    /(?:from\s+|import\s*\(\s*|import\s+)(["'])([^"']+)\1/g;

  for (const match of source.matchAll(pattern)) {
    const specifier = match[2];
    if (specifier) specifiers.push(specifier);
  }
  return specifiers;
}
