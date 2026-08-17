import {
  CONTACT_SHEET_HEIGHT,
  CONTACT_SHEET_WIDTH,
  PALETTE,
  STYLE_FRAME_HEIGHT,
  STYLE_FRAME_WIDTH
} from "./style-frame-spec";
import { renderStyleFrameSvg } from "./render-style-frame";

type Crop = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly viewBox: string;
  readonly title: string;
  readonly note: string;
};

function cropCard(crop: Crop): string {
  const imageY = crop.y + 68;
  const imageHeight = crop.height - 116;
  return `<g aria-label="${crop.title}">
    <rect x="${crop.x}" y="${crop.y}" width="${crop.width}" height="${crop.height}" rx="22" fill="#f2ead5" stroke="#7a705e" stroke-width="5"/>
    <text x="${crop.x + 24}" y="${crop.y + 41}" font-family="Arial, 'Noto Sans SC', sans-serif" font-size="29" font-weight="700" fill="#28302d">${crop.title}</text>
    <svg x="${crop.x + 14}" y="${imageY}" width="${crop.width - 28}" height="${imageHeight}" viewBox="${crop.viewBox}" preserveAspectRatio="xMidYMid slice">
      <use href="#frame-source"/>
    </svg>
    <rect x="${crop.x + 14}" y="${imageY}" width="${crop.width - 28}" height="${imageHeight}" fill="none" stroke="#5d594e" stroke-width="4"/>
    <text x="${crop.x + 24}" y="${crop.y + crop.height - 21}" font-family="Arial, 'Noto Sans SC', sans-serif" font-size="20" fill="#5a594f">${crop.note}</text>
  </g>`;
}

function paletteStrip(): string {
  const entries = [
    ["地表", PALETTE.loam],
    ["森林", PALETTE.forest],
    ["页岩", PALETTE.iron],
    ["机身", PALETTE.machineBody],
    ["铜件", PALETTE.copper],
    ["物流", PALETTE.flow],
    ["行动", PALETTE.action],
    ["故障", PALETTE.danger]
  ] as const;
  return entries
    .map(
      ([label, color], index) => `<g transform="translate(${1680 + index * 278} 37)">
        <rect width="46" height="46" rx="12" fill="${color}" stroke="#4f4d43" stroke-width="4"/>
        <text x="59" y="33" font-family="Arial, 'Noto Sans SC', sans-serif" font-size="22" font-weight="700" fill="#3b403b">${label}</text>
      </g>`
    )
    .join("");
}

export function renderStyleFrameContactSheetSvg(): string {
  const encoded = Buffer.from(renderStyleFrameSvg()).toString("base64");
  const crops: readonly Crop[] = [
    {
      x: 2990,
      y: 126,
      width: 1042,
      height: 506,
      viewBox: "0 310 1470 850",
      title: "01 地形融合与木料矿床",
      note: "224px 可重复材质 + 有机混合边 + 跨界环境物件"
    },
    {
      x: 2990,
      y: 658,
      width: 1042,
      height: 506,
      viewBox: "920 1020 1280 760",
      title: "02 转角物流与两类物料",
      note: "同一路径节拍；木料圆柱与铁料多面体不靠颜色区分"
    },
    {
      x: 2990,
      y: 1190,
      width: 1042,
      height: 556,
      viewBox: "1700 780 1500 900",
      title: "03 加工、交付与堵塞",
      note: "加工动作是焦点；故障在输出端局部解释并提供恢复方向"
    },
    {
      x: 64,
      y: 1810,
      width: 1280,
      height: 1198,
      viewBox: "350 610 1300 1150",
      title: "04 开采与生产链入口",
      note: "环境—矿床—机器—端口共享正交斜俯视与左上主光"
    },
    {
      x: 1408,
      y: 1810,
      width: 1280,
      height: 1198,
      viewBox: "1600 700 1600 1200",
      title: "05 选中、活动与阻塞状态",
      note: "状态由轮廓、位置、形状、文字共同表达，不依赖小状态灯"
    },
    {
      x: 2752,
      y: 1810,
      width: 1280,
      height: 1198,
      viewBox: "1400 100 2440 2060",
      title: "06 放置与最小动词工具架",
      note: "世界内原因和恢复动作优先；HUD 不展示常驻五资源账本"
    }
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${CONTACT_SHEET_WIDTH}" height="${CONTACT_SHEET_HEIGHT}" viewBox="0 0 ${CONTACT_SHEET_WIDTH} ${CONTACT_SHEET_HEIGHT}" role="img" aria-labelledby="contact-title contact-desc">
  <title id="contact-title">Fluxloom living material workshop style-frame contact sheet</title>
  <desc id="contact-desc">Candidate-only evidence board showing the complete frame and six functional crops.</desc>
  <defs>
    <image id="frame-source" href="data:image/svg+xml;base64,${encoded}" width="${STYLE_FRAME_WIDTH}" height="${STYLE_FRAME_HEIGHT}"/>
  </defs>
  <rect width="${CONTACT_SHEET_WIDTH}" height="${CONTACT_SHEET_HEIGHT}" fill="#d8d0bc"/>
  <path d="M0 104H4096" stroke="#756d5d" stroke-width="5"/>
  <text x="64" y="55" font-family="Arial, 'Noto Sans SC', sans-serif" font-size="38" font-weight="800" fill="#28302d">FLUXLOOM · 活体材料工坊 · 样式帧 R1</text>
  <text x="64" y="88" font-family="Arial, 'Noto Sans SC', sans-serif" font-size="21" fill="#5c5d53">候选证据 · deterministic SVG/PNG · runtimeApproved=false · motionProven=false</text>
  ${paletteStrip()}
  <g aria-label="complete 3840 by 2160 style frame">
    <rect x="64" y="126" width="2880" height="1620" rx="22" fill="#b7ad98" stroke="#6f6758" stroke-width="7"/>
    <image href="data:image/svg+xml;base64,${encoded}" x="78" y="140" width="2852" height="1604"/>
    <path d="M90 1732H624" stroke="${PALETTE.action}" stroke-width="9"/>
    <text x="100" y="1711" font-family="Arial, 'Noto Sans SC', sans-serif" font-size="24" font-weight="700" fill="#f6edcf">完整世界主帧 · 3840 × 2160</text>
  </g>
  ${crops.map(cropCard).join("")}
</svg>`;
}
