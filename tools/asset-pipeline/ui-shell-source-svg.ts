import type {
  UiShellFillSourceDefinition,
  UiShellFrameSourceDefinition,
  UiShellOrnamentSourceDefinition
} from "./ui-shell-source-spec";
import { toSourcePixels } from "./ui-shell-source-spec";

const palette = {
  void: "#08110e",
  outer: "#111b17",
  castIron: "#17221d",
  mossSteel: "#26342e",
  recess: "#0d1713",
  edge: "#52645a",
  edgeSoft: "#35483f",
  brassDark: "#6e5120",
  brass: "#b88b36",
  brassLight: "#e1b95a",
  cyan: "#78c5d1",
  linen: "#d2c7a8"
} as const;

const xml = (width: number, height: number, body: string): string => `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <title>Original Fluxloom UI source master</title>
  <desc>Editable 4x vector source. No text, icon, status, or gameplay meaning is baked into this asset.</desc>
  ${body}
</svg>
`;

const commonDefinitions = (clipPath: string): string => `<defs>
    <pattern id="moss-grain" width="64" height="64" patternUnits="userSpaceOnUse">
      <rect width="64" height="64" fill="${palette.mossSteel}"/>
      <path d="M0 18C16 14 48 22 64 18M0 49C20 53 44 45 64 49" fill="none" stroke="${palette.edgeSoft}" stroke-width="3" opacity=".2"/>
      <path d="M14 0V64M51 0V64" stroke="${palette.void}" stroke-width="2" opacity=".12"/>
      <circle cx="23" cy="30" r="2.8" fill="${palette.edge}" opacity=".15"/>
      <circle cx="57" cy="8" r="1.8" fill="${palette.void}" opacity=".38"/>
    </pattern>
    <pattern id="iron-grain" width="72" height="72" patternUnits="userSpaceOnUse">
      <rect width="72" height="72" fill="${palette.castIron}"/>
      <path d="M4 20L26 15M37 38L65 31M12 59L32 55" stroke="${palette.edgeSoft}" stroke-width="4" opacity=".22"/>
      <path d="M18 24L33 21M46 61L67 57" stroke="${palette.void}" stroke-width="3" opacity=".4"/>
      <circle cx="58" cy="12" r="2.4" fill="${palette.edge}" opacity=".12"/>
    </pattern>
    <clipPath id="shell-clip">${clipPath}</clipPath>
  </defs>`;

const chamferedPath = (
  width: number,
  height: number,
  inset: number,
  chamfer: number
): string => {
  const left = inset;
  const top = inset;
  const right = width - inset;
  const bottom = height - inset;
  return `M${left + chamfer} ${top}H${right - chamfer}L${right} ${top + chamfer}V${bottom - chamfer}L${right - chamfer} ${bottom}H${left + chamfer}L${left} ${bottom - chamfer}V${top + chamfer}Z`;
};

const brassClip = (
  x: number,
  y: number,
  width: number,
  height: number
): string => `<g aria-label="decorative brass clamp">
    <path d="M${x + 8} ${y}H${x + width - 8}L${x + width} ${y + 8}V${y + height - 8}L${x + width - 8} ${y + height}H${x + 8}L${x} ${y + height - 8}V${y + 8}Z" fill="${palette.brassDark}" stroke="${palette.void}" stroke-width="4"/>
    <path d="M${x + 10} ${y + 5}H${x + width - 10}" stroke="${palette.brassLight}" stroke-width="3" opacity=".8"/>
    <path d="M${x + 12} ${y + height - 6}H${x + width - 12}" stroke="${palette.brass}" stroke-width="2" opacity=".65"/>
  </g>`;

const workOrderClip = (x: number, y: number): string =>
  `<g aria-label="fixed work order clip">
    <path d="M${x + 5} ${y}H${x + 45}L${x + 56} ${y + 9}V${y + 20}L${x + 50} ${y + 26}H${x + 7}L${x} ${y + 19}V${y + 7}Z" fill="${palette.brassDark}" stroke="${palette.void}" stroke-width="4"/>
    <path d="M${x + 8} ${y + 5}H${x + 42}L${x + 48} ${y + 10}H${x + 8}Z" fill="${palette.brass}"/>
    <path d="M${x + 13} ${y + 12}H${x + 42}" stroke="${palette.brassLight}" stroke-width="3" opacity=".78"/>
    <circle cx="${x + 9}" cy="${y + 17}" r="3" fill="${palette.void}"/>
  </g>`;

