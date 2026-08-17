# Production browser runtime benchmark

This tool serves the built Fluxloom application, installs a deterministic
50,000-belt / 25,000-moving-item save directly into the production IndexedDB
schema, and profiles Chromium frame intervals, long tasks, input feedback,
heap (when exposed), autosave, and save read-back integrity.

The benchmark has two explicit execution profiles:

- `hardware-player` runs headed with hardware-accelerated WebGL and GPU
  compositing. It owns the player-facing production frame gate.
- `software-headless-stress` runs headless on an identified software renderer.
  It is a software-fallback stress gate and cannot be reported as hardware
  player evidence.

Both profiles preserve the frame p95 budget of 25 ms. A backend mismatch,
missing graphics metadata, or blank/paused calibration that cannot resolve the
25 ms gate is reported as `invalid-environment` and exits nonzero.

Startup load is reported separately. Each run first calibrates an empty page,
then the loaded fixture while paused. The six pause/resume input interactions
have their own sample window. Runtime frame, phase, Long Task, and heap samples
are reset again for an explicit seven-second running-only window, so setup,
input exercise, and steady state cannot contaminate one another.

The report also separates application `advance`, world `render`, UI `emit`,
and synchronous autosave capture durations. A phase over 25 ms is listed as a
spike, while Long Tasks and Long Animation Frames remain browser-observed
independent signals.

## MVP domain evidence entry

The MVP domain-only benchmark is a separate fail-closed entry point. It uses
the public Content validator and root-public Sim APIs for seed `0`, runs a
combined `Simulation` deterministic replay, and records seven public combined
SaveGame V8 checkpoint hashes, physical technology-to-HQ-to-outpost route
execution, Frontier outage/restore continuity, separate Base and Civilization
event channels, H1=H2 collection parity, 20 UPS tick statistics, public
combined V8 encode/restore timings, and V7 raw-byte protection. The physical
route is sourced from validator-returned `woodRoute`; belt directions are
derived from adjacent validator cells and the final receiver cell is left
empty for the public bridge. No direct delivery, deep import, manual V8
projection, or local route authority is used.
The timing and route measurements are diagnostic-only and
`notAcceptanceEvidence=true`; they are not a representative 100x100
acceptance fixture. The Sim status remains IE until representative Web
evidence and the acceptance manifest exist.

Run it after the npm dependencies are installed:

```bash
npm exec -- tsx tools/runtime-benchmark/mvp-domain-benchmark.ts
```

To preserve the machine-readable output, set
`FLUXLOOM_MVP_DOMAIN_OUTPUT` to an explicit path. The current candidate has
no frozen acceptance manifest with expected checkpoint ticks/state hashes, so
this entry reports `INSUFFICIENT-EVIDENCE` even when the domain measurement
itself completes. The 20 UPS / 400-tick Sim sample window covers ticks 20
through 419 while the public technology-to-HQ route is being prepared; it is a
small route diagnostic, not a representative 100x100 acceptance fixture. The
production instrumentation parity contract remains
`INSUFFICIENT-EVIDENCE` because the candidate has no instrumentation switch or
port. Native IndexedDB commit/read, first-render, headed hardware-player Pixi
signals, input paths and the ten-minute browser memory soak remain unmeasured
until Web exposes a QA-only public composition boundary. The browser
environment is reported as unavailable/not measured by this entry. Base and
Civilization event order is checked independently; no cross-channel total
order is claimed.

### Provenance versus current workspace audit

The environment report keeps two different path sets. The tool-source
provenance set (`toolSourceBaselineProductionManifestLock*`) is the diagnostic
record of production, manifest, and lock paths in the endpoint tree difference
from the immutable `aee806c` tool-source baseline to the candidate `HEAD`. It
describes the two compared tree endpoints; it is not a shared-history claim,
not a dirty-worktree finding, and never blocks a clean candidate.
`toolSourceBaselineRelation` is a diagnostic provenance field for the same
reason; `candidateHead` identifies the current integrated candidate and is not
the immutable tool source.

The workspace audit set (`workspaceProductionManifestLockDiff*`) inspects only staged,
unstaged, and untracked paths relative to the current `HEAD`. Only this set can
report current production/manifest/lock dirtiness. A clean integrated candidate
may therefore have non-empty endpoint-tree provenance paths and must still
report zero workspace dirty paths. An ancestry mismatch remains diagnostic; it
does not become a playable-gate blocker by itself.

Run the hardware player gate from the repository root:

```bash
npm run bench:runtime
```

Run the software headless stress gate explicitly:

```bash
npm run bench:runtime:headless
```

Write a machine-readable artifact with `FLUXLOOM_RUNTIME_OUTPUT`:

```bash
FLUXLOOM_RUNTIME_OUTPUT=artifacts/runtime-benchmark/hardware-player.json \
  npm run bench:runtime:hardware
```

Restricted machine candidates can be profiled explicitly:

```bash
FLUXLOOM_MACHINE_ART=candidate-v0 npm run bench:runtime
FLUXLOOM_MACHINE_ART=candidate-v0 \
  FLUXLOOM_EXTRACTOR_ART=turntable-v2 \
  npm run bench:runtime
```

The fullscreen UI shell candidate has a separate matched baseline/candidate
profile. It exercises real catalog composition, six 1x/2x density changes,
frame intervals, Long Tasks, and post-GC heap residency:

```bash
npm run bench:ui-shell
```

Its report is candidate-gate evidence only and does not enable the atlas by
default.

The command builds production assets first. Results are single-machine
regression evidence, not a cross-device p95 promise. Budget or integrity
failure exits non-zero.

Ownership is split by responsibility:

- `large-runtime.ts` composes the scenario, budgets, and result;
- `browser-runtime-sampling.ts` owns in-page frame/input/long-task sampling;
- `runtime-fixture-storage.ts` owns benchmark-only IndexedDB fixture setup and
  read-back;
- fixture construction, statistics, and static serving remain in their
  dedicated modules.
