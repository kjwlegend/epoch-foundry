import {
  existsSync,
  readdirSync,
  readFileSync
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { routeForPathname } from "../src/bootstrap/route-dispatch";

const WEB_ROOT = fileURLToPath(new URL("../", import.meta.url));
const SOURCE_ROOT = path.join(WEB_ROOT, "src");

describe("public route boundary", () => {
  it("recognizes only / and /play as executable product routes", () => {
    expect(routeForPathname("/")).toBe("home");
    expect(routeForPathname("/play")).toBe("play");
    expect(routeForPathname("/play/")).toBe("not-found");
    expect(routeForPathname("/unknown")).toBe("not-found");
  });

  it("keeps game loading behind the /play dynamic branch", () => {
    const main = readFile("main.tsx");
    const dispatch = readFile("bootstrap/route-dispatch.tsx");

    expect(main).not.toContain("mount-app");
    expect(main).not.toContain("styles/index.css");
    expect(dispatch).toContain('import("./mount-app")');
    expect(dispatch).toContain('import("../styles/index.css")');
    expect(dispatch).toContain('import("../public-home")');
    expect(dispatch).toContain('import("../styles/public-home.css")');
    expect(dispatch).toContain('import("../styles/homepage-longform.css")');
    expect(dispatch).not.toMatch(/^import .*mount-app/m);
    expect(dispatch).not.toMatch(/^import .*styles\/index\.css/m);
  });

  it("keeps the public module graph free of game, runtime, and save services", () => {
    const files = [
      ...sourceFilesUnder(path.join(SOURCE_ROOT, "public-home")),
      path.join(SOURCE_ROOT, "product-shell", "ProductShell.tsx"),
      path.join(SOURCE_ROOT, "product-shell", "product-shell-model.ts"),
      path.join(SOURCE_ROOT, "product-shell", "HomepageLongform.tsx"),
      path.join(SOURCE_ROOT, "product-shell", "homepage-longform-assets.ts"),
      path.join(SOURCE_ROOT, "product-shell", "homepage-longform-model.ts")
    ];
    const forbidden = [
      "pixi.js",
      "/application/",
      "/presentation/",
      "/ui/",
      "game-runtime",
      "mount-app",
      "save-repository",
      "save-management",
      "runtime-manifest",
      "assets/generated/atlases",
      "styles/index.css"
    ];
    const violations = files.flatMap((file) => {
      const source = readFileSync(file, "utf8");
      return forbidden.some((needle) => source.includes(needle))
        ? [path.relative(WEB_ROOT, file)]
        : [];
    });

    expect(violations).toEqual([]);
    expect(existsSync(path.join(SOURCE_ROOT, "public-home", "index.ts"))).toBe(
      true
    );
  });

  it("keeps homepage intents free of save payloads and slot identifiers", () => {
    const source = readFile("product-shell/product-shell-model.ts");

    expect(source).toContain('"new"');
    expect(source).toContain('"continue"');
    expect(source).toContain('"import"');
    expect(source).toContain('"export"');
    expect(source).toContain('"recovery"');
    expect(source).toContain('"manage"');
    expect(source).not.toContain("serialized");
    expect(source).not.toContain("slotName");
    expect(source).not.toContain("saveProjection");
  });
});

function readFile(relativePath: string): string {
  return readFileSync(path.join(SOURCE_ROOT, relativePath), "utf8");
}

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
