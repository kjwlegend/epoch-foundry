import { PALETTE } from "./style-frame-spec";

function boltRing(cx: number, cy: number, radius: number, count: number): string {
  return Array.from({ length: count }, (_, index) => {
    const angle = (Math.PI * 2 * index) / count;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="7" fill="${PALETTE.brass}" stroke="#49371d" stroke-width="4"/>`;
  }).join("");
}

function timberExtractor(): string {
  return `<g data-scene-role="machine-extractor" transform="translate(786 900)" filter="url(#contact-shadow)" aria-label="active timber extractor">
    <ellipse cx="14" cy="66" rx="142" ry="57" fill="${PALETTE.shadow}" opacity=".42"/>
    <path d="M-128-58L-91-96H76L125-54V60L88 94H-92L-128 59Z" fill="${PALETTE.machineVoid}" stroke="#10191b" stroke-width="12"/>
    <path d="M-111-49L-79-79H66L105-45V45L76 72H-77L-111 45Z" fill="url(#machine-top)" stroke="${PALETTE.machineEdge}" stroke-width="8"/>
    <path d="M-91-47L-54-64H53L83-42V-13H-91Z" fill="${PALETTE.copperDark}"/>
    <path d="M-84-43H74" stroke="${PALETTE.copperLight}" stroke-width="7" opacity=".82"/>
    <circle cx="-30" cy="5" r="49" fill="#1a2729" stroke="url(#copper-edge)" stroke-width="13"/>
    <circle cx="-30" cy="5" r="25" fill="${PALETTE.brassDark}" stroke="${PALETTE.brassLight}" stroke-width="8"/>
    <path d="M-30-44V54M-79 5H19M-65-30L5 40M-65 40L5-30" stroke="${PALETTE.copper}" stroke-width="8" opacity=".8"/>
    <path d="M30-10H97V46H30Z" fill="#142124" stroke="${PALETTE.machineEdge}" stroke-width="7"/>
    <path d="M47 1H86V32H47Z" fill="${PALETTE.flow}" opacity=".8"/>
    <path d="M116-22H151V22H116" fill="${PALETTE.machineBody}" stroke="${PALETTE.machineEdge}" stroke-width="8"/>
    ${boltRing(0, 0, 78, 6)}
    <path d="M-98 82H95" stroke="#d3c598" stroke-width="6" opacity=".24"/>
  </g>`;
}

function ironExtractor(): string {
  return `<g transform="translate(1218 1580)" filter="url(#contact-shadow)" aria-label="active iron extractor">
    <ellipse cx="12" cy="65" rx="126" ry="51" fill="${PALETTE.shadow}" opacity=".4"/>
    <path d="M-112-62L-73-92H63L108-52V59L69 91H-75L-112 55Z" fill="${PALETTE.machineVoid}" stroke="#10191b" stroke-width="11"/>
    <path d="M-94-48L-62-73H54L90-42V45L59 70H-61L-94 43Z" fill="url(#machine-top)" stroke="${PALETTE.machineEdge}" stroke-width="8"/>
    <path d="M-66-45L-9-66 47-43 29 44-31 52Z" fill="#1b292c" stroke="${PALETTE.copper}" stroke-width="9"/>
    <path d="M-35-45L34 30M-48-14L20 58M-8-59L51 3" stroke="${PALETTE.ironLight}" stroke-width="13" stroke-linecap="round"/>
    <path d="M-42-37L25 36M-50-6L13 61M0-53L55 8" stroke="#354247" stroke-width="6" stroke-linecap="round"/>
    <path d="M87-22H143V22H87" fill="${PALETTE.machineBody}" stroke="${PALETTE.machineEdge}" stroke-width="8"/>
    <circle cx="61" cy="-42" r="15" fill="${PALETTE.flow}" stroke="#174f52" stroke-width="6" filter="url(#flow-glow)"/>
    ${boltRing(0, 0, 76, 6)}
  </g>`;
}

function processor(): string {
  return `<g data-scene-role="machine-processor" transform="translate(2020 1115)" filter="url(#contact-shadow)" aria-label="selected active material processor">
    <ellipse cx="15" cy="94" rx="205" ry="72" fill="${PALETTE.shadow}" opacity=".48"/>
    <path d="M-190-105L-142-151H126L187-98V103L139 145H-138L-190 101Z" fill="${PALETTE.machineVoid}" stroke="#10191b" stroke-width="14"/>
    <path d="M-168-91L-126-129H112L164-84V86L125 123H-124L-168 85Z" fill="url(#machine-top)" stroke="${PALETTE.machineEdge}" stroke-width="10"/>
    <path d="M-134-100H128L148-75H-151Z" fill="url(#copper-edge)"/>
    <path d="M-126-94H120" stroke="${PALETTE.copperLight}" stroke-width="7" opacity=".8"/>
    <g transform="translate(-61 8)">
      <circle r="66" fill="#172326" stroke="${PALETTE.copper}" stroke-width="12"/>
      <path d="M-48-27L48 27M-48 27L48-27M0-58V58" stroke="${PALETTE.machineEdge}" stroke-width="13" stroke-linecap="round"/>
      <circle r="20" fill="${PALETTE.brass}" stroke="#4b361c" stroke-width="8"/>
    </g>
    <g transform="translate(76 8)">
      <circle r="66" fill="#172326" stroke="${PALETTE.copper}" stroke-width="12"/>
      <path d="M-48-27L48 27M-48 27L48-27M0-58V58" stroke="${PALETTE.machineEdge}" stroke-width="13" stroke-linecap="round"/>
      <circle r="20" fill="${PALETTE.brass}" stroke="#4b361c" stroke-width="8"/>
    </g>
    <path d="M-121 82H136V115H-121Z" fill="#142124" stroke="${PALETTE.machineEdge}" stroke-width="6"/>
    <path d="M-105 91H94" stroke="${PALETTE.flow}" stroke-width="13" stroke-dasharray="25 14" filter="url(#flow-glow)"/>
    <path d="M-214-22H-168V22H-214M164-22H214V22H164" fill="${PALETTE.machineBody}" stroke="${PALETTE.machineEdge}" stroke-width="9"/>
    <path d="M-35-160H51V-126H-35Z" fill="#172326" stroke="${PALETTE.machineEdge}" stroke-width="8"/>
    ${boltRing(0, 0, 132, 8)}
  </g>`;
}

function deliveryCore(): string {
  return `<g data-scene-role="machine-delivery-core" transform="translate(3235 820)" filter="url(#contact-shadow)" aria-label="delivery core">
    <ellipse cx="20" cy="114" rx="175" ry="68" fill="${PALETTE.shadow}" opacity=".5"/>
    <path d="M-151-81L-103-132H101L153-82V84L106 132H-105L-151 82Z" fill="${PALETTE.machineVoid}" stroke="#10191b" stroke-width="14"/>
    <path d="M-130-68L-91-110H89L130-69V70L93 108H-92L-130 69Z" fill="url(#machine-top)" stroke="${PALETTE.machineEdge}" stroke-width="10"/>
    <circle r="97" fill="#152226" stroke="url(#copper-edge)" stroke-width="17"/>
    <circle r="67" fill="url(#core-energy)" stroke="${PALETTE.brassLight}" stroke-width="9" filter="url(#flow-glow)"/>
    <path d="M0-82V82M-82 0H82M-58-58L58 58M-58 58L58-58" stroke="${PALETTE.brass}" stroke-width="11" opacity=".88"/>
    <circle r="28" fill="#16363a" stroke="${PALETTE.flowLight}" stroke-width="9"/>
    <path d="M-196-22H-130V22H-196" fill="${PALETTE.machineBody}" stroke="${PALETTE.machineEdge}" stroke-width="9"/>
    ${boltRing(0, 0, 118, 8)}
  </g>`;
}

function selectedState(): string {
  return `<g data-scene-role="state-selected" aria-label="processor selection anchored in world" fill="none" stroke-linecap="round">
    <rect x="1801" y="923" width="438" height="392" rx="52" stroke="${PALETTE.flow}" stroke-width="8" stroke-dasharray="34 18" opacity=".9"/>
    <path d="M1804 1008V946H1866M2174 946H2236V1008M1804 1230V1292H1866M2174 1292H2236V1230" stroke="${PALETTE.flowLight}" stroke-width="16" filter="url(#flow-glow)"/>
    <path d="M2239 1011Q2360 915 2468 895" stroke="${PALETTE.flow}" stroke-width="6" stroke-dasharray="14 12"/>
    <circle cx="2468" cy="895" r="13" fill="${PALETTE.flowLight}" stroke="#174f52" stroke-width="6"/>
  </g>`;
}

function placementPreview(): string {
  return `<g data-scene-role="state-placement" transform="translate(3215 1615)" aria-label="invalid placement preview with recovery action">
    <g opacity=".52">
      <rect x="-196" y="-140" width="392" height="280" rx="30" fill="${PALETTE.action}" opacity=".14" stroke="${PALETTE.action}" stroke-width="9" stroke-dasharray="22 14"/>
      <path d="M-196-47H196M-196 47H196M-65-140V140M65-140V140" stroke="#f7e4aa" stroke-width="5" opacity=".68"/>
      <path d="M-105-78L-54-112H67L116-76V74L72 107H-63L-105 70Z" fill="${PALETTE.machineBody}" stroke="${PALETTE.action}" stroke-width="10"/>
      <circle r="58" fill="#172326" stroke="${PALETTE.copperLight}" stroke-width="10"/>
      <path d="M-38 0H38M0-38V38" stroke="${PALETTE.action}" stroke-width="12"/>
    </g>
    <path d="M65-140H196V-47H65Z" fill="${PALETTE.danger}" opacity=".3" stroke="${PALETTE.danger}" stroke-width="8"/>
    <path d="M91-115L170-70M91-70L170-115" stroke="#ffd0b8" stroke-width="13" stroke-linecap="round"/>
    <path d="M-235-160V-205H-190M235-160V-205H190M-235 160V205H-190M235 160V205H190" fill="none" stroke="${PALETTE.action}" stroke-width="14" stroke-linecap="round"/>
    <g transform="translate(0 229)" filter="url(#small-shadow)">
      <path d="M-218-38H179L218 0 179 38H-218L-242 12V-12Z" fill="${PALETTE.paper}" stroke="#554632" stroke-width="8"/>
      <text x="-193" y="-5" font-family="Arial, 'Noto Sans SC', sans-serif" font-size="29" font-weight="700" fill="${PALETTE.ink}">岩脊阻挡</text>
      <text x="-193" y="26" font-family="Arial, 'Noto Sans SC', sans-serif" font-size="24" fill="${PALETTE.ink}">R 旋转 · 移到空地</text>
    </g>
  </g>`;
}

export function renderMachinesSvg(): string {
  return `<g id="machines" aria-label="production machines">
    ${timberExtractor()}${ironExtractor()}${processor()}${deliveryCore()}
  </g>
  <g id="interaction-feedback">${selectedState()}${placementPreview()}</g>`;
}
