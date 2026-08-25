import type { CurrentEraId } from "../catalog/era-registry";

export type HeadquartersVisualRole =
  | "body"
  | "contact-shadow"
  | "emissive";

export type HeadquartersPresentationUnavailableReason =
  | "headquarters-frame-not-published-for-era";

export interface PresentationFileEvidence {
  readonly path: string;
  readonly sha256: string;
}

export interface EraBuildingFamilyPublicationEvidence {
  readonly manifestId: string;
  readonly manifest: PresentationFileEvidence;
  readonly status: string;
  readonly runtimePublication: boolean;
  readonly runtimeIntegration: boolean;
  readonly headquartersFramePresent: boolean;
}

export interface HeadquartersVisualFrameContract {
  readonly role: HeadquartersVisualRole;
  readonly stableAssetId: string;
  /** Null means the published frame has no variant discriminator. */
  readonly variant: string | null;
  readonly densityFrames: Readonly<{
    readonly "1x": PresentationFileEvidence;
    readonly "2x": PresentationFileEvidence;
  }>;
}

export interface PublishedHeadquartersPresentation {
  readonly contentAssetSetId: string;
  readonly atlasSetId: string;
  readonly manifest: PresentationFileEvidence;
  readonly frameData: PresentationFileEvidence;
  readonly currentPlayerRegistry: Readonly<{
    readonly registryId: "v5-current-player-visuals-v1";
    readonly manifest: PresentationFileEvidence;
  }>;
  readonly footprint: readonly [number, number];
  readonly logicalSize: readonly [number, number];
  readonly anchor: readonly [number, number];
  readonly frames: readonly HeadquartersVisualFrameContract[];
  readonly publication: Readonly<{
    readonly runtimePublication: true;
    /** Metadata on the source manifest at the frozen revision. */
    readonly manifestRuntimeIntegration: boolean;
    /** Runtime consumer verified against this same manifest/frame revision. */
    readonly runtimeConsumer:
      | "apps.web.v5-current-player-visuals";
    readonly reviewStatus: string;
    readonly provenance: string;
  }>;
}

interface EraHeadquartersPresentationBase {
  readonly eraId: CurrentEraId;
  readonly headquartersBuildingDefinitionId: "building.hub";
  readonly auditedBuildingFamily: EraBuildingFamilyPublicationEvidence;
}

export interface AvailableEraHeadquartersPresentationContract
  extends EraHeadquartersPresentationBase {
  readonly availability: "available";
  readonly headquarters: PublishedHeadquartersPresentation;
  readonly unavailableReason: null;
}

export interface UnavailableEraHeadquartersPresentationContract
  extends EraHeadquartersPresentationBase {
  readonly availability: "unavailable";
  readonly headquarters: null;
  readonly unavailableReason: HeadquartersPresentationUnavailableReason;
}

export type EraHeadquartersPresentationContract =
  | AvailableEraHeadquartersPresentationContract
  | UnavailableEraHeadquartersPresentationContract;

export interface EraPresentationRegistryV1 {
  readonly contractVersion: "era-headquarters-presentation.v1";
  readonly entries: readonly EraHeadquartersPresentationContract[];
  readonly get: (
    eraId: string
  ) => EraHeadquartersPresentationContract | null;
}