const frameDecorations = (
  source: UiShellFrameSourceDefinition,
  width: number,
  height: number
): string => {
  const unit = 4;
  switch (source.role) {
    case "loom-beam":
      return `<g aria-label="fixed loom ornament sockets">
          <path d="M18 72H78L92 92V${height - 92}L78 ${height - 72}H18Z" fill="${palette.recess}" stroke="${palette.edgeSoft}" stroke-width="4"/>
          <path d="M${width - 18} 72H${width - 78}L${width - 92} 92V${height - 92}L${width - 78} ${height - 72}H${width - 18}Z" fill="${palette.recess}" stroke="${palette.edgeSoft}" stroke-width="4"/>
          <circle cx="68" cy="${height / 2}" r="9" fill="${palette.void}" stroke="${palette.brass}" stroke-width="3"/>
          <circle cx="${width - 68}" cy="${height / 2}" r="9" fill="${palette.void}" stroke="${palette.brass}" stroke-width="3"/>
        </g>
        <g aria-label="repeatable paired warp bundles">
          <path d="M96 45H${width - 96}M96 ${height - 45}H${width - 96}" stroke="${palette.edgeSoft}" stroke-width="4" opacity=".82"/>
          <path d="M112 52V${height - 52}M120 52V${height - 52}M132 52V${height - 52}M140 52V${height - 52}
                   M192 52V${height - 52}M200 52V${height - 52}M212 52V${height - 52}M220 52V${height - 52}
                   M272 52V${height - 52}M280 52V${height - 52}M292 52V${height - 52}M300 52V${height - 52}
                   M352 52V${height - 52}M360 52V${height - 52}M372 52V${height - 52}M380 52V${height - 52}" stroke="${palette.brassDark}" stroke-width="2" opacity=".46"/>
          <path d="M96 ${height / 2 - 5}H${width - 96}M96 ${height / 2 + 5}H${width - 96}" stroke="${palette.linen}" stroke-width="2" opacity=".18"/>
        </g>`;
    case "docked":
      return `<path d="M18 56V${height - 56}" stroke="${palette.brass}" stroke-width="7" opacity=".72"/>
        <path d="M30 54V${height - 54}" stroke="${palette.edgeSoft}" stroke-width="3"/>`;
    case "floating":
      return `${workOrderClip(8, 16)}
        <circle cx="${width - 28}" cy="28" r="6" fill="${palette.brassDark}" stroke="${palette.brassLight}" stroke-width="3"/>
        <path d="M58 ${height - 26}H${width - 58}" stroke="${palette.void}" stroke-width="4"/>`;
    case "modal":
      return `<path d="M28 30H${width - 28}V88H28Z" fill="${palette.outer}" opacity=".74"/>
        <path d="M32 78H${width - 32}" stroke="${palette.void}" stroke-width="7"/>
        <path d="M38 88H${width - 38}" stroke="${palette.edgeSoft}" stroke-width="3"/>
        ${brassClip(26, 38, 38, 28)}
        <path d="M${width - 60} 38H${width - 36}V68H${width - 60}" fill="none" stroke="${palette.edge}" stroke-width="4" opacity=".72"/>`;
    case "toast":
      return `<path d="M38 42V${height - 42}" stroke="${palette.cyan}" stroke-width="9" opacity=".9"/>
        <path d="M53 44V${height - 44}" stroke="${palette.recess}" stroke-width="4"/>`;
    case "tooltip":
      return `<path d="M42 ${height - 22}H${width - 42}" stroke="${palette.brass}" stroke-width="3" opacity=".55"/>`;
    case "control":
      return `<path d="M${10 * unit} ${height - 21}H${width - 10 * unit}" stroke="${palette.recess}" stroke-width="4"/>
        <path d="M${12 * unit} 18H${width - 12 * unit}" stroke="${palette.edge}" stroke-width="3" opacity=".5"/>`;
  }
};

