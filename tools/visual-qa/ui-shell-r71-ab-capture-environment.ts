import type { Page } from "@playwright/test";
import { createHash } from "node:crypto";

export const UI_SHELL_R71_AB_CAPTURE_STYLESHEET = `
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
    caret-color: transparent !important;
  }
`;
export const UI_SHELL_R71_AB_CAPTURE_STYLE_ATTRIBUTE =
  "data-ui-shell-r71-ab-capture-stability";

const CAPTURE_POLICY = {
  policyId: "ui-shell-r71-ab-capture-stability-v2",
  neutralPointer: {
    x: 0,
    y: 0,
    policy: "move-without-blurring-real-focus"
  },
  stylesheet: {
    allowedProperties: [
      "animation",
      "transition",
      "caret-color"
    ],
    installTiming: "after-actions-and-neutral-pointer",
    sha256: sha256(Buffer.from(UI_SHELL_R71_AB_CAPTURE_STYLESHEET))
  },
  barriers: [
    {
      id: "beforeWarm",
      documentFontsReady: true,
      animationFrames: 2
    },
    {
      id: "betweenWarmFinal",
      documentFontsReady: true,
      animationFrames: 2
    }
  ],
  screenshot: {
    animations: "disabled",
    caret: "hide",
    scale: "device",
    postProcessing: "forbidden"
  }
} as const;

export const UI_SHELL_R71_AB_CAPTURE_STABILITY = {
  ...CAPTURE_POLICY,
  canonicalPolicySha256: sha256(
    Buffer.from(JSON.stringify(CAPTURE_POLICY))
  )
} as const;

export type UiShellR71AbCaptureStabilityPolicy =
  typeof UI_SHELL_R71_AB_CAPTURE_STABILITY;
export type UiShellR71AbBarrierId =
  (typeof CAPTURE_POLICY.barriers)[number]["id"];

const BROWSER_LAUNCH_POLICY = {
  policyId: "ui-shell-r71-ab-chromium-launch-v1",
  engine: "chromium",
  launchArgs: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
    "--disable-font-subpixel-positioning",
    "--disable-gpu-compositing",
    "--disable-skia-runtime-opts",
    "--force-color-profile=srgb",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader"
  ]
} as const;

export const UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY = {
  ...BROWSER_LAUNCH_POLICY,
  canonicalPolicySha256: sha256(
    Buffer.from(JSON.stringify(BROWSER_LAUNCH_POLICY))
  )
} as const;

export type UiShellR71AbBrowserLaunchPolicy =
  typeof UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY;

export interface UiShellR71AbRealizedBrowserLaunchPolicy extends
  UiShellR71AbBrowserLaunchPolicy {
  readonly browserVersion: string;
  readonly realizedPolicyPayloadSchema:
    "policy-id-engine-browser-version-ordered-launch-args-v1";
  readonly realizedPolicySha256: string;
}

export function realizeUiShellR71AbBrowserLaunchPolicy(
  browserVersion: string
): UiShellR71AbRealizedBrowserLaunchPolicy {
  const realizedPayload = {
    policyId: UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY.policyId,
    engine: UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY.engine,
    browserVersion,
    launchArgs: UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY.launchArgs
  };
  return {
    ...UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY,
    browserVersion,
    realizedPolicyPayloadSchema:
      "policy-id-engine-browser-version-ordered-launch-args-v1",
    realizedPolicySha256: sha256(
      Buffer.from(JSON.stringify(realizedPayload))
    )
  };
}

export async function installUiShellR71AbCaptureEnvironment(
  page: Page
): Promise<void> {
  const style = await page.addStyleTag({
    content: UI_SHELL_R71_AB_CAPTURE_STYLESHEET
  });
  await style.evaluate((element, attribute) => {
    if (!(element instanceof Element)) {
      throw new Error("capture stability style is not an Element");
    }
    element.setAttribute(attribute, "true");
  }, UI_SHELL_R71_AB_CAPTURE_STYLE_ATTRIBUTE);
}

export async function settleUiShellR71AbPresentation(
  page: Page,
  barrierId: UiShellR71AbBarrierId
): Promise<{
  readonly barrierId: UiShellR71AbBarrierId;
  readonly animationFrames: 2;
  readonly fontsStatusBefore: FontFaceSetLoadStatus;
  readonly fontsStatusAfter: "loaded";
}> {
  const barrier = CAPTURE_POLICY.barriers.find(
    ({ id }) => id === barrierId
  );
  if (!barrier) throw new Error(`Unknown R7.1 barrier ${barrierId}`);
  const observed = await page.evaluate(async (animationFrames) => {
    const fontsStatusBefore = document.fonts.status;
    await document.fonts.ready;
    for (let frame = 0; frame < animationFrames; frame += 1) {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve())
      );
    }
    return {
      fontsStatusBefore,
      fontsStatusAfter: document.fonts.status
    };
  }, barrier.animationFrames);
  if (observed.fontsStatusAfter !== "loaded") {
    throw new Error(`${barrierId}: document fonts are not loaded`);
  }
  return {
    barrierId,
    animationFrames: barrier.animationFrames,
    fontsStatusBefore: observed.fontsStatusBefore,
    fontsStatusAfter: "loaded"
  };
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}
