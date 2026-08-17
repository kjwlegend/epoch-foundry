#!/usr/bin/env python3
"""Pack the Phase 1 current-runtime categorical asset library.

This is intentionally a small, deterministic packer. It publishes only the
current-runtime families named by the integrator lease; V5 candidate families
remain source evidence and are not silently promoted. Every family gets its
own body sheet and (where authored) contact-shadow sheet. The old mixed
global outputs are copied into a superseded evidence directory before the
categorical root index is replaced.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont


SOURCE_REL = Path("assets/source/sprites/v5-imagegen-asset-library-v1")
ATLAS_REL = Path("assets/generated/atlases/atlas.sprite.v5-imagegen-asset-library-v1")
PLAN_REL = SOURCE_REL / "reports/atlas-plan.json"
CURRENT_QA_REL = SOURCE_REL / "qa/current-runtime-contact-sheet-1920x1080.png"
ACTIVE_CATEGORIES = (
    "resource-nodes",
    "material-items-raw",
    "extraction-buildings",
    "logistics",
    "facilities",
    "surface-world",
)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def rel(repo: Path, path: Path | None) -> str | None:
    return path.relative_to(repo).as_posix() if path else None


def source_path(source_root: Path, *candidates: str | None) -> Path | None:
    for candidate in candidates:
        if not candidate:
            continue
        path = source_root / candidate
        if path.is_file():
            return path
    return None


def record(
    category: str,
    stable: str,
    canonical: str,
    role: str,
    kind: str,
    master: str,
    shadow: str | None = None,
    *,
    content_asset_set: str | None = None,
    chroma: str | None = None,
    preview224: str | None = None,
    preview56: str | None = None,
    visual_variant: str | None = None,
    legacy_alias: str = "none",
    provenance: str = "accepted source candidate in the current-runtime freeze lease",
    pivot: str | None = None,
) -> dict[str, Any]:
    return {
        "category": category,
        "stableAssetId": stable,
        "canonicalId": canonical,
        "contentAssetSetId": content_asset_set,
        "role": role,
        "kind": kind,
        "master": master,
        "shadow": shadow,
        "chroma": chroma,
        "preview224": preview224,
        "preview56": preview56,
        "visualVariant": visual_variant or role,
        "legacyAliasRelationship": legacy_alias,
        "provenance": provenance,
        "pivot": pivot,
        "currentAuthority": True,
    }


def active_records() -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    for name in ("forest", "coal-layer", "iron-surface", "copper-vein", "gold-surface", "gold-deep"):
        slug = f"asset-world-resource-node-{name}"
        records.append(record(
            "resource-nodes",
            f"asset.world.resource-node.{name}",
            f"resource-node.{name}",
            "body",
            "resource-node",
            f"masters/resources/asset.world.resource-node.{name}.body.png",
            f"masters/resources/asset.world.resource-node.{name}.contact-shadow.png",
            content_asset_set=f"asset.world.resource-node.{name}",
            chroma=f"sources/chroma/{slug}.chroma.png",
            preview224=f"previews/224/{slug}-224.png",
            preview56=f"previews/56/{slug}-56-on-ground.png",
            visual_variant="resource-node",
            legacy_alias="canonical resource-node assetSetId",
            provenance="accepted current resource-node source bytes; six-node Content catalog mapping",
            pivot="visual ground center / bottom center",
        ))

    for name in ("wood", "iron-ore", "copper-ore", "coal", "gold-ore", "wood-plank"):
        for role in ("icon", "world"):
            stem = f"asset.item.{name}.{role}"
            records.append(record(
                "material-items-raw",
                stem,
                f"item.{name}",
                role,
                "item-icon" if role == "icon" else "item-world",
                f"masters/items/{stem}.body.png",
                f"masters/items/{stem}.contact-shadow.png" if role == "world" else None,
                content_asset_set=f"asset.item.{name}.{role}",
                chroma=f"sources/chroma/items-ui/{stem}.chroma.png",
                preview224=f"previews/224/items-ui/{stem}-224.png",
                preview56=f"previews/56/items-ui/{stem}-56.png",
                visual_variant=role,
                legacy_alias="Content item iconAssetId/worldAssetId",
                provenance="items-ui handoff P0 material pair; current Content item ID",
                pivot="icon center" if role == "icon" else "cargo ground center",
            ))

    extraction = (
        ("extractor", "building.extractor", "asset.building.extractor", "asset.building.extractor.basic"),
        ("forestry", "building.extractor.forestry", "asset.building.extractor.forestry", "asset.building.extractor.forestry"),
        ("surface-mine", "building.extractor.surface-mine", "asset.building.extractor.surface-mine", "asset.building.extractor.surface-mine"),
        ("deep-mine", "building.extractor.deep-mine", "asset.building.extractor.deep-mine", "asset.building.extractor.deep-mine"),
    )
    for name, canonical, stable, content_asset_set in extraction:
        records.append(record(
            "extraction-buildings",
            stable,
            canonical,
            "body",
            "building",
            f"masters/buildings/extraction/{stable}.body.png",
            f"masters/buildings/extraction/{stable}.contact-shadow.png",
            content_asset_set=content_asset_set,
            chroma=f"sources/chroma/world-buildings/{stable}.chroma.png",
            preview224=f"previews/224/world-buildings/{stable}-224.png",
            preview56=f"previews/56/world-buildings/{stable}-56.png",
            visual_variant=name,
            legacy_alias=(
                "Content building.extractor assetSetId asset.building.extractor.basic; source stable ID is asset.building.extractor"
                if name == "extractor" else "Content building assetSetId"
            ),
            provenance="world-buildings extraction handoff; four current extractor source candidates",
            pivot="footprint center / bottom center",
        ))

    for variant in ("straight", "corner", "merge", "opposed"):
        stable = f"asset.building.transport-belt.{variant}"
        records.append(record(
            "logistics",
            stable,
            "building.belt",
            "body",
            "building-topology",
            f"masters/buildings/logistics/{stable}.body.png",
            f"masters/buildings/logistics/{stable}.contact-shadow.png",
            content_asset_set="asset.building.transport-belt",
            chroma=f"sources/chroma/world-buildings/{stable}.chroma.png",
            preview224=f"previews/224/world-buildings/{stable}-224.png",
            preview56=f"previews/56/world-buildings/{stable}-56.png",
            visual_variant=variant,
            legacy_alias="Content building.belt assetSetId; topology is a non-authoritative visual variant",
            provenance="world-buildings logistics handoff; current belt topology only",
            pivot="footprint center",
        ))

    facilities = (
        ("asset.building.processor.material-converter", "building.processor.material-converter", "asset.building.processor.material-converter"),
        ("asset.building.hub", "building.hub", "asset.building.facility.research-core"),
        ("asset.settlement.mvp.outpost-01", "settlement.mvp.outpost-01", None),
    )
    for stable, canonical, content_asset_set in facilities:
        stem = stable
        records.append(record(
            "facilities",
            stable,
            canonical,
            "body",
            "facility",
            f"masters/buildings/facilities/{stem}.body.png",
            f"masters/buildings/facilities/{stem}.contact-shadow.png",
            content_asset_set=content_asset_set,
            chroma=f"sources/chroma/hq-facilities/{stem}.chroma.png",
            preview224=f"previews/224/hq-facilities/{stem.replace('.', '-')}-224.png",
            preview56=f"previews/56/hq-facilities/{stem.replace('.', '-')}-56-on-ground.png",
            visual_variant="hub-core" if canonical == "building.hub" else "base",
            legacy_alias=(
                "Content assetSetId asset.building.facility.research-core; source hub bytes are byte-identical to Fireseed continuity body/shadow; HQ family remains deferred"
                if canonical == "building.hub" else
                "Content building assetSetId" if content_asset_set else
                "MVP settlement ID has no Content assetSetId; presentation source key"
            ),
            provenance=(
                "accepted hq-facilities processor source candidate"
                if canonical == "building.processor.material-converter" else
                "current hub source alias with explicit Fireseed byte-equivalence evidence"
                if canonical == "building.hub" else
                "accepted hq-facilities outpost source candidate"
            ),
            pivot="footprint center / bottom center",
        ))

    surface = (
        ("asset.surface.warm-ground-base", "warm-ground-base"),
        ("asset.surface.warm-ground-wear", "warm-ground-wear"),
        ("asset.surface.shoreline", "shoreline"),
        ("asset.surface.dirt-path-straight", "dirt-path-straight"),
        ("asset.surface.dirt-path-corner", "dirt-path-corner"),
        ("asset.surface.dirt-path-end", "dirt-path-end"),
        ("asset.surface.dirt-path-tee", "dirt-path-tee"),
        ("asset.surface.dirt-path-cross", "dirt-path-cross"),
        ("asset.surface.dry-grass-small", "dry-grass-small"),
        ("asset.surface.stone-chip", "stone-chip"),
        ("asset.surface.soil-fracture", "soil-fracture"),
    )
    for stable, name in surface:
        records.append(record(
            "surface-world",
            stable,
            stable,
            "body",
            "surface-presentation",
            f"masters/surface/{stable}.body.png",
            f"masters/surface/{stable}.contact-shadow.png" if name in ("dry-grass-small", "stone-chip", "soil-fracture") else None,
            content_asset_set=None,
            chroma=f"sources/chroma/world-buildings/{stable}.chroma.png",
            preview224=f"previews/224/world-buildings/{stable}-224.png",
            preview56=f"previews/56/world-buildings/{stable}-56.png",
            visual_variant=name,
            legacy_alias="presentation-only source key; no Content/domain authority",
            provenance="world-buildings surface handoff; accepted current presentation component",
            pivot="tile center; no domain grid authority",
        ))
    return records


def load_rgba(path: Path) -> Image.Image:
    return Image.open(path).convert("RGBA")


def fit_content(source: Image.Image, size: int) -> Image.Image:
    output = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    source = source.copy()
    source.thumbnail((size, size), Image.Resampling.LANCZOS)
    output.alpha_composite(source, ((size - source.width) // 2, (size - source.height) // 2))
    return output


def body_quality(path: Path, repo: Path | None = None) -> dict[str, Any]:
    image = load_rgba(path)
    alpha = image.getchannel("A")
    bbox = alpha.getbbox()
    pixels = list(image.getdata())
    visible = [pixel for pixel in pixels if pixel[3] > 0]
    green = sum(1 for r, g, b, _ in visible if g > 190 and g > r * 1.35 and g > b * 1.35)
    transparent_rgb = sum(1 for r, g, b, a in pixels if a == 0 and (r or g or b))
    checks = {
        "rgba1024": image.size == (1024, 1024),
        "hasAlphaBBox": bbox is not None,
        "transparentCorners": all(image.getpixel(point)[3] == 0 for point in ((0, 0), (image.width - 1, 0), (0, image.height - 1), (image.width - 1, image.height - 1))),
        "greenSpillZero": green == 0,
        "transparentRgbZero": transparent_rgb == 0,
        "readableBBox": bbox is not None and bbox[2] - bbox[0] >= 8 and bbox[3] - bbox[1] >= 8,
    }
    return {
        "path": str(path.relative_to(repo)) if repo else str(path),
        "sha256": sha256(path),
        "size": list(image.size),
        "bbox": list(bbox) if bbox else None,
        "greenSpillPixels": green,
        "transparentRgbNonzeroPixels": transparent_rgb,
        "checks": checks,
        "pass": all(checks.values()),
    }


def font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for candidate in ("/System/Library/Fonts/Menlo.ttc", "/System/Library/Fonts/SFNS.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):
        if Path(candidate).exists():
            return ImageFont.truetype(candidate, size)
    return ImageFont.load_default()


def checker(size: int) -> Image.Image:
    image = Image.new("RGBA", (size, size), (236, 226, 205, 255))
    draw = ImageDraw.Draw(image)
    tile = max(4, size // 8)
    for y in range(0, size, tile):
        for x in range(0, size, tile):
            if ((x // tile) + (y // tile)) % 2:
                draw.rectangle((x, y, x + tile - 1, y + tile - 1), fill=(220, 205, 182, 255))
    return image


def backup_old_global(atlas_root: Path, repo: Path) -> dict[str, str]:
    names = ("body@1x.png", "contact-shadow@1x.png", "atlas-frame-data.json", "hash-ledger.json", "qa-report.json")
    backup_root = atlas_root / "superseded-mixed-global"
    backup_root.mkdir(parents=True, exist_ok=True)
    backed_up: dict[str, str] = {}
    for name in names:
        source = atlas_root / name
        target = backup_root / name
        if source.is_file() and not target.exists():
            shutil.copy2(source, target)
            backed_up[name] = rel(repo, target) or str(target)
    # The old root QA board belongs to the superseded mixed atlas as well. Keep
    # an exact copy under the evidence directory, then clear the ambiguous root
    # location so only categorical families remain active on disk.
    old_qa = atlas_root / "qa"
    if old_qa.is_dir():
        backup_qa = backup_root / "qa"
        backup_qa.mkdir(parents=True, exist_ok=True)
        for source in sorted(old_qa.rglob("*")):
            if not source.is_file():
                continue
            target = backup_qa / source.relative_to(old_qa)
            target.parent.mkdir(parents=True, exist_ok=True)
            if not target.exists():
                shutil.copy2(source, target)
            source.unlink()
        for directory in sorted((path for path in old_qa.rglob("*") if path.is_dir()), reverse=True):
            directory.rmdir()
        old_qa.rmdir()
        backed_up["qa/"] = rel(repo, backup_qa) or str(backup_qa)
    for name in ("body@1x.png", "contact-shadow@1x.png"):
        active = atlas_root / name
        if active.is_file() and (backup_root / name).is_file():
            active.unlink()
    return backed_up


def pack_category(repo: Path, source_root: Path, atlas_root: Path, plan: dict[str, Any], records: list[dict[str, Any]]) -> dict[str, Any]:
    category = plan["category"]
    cell = int(plan["cell"])
    padding = int(plan["padding"])
    extrusion = int(plan["extrusion"])
    canvas_w, canvas_h = plan.get("maxAtlasCanvas", [1024, 1024])
    cols = canvas_w // cell
    capacity = cols * (canvas_h // cell)
    if capacity != int(plan["maxCapacity"]):
        raise ValueError(f"{category}: plan capacity mismatch")
    if len(records) > capacity:
        raise ValueError(f"{category}: {len(records)} frames exceed {capacity}")
    category_root = atlas_root / category
    (category_root / "qa").mkdir(parents=True, exist_ok=True)
    body_atlas = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    shadow_atlas = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    frames: list[dict[str, Any]] = []
    source_qa: list[dict[str, Any]] = []
    for index, item in enumerate(records):
        master = source_path(source_root, item["master"])
        if master is None:
            raise FileNotFoundError(f"missing source master: {item['master']}")
        shadow = source_path(source_root, item["shadow"]) if item["shadow"] else None
        if item["shadow"] and shadow is None:
            raise FileNotFoundError(f"missing contact shadow: {item['shadow']}")
        row, col = divmod(index, cols)
        cell_rect = {"x": col * cell, "y": row * cell, "w": cell, "h": cell}
        frame_size = 56 if item["kind"] == "item-icon" else cell - 2 * padding - 2 * extrusion
        body = fit_content(load_rgba(master), frame_size)
        offset = (cell - frame_size) // 2
        body_atlas.alpha_composite(body, (cell_rect["x"] + offset, cell_rect["y"] + offset))
        frame_rect = {"x": cell_rect["x"] + offset, "y": cell_rect["y"] + offset, "w": frame_size, "h": frame_size}
        shadow_rect = None
        if shadow is not None:
            shadow_image = fit_content(load_rgba(shadow), cell - 2 * padding - 2 * extrusion)
            shadow_offset = (cell - shadow_image.width) // 2
            shadow_atlas.alpha_composite(shadow_image, (cell_rect["x"] + shadow_offset, cell_rect["y"] + shadow_offset))
            shadow_rect = {"x": cell_rect["x"] + shadow_offset, "y": cell_rect["y"] + shadow_offset, "w": shadow_image.width, "h": shadow_image.height}
        source_qa.append(body_quality(master, repo))
        frames.append({
            "frameId": f"{item['stableAssetId']}.{item['role']}",
            "stableAssetId": item["stableAssetId"],
            "canonicalId": item["canonicalId"],
            "contentAssetSetId": item["contentAssetSetId"],
            "category": category,
            "variant": item["visualVariant"],
            "role": item["role"],
            "kind": item["kind"],
            "cellRect": cell_rect,
            "frameRect": frame_rect,
            "contactShadowFrameRect": shadow_rect,
            "padding": padding,
            "extrusion": extrusion,
            "pivot": item["pivot"] or plan["pivot"],
            "sourceMaster": rel(repo, master),
            "shadowMaster": rel(repo, shadow),
            "sourceChroma": rel(repo, source_path(source_root, item["chroma"]) if item["chroma"] else None),
            "preview224": rel(repo, source_path(source_root, item["preview224"]) if item["preview224"] else None),
            "preview56": rel(repo, source_path(source_root, item["preview56"]) if item["preview56"] else None),
            "contentHash": sha256(master),
            "shadowHash": sha256(shadow) if shadow else None,
            "packedFrameHash": hashlib.sha256(body.tobytes()).hexdigest(),
            "visualVariant": item["visualVariant"],
            "legacyAliasRelationship": item["legacyAliasRelationship"],
            "provenance": item["provenance"],
            "currentAuthority": True,
        })
    body_path = category_root / "body@1x.png"
    shadow_path = category_root / "contact-shadow@1x.png"
    body_atlas.save(body_path, "PNG", optimize=False)
    shadow_atlas.save(shadow_path, "PNG", optimize=False)
    frame_data = {
        "schemaVersion": 3,
        "atlasId": plan["id"],
        "category": category,
        "currentRuntimePublication": True,
        "canvas": [canvas_w, canvas_h],
        "cell": cell,
        "padding": padding,
        "extrusion": extrusion,
        "maxCapacity": int(plan["maxCapacity"]),
        "reservedSlots": int(plan["maxCapacity"]) - len(frames),
        "body": rel(repo, body_path),
        "contactShadow": rel(repo, shadow_path),
        "frames": frames,
    }
    frame_path = category_root / "frame-data.json"
    frame_path.write_text(json.dumps(frame_data, indent=2) + "\n", encoding="utf-8")
    ledger = {
        "schemaVersion": 1,
        "atlasId": plan["id"],
        "algorithm": "sha256",
        "bodyAtlas": sha256(body_path),
        "contactShadowAtlas": sha256(shadow_path),
        "frames": [
            {
                "frameId": frame["frameId"],
                "sourceMaster": frame["sourceMaster"],
                "shadowMaster": frame["shadowMaster"],
                "contentHash": frame["contentHash"],
                "shadowHash": frame["shadowHash"],
                "packedFrameHash": frame["packedFrameHash"],
            }
            for frame in frames
        ],
    }
    ledger_path = category_root / "hash-ledger.json"
    ledger_path.write_text(json.dumps(ledger, indent=2) + "\n", encoding="utf-8")
    report = {
        "atlasId": plan["id"],
        "category": category,
        "currentRuntimePublication": True,
        "canvas": [canvas_w, canvas_h],
        "cell": cell,
        "padding": padding,
        "extrusion": extrusion,
        "frames": len(frames),
        "reservedSlots": int(plan["maxCapacity"]) - len(frames),
        "body": rel(repo, body_path),
        "contactShadow": rel(repo, shadow_path),
        "frameData": rel(repo, frame_path),
        "hashLedger": rel(repo, ledger_path),
        "sourceQuality": source_qa,
        "pass": all(entry["pass"] for entry in source_qa),
    }
    (category_root / "qa-report.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    return {"plan": plan, "category": category, "frames": frames, "body": rel(repo, body_path), "contactShadow": rel(repo, shadow_path), "frameData": rel(repo, frame_path), "hashLedger": rel(repo, ledger_path), "report": report}


def draw_entry(board: Image.Image, entry: dict[str, Any], x: int, y: int, width: int, height: int, repo: Path) -> None:
    draw = ImageDraw.Draw(board)
    draw.rectangle((x, y, x + width - 1, y + height - 1), fill=(236, 235, 223, 255), outline=(112, 123, 112, 255))
    master = repo / entry["sourceMaster"]
    shadow = repo / entry["shadowMaster"] if entry.get("shadowMaster") else None
    if master.is_file():
        image = checker(min(84, height - 30))
        if shadow and shadow.is_file():
            image.alpha_composite(load_rgba(shadow).resize(image.size, Image.Resampling.LANCZOS))
        image.alpha_composite(load_rgba(master).resize(image.size, Image.Resampling.LANCZOS))
        board.alpha_composite(image, (x + 4, y + 4))
    stable_parts = entry["stableAssetId"].split(".")
    short_stable = ".".join(stable_parts[-2:]) if len(stable_parts) > 1 else entry["stableAssetId"]
    if entry["category"] == "resource-nodes":
        short_stable = f"node.{stable_parts[-1]}"
    elif entry["category"] == "extraction-buildings":
        short_stable = f"extractor.{entry['variant']}"
    elif entry["category"] == "logistics":
        short_stable = f"belt.{entry['variant']}"
    label = short_stable[:22]
    canonical = entry["canonicalId"].split(".")[-1][:22]
    draw.text((x + 3, y + height - 22), label, font=font(7), fill=(34, 45, 38, 255))
    draw.text((x + 3, y + height - 11), canonical, font=font(7), fill=(78, 89, 81, 255))


def build_contact_sheet(repo: Path, output: Path, frames: list[dict[str, Any]]) -> None:
    board = Image.new("RGBA", (1920, 1080), (17, 27, 24, 255))
    draw = ImageDraw.Draw(board)
    draw.text((24, 12), "Epoch Foundry V5 ImageGen Asset Library — CURRENT RUNTIME FREEZE", font=font(22), fill=(236, 243, 234, 255))
    draw.text((24, 38), "[CURRENT RUNTIME FACT] current playable source candidates only · body/contact-shadow pairs · no Runtime/Web integration claim", font=font(11), fill=(171, 197, 181, 255))
    grouped: dict[str, list[dict[str, Any]]] = {category: [] for category in ACTIVE_CATEGORIES}
    for frame in frames:
        grouped.setdefault(frame["category"], []).append(frame)
    panel_w, panel_h = 632, 505
    for index, category in enumerate(ACTIVE_CATEGORIES):
        panel_x = 18 + (index % 3) * 642
        panel_y = 64 + (index // 3) * 510
        draw.rectangle((panel_x, panel_y, panel_x + panel_w - 1, panel_y + panel_h - 1), fill=(35, 54, 46, 255), outline=(89, 119, 99, 255))
        draw.text((panel_x + 10, panel_y + 8), f"{category} · {len(grouped.get(category, []))} frames", font=font(13), fill=(227, 239, 224, 255))
        entries = sorted(grouped.get(category, []), key=lambda item: item["frameId"])
        tile_w, tile_h = 122, 116
        for item_index, entry in enumerate(entries):
            row, col = divmod(item_index, 5)
            draw_entry(board, entry, panel_x + 8 + col * tile_w, panel_y + 34 + row * tile_h, tile_w - 6, tile_h - 6, repo)
    output.parent.mkdir(parents=True, exist_ok=True)
    board.save(output, "PNG", optimize=False)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo-root", type=Path, required=True)
    args = parser.parse_args()
    repo = args.repo_root.resolve()
    source_root = repo / SOURCE_REL
    atlas_root = repo / ATLAS_REL
    atlas_root.mkdir(parents=True, exist_ok=True)
    backups = backup_old_global(atlas_root, repo)
    plan = json.loads((repo / PLAN_REL).read_text(encoding="utf-8"))
    plan_by_category = {item["category"]: item for item in plan["atlases"] if item.get("currentRuntimePublication") is True}
    records = active_records()
    if set(plan_by_category) != set(ACTIVE_CATEGORIES):
        raise ValueError(f"atlas plan active categories mismatch: {sorted(plan_by_category)}")
    grouped: dict[str, list[dict[str, Any]]] = {category: [] for category in ACTIVE_CATEGORIES}
    for item in records:
        grouped[item["category"]].append(item)
    results = []
    for category in ACTIVE_CATEGORIES:
        ordered = sorted(grouped[category], key=lambda item: (item["stableAssetId"], item["role"]))
        results.append(pack_category(repo, source_root, atlas_root, plan_by_category[category], ordered))
    frames = [frame for result in results for frame in result["frames"]]
    root_frame_data = {
        "schemaVersion": 3,
        "assetLibraryId": "atlas.sprite.v5-imagegen-asset-library-v1",
        "publicationPhase": "phase-1-current-runtime-freeze",
        "categorical": True,
        "mixedGlobalAtlas": {"status": "superseded", "evidenceDir": rel(repo, atlas_root / "superseded-mixed-global"), "backedUp": backups},
        "atlases": [
            {key: result[key] for key in ("category", "body", "contactShadow", "frameData", "hashLedger")}
            for result in results
        ],
        "frames": frames,
    }
    (atlas_root / "atlas-frame-data.json").write_text(json.dumps(root_frame_data, indent=2) + "\n", encoding="utf-8")
    root_ledger = {
        "schemaVersion": 1,
        "algorithm": "sha256",
        "publicationPhase": "phase-1-current-runtime-freeze",
        "categorical": True,
        "atlases": [
            {"category": result["category"], "bodyAtlas": sha256(repo / result["body"]), "contactShadowAtlas": sha256(repo / result["contactShadow"])}
            for result in results
        ],
    }
    (atlas_root / "hash-ledger.json").write_text(json.dumps(root_ledger, indent=2) + "\n", encoding="utf-8")
    build_contact_sheet(repo, repo / CURRENT_QA_REL, frames)
    report = {
        "publicationPhase": "phase-1-current-runtime-freeze",
        "activeCategories": list(ACTIVE_CATEGORIES),
        "frameCount": len(frames),
        "backedUpSupersededMixedGlobal": backups,
        "atlases": [{"category": result["category"], "frames": len(result["frames"]), "reservedSlots": result["report"]["reservedSlots"], "pass": result["report"]["pass"]} for result in results],
        "currentRuntimeContactSheet": rel(repo, repo / CURRENT_QA_REL),
        "pass": all(result["report"]["pass"] for result in results),
    }
    (atlas_root / "qa-report.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"categories": len(results), "frames": len(frames), "pass": report["pass"], "supersededMixedGlobal": backups}, indent=2))
    if not report["pass"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
