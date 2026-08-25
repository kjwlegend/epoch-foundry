import type { ProductShellLocale } from "./product-shell-model";
import type { HomepageSiteAssetSlot } from "./homepage-longform-assets";

export interface HomepageEraCard {
  readonly id: string;
  readonly number: string;
  readonly name: string;
  readonly status: string;
  readonly summary: string;
  readonly focus: string;
  readonly assetSlot: HomepageSiteAssetSlot;
  readonly alt: string;
}

export interface HomepageResourceCard {
  readonly era: string;
  readonly resource: string;
  readonly material: string;
  readonly resourceSlot: HomepageSiteAssetSlot;
  readonly materialSlot?: HomepageSiteAssetSlot;
  readonly resourceAlt: string;
  readonly materialAlt?: string;
}

export interface HomepageLongformModel {
  readonly navigation: readonly { readonly id: string; readonly label: string }[];
  readonly core: {
    readonly eyebrow: string;
    readonly heading: string;
    readonly lede: string;
    readonly stages: readonly { readonly index: string; readonly title: string; readonly copy: string }[];
    readonly verbs: readonly { readonly index: string; readonly title: string; readonly copy: string }[];
  };
  readonly eras: {
    readonly eyebrow: string;
    readonly heading: string;
    readonly lede: string;
    readonly currentLabel: string;
    readonly targetLabel: string;
    readonly previousLabel: string;
    readonly nextLabel: string;
    readonly listLabel: string;
    readonly cards: readonly HomepageEraCard[];
  };
  readonly resources: {
    readonly eyebrow: string;
    readonly heading: string;
    readonly lede: string;
    readonly rules: readonly { readonly title: string; readonly copy: string }[];
    readonly diagramAria: string;
    readonly diagram: {
      readonly source: string;
      readonly extract: string;
      readonly process: string;
      readonly deliver: string;
      readonly alert: string;
    };
    readonly rulesEyebrow: string;
    readonly rulesHeading: string;
    readonly atlasEyebrow: string;
    readonly atlasHeading: string;
    readonly atlasNote: string;
    readonly unavailableLabel: string;
    readonly cards: readonly HomepageResourceCard[];
  };
  readonly rhythm: {
    readonly eyebrow: string;
    readonly heading: string;
    readonly lede: string;
    readonly dayTitle: string;
    readonly dayCopy: string;
    readonly nightTitle: string;
    readonly nightCopy: string;
    readonly fogStatus: string;
    readonly fogCopy: string;
    readonly rules: readonly { readonly index: string; readonly title: string; readonly copy: string }[];
  };
  readonly progression: {
    readonly eyebrow: string;
    readonly heading: string;
    readonly lede: string;
    readonly techHeading: string;
    readonly techStatus: string;
    readonly techBranches: readonly { readonly title: string; readonly copy: string; readonly state: "active" | "target" | "hold" }[];
    readonly achievementHeading: string;
    readonly achievementEyebrow: string;
    readonly achievementStatus: string;
    readonly achievementToast: string;
    readonly achievementCopy: string;
  };
  readonly final: {
    readonly eyebrow: string;
    readonly heading: string;
    readonly copy: string;
    readonly playLabel: string;
    readonly changelogLabel: string;
    readonly note: string;
  };
}

export function createHomepageLongformModel(locale: ProductShellLocale): HomepageLongformModel {
  return locale === "en" ? englishModel : chineseModel;
}

