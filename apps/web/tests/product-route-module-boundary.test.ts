import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const WEB_ROOT = fileURLToPath(new URL("../", import.meta.url));
const SOURCE_ROOT = path.join(WEB_ROOT, "src");
const MAIN_ENTRY = path.join(SOURCE_ROOT, "main.tsx");
const ROUTE_DISPATCH = path.join(SOURCE_ROOT, "bootstrap", "route-dispatch.tsx");

const PUBLIC_DYNAMIC_ROOTS = [
  "../public-home",
  "../styles/public-home.css",
  "../styles/minimal-product-shell.css"
];
const PLAY_DYNAMIC_ROOTS = ["./mount-app", "../styles/index.css"];
const FORBIDDEN_PUBLIC_MARKERS = [
  "pixi.js",
  "@fluxloom/sim",
  "@fluxloom/content",
  "/application/",
  "/presentation/",
  "/ui/",
  "game-runtime",
  "mount-app",
  "/session/",
  "save-repository",
  "save-management",
  "save-projection",
  "save-exchange",
  "indexed-db",
  "browser-save",
  "v5-runtime-visual-manifest",
  "runtime-manifest",
  "visual-qa",
  "precision-splitter-qa",
  "/qa/",
  "qa-",
  "styles/index.css",
  "v5-play.css"
];

describe("public route module boundary", () => {
  it("resolves the public static and dynamic graph without game-only modules", () => {
    const dispatchSource = readFileSync(ROUTE_DISPATCH, "utf8");
    const staticGraph = collectGraph([MAIN_ENTRY]);
    const publicGraph = collectGraph(
      PUBLIC_DYNAMIC_ROOTS.map((specifier) => resolveSpecifier(ROUTE_DISPATCH, specifier))
    );
    const publicFiles = new Set([...staticGraph.files, ...publicGraph.files]);
    const publicExternalSpecifiers = new Set([
      ...staticGraph.externalSpecifiers,
      ...publicGraph.externalSpecifiers
    ]);
    const violations = [
      ...findForbidden([...publicFiles], "file"),
      ...findForbidden([...publicExternalSpecifiers], "specifier")
    ];

    expect(dispatchSource).toContain('if (routeForPathname(pathname) === "play")');
    expect(violations).toEqual([]);
    expect([...publicFiles]).not.toContain(resolveSpecifier(ROUTE_DISPATCH, "./mount-app"));
    expect([...publicFiles]).not.toContain(resolveSpecifier(ROUTE_DISPATCH, "../styles/index.css"));
    expect([...publicExternalSpecifiers]).not.toContain("pixi.js");
    expect([...publicExternalSpecifiers]).not.toContain("@fluxloom/sim");
  });

  it("keeps game modules exclusively behind the /play dynamic branch", () => {
    const dispatchSource = readFileSync(ROUTE_DISPATCH, "utf8");
    const playBranchStart = dispatchSource.indexOf(
      'if (routeForPathname(pathname) === "play")'
    );
    const publicBranchStart = dispatchSource.indexOf(
      'const [{ PublicHome, PublicNotFound }]'
    );
    if (playBranchStart < 0 || publicBranchStart < 0) {
      throw new Error("Route dispatch branches are not discoverable");
    }

    const playBranch = dispatchSource.slice(playBranchStart, publicBranchStart);
    const publicBranch = dispatchSource.slice(publicBranchStart);
    for (const specifier of PLAY_DYNAMIC_ROOTS) {
      expect(playBranch).toContain(`import("${specifier}")`);
      expect(publicBranch).not.toContain(`import("${specifier}")`);
    }
    for (const specifier of PUBLIC_DYNAMIC_ROOTS) {
      expect(publicBranch).toContain(`import("${specifier}")`);
      expect(playBranch).not.toContain(`import("${specifier}")`);
    }

    const playGraph = collectGraph(
      PLAY_DYNAMIC_ROOTS.map((specifier) => resolveSpecifier(ROUTE_DISPATCH, specifier))
    );
    expect([...playGraph.files]).toContain(
      path.join(SOURCE_ROOT, "application", "game-runtime.ts")
    );
    expect([...playGraph.externalSpecifiers]).toContain("pixi.js");
    expect([...playGraph.externalSpecifiers]).toContain("@fluxloom/sim");
  });
});

interface ModuleGraph {
  readonly files: Set<string>;
  readonly externalSpecifiers: Set<string>;
}

interface ModuleImport {
  readonly kind: "static" | "dynamic";
  readonly specifier: string;
}

function collectGraph(roots: readonly string[]): ModuleGraph {
  const files = new Set<string>();
  const externalSpecifiers = new Set<string>();
  const pending = [...roots];

  while (pending.length > 0) {
    const file = pending.pop();
    if (!file || files.has(file)) continue;
    files.add(file);

    const source = readFileSync(file, "utf8");
    for (const moduleImport of moduleImports(file, source)) {
      if (moduleImport.kind === "dynamic") continue;
      if (!moduleImport.specifier.startsWith(".")) {
        externalSpecifiers.add(moduleImport.specifier);
        continue;
      }
      pending.push(resolveSpecifier(file, moduleImport.specifier));
    }
    if (file.endsWith(".css")) {
      for (const specifier of cssImports(source)) {
        pending.push(resolveSpecifier(file, specifier));
      }
    }
  }

  return { files, externalSpecifiers };
}

function moduleImports(file: string, source: string): ModuleImport[] {
  const imports: ModuleImport[] = [];
  const dynamicPattern = /import\s*\(\s*["']([^"']+)["']\s*\)/g;
  for (const match of source.matchAll(dynamicPattern)) {
    const specifier = match[1];
    if (specifier) imports.push({ kind: "dynamic", specifier });
  }

  const staticPattern = /(?:from\s+|import\s+)(["'])([^"']+)\1/g;
  for (const match of source.matchAll(staticPattern)) {
    const specifier = match[2];
    if (specifier) imports.push({ kind: "static", specifier });
  }
  return imports;
}

function cssImports(source: string): string[] {
  return [...source.matchAll(/@import\s+["']([^"']+)["']/g)]
    .map((match) => match[1])
    .filter((specifier): specifier is string => Boolean(specifier));
}

function resolveSpecifier(fromFile: string, specifier: string): string {
  const base = path.resolve(path.dirname(fromFile), specifier);
  for (const candidate of [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.js`,
    `${base}.jsx`,
    `${base}.css`,
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
    path.join(base, "index.js"),
    path.join(base, "index.css")
  ]) {
    try {
      if (statSync(candidate).isFile()) return candidate;
    } catch {
      // Continue through the supported Vite/TypeScript extensions.
    }
  }
  throw new Error(`Cannot resolve ${specifier} from ${fromFile}`);
}

function findForbidden(values: readonly string[], kind: string): string[] {
  return values
    .filter((value) =>
      FORBIDDEN_PUBLIC_MARKERS.some((marker) =>
        value.toLowerCase().includes(marker.toLowerCase())
      )
    )
    .map((value) => `${kind}:${value}`)
    .sort();
}
