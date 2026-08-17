export type ProductShellLocale = "zh-CN" | "en";

/** The registered values the public shell may pass to the playable entry. */
export type SitePlayIntent =
  | "new"
  | "continue"
  | "import"
  | "export"
  | "recovery"
  | "manage";

export const SITE_PLAY_INTENTS: readonly SitePlayIntent[] = [
  "new",
  "continue",
  "import",
  "export",
  "recovery",
  "manage"
];

/** Latest public development baseline; package versions and homepage copy must agree. */
export const PRODUCT_VERSION = "v0.1.1" as const;

export type ProductShellReleaseVersion = "v0.1.1" | "v0.1.0";

export interface ProductShellAction {
  readonly kind: SitePlayIntent;
  readonly label: string;
}

export interface ProductShellReleaseFeature {
  readonly id:
    | "technology-six-branches"
    | "fireseed-five-branches"
    | "technology-migration-boundary"
    | "finite-world"
    | "automated-production"
    | "civilization-research"
    | "world-rhythm"
    | "player-tools";
  readonly title: string;
  readonly description: string;
}

export interface ProductShellReleaseEntry {
  readonly version: ProductShellReleaseVersion;
  readonly title: string;
  readonly status: string;
  readonly introduction: string;
  readonly features: readonly ProductShellReleaseFeature[];
}

export interface ProductShellInput {
  readonly locale?: ProductShellLocale;
}

export interface ProductShellModel {
  readonly locale: ProductShellLocale;
  readonly brand: {
    readonly name: "纪元工厂";
    readonly secondaryName: "EPOCH FOUNDRY";
    readonly tagline: string;
    readonly description: string;
  };
  readonly version: typeof PRODUCT_VERSION;
  readonly entry: {
    readonly play: ProductShellAction & { readonly kind: "new" };
    readonly communityLabel: string;
    readonly communityHref: "#game-community";
  };
  readonly communityChannels: readonly ["Discord", "QQ 群", "微信群"];
  readonly music: {
    readonly playLabel: string;
    readonly pauseLabel: string;
  };
  readonly release: {
    readonly heading: string;
    readonly introduction: string;
    readonly changelogHeading: string;
    readonly changelog: readonly ProductShellReleaseEntry[];
    readonly status: string;
    readonly cta: ProductShellAction & { readonly kind: "new" };
  };
}