const chineseModel: HomepageLongformModel = {
  navigation: [
    { id: "core-loop", label: "核心玩法" },
    { id: "eras", label: "文明时代" },
    { id: "resources", label: "资源与物流" },
    { id: "world-rhythm", label: "昼夜探索" },
    { id: "progression", label: "科技与纪事" },
    { id: "changelog", label: "版本更新" }
  ],
  core: {
    eyebrow: "02 / FROM A SPARK TO A CIVILIZATION",
    heading: "从一片森林开始，亲手点亮一座文明",
    lede: "寻找资源，铺下传送带，把木材、矿石与火种送往需要它们的地方。每一座工坊、每一条路线，都会让沉睡的文明重新运转。",
    stages: [
      { index: "01 / 探索", title: "发现世界的馈赠", copy: "森林、黏土与矿藏，等待第一台采集器。" },
      { index: "02 / 生产", title: "让材料流动起来", copy: "加工原料，连接机器，扩建你的工厂。" },
      { index: "03 / 文明", title: "唤醒文明的火种", copy: "把成果送回总部，研究科技并迈向新时代。" }
    ],
    verbs: [
      { index: "01", title: "探索", copy: "揭开迷雾，寻找资源" },
      { index: "02", title: "规划", copy: "为每条产线留下空间" },
      { index: "03", title: "建造", copy: "让机器与道路彼此连接" },
      { index: "04", title: "排障", copy: "找到堵塞与缺料的源头" },
      { index: "05", title: "扩张", copy: "把一条产线变成工业网络" },
      { index: "06", title: "进化", copy: "研究科技，跨越文明时代" }
    ]
  },
  eras: {
    eyebrow: "03 / SEVEN ERAS · ONE LIVING FACTORY",
    heading: "跨越七个时代，让工厂不断进化",
    lede: "旅程从火种时代启程：先学会生存与运输，再驾驭蒸汽、电力与自动化，最终把文明的种子送向群星。后续时代将随开发逐步开放。",
    currentLabel: "现在启程",
    targetLabel: "未来征途",
    previousLabel: "上一个时代",
    nextLabel: "下一个时代",
    listLabel: "七时代文字列表",
    cards: [
      { id: "fireseed", number: "ERA 01", name: "火种时代", status: "current", summary: "从第一堆篝火、第一台采集器与第一条传送带开始。", focus: "点燃火种 / 唤醒总部", assetSlot: "era.01-fireseed", alt: "火种时代研究核心" },
      { id: "frontier", number: "ERA 02", name: "拓荒时代", status: "target", summary: "建立前哨，开辟道路，把荒野变成新的生产腹地。", focus: "探索远方 / 建立前哨", assetSlot: "era.02-frontier", alt: "拓荒时代议事厅" },
      { id: "steam", number: "ERA 03", name: "蒸汽时代", status: "target", summary: "让锅炉轰鸣，以重型机器驱动更庞大的工厂。", focus: "蒸汽动力 / 重型工业", assetSlot: "era.03-steam", alt: "蒸汽时代动力厅" },
      { id: "electric", number: "ERA 04", name: "电气时代", status: "target", summary: "点亮电网，让复杂产线在夜色中持续奔流。", focus: "城市电网 / 精密制造", assetSlot: "era.04-electric", alt: "电气时代电气化大厅" },
      { id: "automation", number: "ERA 05", name: "自动化时代", status: "target", summary: "让工厂学会分拣、调度与自我维持。", focus: "无人生产 / 智能物流", assetSlot: "era.05-automation", alt: "自动化时代自治指挥站" },
      { id: "planetary", number: "ERA 06", name: "行星时代", status: "target", summary: "连接遥远区域，把一座座城市织成行星工业网。", focus: "跨区运输 / 轨道工程", assetSlot: "era.06-planetary", alt: "行星时代轨道工场" },
      { id: "starseed", number: "ERA 07", name: "星种时代", status: "target", summary: "汇聚整个文明的力量，建造驶向星海的方舟。", focus: "文明延续 / 奔赴群星", assetSlot: "era.07-starseed", alt: "星种时代方舟模块坞" }
    ]
  },
  resources: {
    eyebrow: "04 / FOLLOW THE FLOW",
    heading: "让每一件物资，都找到它该去的地方",
    lede: "从资源点到加工厂，再从仓库送往文明总部。你可以顺着传送带看见物资的旅程，也能一眼找到让整条产线停下来的那一环。",
    rules: [
      { title: "路线一眼看懂", copy: "转弯、分流与汇入，都沿着清晰的方向前进。" },
      { title: "停工一定有原因", copy: "缺料、堵塞或断线，工厂会告诉你哪里出了问题。" },
      { title: "从问题开始改造", copy: "找到最早失灵的一环，再让整条产线重新流动。" }
    ],
    diagramAria: "资源从采集、加工到文明交付的物流示意图",
    diagram: { source: "资源地", extract: "采集", process: "加工", deliver: "送往文明", alert: "这里堵住了\n检查下游出口" },
    rulesEyebrow: "看得见，才能造得更好",
    rulesHeading: "先读懂世界，再动手改造",
    atlasEyebrow: "七时代资源图鉴",
    atlasHeading: "从荒野馈赠，到文明奇迹",
    atlasNote: "不同的时代会带来新的矿藏、材料与生产目标。这里展示的是旅途中将会遇见的代表资源。",
    unavailableLabel: "代表材料仍在探索中",
    cards: [
      { era: "火种", resource: "河床黏土", material: "第一座工坊从这里诞生", resourceSlot: "resource.fireseed", resourceAlt: "火种时代河床黏土资源" },
      { era: "拓荒", resource: "石英砂", material: "结构框架", resourceSlot: "resource.frontier", materialSlot: "material.frontier", resourceAlt: "拓荒时代石英砂资源", materialAlt: "拓荒时代结构框架" },
      { era: "蒸汽", resource: "石墨", material: "蒸汽机芯", resourceSlot: "resource.steam", materialSlot: "material.steam", resourceAlt: "蒸汽时代石墨资源", materialAlt: "蒸汽时代蒸汽机芯" },
      { era: "电气", resource: "石英晶体", material: "动力单元", resourceSlot: "resource.electric", materialSlot: "material.electric", resourceAlt: "电气时代石英晶体资源", materialAlt: "电气时代动力单元" },
      { era: "自动化", resource: "光学晶体", material: "机器视觉核心", resourceSlot: "resource.automation", materialSlot: "material.automation", resourceAlt: "自动化时代光学晶体资源", materialAlt: "自动化时代机器视觉核心" },
      { era: "行星", resource: "藻类生物质", material: "生命维持介质", resourceSlot: "resource.planetary", materialSlot: "material.planetary", resourceAlt: "行星时代藻类生物质资源", materialAlt: "行星时代生命维持介质" },
      { era: "星种", resource: "恒星冰", material: "方舟船体段", resourceSlot: "resource.starseed", materialSlot: "material.starseed", resourceAlt: "星种时代恒星冰资源", materialAlt: "星种时代方舟船体段" }
    ]
  },
  rhythm: {
    eyebrow: "05 / DAY, NIGHT, AND THE UNKNOWN",
    heading: "太阳会落下，未知的世界仍在前方",
    lede: "白昼适合扩建，夜晚需要火光。点起火把与篝火，守住工坊的光明；建立前哨，逐步揭开地图上仍被迷雾笼罩的土地。",
    dayTitle: "白昼 / 放眼远方",
    dayCopy: "观察资源与地形，为下一段道路和产线寻找位置。",
    nightTitle: "黑夜 / 守住火光",
    nightCopy: "用温暖的光照亮工坊，让夜色中的生产依然清晰。",
    fogStatus: "迷雾之外，还有新的世界",
    fogCopy: "地图不会一次展露全部秘密。建筑能照亮身边的土地，而前哨会带你走得更远。",
    rules: [
      { index: "01", title: "跟随太阳", copy: "从黎明到深夜，工厂拥有自己的生活节奏。" },
      { index: "02", title: "点亮道路", copy: "火把和篝火把温暖带到需要工作的地方。" },
      { index: "03", title: "建立前哨", copy: "在荒野中留下据点，扩大文明看见的世界。" },
      { index: "04", title: "探索未知", copy: "迷雾之后，也许藏着下一条伟大产线的起点。" }
    ]
  },
  progression: {
    eyebrow: "06 / DISCOVER, BUILD, REMEMBER",
    heading: "研究新的可能，也记住走过的每一步",
    lede: "科技树会把一次次小发现变成真正的文明能力：采得更快、运得更远、制造更复杂的材料。你的重要突破，也会被写进个人纪元志。",
    techHeading: "六条文明成长之路",
    techStatus: "从火种时代起步",
    techBranches: [
      { title: "采集", copy: "发现资源，提升采集效率", state: "active" },
      { title: "建造", copy: "扩张工坊，建设文明设施", state: "active" },
      { title: "材料", copy: "把原料变成全新的可能", state: "active" },
      { title: "物流", copy: "让更多物资更快抵达", state: "active" },
      { title: "科研", copy: "解开时代与世界的秘密", state: "active" },
      { title: "战斗", copy: "在更遥远的时代等待你", state: "target" }
    ],
    achievementHeading: "个人纪元志",
    achievementEyebrow: "你的文明故事",
    achievementStatus: "新的纪事",
    achievementToast: "第一次点燃文明之火",
    achievementCopy: "第一件抵达总部的物资、第一次修复堵塞、第一项完成的科技——这些只属于你的时刻，都会留在纪元志里。"
  },
  final: {
    eyebrow: "08 / YOUR FIRST LINE AWAITS",
    heading: "铺下第一条传送带，让文明再次运转。",
    copy: "从火种时代开始探索、采集、建造与研究。你的工厂会怎样生长，由你亲手决定。",
    playLabel: "开始 v0.1.2",
    changelogLabel: "查看更新日志",
    note: "浏览器本地存档 · 支持导入导出 · 更多文明时代持续更新"
  }
};

