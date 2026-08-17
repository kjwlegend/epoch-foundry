import {
  PALETTE,
  STYLE_FRAME_HEIGHT,
  STYLE_FRAME_ID,
  STYLE_FRAME_WIDTH
} from "./style-frame-spec";

export function renderStyleFrameDefinitions(): string {
  return `<defs>
    <linearGradient id="ground-light" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${PALETTE.loamLight}"/>
      <stop offset=".48" stop-color="${PALETTE.loam}"/>
      <stop offset="1" stop-color="${PALETTE.loamDark}"/>
    </linearGradient>
    <linearGradient id="machine-top" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${PALETTE.machineEdge}"/>
      <stop offset=".2" stop-color="${PALETTE.machineMid}"/>
      <stop offset="1" stop-color="${PALETTE.machineBody}"/>
    </linearGradient>
    <linearGradient id="copper-edge" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${PALETTE.copperLight}"/>
      <stop offset=".5" stop-color="${PALETTE.copper}"/>
      <stop offset="1" stop-color="${PALETTE.copperDark}"/>
    </linearGradient>
    <radialGradient id="core-energy" cx="38%" cy="33%" r="68%">
      <stop offset="0" stop-color="${PALETTE.flowLight}"/>
      <stop offset=".42" stop-color="${PALETTE.flow}"/>
      <stop offset="1" stop-color="${PALETTE.flowDark}"/>
    </radialGradient>
    <radialGradient id="ore-facet" cx="31%" cy="24%" r="76%">
      <stop offset="0" stop-color="#c9cfca"/>
      <stop offset=".42" stop-color="${PALETTE.ironLight}"/>
      <stop offset="1" stop-color="${PALETTE.ironDark}"/>
    </radialGradient>
    <pattern id="loam-bed" width="224" height="224" patternUnits="userSpaceOnUse">
      <path d="M0 48C48 37 78 63 120 51S186 35 224 48M0 164C52 151 89 176 135 164S187 151 224 164" fill="none" stroke="#c0b58f" stroke-width="5" opacity=".12"/>
      <path d="M34 0C23 48 43 86 34 122S24 187 34 224M181 0C193 37 174 83 181 126S193 188 181 224" fill="none" stroke="#3d4138" stroke-width="4" opacity=".09"/>
      <g fill="#d6c89d" opacity=".16"><circle cx="42" cy="95" r="5"/><circle cx="152" cy="28" r="3"/><circle cx="201" cy="119" r="4"/><circle cx="94" cy="202" r="3"/></g>
      <g fill="#363a34" opacity=".15"><circle cx="73" cy="143" r="3"/><circle cx="173" cy="194" r="5"/><circle cx="216" cy="19" r="3"/></g>
    </pattern>
    <pattern id="forest-bed" width="224" height="224" patternUnits="userSpaceOnUse">
      <rect width="224" height="224" fill="${PALETTE.forest}"/>
      <path d="M0 73C45 48 78 99 116 72S180 51 224 73M0 188C37 164 82 209 124 184S188 169 224 188" fill="none" stroke="${PALETTE.forestLight}" stroke-width="9" opacity=".14"/>
      <path d="M0 80C43 55 79 104 116 78S181 57 224 80M0 195C38 170 80 216 126 191S188 175 224 195" fill="none" stroke="#26392c" stroke-width="4" opacity=".32"/>
      <path d="M57 0C39 41 75 72 57 113S40 183 57 224M166 0C183 44 149 77 166 117S185 185 166 224" fill="none" stroke="#8e8b62" stroke-width="4" opacity=".13"/>
      <g fill="#9aa06e" opacity=".33"><ellipse cx="27" cy="134" rx="12" ry="5" transform="rotate(-24 27 134)"/><ellipse cx="134" cy="31" rx="9" ry="4" transform="rotate(35 134 31)"/><ellipse cx="197" cy="152" rx="11" ry="4" transform="rotate(18 197 152)"/></g>
    </pattern>
    <pattern id="iron-bed" width="224" height="224" patternUnits="userSpaceOnUse">
      <rect width="224" height="224" fill="${PALETTE.iron}"/>
      <path d="M0 39L50 28 89 49 141 31 184 45 224 34M0 115L46 101 96 120 143 104 186 118 224 107M0 192L58 174 99 196 153 177 193 189 224 181" fill="none" stroke="${PALETTE.ironLight}" stroke-width="8" opacity=".13"/>
      <path d="M0 47L48 36 89 57 142 39 184 53 224 42M0 123L47 109 96 128 145 112 188 126 224 115M0 200L58 182 100 204 153 185 194 197 224 189" fill="none" stroke="${PALETTE.ironDark}" stroke-width="4" opacity=".34"/>
      <g fill="#c5c9bf" opacity=".18"><path d="M28 79l15-8 14 8-8 13-17 2z"/><path d="M157 70l20-6 9 12-14 13-18-5z"/><path d="M79 151l16-7 12 10-6 14-19 1z"/></g>
    </pattern>
    <pattern id="build-grid" width="56" height="56" patternUnits="userSpaceOnUse">
      <path d="M56 0H0V56" fill="none" stroke="#e0d6b4" stroke-width="2" opacity=".15"/>
      <circle cx="0" cy="0" r="2" fill="#f1e5bd" opacity=".24"/>
    </pattern>
    <filter id="contact-shadow" x="-30%" y="-30%" width="180%" height="190%" color-interpolation-filters="sRGB">
      <feDropShadow dx="18" dy="24" stdDeviation="12" flood-color="${PALETTE.shadow}" flood-opacity=".55"/>
    </filter>
    <filter id="small-shadow" x="-40%" y="-40%" width="200%" height="210%" color-interpolation-filters="sRGB">
      <feDropShadow dx="9" dy="12" stdDeviation="6" flood-color="${PALETTE.shadow}" flood-opacity=".52"/>
    </filter>
    <filter id="soft-boundary" x="-15%" y="-15%" width="130%" height="130%">
      <feGaussianBlur stdDeviation="26"/>
    </filter>
    <filter id="flow-glow" x="-80%" y="-80%" width="260%" height="260%" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="10" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="danger-glow" x="-80%" y="-80%" width="260%" height="260%" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="8" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>`;
}

export function wrapStyleFrameSvg(body: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${STYLE_FRAME_WIDTH}" height="${STYLE_FRAME_HEIGHT}" viewBox="0 0 ${STYLE_FRAME_WIDTH} ${STYLE_FRAME_HEIGHT}" role="img" aria-labelledby="title desc">
  <title id="title">Fluxloom living material workshop style-frame candidate</title>
  <desc id="desc">World-first deterministic concept scene with terrain transitions, deposits, environment props, connected belts, two resources, active and blocked production, selection, placement and minimal game HUD.</desc>
  <metadata>${STYLE_FRAME_ID}; candidate-only; runtimeApproved=false; externalAssets=none</metadata>
  ${renderStyleFrameDefinitions()}
  ${body}
</svg>`;
}
