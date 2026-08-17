import { PALETTE } from "./style-frame-spec";

function grass(x: number, y: number, scale = 1): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})" opacity=".7">
    <path d="M0 24Q-7 8-18 0M2 24Q3 5 11-9M5 24Q15 12 28 8M-3 24Q-14 18-25 19" fill="none" stroke="#84906c" stroke-width="6" stroke-linecap="round"/>
    <ellipse cy="26" rx="25" ry="8" fill="#29362d" opacity=".35"/>
  </g>`;
}

function boulder(x: number, y: number, scale = 1): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})" filter="url(#small-shadow)">
    <path d="M-45 20L-36-25-8-48 34-36 53-5 36 35-4 46Z" fill="#4a5658" stroke="#263034" stroke-width="8"/>
    <path d="M-32-20L-7-38 24-29 7-7-27 0Z" fill="#7f8987" opacity=".65"/>
    <path d="M7-7L24-29 42-4 30 24 6 11Z" fill="#384347"/>
    <path d="M-30 28L-4 11 30 24 12 36-12 39Z" fill="#2f3a3d"/>
  </g>`;
}

function stump(x: number, y: number, scale = 1): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})" filter="url(#small-shadow)">
    <path d="M-34-13L-28 42 29 42 35-13Z" fill="#684a32" stroke="#3d3128" stroke-width="8"/>
    <ellipse cy="-13" rx="38" ry="24" fill="#a57a4d" stroke="#483426" stroke-width="8"/>
    <ellipse cy="-13" rx="22" ry="12" fill="none" stroke="#d0a66b" stroke-width="5"/>
    <path d="M-4-24Q11-12-3-2" fill="none" stroke="#704e31" stroke-width="5"/>
  </g>`;
}

function treeClump(x: number, y: number, scale = 1): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})" filter="url(#small-shadow)">
    <ellipse cx="18" cy="34" rx="74" ry="28" fill="#23332a" opacity=".46"/>
    <path d="M-12 42L-3-36H25L34 42Z" fill="#63472f" stroke="#3b3027" stroke-width="7"/>
    <circle cx="-32" cy="-31" r="48" fill="#3b5a3f" stroke="#294431" stroke-width="8"/>
    <circle cx="12" cy="-59" r="58" fill="#55714e" stroke="#2e4834" stroke-width="8"/>
    <circle cx="53" cy="-25" r="44" fill="#446544" stroke="#2e4834" stroke-width="8"/>
    <path d="M-5-82Q10-101 26-82M-48-47Q-30-66-12-48M30-37Q48-54 63-39" fill="none" stroke="#84906a" stroke-width="8" opacity=".55"/>
  </g>`;
}

function timberDeposit(): string {
  const logs = [
    [-86, -44, -9],
    [-18, -70, 8],
    [55, -51, -5],
    [-64, 14, 5],
    [13, 2, -8],
    [83, 17, 7],
    [-12, 62, 4]
  ] as const;
  return `<g data-scene-role="deposit-timber" transform="translate(585 900)" aria-label="timber deposit">
    <path d="M-166-38Q-118-142-1-137T166-35Q132 93 2 120T-166-38Z" fill="#2c4935" stroke="#55724c" stroke-width="12" opacity=".9"/>
    ${logs
      .map(
        ([x, y, rotation]) => `<g transform="translate(${x} ${y}) rotate(${rotation})" filter="url(#small-shadow)">
          <rect x="-42" y="-20" width="84" height="40" rx="18" fill="#93633c" stroke="#4e3829" stroke-width="7"/>
          <ellipse cx="-40" cy="0" rx="18" ry="20" fill="#c39155" stroke="#4e3829" stroke-width="6"/>
          <ellipse cx="-40" cy="0" rx="9" ry="11" fill="none" stroke="#735038" stroke-width="4"/>
          <path d="M-4-17L15 16M18-17L36 12" stroke="#c08755" stroke-width="4" opacity=".65"/>
        </g>`
      )
      .join("")}
  </g>`;
}

