#!/usr/bin/env python3
"""Write the Phase 1 categorical asset-library manifest.

The manifest is deliberately not a Runtime manifest. It records the
publication boundary, canonical/content/source ID relationships, provenance,
hashes and deferred candidate families for the AG-06 integrator handoff.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo-root", type=Path, required=True)
    args = parser.parse_args()
    repo = args.repo_root.resolve()
    source_root = repo / "assets/source/sprites/v5-imagegen-asset-library-v1"
    atlas_root = repo / "assets/generated/atlases/atlas.sprite.v5-imagegen-asset-library-v1"
    frame_data_path = atlas_root / "atlas-frame-data.json"
    frame_data = json.loads(frame_data_path.read_text(encoding="utf-8"))
    plan = json.loads((source_root / "reports/atlas-plan.json").read_text(encoding="utf-8"))
    plan_by_category = {item["category"]: item for item in plan["atlases"]}
    atlas_records = []
    for atlas in frame_data["atlases"]:
        plan_record = plan_by_category[atlas["category"]]
        atlas_records.append({
            "atlasId": plan_record["id"],
            "category": atlas["category"],
            "currentRuntimePublication": True,
            "purpose": plan_record["purpose"],
            "eligibleStableIds": plan_record["eligibleStableIds"],
            "sourceMasterSize": plan_record.get("sourceMasterSize"),
            "runtimeFrameSize": plan_record.get("runtimeFrameSize"),
            "cell": plan_record["cell"],
            "padding": plan_record["padding"],
            "extrusion": plan_record["extrusion"],
            "maxCapacity": plan_record["maxCapacity"],
            "reservedSlots": plan_record["maxCapacity"] - len([frame for frame in frame_data["frames"] if frame["category"] == atlas["category"]]),
            "pivot": plan_record.get("pivot"),
            "bodyShadowPairing": plan_record.get("bodyShadowPairing"),
            "body": atlas["body"],
            "contactShadow": atlas["contactShadow"],
            "frameData": atlas["frameData"],
            "hashLedger": atlas["hashLedger"],
        })
    entries = []
    for frame in frame_data["frames"]:
        entries.append({
            "stableAssetId": frame["stableAssetId"],
            "frameId": frame["frameId"],
            "canonicalId": frame["canonicalId"],
            "contentAssetSetId": frame["contentAssetSetId"],
            "category": frame["category"],
            "variant": frame["variant"],
            "role": frame["role"],
            "kind": frame["kind"],
            "frameRect": frame["frameRect"],
            "cellRect": frame["cellRect"],
            "contactShadowFrameRect": frame["contactShadowFrameRect"],
            "padding": frame["padding"],
            "extrusion": frame["extrusion"],
            "pivot": frame["pivot"],
            "contentHash": frame["contentHash"],
            "shadowHash": frame["shadowHash"],
            "packedFrameHash": frame["packedFrameHash"],
            "sourceMaster": frame["sourceMaster"],
            "shadowMaster": frame["shadowMaster"],
            "sourceChroma": frame["sourceChroma"],
            "preview224": frame["preview224"],
            "preview56": frame["preview56"],
            "visualVariant": frame["visualVariant"],
            "legacyAliasRelationship": frame["legacyAliasRelationship"],
            "provenance": frame["provenance"],
            "currentAuthority": True,
        })
    manifest = {
        "schemaVersion": "v5-imagegen-asset-library-v1",
        "assetLibraryId": "atlas.sprite.v5-imagegen-asset-library-v1",
        "status": "asset-library-current-runtime-freeze",
        "publicationPhase": "phase-1-current-runtime-freeze",
        "runtimePublication": False,
        "runtimeIntegration": False,
        "generatedBy": "tools/asset-pipeline/v5-imagegen-asset-library-v1",
        "branch": "codex/v5-imagegen-asset-library-v1",
        "masterCanvas": [1024, 1024],
        "categorical": True,
        "categoricalAtlases": atlas_records,
        "supersededMixedGlobalAtlas": {
            "status": "superseded-excluded",
            "evidenceDir": "assets/generated/atlases/atlas.sprite.v5-imagegen-asset-library-v1/superseded-mixed-global",
            "activeManifestReferences": False,
            "note": "Old mixed global bytes retained as disk evidence; no current family consumes them.",
        },
        "publicIdScope": {
            "resourceNodes": [frame["canonicalId"] for frame in entries if frame["category"] == "resource-nodes"],
            "materialItemsRaw": sorted({frame["canonicalId"] for frame in entries if frame["category"] == "material-items-raw"}),
            "extractionBuildings": sorted({frame["canonicalId"] for frame in entries if frame["category"] == "extraction-buildings"}),
            "logistics": {
                "canonicalId": "building.belt",
                "contentAssetSetId": "asset.building.transport-belt",
                "visualVariants": sorted({frame["variant"] for frame in entries if frame["category"] == "logistics"}),
            },
            "facilities": sorted({frame["canonicalId"] for frame in entries if frame["category"] == "facilities"}),
            "surfacePresentationOnly": sorted({frame["stableAssetId"] for frame in entries if frame["category"] == "surface-world"}),
            "headquarters": {"status": "deferred", "currentPublication": False, "candidateVariants": ["frontier", "steam", "electrical", "automation", "planetary", "starseed"]},
            "functionalUi": {"status": "deferred", "currentPublication": False},
        },
        "candidateOnly": [
            {"libraryKey": "candidate.storage.warehouse-01", "reason": "No current Content/Web storage authority; no building.* ID invented."},
            {"libraryKey": "asset.candidate.logistics.precision-distribution-machine-v1", "reason": "Precision distribution/splitter is candidate-only; no current authority."},
            {"requestedIds": ["item.iron-plate", "item.copper-coil", "item.carbon-fuel", "item.gold-contact"], "reason": "Future processed materials are not in current Content catalog."},
            {"requestedIds": ["asset.headquarters.mvp.core-01.era.frontier", "asset.headquarters.mvp.core-01.era.steam", "asset.headquarters.mvp.core-01.era.electrical", "asset.headquarters.mvp.core-01.era.automation", "asset.headquarters.mvp.core-01.era.planetary", "asset.headquarters.mvp.core-01.era.starseed"], "reason": "Six later HQ shells deferred to Phase 2; source candidates are not current publication."},
        ],
        "deferredFamilies": ["material-items-processed", "headquarters-eras", "functional-ui"],
        "entries": entries,
        "qa": {
            "currentRuntimeContactSheet": "assets/source/sprites/v5-imagegen-asset-library-v1/qa/current-runtime-contact-sheet-1920x1080.png",
            "atlasPlan": "assets/source/sprites/v5-imagegen-asset-library-v1/reports/atlas-plan.json",
            "currentRuntimeHandoff": "assets/source/sprites/v5-imagegen-asset-library-v1/reports/current-runtime-handoff.json",
            "finalQa": "assets/source/sprites/v5-imagegen-asset-library-v1/qa/final-qa-report.json",
        },
        "notice": "Asset-library publication boundary only. Runtime/Web/Sim/Content are not changed or claimed integrated by this manifest.",
    }
    output = repo / "assets/manifests/v5-imagegen-asset-library-v1.json"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"output": str(output), "entries": len(entries), "categoricalAtlases": len(atlas_records), "runtimePublication": False}, indent=2))


if __name__ == "__main__":
    main()
