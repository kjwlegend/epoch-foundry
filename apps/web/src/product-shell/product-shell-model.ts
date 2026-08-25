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
export const PRODUCT_VERSION = "v0.1.2" as const;

export type ProductShellReleaseVersion = "v0.1.2" | "v0.1.1" | "v0.1.0";

export interface ProductShellAction {
  readonly kind: SitePlayIntent;
  readonly label: string;
}

export interface ProductShellReleaseFeature {
  readonly id:
    | "technology-six-branches"
    | "fireseed-five-branches"
    | "technology-migration-boundary"
    | "long-session-stability"
    | "render-lifecycle"
    | "active-era-foundation"
    | "finite-world-boundary"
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
    readonly play: ProductShellAction & { readonly kind: "continue" };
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
    readonly cta: ProductShellAction & { readonly kind: "continue" };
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
        kind: "continue",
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
        ? "从一簇火种开始，建造属于你的文明"
        : "Begin with one spark. Build a civilization of your own.",
      introduction: isChinese
        ? "《纪元工厂》是一款关于自动化、探索与文明成长的工厂游戏。你会从一片未知的荒野出发，寻找资源、铺设传送带、点亮黑夜，让最初的小工坊一步步成长为跨越时代的文明网络。"
        : "Epoch Foundry is a factory game about automation, exploration, and the growth of civilization. Begin in an unknown wilderness, discover resources, lay conveyors, light the night, and grow a humble workshop into a network that spans the eras.",
      changelogHeading: isChinese ? "版本更新日志" : "Version changelog",
      changelog: isChinese
        ? [
            {
              version: "v0.1.2",
              title: "工厂更顺滑，世界更清晰",
              status: "现已更新",
              introduction:
                "这一版让长时间经营大型工厂变得更加顺畅，也让地图的边界、迷雾与可探索区域更容易理解。现在，你可以把更多心思放在扩建产线，而不是等待画面追上操作。",
              features: [
                {
                  id: "long-session-stability",
                  title: "经营越久，依然流畅",
                  description:
                    "减少长时间游玩后出现的周期性卡顿，让持续扩建的工厂保持更稳定的节奏。"
                },
                {
                  id: "render-lifecycle",
                  title: "移动视角更加轻快",
                  description:
                    "拖动画面、查看建筑与观察物流时更加跟手，复杂场景也能更快回应。"
                },
                {
                  id: "finite-world-boundary",
                  title: "地图边界一目了然",
                  description:
                    "可建设的土地与世界之外有了明确区别，不会再把远处的背景误认为可探索区域。"
                },
                {
                  id: "active-era-foundation",
                  title: "为更大的文明做准备",
                  description:
                    "为更多建筑、资源、产线和后续时代留下足够空间，让文明可以继续成长。"
                }
              ]
            },
            {
              version: "v0.1.1",
              title: "文明成长有了新的方向",
              status: "成长路线更新",
              introduction:
                "科技不再只是一串向前延伸的节点。采集、建造、材料、物流与科研开始拥有各自的成长道路，让你能按自己的工厂风格选择下一步。",
              features: [
                {
                  id: "technology-six-branches",
                  title: "更丰富的科技方向",
                  description:
                    "文明的长期成长将围绕采集、建造、材料、物流、科研与战斗展开。"
                },
                {
                  id: "fireseed-five-branches",
                  title: "火种时代专注建设",
                  description:
                    "旅程的开端专注于生存、生产与探索，不让战斗打断第一座工厂的诞生。"
                },
                {
                  id: "technology-migration-boundary",
                  title: "为每种玩法留下空间",
                  description:
                    "资源发现、材料加工、物流升级与文明研究会逐步形成更清晰的成长选择。"
                }
              ]
            },
            {
              version: "v0.1.0",
              title: "第一簇文明之火",
              status: "最初版本",
              introduction:
                "第一座工坊在荒野中苏醒。寻找资源、建造采集器、接通传送带，并把产出的材料送回总部——文明从这一条真正运转的生产线开始。",
              features: [
                {
                  id: "finite-world",
                  title: "一片等待开拓的世界",
                  description: "在迷雾与昼夜交替的地图上寻找资源，并逐步扩大文明的视野。"
                },
                {
                  id: "automated-production",
                  title: "自动化生产",
                  description: "用采集器、传送带、分流器与加工设备，搭建第一套会持续运转的产线。"
                },
                {
                  id: "civilization-research",
                  title: "文明研究",
                  description: "投入真正生产出的材料，等待研究完成，再把新能力带回工厂。"
                },
                {
                  id: "world-rhythm",
                  title: "世界节律",
                  description: "迎接黎明与黑夜，用火把和篝火守住工坊周围的光明。"
                },
                {
                  id: "player-tools",
                  title: "玩家工具",
                  description: "检查建筑与资源、查看区域图和物资库，并在个人纪元志中留下每次突破。"
                }
              ]
            }
          ]
        : [
            {
              version: "v0.1.2",
              title: "A smoother factory and a clearer world",
              status: "Available now",
              introduction:
                "This update makes long factory sessions feel smoother and makes the edges, fog, and explorable parts of the world easier to understand. Spend more time expanding your lines and less time waiting for the view to catch up.",
              features: [
                {
                  id: "long-session-stability",
                  title: "Smoother long sessions",
                  description:
                    "Reduces periodic stutter during long sessions so a growing factory can keep a steadier rhythm."
                },
                {
                  id: "render-lifecycle",
                  title: "A more responsive world",
                  description:
                    "Panning the view, inspecting buildings, and following logistics now feel more immediate."
                },
                {
                  id: "finite-world-boundary",
                  title: "World edges you can read",
                  description:
                    "Buildable land now reads clearly against the world beyond, so distant background is not mistaken for playable ground."
                },
                {
                  id: "active-era-foundation",
                  title: "Room for a larger civilization",
                  description:
                    "Prepares the game for more buildings, resources, production lines, and future eras."
                }
              ]
            },
            {
              version: "v0.1.1",
              title: "New paths for civilization",
              status: "Progression routes updated",
              introduction:
                "Technology is becoming more than a single line of nodes. Gathering, construction, materials, logistics, and research each gain a path of their own, letting you shape the factory around the way you play.",
              features: [
                {
                  id: "technology-six-branches",
                  title: "Richer technology paths",
                  description:
                    "Civilization's long journey grows through Gathering, Construction, Materials, Logistics, Research, and Combat."
                },
                {
                  id: "fireseed-five-branches",
                  title: "Fireseed is about building",
                  description:
                    "The opening era focuses on survival, production, and exploration without combat interrupting the birth of your first factory."
                },
                {
                  id: "technology-migration-boundary",
                  title: "Space for every play style",
                  description:
                    "Resource discovery, material crafting, logistics upgrades, and research are becoming clearer choices."
                }
              ]
            },
            {
              version: "v0.1.0",
              title: "The first flame of civilization",
              status: "The first release",
              introduction:
                "The first workshop wakes in the wild. Find resources, place extractors, connect conveyors, and return useful materials to HQ—civilization begins with one production line that truly runs.",
              features: [
                {
                  id: "finite-world",
                  title: "A world waiting to be opened",
                  description: "Discover resources across a land of fog, day, and night, then widen civilization's view."
                },
                {
                  id: "automated-production",
                  title: "Automated production",
                  description: "Build a working line with extractors, conveyors, splitters, and processors."
                },
                {
                  id: "civilization-research",
                  title: "Civilization research",
                  description: "Invest materials your factory has actually produced, wait for research, and bring new abilities back to the works."
                },
                {
                  id: "world-rhythm",
                  title: "World rhythm",
                  description: "Meet dawn and night, and hold the darkness back with torches and campfires."
                },
                {
                  id: "player-tools",
                  title: "Player tools",
                  description: "Inspect buildings and resources, read the region and stockpile, and remember breakthroughs in your personal chronicle."
                }
              ]
            }
          ],
      status: isChinese
        ? "《纪元工厂》仍在成长。每一次更新，都会让这片世界更完整，也让你的文明可以走得更远。"
        : "Epoch Foundry is still growing. Every update makes the world more complete and lets your civilization travel farther.",
      cta: {
        kind: "continue",
        label: isChinese ? "开始 v0.1.2" : "Start v0.1.2"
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