const englishModel: HomepageLongformModel = {
  ...chineseModel,
  navigation: [
    { id: "core-loop", label: "How it plays" },
    { id: "eras", label: "Civilization eras" },
    { id: "resources", label: "Resources & logistics" },
    { id: "world-rhythm", label: "Day, night & exploration" },
    { id: "progression", label: "Research & chronicle" },
    { id: "changelog", label: "Updates" }
  ],
  core: {
    ...chineseModel.core,
    heading: "Begin with one forest. Rekindle an entire civilization.",
    lede: "Find resources, lay conveyors, and send timber, ore, and fireseed where they matter. Every workshop and every route helps a sleeping civilization move again.",
    stages: [
      { index: "01 / EXPLORE", title: "Discover the world's gifts", copy: "Forests, clay, and deposits await your first extractor." },
      { index: "02 / PRODUCE", title: "Set materials in motion", copy: "Process resources, connect machines, and expand your works." },
      { index: "03 / CIVILIZE", title: "Rekindle civilization", copy: "Deliver to HQ, research new knowledge, and enter a new era." }
    ],
    verbs: [
      { index: "01", title: "Explore", copy: "Lift the fog and find resources" },
      { index: "02", title: "Plan", copy: "Leave room for every production line" },
      { index: "03", title: "Build", copy: "Connect machines and roads" },
      { index: "04", title: "Diagnose", copy: "Find shortages and bottlenecks" },
      { index: "05", title: "Expand", copy: "Grow one line into an industrial network" },
      { index: "06", title: "Advance", copy: "Research technology and cross eras" }
    ]
  },
  eras: {
    ...chineseModel.eras,
    heading: "Cross seven eras. Keep reinventing the factory.",
    lede: "Your journey begins in the Fireseed Era. Master survival and transport, then harness steam, electricity, and automation before carrying civilization to the stars. Future eras will open as development continues.",
    currentLabel: "Begin here",
    targetLabel: "Future journey",
    previousLabel: "Previous era",
    nextLabel: "Next era",
    listLabel: "Seven-era story list",
    cards: [
      { id: "fireseed", number: "ERA 01", name: "Fireseed Era", status: "current", summary: "Begin with a campfire, an extractor, and your first conveyor.", focus: "Kindle the spark / Awaken HQ", assetSlot: "era.01-fireseed", alt: "Fireseed Era research core" },
      { id: "frontier", number: "ERA 02", name: "Frontier Era", status: "target", summary: "Raise outposts, build roads, and turn the wilds into new production ground.", focus: "Explore farther / Establish outposts", assetSlot: "era.02-frontier", alt: "Frontier Era civic hall" },
      { id: "steam", number: "ERA 03", name: "Steam Era", status: "target", summary: "Fire the boilers and drive a far heavier factory.", focus: "Steam power / Heavy industry", assetSlot: "era.03-steam", alt: "Steam Era power hall" },
      { id: "electric", number: "ERA 04", name: "Electric Era", status: "target", summary: "Light the grid and keep complex lines flowing through the night.", focus: "City power / Precision works", assetSlot: "era.04-electric", alt: "Electric Era electrification hall" },
      { id: "automation", number: "ERA 05", name: "Automation Era", status: "target", summary: "Teach the factory to sort, route, and sustain itself.", focus: "Unmanned production / Smart logistics", assetSlot: "era.05-automation", alt: "Automation Era command station" },
      { id: "planetary", number: "ERA 06", name: "Planetary Era", status: "target", summary: "Link distant regions into a planet-spanning industrial web.", focus: "Regional transport / Orbital works", assetSlot: "era.06-planetary", alt: "Planetary Era orbital works" },
      { id: "starseed", number: "ERA 07", name: "Starseed Era", status: "target", summary: "Gather the strength of a civilization and build an ark for the stars.", focus: "Civilization's future / Reach the stars", assetSlot: "era.07-starseed", alt: "Starseed Era ark module yard" }
    ]
  },
  resources: {
    ...chineseModel.resources,
    heading: "Give every material somewhere meaningful to go",
    lede: "From resource nodes to workshops, from storage to headquarters. Follow each item along the belt, and spot the single link that has brought the whole line to a halt.",
    rules: [
      { title: "Routes read at a glance", copy: "Turns, splits, and merges always point the way forward." },
      { title: "Every stoppage has a cause", copy: "Shortage, blockage, or broken links—the factory tells you what went wrong." },
      { title: "Rebuild from the problem", copy: "Find the first failed link and make the whole line flow again." }
    ],
    diagramAria: "Material flow from resource extraction through processing to civilization delivery",
    diagram: { source: "Resource field", extract: "Extract", process: "Process", deliver: "Deliver to civilization", alert: "Blocked here\nInspect the downstream route" },
    rulesEyebrow: "If you can read it, you can improve it",
    rulesHeading: "Understand the world, then reshape it",
    atlasEyebrow: "Seven-era resource atlas",
    atlasHeading: "From wild gifts to civilization wonders",
    atlasNote: "Every era brings new deposits, materials, and ambitions. These are a few of the resources waiting along the journey.",
    unavailableLabel: "Representative material still being discovered",
    cards: [
      { era: "Fireseed", resource: "River clay", material: "Where the first workshop begins", resourceSlot: "resource.fireseed", resourceAlt: "Fireseed Era river clay" },
      { era: "Frontier", resource: "Quartz sand", material: "Structural frame", resourceSlot: "resource.frontier", materialSlot: "material.frontier", resourceAlt: "Frontier Era quartz sand", materialAlt: "Frontier Era structural frame" },
      { era: "Steam", resource: "Graphite", material: "Steam engine core", resourceSlot: "resource.steam", materialSlot: "material.steam", resourceAlt: "Steam Era graphite", materialAlt: "Steam Era engine core" },
      { era: "Electric", resource: "Quartz crystal", material: "Power unit", resourceSlot: "resource.electric", materialSlot: "material.electric", resourceAlt: "Electric Era quartz crystal", materialAlt: "Electric Era power unit" },
      { era: "Automation", resource: "Optical crystal", material: "Machine-vision core", resourceSlot: "resource.automation", materialSlot: "material.automation", resourceAlt: "Automation Era optical crystal", materialAlt: "Automation Era machine-vision core" },
      { era: "Planetary", resource: "Algal biomass", material: "Life-support medium", resourceSlot: "resource.planetary", materialSlot: "material.planetary", resourceAlt: "Planetary Era algal biomass", materialAlt: "Planetary Era life-support medium" },
      { era: "Starseed", resource: "Stellar ice", material: "Ark hull segment", resourceSlot: "resource.starseed", materialSlot: "material.starseed", resourceAlt: "Starseed Era stellar ice", materialAlt: "Starseed Era ark hull segment" }
    ]
  },
  rhythm: {
    ...chineseModel.rhythm,
    heading: "The sun will set. The unknown still waits ahead.",
    lede: "Daylight is made for expansion; night calls for fire. Light torches and campfires to hold back the dark, then establish outposts to reveal the lands still hidden in fog.",
    dayTitle: "Day / look to the horizon",
    dayCopy: "Study resources and terrain, then choose where the next road and production line will grow.",
    nightTitle: "Night / keep the fires lit",
    nightCopy: "Warm light keeps your workshops clear and alive beneath the night.",
    fogStatus: "A larger world waits beyond the fog",
    fogCopy: "The map will not surrender every secret at once. Buildings reveal nearby ground; outposts carry your sight much farther.",
    rules: [
      { index: "01", title: "Follow the sun", copy: "From dawn to deep night, the factory has a rhythm of its own." },
      { index: "02", title: "Light the road", copy: "Torches and campfires bring warmth where work must continue." },
      { index: "03", title: "Raise an outpost", copy: "Leave a foothold in the wild and widen civilization's known world." },
      { index: "04", title: "Explore the unknown", copy: "Beyond the fog may lie the beginning of your greatest production line." }
    ]
  },
  progression: {
    ...chineseModel.progression,
    heading: "Discover new possibilities. Remember every step.",
    lede: "The technology tree turns small discoveries into real civilization abilities: gather faster, carry farther, and shape more advanced materials. Your defining breakthroughs enter a chronicle of your own.",
    techHeading: "Six paths of civilization",
    techStatus: "Beginning in the Fireseed Era",
    techBranches: [
      { title: "Gathering", copy: "Find resources and gather faster", state: "active" },
      { title: "Construction", copy: "Expand workshops and civic works", state: "active" },
      { title: "Materials", copy: "Turn raw matter into new possibilities", state: "active" },
      { title: "Logistics", copy: "Move more materials, more quickly", state: "active" },
      { title: "Research", copy: "Uncover the secrets of each era", state: "active" },
      { title: "Combat", copy: "Waiting in a more distant era", state: "target" }
    ],
    achievementHeading: "Personal chronicle",
    achievementEyebrow: "Your civilization story",
    achievementStatus: "New chronicle entry",
    achievementToast: "The first flame of civilization",
    achievementCopy: "The first item delivered to HQ, the first blockage repaired, the first technology completed—moments that belong to your journey are remembered here."
  },
  final: {
    ...chineseModel.final,
    heading: "Lay the first conveyor. Set civilization in motion.",
    copy: "Begin in the Fireseed Era and explore, gather, build, and research. How your factory grows is entirely in your hands.",
    playLabel: "Start v0.1.2",
    changelogLabel: "Read the changelog",
    note: "Browser-local saves · Import and export · More civilization eras are on the way"
  }
};
