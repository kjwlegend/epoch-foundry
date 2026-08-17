import { chromium, expect, type Page } from "@playwright/test";
import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  readdir,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";

const output = path.resolve(
  process.argv[2] ??
    "artifacts/visual-qa/r-f5-specialist-v1-20260731-final/fallback-evidence.json"
);
const candidateChunk = (
  await readdir(path.resolve("dist", "assets"))
).find((file) =>
  file.startsWith("specialist-extractor-volumetric-v1-")
);
if (!candidateChunk) {
  throw new Error(
    "Production build does not contain the specialist candidate chunk"
  );
}
const entrypointSha256 = sha256(
  await readFile(path.resolve("dist", "index.html"))
);
const candidateChunkSha256 = sha256(
  await readFile(path.resolve("dist", "assets", candidateChunk))
);
const { server, origin } = await startStaticBuildServer();
const browser = await chromium.launch();
const cases: Array<Record<string, unknown>> = [];
try {
  cases.push(
    await inspectCase(
      "default-entry",
      "/",
      false
    ),
    await inspectCase(
      "candidate-parameter-without-qa-gate",
      "/?specialist-art=volumetric-v1",
      false
    ),
    await inspectCase(
      "explicit-qa-candidate",
      "/?visual-qa=1&specialist-art=volumetric-v1",
      false
    ),
    await inspectCase(
      "unknown-mode-fails-closed",
      "/?visual-qa=1&specialist-art=unknown",
      false
    ),
    await inspectCase(
      "candidate-chunk-blocked",
      "/?visual-qa=1&specialist-art=volumetric-v1",
      true
    ),
    await inspectCase(
      "default-chunk-blocked",
      "/",
      true
    )
  );
} finally {
  await browser.close();
  await closeStaticBuildServer(server);
}

const byId = new Map(
  cases.map((entry) => [String(entry.id), entry])
);
assertCase(byId, "default-entry", {
  requested: "volumetric-v1",
  actual: "volumetric-v1",
  fallback: null,
  minimumCandidateRequests: 1
});
assertCase(byId, "candidate-parameter-without-qa-gate", {
  requested: "volumetric-v1",
  actual: "volumetric-v1",
  fallback: null,
  minimumCandidateRequests: 1
});
assertCase(byId, "explicit-qa-candidate", {
  requested: "volumetric-v1",
  actual: "volumetric-v1",
  fallback: null,
  minimumCandidateRequests: 1
});
assertCase(byId, "unknown-mode-fails-closed", {
  requested: "rotated-v0",
  actual: "rotated-v0",
  fallback: null,
  candidateRequests: 0
});
assertCase(byId, "candidate-chunk-blocked", {
  requested: "volumetric-v1",
  actual: "rotated-v0",
  fallback: "specialist-candidate-load-failed",
  minimumCandidateRequests: 1
});
assertCase(byId, "default-chunk-blocked", {
  requested: "volumetric-v1",
  actual: "rotated-v0",
  fallback: "specialist-candidate-load-failed",
  minimumCandidateRequests: 1
});

await mkdir(path.dirname(output), { recursive: true });
await writeFile(
  output,
  `${JSON.stringify(
    {
      schemaVersion: 1,
      gate: "specialist-extraction-f5-production-fallback",
      measuredAt: new Date().toISOString(),
      productionBuild: {
        entrypoint: "dist/index.html",
        entrypointSha256,
        candidateChunk: `dist/assets/${candidateChunk}`,
        candidateChunkSha256,
        browser: `chromium ${browser.version()}`
      },
      cases,
      passed: true
    },
    null,
    2
  )}\n`
);
console.log(
  JSON.stringify(
    {
      output,
      cases: cases.length,
      entrypointSha256,
      candidateChunkSha256,
      passed: true
    },
    null,
    2
  )
);

async function inspectCase(
  id: string,
  pathname: string,
  blockCandidate: boolean
): Promise<Record<string, unknown>> {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: "reduce"
  });
  const page = await context.newPage();
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  let candidateRequests = 0;
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });
  page.on("request", (request) => {
    if (
      request.url().includes(
        "specialist-extractor-volumetric-v1-"
      )
    ) {
      candidateRequests += 1;
    }
  });
  if (blockCandidate) {
    await page.route("**/*", async (route) => {
      if (
        route
          .request()
          .url()
          .includes("specialist-extractor-volumetric-v1-")
      ) {
        await route.abort();
        return;
      }
      await route.continue();
    });
  }
  try {
    await page.goto(`${origin}${pathname}`);
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-world-ready",
      "true"
    );
    const dataset = await readDataset(page);
    const expectedBlockedChunkErrors: string[] = blockCandidate
      ? consoleErrors.filter(
          (message) =>
            message ===
            "Failed to load resource: net::ERR_FAILED"
        )
      : [];
    const unexpectedConsoleErrors = consoleErrors.filter(
      (message) => !expectedBlockedChunkErrors.includes(message)
    );
    if (
      pageErrors.length > 0 ||
      unexpectedConsoleErrors.length > 0 ||
      (blockCandidate &&
        expectedBlockedChunkErrors.length === 0)
    ) {
      throw new Error(
        `${id} browser errors: ${[
          ...pageErrors,
          ...unexpectedConsoleErrors
        ].join(" | ")}`
      );
    }
    return {
      id,
      pathname,
      blockCandidate,
      requested: dataset.specialistArtRequested ?? null,
      actual: dataset.specialistArt ?? null,
      fallback: dataset.specialistArtFallback ?? null,
      candidateRequests,
      worldReady: true,
      pageErrors,
      consoleErrors,
      expectedTransportErrors: expectedBlockedChunkErrors
    };
  } finally {
    await context.close();
  }
}

async function readDataset(
  page: Page
): Promise<Record<string, string | undefined>> {
  return page.locator("html").evaluate((element) => ({
    ...element.dataset
  }));
}

function assertCase(
  casesById: ReadonlyMap<string, Record<string, unknown>>,
  id: string,
  expected: {
    readonly requested: string;
    readonly actual: string;
    readonly fallback: string | null;
    readonly candidateRequests?: number;
    readonly minimumCandidateRequests?: number;
  }
): void {
  const actual = casesById.get(id);
  if (!actual) throw new Error(`Missing fallback case ${id}`);
  for (const key of [
    "requested",
    "actual",
    "fallback"
  ] as const) {
    if (actual[key] !== expected[key]) {
      throw new Error(
        `${id}.${key} expected ${String(
          expected[key]
        )}, received ${String(actual[key])}`
      );
    }
  }
  const requestCount = Number(actual.candidateRequests);
  if (
    expected.candidateRequests !== undefined &&
    requestCount !== expected.candidateRequests
  ) {
    throw new Error(
      `${id}.candidateRequests expected ${expected.candidateRequests}, received ${requestCount}`
    );
  }
  if (
    expected.minimumCandidateRequests !== undefined &&
    requestCount < expected.minimumCandidateRequests
  ) {
    throw new Error(
      `${id}.candidateRequests expected at least ${expected.minimumCandidateRequests}, received ${requestCount}`
    );
  }
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}
