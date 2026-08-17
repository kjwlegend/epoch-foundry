#!/usr/bin/env python3
"""Build deterministic preview composites from body and contact-shadow masters."""

from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw


def checker(size: int) -> Image.Image:
    image = Image.new("RGBA", (size, size), (240, 225, 200, 255))
    draw = ImageDraw.Draw(image)
    tile = max(2, size // 14)
    for y in range(0, size, tile):
        for x in range(0, size, tile):
            if ((x // tile) + (y // tile)) % 2:
                draw.rectangle((x, y, x + tile - 1, y + tile - 1), fill=(231, 211, 180, 255))
    return image


def compose(body_path: Path, shadow_path: Path, output_path: Path, size: int) -> None:
    body = Image.open(body_path).convert("RGBA").resize((size, size), Image.Resampling.LANCZOS)
    shadow = Image.open(shadow_path).convert("RGBA").resize((size, size), Image.Resampling.LANCZOS)
    preview = checker(size)
    preview.alpha_composite(shadow)
    preview.alpha_composite(body)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    preview.save(output_path, "PNG", optimize=False)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--body", type=Path, required=True)
    parser.add_argument("--shadow", type=Path, required=True)
    parser.add_argument("--out-dir", type=Path, required=True)
    parser.add_argument("--name", required=True)
    parser.add_argument("--only", choices=("224", "56", "both"), default="both")
    args = parser.parse_args()
    if args.only in ("224", "both"):
        compose(args.body, args.shadow, args.out_dir / f"{args.name}-224.png", 224)
    if args.only in ("56", "both"):
        compose(args.body, args.shadow, args.out_dir / f"{args.name}-56-on-ground.png", 56)


if __name__ == "__main__":
    main()