export const renderUiShellFrameSvg = (
  source: UiShellFrameSourceDefinition
): string => {
  const width = toSourcePixels(source.logicalWidth);
  const height = toSourcePixels(source.logicalHeight);
  const outerPath = chamferedPath(width, height, 6, source.role === "control" ? 22 : 30);
  const middlePath = chamferedPath(width, height, 16, source.role === "control" ? 17 : 24);
  const innerPath = chamferedPath(width, height, 27, source.role === "control" ? 12 : 18);
  const defs = commonDefinitions(`<path d="${innerPath}"/>`);
  const innerFill =
    source.role === "modal" || source.role === "tooltip"
      ? "url(#iron-grain)"
      : "url(#moss-grain)";
  const body = `${defs}
  <g id="frame-${source.role}">
    <path d="${outerPath}" fill="${palette.void}" opacity=".9"/>
    <path d="${middlePath}" fill="${palette.outer}" stroke="${palette.edge}" stroke-width="4" opacity=".98"/>
    <path d="${innerPath}" fill="${innerFill}" stroke="${palette.recess}" stroke-width="7"/>
    <g clip-path="url(#shell-clip)">
      <path d="M0 36H${width}" stroke="${palette.edge}" stroke-width="3" opacity=".3"/>
      <path d="M0 ${height - 34}H${width}" stroke="${palette.void}" stroke-width="5" opacity=".42"/>
    </g>
    ${frameDecorations(source, width, height)}
  </g>`;
  return xml(width, height, body);
};

const fillBody = (
  source: UiShellFillSourceDefinition,
  width: number,
  height: number
): string => {
  switch (source.role) {
    case "cast-iron":
      return `<rect width="${width}" height="${height}" fill="${palette.castIron}"/>
        <g opacity=".26" fill="${palette.edgeSoft}">
          <circle cx="31" cy="47" r="3"/><circle cx="143" cy="23" r="2"/><circle cx="217" cy="111" r="3"/>
          <circle cx="74" cy="188" r="2"/><circle cx="181" cy="224" r="2.5"/><circle cx="246" cy="242" r="2"/>
        </g>
        <path d="M0 73C64 61 192 85 256 73M0 201C64 189 192 213 256 201" fill="none" stroke="${palette.void}" stroke-width="3" opacity=".25"/>`;
    case "moss-steel":
      return `<rect width="${width}" height="${height}" fill="${palette.mossSteel}"/>
        <path d="M0 38C64 31 192 45 256 38M0 164C64 157 192 171 256 164" fill="none" stroke="${palette.edgeSoft}" stroke-width="4" opacity=".27"/>
        <path d="M41 0C35 64 47 192 41 256M207 0C201 64 213 192 207 256" fill="none" stroke="${palette.void}" stroke-width="3" opacity=".18"/>
        <g fill="${palette.edge}" opacity=".2"><circle cx="23" cy="94" r="4"/><circle cx="112" cy="41" r="3.5"/><circle cx="198" cy="137" r="4"/><circle cx="84" cy="231" r="3.5"/></g>`;
    case "instrument-grid":
      return `<rect width="${width}" height="${height}" fill="#14241f"/>
        <path d="M0 64H512M0 128H512M0 192H512M0 256H512M0 320H512M0 384H512M0 448H512M64 0V512M128 0V512M192 0V512M256 0V512M320 0V512M384 0V512M448 0V512" stroke="${palette.cyan}" stroke-width="2" opacity=".09"/>
        <path d="M0 256H512M256 0V512" stroke="${palette.cyan}" stroke-width="3" opacity=".13"/>
        <circle cx="256" cy="256" r="7" fill="none" stroke="${palette.cyan}" stroke-width="2" opacity=".16"/>`;
    case "brass-clamp":
      return `<rect width="${width}" height="${height}" fill="${palette.brassDark}"/>
        <rect y="8" width="${width}" height="${height - 16}" fill="${palette.brass}"/>
        <path d="M0 13H${width}" stroke="${palette.brassLight}" stroke-width="4" opacity=".75"/>
        <path d="M0 ${height - 13}H${width}" stroke="#4b3517" stroke-width="5" opacity=".7"/>
        <path d="M22 8V${height - 8}M91 8V${height - 8}M171 8V${height - 8}M238 8V${height - 8}" stroke="#7d5b22" stroke-width="2" opacity=".5"/>`;
    case "linen-inset":
      return `<rect width="${width}" height="${height}" fill="${palette.linen}"/>
        <path d="M0 17H256M0 49H256M0 81H256M0 113H256M0 145H256M0 177H256M0 209H256M0 241H256" stroke="#998f75" stroke-width="1" opacity=".18"/>
        <path d="M13 0V256M71 0V256M139 0V256M221 0V256" stroke="#eee5ca" stroke-width="1" opacity=".2"/>`;
    case "recessed-divider":
      return `<rect width="${width}" height="${height}" fill="${palette.mossSteel}"/>
        <rect y="${height / 2 - 7}" width="${width}" height="8" fill="${palette.void}" opacity=".92"/>
        <rect y="${height / 2 + 2}" width="${width}" height="3" fill="${palette.edge}" opacity=".48"/>`;
  }
};

