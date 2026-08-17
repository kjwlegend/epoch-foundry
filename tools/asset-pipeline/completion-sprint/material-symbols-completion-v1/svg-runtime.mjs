import { createHash } from "node:crypto";

const ALLOWED_RUNTIME_ELEMENTS = new Set(["svg", "g", "path", "circle", "rect"]);
const PRESENTATION_ATTRIBUTES = [
  "fill",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "fill-rule",
  "clip-rule"
];

export function sanitizeRuntimeSvg(source, sourceName) {
  let svg = source.toString("utf8").replaceAll("\r\n", "\n");
  svg = svg.replace(/^\uFEFF/, "").replace(/<\?xml[\s\S]*?\?>\s*/gi, "");
  svg = svg.replace(/<title\b[^>]*>[\s\S]*?<\/title>\s*/gi, "");
  svg = svg.replace(/<desc\b[^>]*>[\s\S]*?<\/desc>\s*/gi, "");
  svg = svg.replace(/\s(?:width|height|data-[a-z0-9:._-]+)="[^"]*"/gi, "");
  svg = svg.replace(/>\s+</g, "><").trim();
  validateRuntimeSvg(svg, sourceName);
  return Buffer.from(`${svg}\n`, "utf8");
}

export function validateRuntimeSvg(svgOrBytes, name) {
  const svg = svgOrBytes.toString("utf8");
  const lower = svg.toLowerCase();
  const forbidden = [
    "<!doctype",
    "<!entity",
    "<script",
    "<style",
    "<text",
    "<image",
    "<foreignobject",
    "<iframe",
    "<object",
    "<embed",
    "<use",
    "<filter",
    "<lineargradient",
    "<radialgradient",
    "<pattern",
    "<mask"
  ];
  for (const token of forbidden) {
    if (lower.includes(token)) throw new Error(`${name} contains forbidden SVG markup: ${token}`);
  }
  if (/\b(?:href|xlink:href)\s*=/i.test(svg) || /url\s*\(/i.test(svg)) {
    throw new Error(`${name} contains an external or indirect reference`);
  }
  if (/\s(?:style|class|on[a-z]+)\s*=/i.test(svg) || /\bfont(?:-family|-face)?\b/i.test(svg)) {
    throw new Error(`${name} contains style, event, class, or font data`);
  }
  if (!/<svg\b[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/i.test(svg)) {
    throw new Error(`${name} is missing the SVG namespace`);
  }
  if (!/<svg\b[^>]*viewBox="0 0 24 24"/i.test(svg)) {
    throw new Error(`${name} must retain the 0 0 24 24 viewBox`);
  }
  if (/#[0-9a-f]{3,8}\b|\brgba?\s*\(|\bhsla?\s*\(/i.test(svg)) {
    throw new Error(`${name} contains a literal color`);
  }
  const paints = [...svg.matchAll(/\b(?:fill|stroke)="([^"]+)"/gi)].map((match) => match[1]);
  if (paints.length === 0 || !paints.includes("currentColor")) {
    throw new Error(`${name} has no currentColor paint`);
  }
  for (const paint of paints) {
    if (paint !== "currentColor" && paint !== "none") {
      throw new Error(`${name} contains non-token paint: ${paint}`);
    }
  }
  const elements = [...svg.matchAll(/<\/?([a-z][a-z0-9:-]*)\b/gi)].map((match) => match[1].toLowerCase());
  for (const element of elements) {
    if (!ALLOWED_RUNTIME_ELEMENTS.has(element)) {
      throw new Error(`${name} contains unsupported runtime element: ${element}`);
    }
  }
  return {
    viewBox24: true,
    currentColorOnly: true,
    scriptsAbsent: true,
    externalReferencesAbsent: true,
    fontsAbsent: true,
    allowedElementsOnly: true
  };
}

export function createContactSheet(sources) {
  const columns = 9;
  const rows = Math.ceil(sources.length / columns);
  const cell = 112;
  const width = columns * cell;
  const height = rows * cell;
  const content = sources.map((source, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = column * cell;
    const y = row * cell;
    const parsed = parseSvg(source.outputBytes.toString("utf8"), source.outputFile);
    return [
      `<rect x="${x + 2}" y="${y + 2}" width="${cell - 4}" height="${cell - 4}" rx="8" fill="none" stroke="currentColor" stroke-width="1" opacity="0.14"/>`,
      `<g transform="translate(${x + 20} ${y + 20}) scale(3)"${parsed.presentation}>${parsed.body}</g>`
    ].join("");
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" fill="none">${content}</svg>\n`;
  validateContactSheet(svg, sources.length);
  return { bytes: Buffer.from(svg, "utf8"), width, height, columns, rows };
}

export function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function parseSvg(svg, name) {
  const root = svg.match(/^<svg\b([^>]*)>([\s\S]*)<\/svg>\s*$/i);
  if (!root) throw new Error(`Unable to parse cleaned SVG ${name}`);
  const attributes = root[1] ?? "";
  const presentation = PRESENTATION_ATTRIBUTES.flatMap((attribute) => {
    const match = attributes.match(new RegExp(`\\s${attribute}="([^"]+)"`, "i"));
    return match ? [` ${attribute}="${match[1]}"`] : [];
  }).join("");
  return { presentation, body: root[2] ?? "" };
}

function validateContactSheet(svg, expectedIcons) {
  const lower = svg.toLowerCase();
  if (/<(?:script|style|text|image|foreignobject|use)\b/.test(lower)) {
    throw new Error("Material-symbol contact sheet contains forbidden markup");
  }
  if (/\b(?:href|xlink:href)\s*=|url\s*\(|\bfont\b/i.test(svg)) {
    throw new Error("Material-symbol contact sheet is not self-contained and font-free");
  }
  if ((svg.match(/scale\(3\)/g) ?? []).length !== expectedIcons) {
    throw new Error("Material-symbol contact sheet icon count changed");
  }
  const paints = [...svg.matchAll(/\b(?:fill|stroke)="([^"]+)"/gi)].map((match) => match[1]);
  if (paints.some((paint) => paint !== "currentColor" && paint !== "none")) {
    throw new Error("Material-symbol contact sheet contains literal paint");
  }
}