function ironDeposit(): string {
  const nodes = [
    [-108, -24, 1],
    [-49, -75, .82],
    [25, -58, 1.08],
    [96, -17, .9],
    [-63, 39, .96],
    [14, 44, .8],
    [74, 70, .7]
  ] as const;
  return `<g data-scene-role="deposit-iron" transform="translate(1050 1610)" aria-label="iron deposit">
    <path d="M-180-34Q-119-136-5-126T181-28Q148 103 10 122T-180-34Z" fill="#4b595d" stroke="#7c8888" stroke-width="12" opacity=".93"/>
    ${nodes
      .map(
        ([x, y, scale]) => `<g transform="translate(${x} ${y}) scale(${scale})" filter="url(#small-shadow)">
          <path d="M-38 18L-32-22-7-43 29-29 45-2 27 34-9 39Z" fill="url(#ore-facet)" stroke="#303a3e" stroke-width="7"/>
          <path d="M-26-18L-7-34 18-25 3-5-25 2Z" fill="#d1d4cb" opacity=".55"/>
          <path d="M3-5L18-25 35-1 25 23 3 13Z" fill="#4c585d"/>
        </g>`
      )
      .join("")}
  </g>`;
}

export function renderWorldSvg(): string {
  return `<g id="world-surface" aria-label="world surface">
    <rect data-scene-role="terrain-neutral" width="3840" height="2160" fill="url(#ground-light)"/>
    <rect width="3840" height="2160" fill="url(#loam-bed)" opacity=".72"/>
    <path d="M0 0H1120Q1315 230 1226 468T1310 893Q1192 1118 957 1206T636 1520Q333 1638 0 1503Z" fill="#233b2d" opacity=".35" filter="url(#soft-boundary)"/>
    <path data-scene-role="terrain-forest" d="M0 0H1088Q1268 230 1193 458T1262 872Q1157 1074 920 1162T598 1472Q315 1582 0 1450Z" fill="url(#forest-bed)"/>
    <path d="M3840 538Q3532 447 3346 612T3020 926Q2837 1057 2719 1303T2440 1634Q2536 1935 2761 2160H3840Z" fill="#222c2f" opacity=".35" filter="url(#soft-boundary)"/>
    <path data-scene-role="terrain-iron" d="M3840 586Q3548 493 3381 648T3061 958Q2879 1082 2761 1325T2492 1653Q2595 1932 2804 2160H3840Z" fill="url(#iron-bed)"/>
    <path data-scene-role="boundary-forest-loam" d="M1088 0Q1268 230 1193 458T1262 872Q1157 1074 920 1162T598 1472" fill="none" stroke="${PALETTE.loam}" stroke-width="86" opacity=".35"/>
    <path d="M1099 4Q1246 229 1179 451T1247 866Q1137 1053 905 1145T582 1461" fill="none" stroke="${PALETTE.forestLight}" stroke-width="22" opacity=".24" stroke-dasharray="48 35 19 62"/>
    <path data-scene-role="boundary-iron-loam" d="M3840 586Q3548 493 3381 648T3061 958Q2879 1082 2761 1325T2492 1653" fill="none" stroke="${PALETTE.loamLight}" stroke-width="94" opacity=".28"/>
    <path d="M3838 600Q3556 507 3394 660T3075 970Q2892 1094 2774 1337T2505 1666" fill="none" stroke="${PALETTE.ironLight}" stroke-width="24" opacity=".2" stroke-dasharray="31 43 76 25"/>
    <path d="M960 362H3024V1838H960Z" fill="url(#build-grid)" opacity=".32"/>
    <path d="M250 1930Q955 2022 1590 1914T2890 1948Q3383 2018 3750 1887" fill="none" stroke="#c9bea0" stroke-width="92" opacity=".055"/>
  </g>
  <g data-scene-role="environment-props" id="environment" aria-label="environment props">
    ${treeClump(232, 328, 1.18)}${treeClump(505, 245, .84)}${treeClump(236, 1330, 1.04)}
    ${stump(866, 445, .72)}${stump(380, 1160, .58)}
    ${grass(1460, 365, 1.1)}${grass(1750, 1810, .82)}${grass(2220, 370, .76)}${grass(3260, 1780, .84)}
    ${boulder(3558, 798, 1.05)}${boulder(3085, 1790, .72)}${boulder(3660, 1460, .56)}
  </g>
  <g id="deposits">${timberDeposit()}${ironDeposit()}</g>
  <rect width="3840" height="2160" fill="none" stroke="${PALETTE.shadow}" stroke-width="34" opacity=".4"/>
  <path d="M0 0H3840V2160H0Z" fill="none" stroke="#e9dcb5" stroke-width="7" opacity=".08"/>
  `;
}
