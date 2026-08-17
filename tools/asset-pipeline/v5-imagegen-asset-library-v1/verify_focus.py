#!/usr/bin/env python3
"""Focused per-asset alpha, chroma, margin and small-size checks."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image


def report(body_path: Path, shadow_path: Path, preview_224: Path, preview_56: Path) -> dict:
    body = Image.open(body_path).convert("RGBA")
    shadow = Image.open(shadow_path).convert("RGBA")
    p224 = Image.open(preview_224).convert("RGBA")
    p56 = Image.open(preview_56).convert("RGBA")
    alpha = body.getchannel("A")
    bbox = alpha.getbbox()
    if bbox is None:
        raise ValueError("body has no visible pixels")
    left, top, right, bottom = bbox
    pixels = list(body.getdata())
    visible = [pixel for pixel in pixels if pixel[3] > 0]
    green_spill = sum(
        1
        for r, g, b, a in visible
        if g > 190 and g > r * 1.35 and g > b * 1.35
    )
    fringe_green = sum(
        1
        for r, g, b, a in visible
        if a < 220 and g > 170 and g > r * 1.3 and g > b * 1.3
    )
    transparent_rgb_nonzero = sum(
        1 for r, g, b, a in pixels if a == 0 and (r != 0 or g != 0 or b != 0)
    )
    alpha_56 = Image.open(preview_56).convert("RGB")
    corner_samples = [body.getpixel(point) for point in ((0, 0), (1023, 0), (0, 1023), (1023, 1023))]
    checks = {
        "body_rgba_1024": body.size == (1024, 1024),
        "shadow_rgba_1024": shadow.size == (1024, 1024),
        "preview_224": p224.size == (224, 224),
        "preview_56": p56.size == (56, 56),
        "transparent_corners": all(pixel[3] == 0 for pixel in corner_samples),
        "green_spill_zero": green_spill == 0,
        "green_fringe_zero": fringe_green == 0,
        "transparent_rgb_zero": transparent_rgb_nonzero == 0,
        "margin_left": left >= 32,
        "margin_top": top >= 32,
        "margin_right": right <= 992,
        "margin_bottom": bottom <= 992,
        "bbox_readable_at_56": (right - left) >= 20 and (bottom - top) >= 16,
        "preview_56_nonflat": len(set(alpha_56.getdata())) > 12,
    }
    return {
        "body": str(body_path),
        "shadow": str(shadow_path),
        "preview224": str(preview_224),
        "preview56": str(preview_56),
        "body_bbox": {"left": left, "top": top, "right": right, "bottom": bottom},
        "body_margins": {"left": left, "top": top, "right": 1024 - right, "bottom": 1024 - bottom},
        "green_spill_pixels": green_spill,
        "green_fringe_pixels": fringe_green,
        "transparent_rgb_nonzero_pixels": transparent_rgb_nonzero,
        "checks": checks,
        "pass": all(checks.values()),
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--body", type=Path, required=True)
    parser.add_argument("--shadow", type=Path, required=True)
    parser.add_argument("--preview-224", type=Path, required=True)
    parser.add_argument("--preview-56", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    result = report(args.body, args.shadow, args.preview_224, args.preview_56)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, indent=2))
    if not result["pass"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