export function createProductShellModel(
  input: ProductShellInput = {}
): ProductShellModel {
  const locale = input.locale ?? "zh-CN";
  const isChinese = locale === "zh-CN";

  return {
    locale,
    brand: {
      name: "纪元工厂",
      secondaryName: "EPOCH FOUNDRY",
      tagline: isChinese
        ? "建造工厂。推动纪元。延续文明。"
        : "Build the factory. Advance the eras. Carry civilization forward.",
      description: isChinese
        ? "从文明火种核心出发，建立一条真正运转的生产线。"
        : "Begin at the civilization-seed core and build a production line that truly runs."
    },
    version: PRODUCT_VERSION,
    entry: {
      play: {
        kind: "new",
        label: isChinese ? "试玩 Demo" : "Play Demo"
      },
      communityLabel: isChinese ? "加入游戏群" : "Join the community",
      communityHref: "#game-community"
    },
    communityChannels: ["Discord", "QQ 群", "微信群"],
    music: {
      playLabel: isChinese ? "播放 BGM" : "Play BGM",
      pauseLabel: isChinese ? "暂停 BGM" : "Pause BGM"
    },
    release: {
      heading: isChinese
        ? "从一簇火种，铺开一条文明生产线"
        : "From one spark, build a civilization-scale production line",
      introduction: isChinese
        ? "《纪元工厂》是一款以自动化生产、科技演进与文明建设为核心的俯视角工厂模拟游戏。在一座确定性的 100×100 实验世界中，你将辨识资源、布置采集器与传送带，把材料送回大本营，并通过加工、研究与建设，让一座工坊逐步成长为文明网络。"
        : "Epoch Foundry is a top-down factory simulation about automated production, technological progress, and civilization building. In a deterministic 100×100 experimental world, you identify resources, place extractors and conveyors, return materials to headquarters, and grow one workshop into a civilization network through processing, research, and construction.",
      changelogHeading: isChinese ? "版本更新日志" : "Version changelog",
      changelog: isChinese
        ? [
            {
              version: "v0.1.1",
              title: "科技树结构升级",
              status: "目标结构已冻结 · Runtime 迁移中",
              introduction:
                "v0.1.1 确立了下一版科技树的长期结构，并明确火种时代的成长重点。该结构会通过后续 Content 与存档版本迁移进入游戏。",
              features: [
                {
                  id: "technology-six-branches",
                  title: "六条成长路径",
                  description:
                    "目标科技树扩展为采集、建造、材料、物流、科研与战斗六个分支。"
                },
                {
                  id: "fireseed-five-branches",
                  title: "火种时代无战斗线",
                  description:
                    "火种时代只显示前五个分支；原有 7 个火种战斗节点退役，不保留空白战斗栏。"
                },
                {
                  id: "technology-migration-boundary",
                  title: "版本化迁移",
                  description:
                    "现有 Runtime 在迁移完成前仍使用四分支，首页不会把目标结构误写成已上线功能。"
                }
              ]
            },
            {
              version: "v0.1.0",
              title: "文明工厂基础",
              status: "已实现基线",
              introduction:
                "v0.1.0 建立了第一套可玩的文明工厂基础：资源经过真实采集、运输、加工与交付，科技与建筑解锁由模拟规则驱动。",
              features: [
                {
                  id: "finite-world",
                  title: "有限世界",
                  description: "确定性 100×100 地图、资源分布与可检查的世界资源点。"
                },
                {
                  id: "automated-production",
                  title: "自动化生产",
                  description: "采集器、连续运输、分流、加工设备，以及输入/输出与堵塞诊断。"
                },
                {
                  id: "civilization-research",
                  title: "文明研究",
                  description: "科技树、材料投入、权威解锁与按模拟 Tick 推进的研究时间。"
                },
                {
                  id: "world-rhythm",
                  title: "世界节律",
                  description: "太阳历、昼夜变化，以及火把和篝火的局部照明。"
                },
                {
                  id: "player-tools",
                  title: "玩家工具",
                  description: "建造与检查、区域图、文明物资库、本地存档和个人纪元志/成就提醒。"
                }
              ]
            }
          ]
        : [
            {
              version: "v0.1.1",
              title: "Technology-tree structure update",
              status: "Target structure frozen · Runtime migration in progress",
              introduction:
                "v0.1.1 establishes the long-term structure of the next technology tree and clarifies the Fireseed era's progression focus. It will enter the game through a later Content and save-version migration.",
              features: [
                {
                  id: "technology-six-branches",
                  title: "Six progression paths",
                  description:
                    "The target tree expands to Gathering, Construction, Materials, Logistics, Research, and Combat."
                },
                {
                  id: "fireseed-five-branches",
                  title: "No Fireseed combat branch",
                  description:
                    "The Fireseed era shows the first five branches only; its seven former combat nodes are retired instead of leaving an empty lane."
                },
                {
                  id: "technology-migration-boundary",
                  title: "Versioned migration",
                  description:
                    "The playable Runtime keeps the four-branch model until migration is complete; the homepage does not present the target structure as shipped."
                }
              ]
            },
            {
              version: "v0.1.0",
              title: "Civilization-factory foundation",
              status: "Implemented baseline",
              introduction:
                "v0.1.0 establishes the first playable civilization-factory foundation: resources move through real extraction, transport, processing, and delivery, while simulation rules drive technology and building unlocks.",
              features: [
                {
                  id: "finite-world",
                  title: "Finite world",
                  description: "A deterministic 100×100 map, resource distribution, and inspectable world resource nodes."
                },
                {
                  id: "automated-production",
                  title: "Automated production",
                  description: "Extractors, continuous transport, splitting, processors, and input, output, and blockage diagnostics."
                },
                {
                  id: "civilization-research",
                  title: "Civilization research",
                  description: "A technology tree, material funding, authoritative unlocks, and research time advanced by simulation ticks."
                },
                {
                  id: "world-rhythm",
                  title: "World rhythm",
                  description: "A solar calendar, day and night changes, and local lighting from torches and campfires."
                },
                {
                  id: "player-tools",
                  title: "Player tools",
                  description: "Building and inspection, a regional map, civilization assets, local saves, and personal chronicle achievement notices."
                }
              ]
            }
          ],
      status: isChinese
        ? "这是仍在持续开发的早期版本。v0.1.1 记录了已经冻结的科技树目标结构，但不把尚未完成的 Runtime 迁移或后续时代写成已上线能力。"
        : "This is an early version in active development. v0.1.1 records the frozen technology-tree target structure without presenting the unfinished Runtime migration or later eras as shipped features.",
      cta: {
        kind: "new",
        label: isChinese ? "开始 v0.1.1" : "Start v0.1.1"
      }
    }
  };
}

export interface PlayIntentLocation {
  readonly search?: string;
  readonly hash?: string;
}

/** Build a safe `/play` URL without carrying world or slot data in the URL. */
export function createPlayIntentHref(
  intent: SitePlayIntent,
  location: PlayIntentLocation = currentLocation()
): string {
  const params = new URLSearchParams(location.search ?? "");
  params.set("intent", intent);
  const query = params.toString();
  return `/play${query ? `?${query}` : ""}${location.hash ?? ""}`;
}

function currentLocation(): PlayIntentLocation {
  if (typeof window === "undefined") return {};
  return window.location;
}
