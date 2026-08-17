import { PALETTE } from "./style-frame-spec";

function objectiveTag(): string {
  return `<g transform="translate(72 64)" filter="url(#small-shadow)" aria-label="current objective">
    <path d="M20 0H478L514 33V118L483 150H22L0 125V25Z" fill="${PALETTE.paper}" stroke="#554632" stroke-width="9"/>
    <path d="M21 14H468L493 38V51H21Z" fill="#b39255" opacity=".4"/>
    <path d="M0 25L22 0H92L70 150H22L0 125Z" fill="url(#copper-edge)" stroke="#4b321f" stroke-width="7"/>
    <circle cx="47" cy="75" r="31" fill="#1b292b" stroke="${PALETTE.brassLight}" stroke-width="8"/>
    <path d="M31 84L45 98 69 55" fill="none" stroke="${PALETTE.success}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="112" y="51" font-family="Arial, 'Noto Sans SC', sans-serif" font-size="27" font-weight="700" letter-spacing="3" fill="#745326">当前工序</text>
    <text x="112" y="94" font-family="Arial, 'Noto Sans SC', sans-serif" font-size="35" font-weight="700" fill="${PALETTE.ink}">让材料流入交付核心</text>
    <path d="M114 120H422" stroke="#77694e" stroke-width="6" opacity=".35"/>
    <circle cx="443" cy="120" r="8" fill="${PALETTE.success}"/><circle cx="469" cy="120" r="8" fill="${PALETTE.action}"/><circle cx="495" cy="120" r="8" fill="#786e59"/>
  </g>`;
}

function processorPlaque(): string {
  return `<g transform="translate(2500 702)" filter="url(#small-shadow)" aria-label="contextual processor status">
    <path d="M0 23L29 0H357L394 33V132L363 163H29L0 136Z" fill="${PALETTE.paper}" stroke="#574832" stroke-width="8"/>
    <path d="M18 34H375" stroke="#aa8750" stroke-width="7" opacity=".42"/>
    <circle cx="58" cy="80" r="31" fill="${PALETTE.machineBody}" stroke="${PALETTE.copper}" stroke-width="7"/>
    <path d="M38 80H78M58 60V100" stroke="${PALETTE.flowLight}" stroke-width="8"/>
    <text x="107" y="65" font-family="Arial, 'Noto Sans SC', sans-serif" font-size="29" font-weight="700" fill="${PALETTE.ink}">加工机 · 运转中</text>
    <text x="107" y="106" font-family="Arial, 'Noto Sans SC', sans-serif" font-size="24" fill="#4f594f">木料 + 铁料 → 结构件</text>
    <path d="M108 126H339" stroke="${PALETTE.flowDark}" stroke-width="7" stroke-dasharray="18 12"/>
    <path d="M330 114L353 126 330 138" fill="none" stroke="${PALETTE.flowDark}" stroke-width="7"/>
  </g>`;
}

function toolToken(
  x: number,
  label: string,
  hotkey: string,
  icon: string,
  active = false
): string {
  const ring = active ? PALETTE.action : PALETTE.machineEdge;
  const fill = active ? "#4d442b" : PALETTE.machineBody;
  return `<g transform="translate(${x} 0)" aria-label="${label}">
    <path d="M-62-48L-42-68H42L62-48V42L43 61H-43L-62 42Z" fill="${fill}" stroke="${ring}" stroke-width="8"/>
    <circle cy="-10" r="30" fill="#162225" stroke="${ring}" stroke-width="6"/>
    ${icon}
    <text x="0" y="43" text-anchor="middle" font-family="Arial, 'Noto Sans SC', sans-serif" font-size="22" font-weight="700" fill="#eee2bd">${label}</text>
    <circle cx="48" cy="-50" r="18" fill="${PALETTE.paper}" stroke="#514531" stroke-width="5"/>
    <text x="48" y="-43" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="700" fill="${PALETTE.ink}">${hotkey}</text>
  </g>`;
}

function toolRack(): string {
  const buildIcon = `<path d="M-19-23V18H22M-19 0H10M3-22L24 0 3 22" fill="none" stroke="${PALETTE.action}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
  const rotateIcon = `<path d="M-18 13A24 24 0 1 1 18 13" fill="none" stroke="${PALETTE.flowLight}" stroke-width="8" stroke-linecap="round"/><path d="M17 0L22 19 4 15" fill="none" stroke="${PALETTE.flowLight}" stroke-width="7"/>`;
  const linkIcon = `<path d="M-23 0H23M-23 0L-8-15M-23 0L-8 15M23 0L8-15M23 0L8 15" fill="none" stroke="${PALETTE.flow}" stroke-width="7" stroke-linecap="round"/>`;
  const inspectIcon = `<circle r="20" fill="none" stroke="#e7ddbd" stroke-width="8"/><path d="M15 15L30 30" stroke="#e7ddbd" stroke-width="9" stroke-linecap="round"/>`;
  return `<g transform="translate(1920 2025)" filter="url(#contact-shadow)" aria-label="compact build tool rack">
    <path d="M-430-82L-390-118H390L430-82V70L398 101H-398L-430 70Z" fill="#1a2729" stroke="#0d1719" stroke-width="12"/>
    <path d="M-407-68L-376-96H376L407-68V55L381 78H-381L-407 55Z" fill="${PALETTE.machineBody}" stroke="${PALETTE.machineEdge}" stroke-width="7"/>
    <path d="M-358-88H358" stroke="${PALETTE.copperLight}" stroke-width="6" opacity=".45"/>
    ${toolToken(-288, "建造", "B", buildIcon, true)}
    ${toolToken(-96, "旋转", "R", rotateIcon)}
    ${toolToken(96, "连接", "C", linkIcon)}
    ${toolToken(288, "检查", "Q", inspectIcon)}
  </g>`;
}

function pauseDial(): string {
  return `<g transform="translate(3718 95)" filter="url(#small-shadow)" aria-label="pause and speed dial">
    <circle r="58" fill="${PALETTE.machineBody}" stroke="${PALETTE.machineEdge}" stroke-width="9"/>
    <circle r="42" fill="#172326" stroke="${PALETTE.brass}" stroke-width="6"/>
    <path d="M-12-18V18M12-18V18" stroke="${PALETTE.paper}" stroke-width="10" stroke-linecap="round"/>
    <circle cx="43" cy="35" r="19" fill="${PALETTE.action}" stroke="#574327" stroke-width="5"/>
    <text x="43" y="42" text-anchor="middle" font-family="Arial, sans-serif" font-size="17" font-weight="700" fill="${PALETTE.ink}">1×</text>
  </g>`;
}

export function renderInterfaceSvg(): string {
  return `<g data-scene-role="hud-minimal" id="minimal-interface" aria-label="minimal game interface">
    ${objectiveTag()}${processorPlaque()}${toolRack()}${pauseDial()}
  </g>`;
}
