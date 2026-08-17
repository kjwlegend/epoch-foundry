#!/usr/bin/env python3
"""Write the Phase 1 ID ledger and AG-06 freeze handoff reports."""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
from collections import defaultdict
from pathlib import Path
from typing import Any


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def git_value(repo: Path, *args: str) -> str:
    try:
        return subprocess.check_output(["git", "-C", str(repo), *args], text=True).strip()
    except (OSError, subprocess.CalledProcessError):
        return "unavailable"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo-root", type=Path, required=True)
    args = parser.parse_args()
    repo = args.repo_root.resolve()
    source_root = repo / "assets/source/sprites/v5-imagegen-asset-library-v1"
    manifest_path = repo / "assets/manifests/v5-imagegen-asset-library-v1.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    entries = manifest["entries"]
    grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for entry in entries:
        grouped[entry["category"]].append(entry)
    branch = git_value(repo, "branch", "--show-current")
    head = git_value(repo, "rev-parse", "HEAD")
    active_categories = [atlas["category"] for atlas in manifest["categoricalAtlases"]]

    mapping = {
        "schemaVersion": 2,
        "publicationPhase": "phase-1-current-runtime-freeze",
        "runtimePublicationClaim": False,
        "authorityRule": "Content canonical IDs remain authority; source stable IDs and visual variants are explicit aliases only.",
        "mappings": [
            {
                "canonicalId": entry["canonicalId"],
                "contentAssetSetId": entry["contentAssetSetId"],
                "sourceStableAssetId": entry["stableAssetId"],
                "visualVariant": entry["visualVariant"],
                "legacyAliasRelationship": entry["legacyAliasRelationship"],
                "category": entry["category"],
                "role": entry["role"],
                "sourceMaster": entry["sourceMaster"],
                "shadowMaster": entry["shadowMaster"],
                "contentHash": entry["contentHash"],
                "shadowHash": entry["shadowHash"],
            }
            for entry in entries
        ],
        "explicitEquivalenceEvidence": [
            {
                "canonicalId": "building.hub",
                "contentAssetSetId": "asset.building.facility.research-core",
                "sourceStableAssetId": "asset.building.hub",
                "bodyByteEquivalentTo": "asset.headquarters.mvp.core-01.era.fireseed",
                "shadowByteEquivalentTo": "asset.headquarters.mvp.core-01.era.fireseed",
                "evidence": "sha256 equality of current source body/contact-shadow files; HQ family remains deferred",
            }
        ],
        "candidateOnly": manifest["candidateOnly"],
        "runtime": {"runtimeFilesChanged": False, "webSimContentChanged": False, "manifestIsAssetLibraryBoundary": True},
    }
    (source_root / "reports/public-id-mapping.json").write_text(json.dumps(mapping, indent=2) + "\n", encoding="utf-8")

    hash_records = []
    for entry in entries:
        for key, label in (("sourceMaster", "body source master"), ("shadowMaster", "contact-shadow source master")):
            if not entry.get(key):
                continue
            path = repo / entry[key]
            hash_records.append({"label": label, "stableAssetId": entry["stableAssetId"], "path": entry[key], "exists": path.is_file(), "sha256": sha256(path) if path.is_file() else None})
    for atlas in manifest["categoricalAtlases"]:
        for key, label in (("body", "categorical body atlas"), ("contactShadow", "categorical contact-shadow atlas"), ("frameData", "frame data"), ("hashLedger", "atlas hash ledger")):
            path = repo / atlas[key]
            hash_records.append({"label": label, "category": atlas["category"], "path": atlas[key], "exists": path.is_file(), "sha256": sha256(path) if path.is_file() else None})
    (source_root / "reports/source-hashes.json").write_text(json.dumps({"schemaVersion": 2, "algorithm": "sha256", "publicationPhase": "phase-1-current-runtime-freeze", "records": hash_records}, indent=2) + "\n", encoding="utf-8")

    generated_paths = sorted({
        path
        for atlas in manifest["categoricalAtlases"]
        for path in (atlas["body"], atlas["contactShadow"], atlas["frameData"], atlas["hashLedger"], f"assets/generated/atlases/atlas.sprite.v5-imagegen-asset-library-v1/{atlas['category']}/qa-report.json")
    } | {
        "assets/generated/atlases/atlas.sprite.v5-imagegen-asset-library-v1/atlas-frame-data.json",
        "assets/generated/atlases/atlas.sprite.v5-imagegen-asset-library-v1/hash-ledger.json",
        "assets/generated/atlases/atlas.sprite.v5-imagegen-asset-library-v1/qa-report.json",
    })
    body_shadow = []
    for entry in entries:
        body_shadow.append({"canonicalId": entry["canonicalId"], "sourceStableAssetId": entry["stableAssetId"], "role": entry["role"], "body": entry["sourceMaster"], "contactShadow": entry["shadowMaster"], "contentHash": entry["contentHash"], "shadowHash": entry["shadowHash"]})
    handoff = {
        "handoffId": "AG06-CURRENT-RUNTIME-FREEZE",
        "schemaVersion": 2,
        "status": "frozen-current-runtime-source-and-categorical-atlases",
        "publicationPhase": "phase-1-current-runtime-freeze",
        "worktree": str(repo),
        "branch": branch,
        "head": head,
        "indexPolicy": "no stage/commit/push/deploy performed",
        "runtimePublicationClaim": False,
        "scope": {
            "activeCategories": active_categories,
            "frameCount": len(entries),
            "resourceNodes": 6,
            "materialItemsRawPairs": 6,
            "extractionBuildings": 4,
            "logisticsVariants": ["straight", "corner", "merge", "opposed"],
            "facilities": ["building.processor.material-converter", "building.hub", "settlement.mvp.outpost-01"],
            "surfaceComponents": len(grouped["surface-world"]),
        },
        "exactSourcePaths": sorted({path for entry in entries for path in (entry["sourceMaster"], entry.get("shadowMaster"), entry.get("sourceChroma")) if path}),
        "exactGeneratedPaths": generated_paths,
        "exactReportPaths": [
            "assets/manifests/v5-imagegen-asset-library-v1.json",
            "assets/source/sprites/v5-imagegen-asset-library-v1/reports/atlas-plan.md",
            "assets/source/sprites/v5-imagegen-asset-library-v1/reports/atlas-plan.json",
            "assets/source/sprites/v5-imagegen-asset-library-v1/reports/public-id-mapping.json",
            "assets/source/sprites/v5-imagegen-asset-library-v1/reports/source-hashes.json",
            "assets/source/sprites/v5-imagegen-asset-library-v1/reports/atlas-report.json",
            "assets/source/sprites/v5-imagegen-asset-library-v1/qa/current-runtime-contact-sheet-1920x1080.png",
            "assets/source/sprites/v5-imagegen-asset-library-v1/qa/final-qa-report.json",
        ],
        "canonicalAndSourceMappings": mapping["mappings"],
        "bodyContactShadowPairing": body_shadow,
        "hashLedger": {"sourceHashes": "assets/source/sprites/v5-imagegen-asset-library-v1/reports/source-hashes.json", "categoricalLedgers": [atlas["hashLedger"] for atlas in manifest["categoricalAtlases"]]},
        "supersededExcluded": manifest["supersededMixedGlobalAtlas"],
        "candidateOnly": manifest["candidateOnly"],
        "verification": {
            "localChecks": ["source alpha/hash", "manifest hash parity", "atlas dimensions", "frame/cell containment", "crop overlap", "body-shadow separation"],
            "fullMatrix": False,
            "finalQa": "assets/source/sprites/v5-imagegen-asset-library-v1/qa/final-qa-report.json",
        },
        "nextOwner": "AG-06 / WS-00 publication review; stop before Phase 2 until explicit A/B handoff",
    }
    (source_root / "reports/current-runtime-handoff.json").write_text(json.dumps(handoff, indent=2) + "\n", encoding="utf-8")

    final_handoff = {
        "handoffId": "AG06-FINAL-LIBRARY-PENDING-PHASE-2",
        "schemaVersion": 1,
        "status": "phase-1-frozen-phase-2-not-started",
        "publicationPhase": "phase-1-current-runtime-freeze",
        "runtimePublicationClaim": False,
        "currentRuntimeHandoff": "assets/source/sprites/v5-imagegen-asset-library-v1/reports/current-runtime-handoff.json",
        "activeCategories": active_categories,
        "finalAtlasFamily": json.loads((source_root / "reports/atlas-plan.json").read_text(encoding="utf-8"))["finalAtlasFamily"],
        "deferredCategories": manifest["deferredFamilies"],
        "phase2Gate": "Wait for AG-06 explicit notice that Lane A processed-materials and Lane B tileable-terrain handoffs are complete; do not copy or modify child-lane source bytes before that notice.",
        "candidateOnly": manifest["candidateOnly"],
        "nextOwner": "AG-06 integrator",
    }
    (source_root / "reports/final-library-handoff.json").write_text(json.dumps(final_handoff, indent=2) + "\n", encoding="utf-8")

    freeze_lines = [
        "# [AG06-CURRENT-RUNTIME-FREEZE]",
        "",
        "状态：`[原型事实]` current-runtime source/atlas freeze complete; this is an asset-library boundary, not Runtime/Web integration.",
        "",
        f"- Worktree: `{repo}`; branch `{branch}`; HEAD `{head}`.",
        "- Index policy: no stage, commit, push or deploy was performed.",
        f"- Active categorical families ({len(active_categories)}): " + ", ".join(f"`{category}`" for category in active_categories) + ".",
        f"- Active frame count: `{len(entries)}`; all categorical canvases are `1024×1024`, body/contact-shadow sheets are separate, and empty cells remain reserved.",
        "- Current Content mappings preserve four layers per frame: `canonicalId`, Content current `assetSetId`, source stable ID, and `visualVariant`/`legacyAliasRelationship`.",
        "- `building.belt` remains one Content canonical ID with four visual topology variants; no new building authority was invented.",
        "- `building.hub` retains Content `asset.building.facility.research-core`; source `asset.building.hub` is explicitly byte-equivalent to the Fireseed body/shadow, while the HQ family remains deferred.",
        "- Old mixed global atlas bytes are retained under `assets/generated/atlases/atlas.sprite.v5-imagegen-asset-library-v1/superseded-mixed-global/` and removed from active manifest/handoff references.",
        "- Candidate-only/excluded: warehouse, precision distribution/splitter, four future processed materials, six later HQ shells, deferred processed/UI families.",
        "",
        "## Exact owned outputs",
        "",
    ]
    for path in generated_paths + ["assets/manifests/v5-imagegen-asset-library-v1.json", "assets/source/sprites/v5-imagegen-asset-library-v1/qa/current-runtime-contact-sheet-1920x1080.png", "assets/source/sprites/v5-imagegen-asset-library-v1/qa/final-qa-report.json", "assets/source/sprites/v5-imagegen-asset-library-v1/reports/current-runtime-handoff.json", "assets/source/sprites/v5-imagegen-asset-library-v1/reports/final-library-handoff.json"]:
        freeze_lines.append(f"- `{path}`")
    freeze_lines.extend([
        "",
        "## Verification",
        "",
        "- Local proportionate checks: source alpha/hash, manifest/hash parity, atlas dimensions, frame/cell containment, crop overlap, and body-shadow separation.",
        "- Full accessibility, performance, runtime integration and WS-09 audit remain outside this freeze.",
        "- Phase 2 is not started. Stop here and wait for AG-06 explicit Lane A/B handoff notice.",
    ])
    (source_root / "reports/complete-freeze.md").write_text("\n".join(freeze_lines) + "\n", encoding="utf-8")
    print(json.dumps({"handoff": "AG06-CURRENT-RUNTIME-FREEZE", "entries": len(entries), "categories": len(active_categories), "runtimePublicationClaim": False}, indent=2))


if __name__ == "__main__":
    main()
