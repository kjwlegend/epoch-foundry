#!/usr/bin/env python3
"""Remove residual green chroma spill from antialiased RGBA edges."""

from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image


def clean(input_path: Path, output_path: Path) -> None:
    image = Image.open(input_path).convert("RGBA")
    pixels = list(image.getdata())
    cleaned = []
    for r, g, b, a in pixels:
        if a and a < 245 and g > 150 and g > r * 1.25 and g > b * 1.25:
            g = max(r, b)
        if not a:
            r = g = b = 0
        cleaned.append((r, g, b, a))
    image.putdata(cleaned)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    image.save(output_path, "PNG", optimize=False)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    clean(args.input, args.out)


if __name__ == "__main__":
    main()
