import { pathToFileURL } from "node:url";
import {
  DEFAULT_UI_SHELL_ATLAS_ROOT,
  DEFAULT_UI_SHELL_MANIFEST_PATH
} from "./build-ui-shell-atlas";
import { validateUiShellGeneratedSet } from "./ui-shell-atlas-validation";

export async function validateDefaultUiShellAtlas(): Promise<void> {
  const result = await validateUiShellGeneratedSet({
    outputRoot: DEFAULT_UI_SHELL_ATLAS_ROOT,
    manifestPath: DEFAULT_UI_SHELL_MANIFEST_PATH
  });
  console.log(JSON.stringify(result, null, 2));
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  await validateDefaultUiShellAtlas();
}
