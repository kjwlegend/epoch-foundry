// Stable public tool path: keep existing benchmark/test imports while the
// deterministic replay and Frontier continuity implementations stay separate.
export {
  compareDomainCollectionRuns,
  expectedDomainReplayShape,
  runDomainDeterministicReplay
} from "./mvp-domain-benchmark-deterministic-replay";
export { runFrontierContinuityProbe } from "./mvp-domain-benchmark-continuity";
export { exactUtf8EncodeSaveHash } from "./mvp-domain-benchmark-domain-support";
