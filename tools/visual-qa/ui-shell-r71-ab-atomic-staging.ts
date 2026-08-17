import { rename, stat } from "node:fs/promises";

export async function installUiShellR71AbStaging(
  staging: string,
  output: string
): Promise<void> {
  try {
    await stat(output);
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") {
      await rename(staging, output);
      return;
    }
    throw error;
  }
  throw new Error(
    `R7.1 evidence output already exists and will not be overwritten: ${output}`
  );
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
