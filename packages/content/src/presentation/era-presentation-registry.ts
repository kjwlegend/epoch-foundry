import {
  CURRENT_ERA_IDS,
  type CurrentEraId
} from "../catalog/era-registry";
import type {
  AvailableEraHeadquartersPresentationContract,
  EraBuildingFamilyPublicationEvidence,
  EraHeadquartersPresentationContract,
  EraPresentationRegistryV1,
  HeadquartersVisualFrameContract,
  PresentationFileEvidence,
  UnavailableEraHeadquartersPresentationContract
} from "./era-presentation-contract";
import {
  validateEraPresentationRegistryV1
} from "./validate-era-presentation-registry";

const CURRENT_PLAYER_REGISTRY_MANIFEST = file(
  "assets/manifests/v5-current-player-visuals-v1.json",
  "c90c8d418bcc10a03bacdf787ac6d93bd3f2740b48656236bde744eed47d3de2"
);

const FIRESEED_BUILDING_FAMILY = family({
  manifestId: "v5-fireseed-building-identities-v1",
  manifest: file(
    "assets/manifests/v5-fireseed-building-identities-v1.json",
    "78afcbc5e6b44b3170542707c19b599d90b470c3a41f802560d0fe48f8c1f136"
  ),
  status: "ag05-consumable",
  runtimePublication: true,
  runtimeIntegration: false,
  headquartersFramePresent: true
});

const FIRESEED_HEADQUARTERS_ASSET_ID =
  "asset.building.facility.research-core";

const FIRESEED_HEADQUARTERS_FRAMES = Object.freeze([
  frame(
    "body",
    "assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/world/body@1x.png",
    "cea6ebe86c0043bd605e94fe9fe0d39bcbcdf424ac6eaa8c722bac6fd0696d68",
    "assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/world/body@2x.png",
    "905c3e42b9596c7c0cf671845de5ecd75d1736eb270238558f49c71652755eb9"
  ),
  frame(
    "contact-shadow",
    "assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/world/contact-shadow@1x.png",
    "e6c09ece1a1d752bf4d49496712284d4563d66aee187d03198ebf77363a88359",
    "assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/world/contact-shadow@2x.png",
    "9301e47e16b97eaeaa2a77d2bf6dded34d08d3a1185cb4d633ec68957ba5c25f"
  ),
  frame(
    "emissive",
    "assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/world/emissive@1x.png",
    "b1c2db5544f577aac98bf538b48155dc83b0a2b29ee4c318ae57dbeb5c6a625d",
    "assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/world/emissive@2x.png",
    "c7acdae7979d942b7a09cf0e42a7b8d44528d4572aa14dac38ed1082c94b16a7"
  )
]);

const FIRESEED_PRESENTATION = Object.freeze({
  eraId: "era.fireseed",
  headquartersBuildingDefinitionId: "building.hub",
  availability: "available",
  unavailableReason: null,
  auditedBuildingFamily: FIRESEED_BUILDING_FAMILY,
  headquarters: Object.freeze({
    contentAssetSetId: FIRESEED_HEADQUARTERS_ASSET_ID,
    atlasSetId: "atlas.sprite.v5-fireseed-building-identities-v1",
    manifest: FIRESEED_BUILDING_FAMILY.manifest,
    frameData: file(
      "assets/generated/atlases/atlas.sprite.v5-fireseed-building-identities-v1/frame-data.json",
      "fc4834aad6d318d7a7e5c817084e2f55b668cc4a91d120244de7b3263a7679b9"
    ),
    currentPlayerRegistry: Object.freeze({
      registryId: "v5-current-player-visuals-v1",
      manifest: CURRENT_PLAYER_REGISTRY_MANIFEST
    }),
    footprint: Object.freeze([3, 3] as const),
    logicalSize: Object.freeze([168, 168] as const),
    anchor: Object.freeze([0.5, 0.5] as const),
    frames: FIRESEED_HEADQUARTERS_FRAMES,
    publication: Object.freeze({
      runtimePublication: true,
      manifestRuntimeIntegration: false,
      runtimeConsumer: "apps.web.v5-current-player-visuals",
      reviewStatus: "ag06-final-production-cutout",
      provenance:
        "v5-fireseed-building-identities-v1 exact building.hub frame at the current-player registry revision"
    })
  })
} as const satisfies AvailableEraHeadquartersPresentationContract);

