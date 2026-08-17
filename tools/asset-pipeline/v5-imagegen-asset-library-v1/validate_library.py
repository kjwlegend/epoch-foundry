#!/usr/bin/env python3
"""Run the proportionate Phase 1 local publication checks.

Checks are intentionally bounded to source alpha hygiene, atlas dimensions,
frame/cell containment, crop overlap, body/shadow pairing, and manifest/hash
parity. This is not the full WS-09 accessibility/performance matrix.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
from typing import Any

from PIL import Image


ACTIVE = ("resource-nodes", "material-items-raw", "extraction-buildings", "logistics", "facilities", "surface-world")


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def rect_tuple(rect: dict[str, int]) -> tuple[int, int, int, int]:
    return (rect["x"], rect["y"], rect["x"] + rect["w"], rect["y"] + rect["h"])


def intersection(a: tuple[int, int, int, int], b: tuple[int, int, int, int]) -> int:
    return max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[1], b[1]))


def source_check(repo: Path, frame: dict[str, Any]) -> dict[str, Any]:
    path = repo / frame["sourceMaster"]
    image = Image.open(path).convert("RGBA")
    alpha = image.getchannel("A")
    bbox = alpha.getbbox()
    pixels = list(image.getdata())
    visible = [pixel for pixel in pixels if pixel[3] > 0]
    green = sum(1 for r, g, b, _ in visible if g > 190 and g > r * 1.35 and g > b * 1.35)
    transparent_rgb = sum(1 for r, g, b, a in pixels if a == 0 and (r or g or b))
    checks = {
        "sourceExists": path.is_file(),
        "rgba1024": image.size == (1024, 1024),
        "hasAlphaBBox": bbox is not None,
        "transparentCorners": all(image.getpixel(point)[3] == 0 for point in ((0, 0), (image.width - 1, 0), (0, image.height - 1), (image.width - 1, image.height - 1))),
        "greenSpillZero": green == 0,
        "transparentRgbZero": transparent_rgb == 0,
    }
    if frame.get("shadowMaster"):
        shadow = repo / frame["shadowMaster"]
        checks["shadowExists"] = shadow.is_file()
        checks["shadowRgba1024"] = shadow.is_file() and Image.open(shadow).size == (1024, 1024)
    else:
        checks["shadowExists"] = True
    return {
        "frameId": frame["frameId"],
        "sourceMaster": frame["sourceMaster"],
        "contentHash": sha256(path),
        "bbox": list(bbox) if bbox else None,
        "greenSpillPixels": green,
        "transparentRgbNonzeroPixels": transparent_rgb,
        "checks": checks,
        "pass": all(checks.values()),
    }


def atlas_check(repo: Path, atlas: dict[str, Any]) -> dict[str, Any]:
    frame_data = json.loads((repo / atlas["frameData"]).read_text(encoding="utf-8"))
    body = Image.open(repo / atlas["body"]).convert("RGBA")
    shadow = Image.open(repo / atlas["contactShadow"]).convert("RGBA")
    frames = frame_data["frames"]
    frame_rects = [rect_tuple(frame["frameRect"]) for frame in frames]
    cell_rects = [rect_tuple(frame["cellRect"]) for frame in frames]
    containment = all(
        frame_rect[0] >= cell_rect[0]
        and frame_rect[1] >= cell_rect[1]
        and frame_rect[2] <= cell_rect[2]
        and frame_rect[3] <= cell_rect[3]
        for frame_rect, cell_rect in zip(frame_rects, cell_rects)
    )
    frame_overlap = sum(intersection(a, b) for index, a in enumerate(frame_rects) for b in frame_rects[index + 1:])
    cell_overlap = sum(intersection(a, b) for index, a in enumerate(cell_rects) for b in cell_rects[index + 1:])
    allowed = Image.new("1", body.size, 0)
    for rect in frame_rects:
        for y in range(rect[1], rect[3]):
            for x in range(rect[0], rect[2]):
                allowed.putpixel((x, y), 1)
    outside_body = sum(1 for pixel, inside in zip(body.getchannel("A").getdata(), allowed.getdata()) if pixel and not inside)
    shadow_rects = [rect_tuple(frame["contactShadowFrameRect"]) for frame in frames if frame.get("contactShadowFrameRect")]
    allowed_shadow = Image.new("1", shadow.size, 0)
    for rect in shadow_rects:
        for y in range(rect[1], rect[3]):
            for x in range(rect[0], rect[2]):
                allowed_shadow.putpixel((x, y), 1)
    outside_shadow = sum(1 for pixel, inside in zip(shadow.getchannel("A").getdata(), allowed_shadow.getdata()) if pixel and not inside)
    checks = {
        "canvas1024": body.size == (1024, 1024) and shadow.size == (1024, 1024),
        "frameCountMatches": len(frames) <= frame_data["maxCapacity"],
        "noFrameCrossesCell": containment,
        "frameCropOverlapPixels": frame_overlap == 0,
        "cellOverlapPixels": cell_overlap == 0,
        "bodyOutsideFrameAlphaPixels": outside_body == 0,
        "shadowOutsideFrameAlphaPixels": outside_shadow == 0,
        "separateBodyAndShadowSheets": atlas["body"] != atlas["contactShadow"],
        "bodyAtlasHash": sha256(repo / atlas["body"]) == json.loads((repo / atlas["hashLedger"]).read_text(encoding="utf-8"))["bodyAtlas"],
        "shadowAtlasHash": sha256(repo / atlas["contactShadow"]) == json.loads((repo / atlas["hashLedger"]).read_text(encoding="utf-8"))["contactShadowAtlas"],
    }
    return {
        "category": atlas["category"],
        "frameCount": len(frames),
        "frameCropOverlapPixels": frame_overlap,
        "cellOverlapPixels": cell_overlap,
        "bodyOutsideFrameAlphaPixels": outside_body,
        "shadowOutsideFrameAlphaPixels": outside_shadow,
        "checks": checks,
        "pass": all(checks.values()),
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo-root", type=Path, required=True)
    args = parser.parse_args()
    repo = args.repo_root.resolve()
    source_root = repo / "assets/source/sprites/v5-imagegen-asset-library-v1"
    atlas_root = repo / "assets/generated/atlases/atlas.sprite.v5-imagegen-asset-library-v1"
    manifest_path = repo / "assets/manifests/v5-imagegen-asset-library-v1.json"
    frame_data = json.loads((atlas_root / "atlas-frame-data.json").read_text(encoding="utf-8"))
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    source_results = [source_check(repo, frame) for frame in frame_data["frames"]]
    atlas_results = [atlas_check(repo, atlas) for atlas in manifest["categoricalAtlases"]]
    active_set = [atlas["category"] for atlas in manifest["categoricalAtlases"]]
    semantic_checks = {
        "activeCategoriesExact": active_set == list(ACTIVE),
        "noDeferredCategoryPublished": not set(active_set) & {"material-items-processed", "headquarters-eras", "functional-ui"},
        "resourceCountSix": len([frame for frame in frame_data["frames"] if frame["category"] == "resource-nodes"]) == 6,
        "extractionCountFour": len([frame for frame in frame_data["frames"] if frame["category"] == "extraction-buildings"]) == 4,
        "materialRawPairCountTwelve": len([frame for frame in frame_data["frames"] if frame["category"] == "material-items-raw"]) == 12,
        "oldMixedNotManifestReferenced": "superseded-mixed-global" not in json.dumps(manifest["categoricalAtlases"]),
    }
    hash_parity = {
        "manifestEntryCountMatchesRoot": len(manifest["entries"]) == len(frame_data["frames"]),
        "manifestEntryHashesMatchRoot": all(
            left["contentHash"] == right["contentHash"] and left["packedFrameHash"] == right["packedFrameHash"]
            for left, right in zip(manifest["entries"], frame_data["frames"])
        ),
    }
    report = {
        "scope": "Phase 1 current-runtime categorical publication boundary",
        "fullMatrix": False,
        "sourceAlphaAndHash": {"assets": source_results, "pass": all(item["pass"] for item in source_results)},
        "atlasCropOverlapAndHash": {"atlases": atlas_results, "pass": all(item["pass"] for item in atlas_results)},
        "semanticBoundary": {"checks": semantic_checks, "pass": all(semantic_checks.values())},
        "manifestHashParity": {"checks": hash_parity, "pass": all(hash_parity.values())},
        "pass": all((all(item["pass"] for item in source_results), all(item["pass"] for item in atlas_results), all(semantic_checks.values()), all(hash_parity.values()))),
    }
    (source_root / "qa/final-qa-report.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    (source_root / "reports/atlas-report.json").write_text(json.dumps({"publicationPhase": "phase-1-current-runtime-freeze", "activeCategories": ACTIVE, "atlases": atlas_results, "pass": report["pass"]}, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"pass": report["pass"], "sourceFrames": len(source_results), "atlases": len(atlas_results)}, indent=2))
    if not report["pass"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
