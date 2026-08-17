import {
  CONTACT_SHEET_HEIGHT,
  CONTACT_SHEET_WIDTH,
  REQUIRED_SCENE_ROLES,
  STYLE_FRAME_HEIGHT,
  STYLE_FRAME_WIDTH
} from "./style-frame-spec";
import { readPngDimensions } from "./style-frame-raster";

export function validateStyleFrameSvg(svg: string): void {
  requireText(svg, `width="${STYLE_FRAME_WIDTH}"`);
  requireText(svg, `height="${STYLE_FRAME_HEIGHT}"`);
  requireText(svg, `viewBox="0 0 ${STYLE_FRAME_WIDTH} ${STYLE_FRAME_HEIGHT}"`);
  requireText(svg, "runtimeApproved=false");
  for (const role of REQUIRED_SCENE_ROLES) {
    requireText(svg, `data-scene-role="${role}"`);
  }
  if (svg.includes("<script") || /(?:https?:)?\/\//.test(stripNamespace(svg))) {
    throw new Error("Style frame must not execute scripts or load external URLs");
  }
  if (svg.includes("Math.random") || svg.includes("Date.now")) {
    throw new Error("Style frame contains a nondeterministic input");
  }
}

export function validateContactSheetSvg(svg: string): void {
  requireText(svg, `width="${CONTACT_SHEET_WIDTH}"`);
  requireText(svg, `height="${CONTACT_SHEET_HEIGHT}"`);
  requireText(svg, "完整世界主帧");
  for (let index = 1; index <= 6; index += 1) {
    requireText(svg, `${String(index).padStart(2, "0")} `);
  }
  requireText(svg, "runtimeApproved=false");
  requireText(svg, "motionProven=false");
}

export function validateRasterDimensions(
  styleFramePng: Buffer,
  contactSheetPng: Buffer
): void {
  const styleFrame = readPngDimensions(styleFramePng);
  const contactSheet = readPngDimensions(contactSheetPng);
  if (
    styleFrame.width !== STYLE_FRAME_WIDTH ||
    styleFrame.height !== STYLE_FRAME_HEIGHT
  ) {
    throw new Error(`Unexpected style-frame PNG dimensions ${JSON.stringify(styleFrame)}`);
  }
  if (
    contactSheet.width !== CONTACT_SHEET_WIDTH ||
    contactSheet.height !== CONTACT_SHEET_HEIGHT
  ) {
    throw new Error(`Unexpected contact-sheet PNG dimensions ${JSON.stringify(contactSheet)}`);
  }
}

function stripNamespace(svg: string): string {
  return svg.replace('xmlns="http://www.w3.org/2000/svg"', "");
}

function requireText(value: string, expected: string): void {
  if (!value.includes(expected)) throw new Error(`Missing required SVG evidence: ${expected}`);
}
