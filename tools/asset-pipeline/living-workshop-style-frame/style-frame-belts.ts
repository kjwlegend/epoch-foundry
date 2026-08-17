import { PALETTE } from "./style-frame-spec";

const timberRoute =
  "M780 900H1345Q1435 900 1435 990V1070Q1435 1160 1525 1160H1838";
const ironRoute =
  "M1215 1580H1640Q1730 1580 1730 1490V1338Q1730 1250 1818 1250H1944";
const deliveryRoute =
  "M2180 1040H2695Q2785 1040 2785 950V900Q2785 820 2865 820H3085";
const blockedRoute =
  "M2080 1240V1425Q2080 1515 2170 1515H2780";

function beltBody(path: string, id: string, active = true): string {
  const rhythmColor = active ? PALETTE.flow : "#9c8f72";
  return `<g id="${id}" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="${path}" stroke="${PALETTE.shadow}" stroke-width="106" opacity=".46" transform="translate(13 17)"/>
    <path d="${path}" stroke="${PALETTE.machineVoid}" stroke-width="92"/>
    <path d="${path}" stroke="${PALETTE.machineEdge}" stroke-width="78"/>
    <path d="${path}" stroke="${PALETTE.machineBody}" stroke-width="66"/>
    <path d="${path}" stroke="#101d20" stroke-width="48"/>
    <path d="${path}" stroke="${rhythmColor}" stroke-width="31" stroke-dasharray="20 30" opacity="${active ? ".62" : ".3"}"/>
    <path d="${path}" stroke="${PALETTE.flowLight}" stroke-width="7" stroke-dasharray="4 46" opacity="${active ? ".76" : ".18"}"/>
    <path d="${path}" stroke="#dce5d7" stroke-width="3" opacity=".19"/>
  </g>`;
}

function timberItem(x: number, y: number, rotation: number): string {
  return `<g data-scene-role="resource-timber" transform="translate(${x} ${y}) rotate(${rotation})" filter="url(#small-shadow)">
    <path d="M-55 0H-82" stroke="${PALETTE.flow}" stroke-width="9" stroke-linecap="round" opacity=".28"/>
    <rect x="-40" y="-22" width="80" height="44" rx="18" fill="#9a663d" stroke="#4b3527" stroke-width="7"/>
    <ellipse cx="-37" cy="0" rx="19" ry="22" fill="#c79557" stroke="#4b3527" stroke-width="6"/>
    <ellipse cx="-37" cy="0" rx="9" ry="11" fill="none" stroke="#735039" stroke-width="4"/>
    <path d="M-2-18L16 17M19-18L36 10" stroke="#d4a068" stroke-width="4" opacity=".58"/>
  </g>`;
}

function ironItem(x: number, y: number, rotation: number): string {
  return `<g data-scene-role="resource-iron" transform="translate(${x} ${y}) rotate(${rotation})" filter="url(#small-shadow)">
    <path d="M-48 0H-78" stroke="${PALETTE.flow}" stroke-width="9" stroke-linecap="round" opacity=".28"/>
    <path d="M-39 12L-34-22-8-39 28-28 41-2 25 32-10 38Z" fill="url(#ore-facet)" stroke="#2e383b" stroke-width="7"/>
    <path d="M-27-18L-7-31 18-23 3-4-26 3Z" fill="#d4d8d1" opacity=".56"/>
    <path d="M3-4L18-23 33-1 24 23 4 13Z" fill="#465358"/>
  </g>`;
}

function flowChevron(x: number, y: number, rotation: number): string {
  return `<g transform="translate(${x} ${y}) rotate(${rotation})" opacity=".9" filter="url(#flow-glow)">
    <path d="M-16-17L5 0-16 17" fill="none" stroke="${PALETTE.flowLight}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M4-17L25 0 4 17" fill="none" stroke="${PALETTE.flow}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

function blockedQueue(): string {
  return `<g data-scene-role="state-blocked" aria-label="blocked output with visible recovery direction">
    ${ironItem(2500, 1515, 0)}${ironItem(2600, 1515, 0)}${ironItem(2698, 1515, 0)}
    <g transform="translate(2780 1515)" filter="url(#danger-glow)">
      <path d="M-16-58H20V58H-16Z" fill="${PALETTE.danger}" stroke="#642f2b" stroke-width="9"/>
      <path d="M-47-33L48 33M-47 33L48-33" stroke="#ffccb1" stroke-width="12" stroke-linecap="round"/>
      <circle cy="-82" r="18" fill="${PALETTE.danger}" stroke="#5e302b" stroke-width="7"/>
    </g>
    <g transform="translate(2585 1610)" filter="url(#small-shadow)">
      <path d="M-133-35H93L133 0 93 35H-133L-157 11V-11Z" fill="#ead6aa" stroke="#5b4934" stroke-width="7"/>
      <path d="M-116 0H74" stroke="${PALETTE.danger}" stroke-width="9" stroke-dasharray="17 12"/>
      <path d="M73-15L102 0 73 15" fill="none" stroke="${PALETTE.danger}" stroke-width="8"/>
      <text x="-105" y="-10" font-family="Arial, 'Noto Sans SC', sans-serif" font-size="25" font-weight="700" fill="${PALETTE.ink}">输出堵塞</text>
      <text x="-105" y="21" font-family="Arial, 'Noto Sans SC', sans-serif" font-size="22" fill="${PALETTE.ink}">连接空闲仓位</text>
    </g>
  </g>`;
}

export function renderBeltsSvg(): string {
  return `<g id="transport" aria-label="continuous transport network">
    <g data-scene-role="belt-straight">${beltBody(timberRoute, "timber-route")}</g>
    <g data-scene-role="belt-turn">${beltBody(ironRoute, "iron-route")}${beltBody(deliveryRoute, "delivery-route")}</g>
    ${beltBody(blockedRoute, "blocked-route", false)}
    <g data-scene-role="state-active" aria-label="active shared belt rhythm">
      ${flowChevron(1110, 900, 0)}${flowChevron(1435, 1024, 90)}${flowChevron(1652, 1160, 0)}
      ${flowChevron(1480, 1580, 0)}${flowChevron(1730, 1407, -90)}${flowChevron(1870, 1250, 0)}
      ${flowChevron(2490, 1040, 0)}${flowChevron(2785, 928, -90)}${flowChevron(2975, 820, 0)}
    </g>
    ${timberItem(1010, 900, 0)}${timberItem(1260, 900, 0)}${timberItem(1435, 1030, 90)}${timberItem(1660, 1160, 0)}
    ${ironItem(1390, 1580, 0)}${ironItem(1688, 1545, -42)}${ironItem(1730, 1355, -90)}${ironItem(1875, 1250, 0)}
    ${timberItem(2400, 1040, 0)}${ironItem(2630, 1040, 0)}${timberItem(2785, 902, -90)}${ironItem(2940, 820, 0)}
    ${blockedQueue()}
  </g>`;
}
