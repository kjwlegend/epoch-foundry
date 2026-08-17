import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

export class R7OutputLease {
  readonly leaseRoot: string;
  readonly token: string;
  private held = false;

  constructor(readonly candidateRoot: string, token: string = randomUUID()) {
    this.leaseRoot = `${candidateRoot}.install-lock`;
    this.token = token;
  }

  async acquire(): Promise<void> {
    await mkdir(path.dirname(this.candidateRoot), { recursive: true });
    try {
      await mkdir(this.leaseRoot);
    } catch (error) {
      if (!isNodeError(error) || error.code !== "EEXIST") throw error;
      const owner = await readLeaseOwner(this.leaseRoot);
      throw new Error(
        `R7 output lease is already held for ${this.candidateRoot}${owner ? ` by ${owner}` : ""}: ${String(error)}`
      );
    }
    this.held = true;
    try {
      await writeFile(
        path.join(this.leaseRoot, "owner.json"),
        `${JSON.stringify({ token: this.token, pid: process.pid, acquiredAt: new Date().toISOString() }, null, 2)}\n`,
        { flag: "wx" }
      );
    } catch (error) {
      await rm(this.leaseRoot, { recursive: true, force: true });
      this.held = false;
      throw error;
    }
  }

  async release(): Promise<void> {
    if (!this.held) return;
    const ownerBytes = await readFile(path.join(this.leaseRoot, "owner.json"), "utf8");
    const owner = JSON.parse(ownerBytes) as { readonly token?: unknown };
    if (owner.token !== this.token) {
      throw new Error(`R7 output lease ownership changed for ${this.candidateRoot}`);
    }
    await rm(this.leaseRoot, { recursive: true, force: true });
    this.held = false;
  }
}

export async function assertR7OutputLeaseFree(candidateRoot: string): Promise<void> {
  const leaseRoot = `${candidateRoot}.install-lock`;
  if (await exists(leaseRoot)) {
    const owner = await readLeaseOwner(leaseRoot);
    throw new Error(
      `R7 output is being installed for ${candidateRoot}${owner ? ` by ${owner}` : ""}`
    );
  }
}

async function exists(candidate: string): Promise<boolean> {
  try {
    await stat(candidate);
    return true;
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") return false;
    throw error;
  }
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}

async function readLeaseOwner(leaseRoot: string): Promise<string | null> {
  try {
    const value = JSON.parse(
      await readFile(path.join(leaseRoot, "owner.json"), "utf8")
    ) as { readonly pid?: unknown; readonly acquiredAt?: unknown };
    return `pid ${String(value.pid ?? "unknown")} since ${String(value.acquiredAt ?? "unknown")}`;
  } catch {
    return null;
  }
}
