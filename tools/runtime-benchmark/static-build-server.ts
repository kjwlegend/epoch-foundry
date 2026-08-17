import {
  createServer,
  type Server
} from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".woff2": "font/woff2"
};

export async function startStaticBuildServer(): Promise<{
  readonly server: Server;
  readonly origin: string;
}> {
  const buildRoot = path.resolve("dist");
  const indexPath = path.join(buildRoot, "index.html");
  await stat(indexPath);

  const server = createServer(async (request, response) => {
    try {
      const pathname = new URL(
        request.url ?? "/",
        "http://127.0.0.1"
      ).pathname;
      if (pathname === "/fixture") {
        response.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store"
        });
        response.end("<!doctype html><title>Fixture setup</title>");
        return;
      }
      if (pathname === "/favicon.ico") {
        response.writeHead(204, { "cache-control": "no-store" });
        response.end();
        return;
      }
      const requested =
        pathname === "/"
          ? indexPath
          : path.resolve(buildRoot, `.${pathname}`);
      const filePath = requested.startsWith(buildRoot)
        ? requested
        : indexPath;
      const body = await readFile(filePath);
      response.writeHead(200, {
        "content-type":
          CONTENT_TYPES[path.extname(filePath)] ??
          "application/octet-stream",
        "cache-control": "no-store"
      });
      response.end(body);
    } catch {
      response.writeHead(404);
      response.end("Not found");
    }
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  if (!address || typeof address === "string") {
    server.close();
    throw new Error("Runtime benchmark server has no TCP address");
  }
  return {
    server,
    origin: `http://127.0.0.1:${address.port}`
  };
}

export function closeStaticBuildServer(
  server: Server
): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}
