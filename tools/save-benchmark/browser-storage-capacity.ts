import { createServer, type Server } from "node:http";
import { chromium, type Page } from "@playwright/test";

export interface BrowserStorageMeasurement {
  readonly localStorage: {
    readonly firstWrite: WriteAttempt;
    readonly secondWrite: WriteAttempt;
    readonly canonicalPreservedAfterFailure: boolean;
  };
  readonly indexedDb: {
    readonly firstWrite: WriteAttempt;
    readonly secondWrite: WriteAttempt;
    readonly canonicalMatches: boolean;
    readonly backupMatches: boolean;
  };
}

interface WriteAttempt {
  readonly ok: boolean;
  readonly durationMs: number;
  readonly errorName: string | null;
}

export async function measureBrowserStorage(
  serialized: string
): Promise<BrowserStorageMeasurement> {
  const server = await startServer();
  const browser = await chromium.launch();
  try {
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Benchmark server has no TCP address");
    }
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${address.port}`);
    return {
      localStorage: await measureLocalStorage(page, serialized),
      indexedDb: await measureIndexedDb(page, serialized)
    };
  } finally {
    await browser.close();
    await closeServer(server);
  }
}

function measureLocalStorage(
  page: Page,
  serialized: string
): Promise<BrowserStorageMeasurement["localStorage"]> {
  return page.evaluate((value) => {
    localStorage.clear();
    const attempts: WriteAttempt[] = [];
    let canonicalBeforeSecond: string | null = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (attempt === 1) {
        canonicalBeforeSecond =
          localStorage.getItem("fluxloom.save");
      }
      const startedAt = performance.now();
      try {
        localStorage.setItem("fluxloom.save.pending", value);
        if (
          localStorage.getItem("fluxloom.save.pending") !== value
        ) {
          throw new Error("pending-readback");
        }
        const current = localStorage.getItem("fluxloom.save");
        if (current) {
          localStorage.setItem("fluxloom.save.backup", current);
        }
        localStorage.setItem("fluxloom.save", value);
        if (localStorage.getItem("fluxloom.save") !== value) {
          throw new Error("canonical-readback");
        }
        localStorage.removeItem("fluxloom.save.pending");
        attempts.push({
          ok: true,
          durationMs: performance.now() - startedAt,
          errorName: null
        });
      } catch (error) {
        attempts.push({
          ok: false,
          durationMs: performance.now() - startedAt,
          errorName:
            error instanceof DOMException
              ? error.name
              : error instanceof Error
                ? error.message
                : "unknown"
        });
      }
    }
    const firstWrite = attempts[0] as WriteAttempt;
    const secondWrite = attempts[1] as WriteAttempt;
    const canonicalAfterSecond =
      localStorage.getItem("fluxloom.save");
    return {
      firstWrite,
      secondWrite,
      canonicalPreservedAfterFailure:
        secondWrite.ok ||
        canonicalAfterSecond === canonicalBeforeSecond
    };
  }, serialized);
}

function measureIndexedDb(
  page: Page,
  serialized: string
): Promise<BrowserStorageMeasurement["indexedDb"]> {
  return page.evaluate(async (value) => {
    const open = indexedDB.open("fluxloom-save-benchmark", 1);
    open.onupgradeneeded = () => {
      open.result.createObjectStore("save-slots", {
        keyPath: "id"
      });
    };
    const database = await new Promise<IDBDatabase>(
      (resolve, reject) => {
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      }
    );
    const attempts: WriteAttempt[] = [];
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const startedAt = performance.now();
      try {
        const transaction = database.transaction(
          "save-slots",
          "readwrite"
        );
        const store = transaction.objectStore("save-slots");
        const request = store.get("slot.default");
        const current = await new Promise<
          | {
              readonly canonical: string | null;
              readonly backup: string | null;
            }
          | undefined
        >((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        store.put({
          id: "slot.default",
          canonical: value,
          backup: current?.canonical ?? null
        });
        await new Promise<void>((resolve, reject) => {
          transaction.oncomplete = () => resolve();
          transaction.onerror = () => reject(transaction.error);
          transaction.onabort = () => reject(transaction.error);
        });
        attempts.push({
          ok: true,
          durationMs: performance.now() - startedAt,
          errorName: null
        });
      } catch (error) {
        attempts.push({
          ok: false,
          durationMs: performance.now() - startedAt,
          errorName:
            error instanceof DOMException
              ? error.name
              : error instanceof Error
                ? error.message
                : "unknown"
        });
      }
    }
    const readTransaction = database.transaction(
      "save-slots",
      "readonly"
    );
    const readRequest = readTransaction
      .objectStore("save-slots")
      .get("slot.default");
    const record = await new Promise<
      | {
          readonly canonical: string | null;
          readonly backup: string | null;
        }
      | undefined
    >((resolve, reject) => {
      readRequest.onsuccess = () => resolve(readRequest.result);
      readRequest.onerror = () => reject(readRequest.error);
    });
    database.close();
    const deletion = indexedDB.deleteDatabase(
      "fluxloom-save-benchmark"
    );
    await new Promise<void>((resolve, reject) => {
      deletion.onsuccess = () => resolve();
      deletion.onerror = () => reject(deletion.error);
    });
    return {
      firstWrite: attempts[0] as WriteAttempt,
      secondWrite: attempts[1] as WriteAttempt,
      canonicalMatches: record?.canonical === value,
      backupMatches: record?.backup === value
    };
  }, serialized);
}

function startServer(): Promise<Server> {
  const server = createServer((_request, response) => {
    response.writeHead(200, {
      "content-type": "text/html; charset=utf-8"
    });
    response.end("<!doctype html><title>Fluxloom save benchmark</title>");
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

function closeServer(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}