export const renderUiShellFillSvg = (
  source: UiShellFillSourceDefinition
): string => {
  const width = toSourcePixels(source.logicalWidth);
  const height = toSourcePixels(source.logicalHeight);
  return xml(width, height, fillBody(source, width, height));
};

const ornamentBody = (
  source: UiShellOrnamentSourceDefinition,
  width: number,
  height: number
): string => {
  switch (source.role) {
    case "loom-tensioner":
      return `<g aria-label="fixed loom tensioner with twin thread guides">
        <path d="M10 44L34 18H122L142 38V${height - 38}L122 ${height - 18}H34L10 ${height - 44}Z" fill="${palette.outer}" stroke="${palette.edge}" stroke-width="5"/>
        <circle cx="78" cy="${height / 2}" r="58" fill="${palette.brassDark}" stroke="${palette.brassLight}" stroke-width="6"/>
        <circle cx="78" cy="${height / 2}" r="43" fill="${palette.recess}" stroke="${palette.brass}" stroke-width="5"/>
        <circle cx="78" cy="${height / 2}" r="29" fill="none" stroke="${palette.brassLight}" stroke-width="4" opacity=".7"/>
        <circle cx="78" cy="${height / 2}" r="11" fill="${palette.void}" stroke="${palette.brassLight}" stroke-width="4"/>
        <path d="M43 ${height / 2 - 17}C60 ${height / 2 - 31} 96 ${height / 2 - 31} 113 ${height / 2 - 17}M43 ${height / 2 + 17}C60 ${height / 2 + 31} 96 ${height / 2 + 31} 113 ${height / 2 + 17}" fill="none" stroke="${palette.linen}" stroke-width="4" opacity=".72"/>
        <path d="M130 40H${width - 18}V${height - 40}H130Z" fill="${palette.recess}" stroke="${palette.edgeSoft}" stroke-width="5"/>
        <circle cx="${width - 43}" cy="62" r="17" fill="${palette.brassDark}" stroke="${palette.brassLight}" stroke-width="4"/>
        <circle cx="${width - 43}" cy="${height - 62}" r="17" fill="${palette.brassDark}" stroke="${palette.brassLight}" stroke-width="4"/>
        <path d="M113 ${height / 2 - 17}C145 41 ${width - 70} 45 ${width - 43} 62H${width}M113 ${height / 2 + 17}C145 ${height - 41} ${width - 70} ${height - 45} ${width - 43} ${height - 62}H${width}" fill="none" stroke="${palette.linen}" stroke-width="5" opacity=".8"/>
      </g>`;
    case "loom-shuttle":
      return `<g aria-label="fixed double-ended loom shuttle with central bobbin">
        <path d="M8 ${height / 2}L48 16H${width - 48}L${width - 8} ${height / 2}L${width - 48} ${height - 16}H48Z" fill="${palette.outer}" stroke="${palette.edge}" stroke-width="6"/>
        <path d="M28 ${height / 2}L60 30H${width - 60}L${width - 28} ${height / 2}L${width - 60} ${height - 30}H60Z" fill="${palette.brassDark}" stroke="${palette.brassLight}" stroke-width="4"/>
        <rect x="76" y="38" width="${width - 152}" height="${height - 76}" rx="22" fill="${palette.recess}" stroke="${palette.void}" stroke-width="5"/>
        <rect x="103" y="47" width="${width - 206}" height="${height - 94}" rx="12" fill="${palette.brass}" stroke="${palette.brassLight}" stroke-width="4"/>
        <path d="M88 ${height / 2}H${width - 88}" stroke="${palette.linen}" stroke-width="5" opacity=".85"/>
        <path d="M116 51V${height - 51}M140 51V${height - 51}" stroke="${palette.brassDark}" stroke-width="3" opacity=".8"/>
      </g>`;
  }
};

export const renderUiShellOrnamentSvg = (
  source: UiShellOrnamentSourceDefinition
): string => {
  const width = toSourcePixels(source.logicalWidth);
  const height = toSourcePixels(source.logicalHeight);
  return xml(width, height, ornamentBody(source, width, height));
};
