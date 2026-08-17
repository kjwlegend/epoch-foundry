import type { VisualSceneId } from "./visual-scenarios";

export const R10_CAPTURE_VIEWPORT = {
  width: 1_440,
  height: 900
} as const;

export const R10_PRIMARY_SEED = 0x56_51_41;
export const R10_ADDITIONAL_SEEDS = [37, 1] as const;
export const R10_CAPTURE_COUNT = 22;
export const R10_BLIND_PAIR_COUNT = 12;

export type R10VisionProfile = "color" | "achromatopsia";
export type R10BlindTrack =
  | "canonical"
  | "play-zoom-050-color"
  | "play-zoom-050-grayscale";

export interface R10CapturePlan {
  readonly id: string;
  readonly pairKey: string | null;
  readonly playerTask: string | null;
  readonly sceneId: Extract<
    VisualSceneId,
    | "extraction"
    | "processing"
    | "junction"
    | "research"
    | "fault"
    | "factory"
  >;
  readonly seed: number;
  readonly zoom: 0.5 | 1 | 1.8;
  readonly deviceScaleFactor: 1 | 2;
  readonly visionProfile: R10VisionProfile;
  readonly blindTrack: R10BlindTrack | null;
  readonly filename: string;
}

const CORE_SCENES = [
  "extraction",
  "processing",
  "junction",
  "research",
  "fault",
  "factory"
] as const satisfies readonly R10CapturePlan["sceneId"][];

const TARGET_SCENES = [
  "extraction",
  "junction",
  "factory"
] as const satisfies readonly R10CapturePlan["sceneId"][];

const SEED_SCENES = [
  "extraction",
  "factory"
] as const satisfies readonly R10CapturePlan["sceneId"][];

const PLAYER_TASKS: Readonly<
  Record<R10CapturePlan["sceneId"], string>
> = {
  extraction: "找出五种资源进入生产系统的位置，并追踪它们到中央交付设备。",
  processing: "判断原料从哪里进入加工设备、在哪里发生变化、产物从哪里离开。",
  junction: "在密集线路中找出主要汇入设备，并判断各端口和物流方向。",
  research: "判断中央装置承担什么生产角色，并追踪周围线路与它的关系。",
  fault: "找出当前生产链的故障位置、原因线索和可能的恢复方向。",
  factory: "判断完整工坊的近中远层次、主要物流路线和中央设备角色。"
};

export function createR10CapturePlans(): readonly R10CapturePlan[] {
  const plans: R10CapturePlan[] = [];

  for (const sceneId of CORE_SCENES) {
    plans.push(
      plan({
        sceneId,
        seed: R10_PRIMARY_SEED,
        zoom: 1,
        deviceScaleFactor: 1,
        visionProfile: "color",
        blindTrack: "canonical"
      })
    );
  }
  for (const sceneId of TARGET_SCENES) {
    plans.push(
      plan({
        sceneId,
        seed: R10_PRIMARY_SEED,
        zoom: 0.5,
        deviceScaleFactor: 1,
        visionProfile: "color",
        blindTrack: "play-zoom-050-color"
      }),
      plan({
        sceneId,
        seed: R10_PRIMARY_SEED,
        zoom: 1.8,
        deviceScaleFactor: 1,
        visionProfile: "color",
        blindTrack: null
      }),
      plan({
        sceneId,
        seed: R10_PRIMARY_SEED,
        zoom: 0.5,
        deviceScaleFactor: 1,
        visionProfile: "achromatopsia",
        blindTrack: "play-zoom-050-grayscale"
      })
    );
  }
  for (const seed of R10_ADDITIONAL_SEEDS) {
    for (const sceneId of SEED_SCENES) {
      plans.push(
        plan({
          sceneId,
          seed,
          zoom: 0.5,
          deviceScaleFactor: 1,
          visionProfile: "color",
          blindTrack: null
        })
      );
    }
  }
  for (const sceneId of TARGET_SCENES) {
    plans.push(
      plan({
        sceneId,
        seed: R10_PRIMARY_SEED,
        zoom: 1,
        deviceScaleFactor: 2,
        visionProfile: "color",
        blindTrack: null
      })
    );
  }

  assertR10CapturePlans(plans);
  return plans;
}

export function assertR10CapturePlans(
  plans: readonly R10CapturePlan[]
): void {
  invariant(
    plans.length === R10_CAPTURE_COUNT,
    `R10 capture matrix must contain ${R10_CAPTURE_COUNT} plans`
  );
  invariant(
    new Set(plans.map(({ id }) => id)).size === plans.length,
    "R10 capture plan IDs must be unique"
  );
  invariant(
    new Set(plans.map(({ filename }) => filename)).size === plans.length,
    "R10 capture filenames must be unique"
  );
  const blind = plans.filter(({ pairKey }) => pairKey !== null);
  invariant(
    blind.length === R10_BLIND_PAIR_COUNT,
    `R10 blind track must contain ${R10_BLIND_PAIR_COUNT} pairs`
  );
  invariant(
    new Set(blind.map(({ pairKey }) => pairKey)).size === blind.length,
    "R10 blind pair keys must be unique"
  );
}

function plan(
  input: Omit<
    R10CapturePlan,
    "id" | "pairKey" | "playerTask" | "filename"
  >
): R10CapturePlan {
  const seedId = input.seed.toString(16).padStart(8, "0");
  const zoomId = `z${String(Math.round(input.zoom * 100)).padStart(3, "0")}`;
  const dprId = `dpr${input.deviceScaleFactor}`;
  const visionId =
    input.visionProfile === "color" ? "color" : "gray";
  const id = [
    input.sceneId,
    seedId,
    zoomId,
    dprId,
    visionId
  ].join("--");
  return {
    ...input,
    id,
    pairKey: input.blindTrack
      ? `${input.blindTrack}:${input.sceneId}`
      : null,
    playerTask: input.blindTrack ? PLAYER_TASKS[input.sceneId] : null,
    filename: `${id}.png`
  };
}

function invariant(
  condition: unknown,
  message: string
): asserts condition {
  if (!condition) throw new Error(message);
}
