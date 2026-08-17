import type { Browser } from "@playwright/test";
import type {
  RuntimeBenchmarkProfile,
  RuntimeGraphicsEnvironment
} from "./runtime-profile";
import { runtimeProfileHeadless } from "./runtime-profile";

interface GpuInfo {
  readonly devices?: ReadonlyArray<{
    readonly deviceString?: string;
    readonly vendorString?: string;
    readonly driverVersion?: string;
  }>;
  readonly auxAttributes?: {
    readonly displayType?: string;
    readonly glRenderer?: string;
  };
  readonly featureStatus?: {
    readonly gpu_compositing?: string;
    readonly webgl?: string;
  };
}

export async function readBrowserGraphicsEnvironment(
  browser: Browser,
  profile: RuntimeBenchmarkProfile
): Promise<RuntimeGraphicsEnvironment> {
  const session = await browser.newBrowserCDPSession();
  try {
    const system = await session.send("SystemInfo.getInfo");
    const gpu = system.gpu as GpuInfo;
    const device = gpu.devices?.[0];
    const displayType = gpu.auxAttributes?.displayType ?? null;
    const glRenderer = gpu.auxAttributes?.glRenderer ?? null;
    const gpuCompositing =
      gpu.featureStatus?.gpu_compositing ?? null;
    const webgl = gpu.featureStatus?.webgl ?? null;
    const identity = [
      device?.deviceString,
      device?.vendorString,
      displayType,
      glRenderer,
      gpuCompositing,
      webgl
    ]
      .filter((value): value is string => Boolean(value))
      .join(" ")
      .toLowerCase();
    const softwareRendering =
      /swiftshader|swangle|software/.test(identity);
    const hardwareAccelerated =
      !softwareRendering &&
      enabled(webgl) &&
      enabled(gpuCompositing);
    return {
      browserVersion: browser.version(),
      headless: runtimeProfileHeadless(profile),
      device: device?.deviceString ?? null,
      vendor: device?.vendorString ?? null,
      driverVersion: device?.driverVersion ?? null,
      displayType,
      glRenderer,
      gpuCompositing,
      webgl,
      hardwareAccelerated,
      softwareRendering
    };
  } finally {
    await session.detach();
  }
}

function enabled(status: string | null): boolean {
  return status?.startsWith("enabled") ?? false;
}
