import { chromium } from "@playwright/test";
import type {
  CandidateManifestFrame,
  PngDimensions
} from "./machine-candidate-release-model";

interface PixelFrameInput {
  readonly id: string;
  readonly bytes: Buffer;
  readonly frame: CandidateManifestFrame;
}

export function readPngDimensions(
  bytes: Buffer,
  label: string
): PngDimensions {
  const signature = "89504e470d0a1a0a";
  if (
    bytes.length < 33 ||
    bytes.subarray(0, 8).toString("hex") !== signature ||
    bytes.subarray(12, 16).toString("ascii") !== "IHDR"
  ) {
    throw new Error(`${label} is not a valid PNG`);
  }
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
    bitDepth: bytes.readUInt8(24),
    colorType: bytes.readUInt8(25)
  };
}

export async function verifyMachineCandidatePixels(input: {
  readonly source: Buffer;
  readonly atlas: Buffer;
  readonly contactSheet: Buffer;
  readonly edgeSheet: Buffer;
  readonly frames: readonly PixelFrameInput[];
  readonly transparentGuardPixels: number;
}): Promise<{
  readonly matchedFrames: number;
  readonly transparentGuardPixels: number;
  readonly dimensions: Readonly<Record<string, PngDimensions>>;
}> {
  const dimensions: Record<string, PngDimensions> = {
    source: readPngDimensions(input.source, "source"),
    atlas: readPngDimensions(input.atlas, "atlas"),
    "contact-sheet": readPngDimensions(
      input.contactSheet,
      "contact sheet"
    ),
    "edge-check-sheet": readPngDimensions(
      input.edgeSheet,
      "edge sheet"
    )
  };
  for (const frame of input.frames) {
    dimensions[frame.id] = readPngDimensions(
      frame.bytes,
      frame.id
    );
  }
  for (const [label, value] of Object.entries(dimensions)) {
    if (
      value.width < 1 ||
      value.height < 1 ||
      value.bitDepth !== 8
    ) {
      throw new Error(
        `${label} must be an 8-bit PNG; received ${value.width}x${value.height}, depth ${value.bitDepth}, color type ${value.colorType}`
      );
    }
  }
  for (const label of [
    "atlas",
    ...input.frames.map((frame) => frame.id)
  ]) {
    const value = dimensions[label];
    if (value?.colorType !== 6) {
      throw new Error(
        `${label} must be an RGBA PNG; received color type ${value?.colorType ?? "missing"}`
      );
    }
  }

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const result = await page.evaluate(
      async (value) => {
        const atlas = await decode(value.atlas);
        const atlasCanvas = document.createElement("canvas");
        atlasCanvas.width = atlas.naturalWidth;
        atlasCanvas.height = atlas.naturalHeight;
        const atlasContext = requiredContext(atlasCanvas);
        atlasContext.drawImage(atlas, 0, 0);
        const atlasPixels = atlasContext.getImageData(
          0,
          0,
          atlasCanvas.width,
          atlasCanvas.height
        ).data;

        for (const candidate of value.frames) {
          const image = await decode(candidate.png);
          if (
            image.naturalWidth !== candidate.frame.width ||
            image.naturalHeight !== candidate.frame.height
          ) {
            return {
              matchedFrames: 0,
              transparentGuardPixels: 0,
              error:
                `${candidate.id} dimensions do not match atlas frame`
            };
          }
          const canvas = document.createElement("canvas");
          canvas.width = image.naturalWidth;
          canvas.height = image.naturalHeight;
          const context = requiredContext(canvas);
          context.drawImage(image, 0, 0);
          const pixels = context.getImageData(
            0,
            0,
            canvas.width,
            canvas.height
          ).data;
          for (let y = 0; y < canvas.height; y += 1) {
            for (let x = 0; x < canvas.width; x += 1) {
              const inGuard =
                x < value.transparentGuardPixels ||
                y < value.transparentGuardPixels ||
                x >=
                  canvas.width - value.transparentGuardPixels ||
                y >=
                  canvas.height - value.transparentGuardPixels;
              if (!inGuard) continue;
              const offset = (y * canvas.width + x) * 4;
              if (
                pixels[offset] !== 0 ||
                pixels[offset + 1] !== 0 ||
                pixels[offset + 2] !== 0 ||
                pixels[offset + 3] !== 0
              ) {
                return {
                  matchedFrames: 0,
                  transparentGuardPixels: 0,
                  error:
                    `${candidate.id} transparent guard is dirty at ${x},${y}`
                };
              }
            }
          }
          for (let y = 0; y < candidate.frame.height; y += 1) {
            for (let x = 0; x < candidate.frame.width; x += 1) {
              const sourceOffset =
                (y * candidate.frame.width + x) * 4;
              const atlasOffset =
                ((candidate.frame.y + y) * atlasCanvas.width +
                  candidate.frame.x +
                  x) *
                4;
              for (let channel = 0; channel < 4; channel += 1) {
                if (
                  pixels[sourceOffset + channel] !==
                  atlasPixels[atlasOffset + channel]
                ) {
                  return {
                    matchedFrames: 0,
                    transparentGuardPixels: 0,
                    error:
                      `${candidate.id} differs from atlas at ${x},${y}, channel ${channel}`
                  };
                }
              }
            }
          }
        }
        return {
          matchedFrames: value.frames.length,
          transparentGuardPixels:
            value.transparentGuardPixels,
          error: null
        };

        function decode(base64: string): Promise<HTMLImageElement> {
          return new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () =>
              reject(new Error("PNG failed to decode"));
            image.src = `data:image/png;base64,${base64}`;
          });
        }

        function requiredContext(
          canvas: HTMLCanvasElement
        ): CanvasRenderingContext2D {
          const context = canvas.getContext("2d", {
            willReadFrequently: true
          });
          if (!context) {
            throw new Error("Canvas 2D is unavailable");
          }
          return context;
        }
      },
      {
        atlas: input.atlas.toString("base64"),
        transparentGuardPixels:
          input.transparentGuardPixels,
        frames: input.frames.map((frame) => ({
          id: frame.id,
          png: frame.bytes.toString("base64"),
          frame: frame.frame
        }))
      }
    );
    if (result.error) throw new Error(result.error);
    return {
      matchedFrames: result.matchedFrames,
      transparentGuardPixels:
        result.transparentGuardPixels,
      dimensions
    };
  } finally {
    await browser.close();
  }
}
