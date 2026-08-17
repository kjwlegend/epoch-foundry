import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  isV2Probe,
  type MvpSaveBoundaryCandidate,
  type MvpV8ProtectionProbe
} from "./mvp-v8-protection-cases";

export const MVP_SAVE_BOUNDARY_ADAPTER_ENV =
  "FLUXLOOM_MVP_SAVE_BOUNDARY_ADAPTER" as const;

/**
 * Loads only the reviewed v2 save boundary. Older or malformed adapters are
 * treated as absent so the runner can return insufficient evidence.
 */
export async function loadMvpSaveBoundaryProbe(
  requestedPath?: string
): Promise<MvpV8ProtectionProbe | undefined> {
  const modulePath = requestedPath ?? process.env[MVP_SAVE_BOUNDARY_ADAPTER_ENV];
  if (!modulePath) return undefined;
  try {
    const loaded = (await import(
      pathToFileURL(resolve(modulePath)).href
    )) as Partial<MvpSaveBoundaryCandidate>;
    if (loaded.evidenceVersion !== 2) return undefined;
    if (typeof loaded.createMvpSaveBoundaryProbe !== "function") return undefined;
    const probe = await loaded.createMvpSaveBoundaryProbe();
    return isV2Probe(probe) ? probe : undefined;
  } catch {
    return undefined;
  }
}
