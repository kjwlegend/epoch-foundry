#!/usr/bin/env python3
"""Create a deterministic, separate soft contact shadow from an opaque body alpha."""

from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter


def build_shadow(body_path: Path, output_path: Path) -> None:
    body = Image.open(body_path).convert("RGBA")
    alpha = body.getchannel("A")
    bbox = alpha.getbbox()
    if bbox is None:
        raise ValueError(f"body has no non-transparent pixels: {body_path}")

    left, top, right, bottom = bbox
    width = right - left
    height = bottom - top
    center_x = (left + right) / 2
    shadow_width = max(32, width * 0.86)
    shadow_height = max(16, height * 0.16)
    center_y = bottom - height * 0.035

    mask = Image.new("L", body.size, 0)
    draw = ImageDraw.Draw(mask)
    ellipse = (
        center_x - shadow_width / 2,
        center_y - shadow_height / 2,
        center_x + shadow_width / 2,
        center_y + shadow_height / 2,
    )
    draw.ellipse(ellipse, fill=112)
    mask = mask.filter(ImageFilter.GaussianBlur(radius=max(4, width * 0.018)))

    shadow = Image.new("RGBA", body.size, (0, 0, 0, 0))
    shadow.putalpha(mask)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    shadow.save(output_path, "PNG", optimize=False)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--body", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    build_shadow(args.body, args.out)


if __name__ == "__main__":
    main()
