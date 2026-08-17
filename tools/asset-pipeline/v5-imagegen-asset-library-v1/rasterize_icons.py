#!/usr/bin/env python3
"""Normalize current SVG symbol renders to transparent RGBA icon masters."""

from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image


def normalize(input_path: Path, output_path: Path) -> None:
    image = Image.open(input_path).convert("L")
    output = Image.new("RGBA", image.size, (0, 0, 0, 0))
    output.putdata([(30, 36, 34, 255 - value) for value in image.getdata()])
    output.save(output_path, "PNG", optimize=False)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input-dir", type=Path, required=True)
    args = parser.parse_args()
    for input_path in sorted(args.input_dir.glob("*.png")):
        normalize(input_path, input_path)


if __name__ == "__main__":
    main()
