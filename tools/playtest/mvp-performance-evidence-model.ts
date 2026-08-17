import type {
  MvpEvidenceCoverage,
  MvpLongTaskCausalLayer
} from "./mvp-era-transition-contract";

export interface MvpSavePerformanceEvidence {
  readonly coverage: MvpEvidenceCoverage;
  readonly saveTotalP95Ms: number | null;
  readonly loadTotalP95Ms: number | null;
  readonly encodeP95Ms: number | null;
  readonly validateP95Ms: number | null;
  readonly idbCommitP95Ms: number | null;
  readonly loadReadP95Ms: number | null;
  readonly loadDecodeP95Ms: number | null;
  readonly loadValidateP95Ms: number | null;
  readonly loadConstructP95Ms: number | null;
  readonly firstRenderP95Ms: number | null;
  readonly loadOver1sHasStageFeedback: boolean | null;
}

export interface MvpSimPerformanceEvidence {
  readonly coverage: MvpEvidenceCoverage;
  readonly simUps: number | null;
  readonly simTickAvgMs: number | null;
  readonly simTickP50Ms: number | null;
  readonly simTickP95Ms: number | null;
  readonly simTickP99Ms: number | null;
  readonly simTickMaxMs: number | null;
  readonly simWarmupSamples: number | null;
  readonly simSamples: number | null;
  readonly commandCount: number | null;
  readonly eventCount: number | null;
}

export interface MvpWebPerformanceEvidence {
  readonly coverage: MvpEvidenceCoverage;
  readonly frameP95Ms: number | null;
  readonly repeatedFrameOver50Ms: number | null;
  readonly longTaskOver100Ms: number | null;
  readonly longTaskCausalLayer: MvpLongTaskCausalLayer | null;
  readonly inputLatencyP95ByPath: Readonly<Record<string, number>> | null;
  readonly inputLatencyMaxByPath: Readonly<Record<string, number>> | null;
}

export interface MvpPixiPerformanceEvidence {
  readonly coverage: MvpEvidenceCoverage;
  readonly sampleCount: number | null;
  readonly provenance: string | null;
  readonly updateP95Ms: number | null;
  readonly renderP95Ms: number | null;
  readonly drawCallsP95: number | null;
  readonly visibleObjectsP95: number | null;
  readonly texturePagesP95: number | null;
  readonly textureLoadTimeP95Ms: number | null;
  readonly estimatedGpuMemoryBytesP95: number | null;
}

export type MvpInstrumentationInputScope =
  | "authoritative-domain-only"
  | "includes-presentation";

export interface MvpInstrumentationParityEvidence {
  readonly coverage: MvpEvidenceCoverage;
  readonly sampleCount: number | null;
  readonly provenance: string | null;
  readonly seedOn: number | null;
  readonly seedOff: number | null;
  readonly commandSequenceOn: string | null;
  readonly commandSequenceOff: string | null;
  readonly stateHashOn: string | null;
  readonly stateHashOff: string | null;
  readonly eventsOn: import("./mvp-era-transition-evidence-model").MvpEventEvidence[] | null;
  readonly eventsOff: import("./mvp-era-transition-evidence-model").MvpEventEvidence[] | null;
  readonly hashInputScopeOn: MvpInstrumentationInputScope | null;
  readonly hashInputScopeOff: MvpInstrumentationInputScope | null;
  readonly saveInputScopeOn: MvpInstrumentationInputScope | null;
  readonly saveInputScopeOff: MvpInstrumentationInputScope | null;
}

export interface MvpMemoryPerformanceEvidence {
  readonly coverage: MvpEvidenceCoverage;
  readonly soakDurationMinutes: number | null;
  readonly heapBaselineBytes: number | null;
  readonly heapPeakBytes: number | null;
  readonly heapEndBytes: number | null;
  readonly gcObserved: boolean | null;
  readonly pixiPoolObserved: boolean | null;
  readonly textureCountObserved: boolean | null;
  readonly domNodeTrendObserved: boolean | null;
  readonly listenerTrendObserved: boolean | null;
  readonly noContinuousLinearGrowth: boolean | null;
}

export interface MvpPerformanceEvidence {
  readonly sim: MvpSimPerformanceEvidence;
  readonly browser: MvpWebPerformanceEvidence;
  readonly pixi: MvpPixiPerformanceEvidence;
  readonly instrumentationParity: MvpInstrumentationParityEvidence;
  readonly memory: MvpMemoryPerformanceEvidence;
  readonly proxyOnly: boolean;
}
