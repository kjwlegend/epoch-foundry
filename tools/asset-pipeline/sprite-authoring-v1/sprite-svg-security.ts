const MAX_SVG_BYTES = 2 * 1024 * 1024;
const MAX_SVG_ELEMENTS = 2_048;
const MAX_ATTRIBUTE_VALUE_LENGTH = 16_384;

const ALLOWED_ELEMENTS = new Set([
  "svg",
  "g",
  "defs",
  "linearGradient",
  "radialGradient",
  "stop",
  "rect",
  "circle",
  "ellipse",
  "path",
  "polygon",
  "polyline",
  "line",
  "clipPath"
]);

const ALLOWED_ATTRIBUTES = new Set([
  "xmlns",
  "width",
  "height",
  "viewBox",
  "preserveAspectRatio",
  "id",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "d",
  "points",
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-dasharray",
  "stroke-dashoffset",
  "opacity",
  "transform",
  "offset",
  "stop-color",
  "stop-opacity",
  "gradientUnits",
  "gradientTransform",
  "spreadMethod",
  "clip-path",
  "clip-rule",
  "vector-effect"
]);

const ID = /^[A-Za-z][A-Za-z0-9._-]*$/;
const LOCAL_URL = /^url\(#[A-Za-z][A-Za-z0-9._-]*\)$/;
const ATTRIBUTE_NAME = /^[A-Za-z][A-Za-z0-9-]*/;

/**
 * A deliberately small SVG authoring language. Rejecting CSS, text, images,
 * filters, namespaces, entities and unquoted attributes makes security and
 * cross-machine rendering properties inspectable instead of heuristic.
 */
export function assertSecureSpriteSvgDocument(svg: string): void {
  if (Buffer.byteLength(svg, "utf8") > MAX_SVG_BYTES) {
    throw new Error(`Sprite SVG exceeds ${MAX_SVG_BYTES} bytes`);
  }
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(svg)) {
    throw new Error("Sprite SVG contains forbidden control characters");
  }
  if (/<!|<\?|&|\\/.test(svg)) {
    throw new Error("Sprite SVG entities, declarations and escapes are forbidden");
  }

  const stack: string[] = [];
  const ids = new Set<string>();
  const references = new Set<string>();
  let cursor = 0;
  let elementCount = 0;
  let rootSeen = false;
  let rootClosed = false;
  let rootAttributes: ReadonlyMap<string, string> | null = null;
  const tags = /<([^<>]+)>/g;
  let match: RegExpExecArray | null;

  while ((match = tags.exec(svg)) !== null) {
    if (svg.slice(cursor, match.index).trim() !== "") {
      throw new Error("Sprite SVG may not contain text nodes");
    }
    cursor = tags.lastIndex;
    const source = match[1]?.trim() ?? "";
    if (source === "" || source.startsWith("!")) {
      throw new Error("Sprite SVG contains an invalid tag");
    }
    if (rootClosed) throw new Error("Sprite SVG contains content after the root element");

    if (source.startsWith("/")) {
      const closingName = source.slice(1).trim();
      if (!ALLOWED_ELEMENTS.has(closingName) || stack.pop() !== closingName) {
        throw new Error("Sprite SVG elements are not properly nested");
      }
      if (stack.length === 0) rootClosed = true;
      continue;
    }

    const selfClosing = source.endsWith("/");
    const tagSource = selfClosing ? source.slice(0, -1).trimEnd() : source;
    const nameMatch = ATTRIBUTE_NAME.exec(tagSource);
    const name = nameMatch?.[0];
    if (!name || !ALLOWED_ELEMENTS.has(name)) {
      throw new Error(`Sprite SVG element is not allowed: ${name ?? source}`);
    }
    elementCount += 1;
    if (elementCount > MAX_SVG_ELEMENTS) {
      throw new Error(`Sprite SVG exceeds ${MAX_SVG_ELEMENTS} elements`);
    }
    if (!rootSeen) {
      if (name !== "svg" || selfClosing) throw new Error("Sprite SVG root must be <svg>");
      rootSeen = true;
    } else if (stack.length === 0 || name === "svg") {
      throw new Error("Sprite SVG must contain exactly one root element");
    }

    const attributes = parseAttributes(tagSource, name.length, name, ids, references);
    if (name === "svg") rootAttributes = attributes;
    if (!selfClosing) stack.push(name);
  }

  if (svg.slice(cursor).trim() !== "" || !rootSeen || !rootClosed || stack.length !== 0) {
    throw new Error("Sprite SVG must contain one complete SVG document");
  }
  if (
    rootAttributes?.get("xmlns") !== "http://www.w3.org/2000/svg" ||
    !rootAttributes.has("width") ||
    !rootAttributes.has("height") ||
    !rootAttributes.has("viewBox")
  ) {
    throw new Error("Sprite SVG root requires xmlns, width, height and viewBox");
  }
  for (const reference of references) {
    if (!ids.has(reference)) throw new Error(`Sprite SVG local reference is missing: ${reference}`);
  }
}

function parseAttributes(
  source: string,
  start: number,
  element: string,
  ids: Set<string>,
  references: Set<string>
): ReadonlyMap<string, string> {
  const result = new Map<string, string>();
  let offset = start;
  while (offset < source.length) {
    while (/\s/.test(source[offset] ?? "")) offset += 1;
    if (offset >= source.length) break;
    const nameMatch = ATTRIBUTE_NAME.exec(source.slice(offset));
    const name = nameMatch?.[0];
    if (!name || !ALLOWED_ATTRIBUTES.has(name)) {
      throw new Error(`Sprite SVG attribute is not allowed on ${element}`);
    }
    offset += name.length;
    while (/\s/.test(source[offset] ?? "")) offset += 1;
    if (source[offset] !== "=") throw new Error("Sprite SVG attributes must use quoted values");
    offset += 1;
    while (/\s/.test(source[offset] ?? "")) offset += 1;
    const quote = source[offset];
    if (quote !== '"' && quote !== "'") {
      throw new Error("Sprite SVG attributes must use quoted values");
    }
    const valueStart = offset + 1;
    const valueEnd = source.indexOf(quote, valueStart);
    if (valueEnd < 0) throw new Error("Sprite SVG contains an unterminated attribute");
    const value = source.slice(valueStart, valueEnd);
    offset = valueEnd + 1;
    if (result.has(name)) throw new Error(`Sprite SVG repeats attribute ${name}`);
    validateAttribute(name, value, ids, references);
    result.set(name, value);
  }
  return result;
}

function validateAttribute(
  name: string,
  value: string,
  ids: Set<string>,
  references: Set<string>
): void {
  if (
    value.length > MAX_ATTRIBUTE_VALUE_LENGTH ||
    /[<>&\\\u0000-\u001f\u007f]/.test(value)
  ) {
    throw new Error(`Sprite SVG attribute ${name} contains forbidden content`);
  }
  if (name === "xmlns") {
    if (value !== "http://www.w3.org/2000/svg") {
      throw new Error("Sprite SVG namespace is invalid");
    }
    return;
  }
  if (name === "id") {
    if (!ID.test(value) || ids.has(value)) throw new Error(`Sprite SVG id is invalid: ${value}`);
    ids.add(value);
    return;
  }
  if (/^(?:https?|file|ftp|javascript|data):/i.test(value) || /@import|expression\s*\(/i.test(value)) {
    throw new Error(`Sprite SVG attribute ${name} contains external or active content`);
  }
  if (/url\s*\(/i.test(value)) {
    if (!LOCAL_URL.test(value)) throw new Error("Sprite SVG only permits exact local url(#id) references");
    references.add(value.slice(5, -1));
  }
}