const ERA_PRESENTATION_ENTRIES = Object.freeze([
  FIRESEED_PRESENTATION,
  unavailable(
    "era.frontier",
    familyEvidence(
      "v5-frontier-building-identities-v1",
      "cd856c4a63c05cd33f7758e6774edb9233db41d634e4fa838b86c00235c5f7b9",
      "production-ready-frontier-buildings-current-runtime-publication"
    )
  ),
  unavailable(
    "era.steam",
    familyEvidence(
      "v5-steam-building-identities-v1",
      "f0451ba491b081c4e548b40de4f5d4b943c06685b505558fd3a5219719577585",
      "production-ready-steam-buildings-current-runtime-publication"
    )
  ),
  unavailable(
    "era.electric",
    familyEvidence(
      "v5-electric-building-identities-v1",
      "f9e3f7ecaa7d9641d2067b5ef4a600bf8ec4f2e725a3e463f8f0e567bcaba1e7",
      "production-ready-electric-buildings-current-runtime-publication"
    )
  ),
  unavailable(
    "era.automation",
    familyEvidence(
      "v5-automation-building-identities-v1",
      "178d77a1e3f44d170bf32967c70d73782c78f6ca63ca606cbbeb106416f010a0",
      "production-ready-automation-current-runtime-publication"
    )
  ),
  unavailable(
    "era.planetary",
    familyEvidence(
      "v5-planetary-building-identities-v1",
      "0dd13e131f4b85002bccde876a0f4297db937bae8ed878e545d2427c318edb52",
      "production-ready-planetary-buildings-current-runtime-publication"
    )
  ),
  unavailable(
    "era.starseed",
    familyEvidence(
      "v5-starseed-building-identities-v1",
      "28d546c56b2f3fa17d06b3a0c3df0fbdf92ebcd6c2dce453eac341b27e779c5b",
      "production-ready-starseed-buildings-current-runtime-publication"
    )
  )
] as const satisfies readonly EraHeadquartersPresentationContract[]);

const PRESENTATION_BY_ERA_ID = new Map(
  ERA_PRESENTATION_ENTRIES.map((entry) => [entry.eraId, entry] as const)
);

export const CURRENT_ERA_PRESENTATION_REGISTRY_V1 = Object.freeze({
  contractVersion: "era-headquarters-presentation.v1",
  entries: ERA_PRESENTATION_ENTRIES,
  get: (eraId: string) => PRESENTATION_BY_ERA_ID.get(eraId as CurrentEraId) ?? null
} as const satisfies EraPresentationRegistryV1);

const validationErrors = validateEraPresentationRegistryV1(
  CURRENT_ERA_PRESENTATION_REGISTRY_V1
);
if (validationErrors.length > 0) {
  throw new Error(
    `Current era presentation registry is invalid: ${validationErrors.join("; ")}`
  );
}

function unavailable(
  eraId: Exclude<CurrentEraId, "era.fireseed">,
  auditedBuildingFamily: EraBuildingFamilyPublicationEvidence
): UnavailableEraHeadquartersPresentationContract {
  return Object.freeze({
    eraId,
    headquartersBuildingDefinitionId: "building.hub",
    availability: "unavailable",
    unavailableReason: "headquarters-frame-not-published-for-era",
    headquarters: null,
    auditedBuildingFamily
  });
}

function familyEvidence(
  manifestId: string,
  sha256: string,
  status: string
): EraBuildingFamilyPublicationEvidence {
  return family({
    manifestId,
    manifest: file(`assets/manifests/${manifestId}.json`, sha256),
    status,
    runtimePublication: true,
    runtimeIntegration: false,
    headquartersFramePresent: false
  });
}

function family(
  evidence: EraBuildingFamilyPublicationEvidence
): EraBuildingFamilyPublicationEvidence {
  return Object.freeze(evidence);
}

function frame(
  role: HeadquartersVisualFrameContract["role"],
  oneXPath: string,
  oneXSha256: string,
  twoXPath: string,
  twoXSha256: string
): HeadquartersVisualFrameContract {
  return Object.freeze({
    role,
    stableAssetId: FIRESEED_HEADQUARTERS_ASSET_ID,
    variant: null,
    densityFrames: Object.freeze({
      "1x": file(oneXPath, oneXSha256),
      "2x": file(twoXPath, twoXSha256)
    })
  });
}

function file(path: string, sha256: string): PresentationFileEvidence {
  return Object.freeze({ path, sha256 });
}

if (
  ERA_PRESENTATION_ENTRIES.length !== CURRENT_ERA_IDS.length ||
  ERA_PRESENTATION_ENTRIES.some(
    ({ eraId }, index) => eraId !== CURRENT_ERA_IDS[index]
  )
) {
  throw new Error("Era presentation entries drifted from the ordered era registry");
}
