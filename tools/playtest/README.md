# Playtest fixture tooling

This directory owns deterministic generation and validation of host-facing
playtest start states. It may use only the public `@fluxloom/sim` API and the
current `@fluxloom/content` package. It does not own gameplay rules, a browser
launcher, event recording, uploads, consent records, participant data, private
unblind mappings, screenshots, audio, or raw playtest recordings.

`fixtures/m3-3-f5/` is generated output. Never hand-edit its saves,
`manifest.json`, or `manifest.sha256`. Regenerate the complete pack from its
reviewed builders and validators:

```bash
npx tsx tools/playtest/generate-m33-f5-fixtures.ts
```

Generation writes into a sibling staging directory, validates the complete
file set and every hash, and only then replaces the public fixture directory.
Any stale or unmanifested file is removed by that directory replacement.

The public T4 save is an ordinary, clean, single-source line. Its round-specific
fault command, unique root, recovery command, and expected timeline are selected
from legal candidates by a private seed and must exist only under the ignored
round evidence directory:

```bash
FLUXLOOM_PLAYTEST_ROUND_ID="$ROUND_ID" \
FLUXLOOM_PLAYTEST_PRIVATE_SEED="$ROUND_PRIVATE_SEED" \
npx tsx tools/playtest/generate-m33-f5-private-oracle.ts
```

This writes one private oracle to
`artifacts/playtests/<round>/fixture-private-manifest/`. Do not copy that file,
its values, or its seed into public saves, manifests, documentation, screenshots,
or participant downloads.

The current pack contains four executable task starts (T1–T4) and one legal
T6 stable-state capability-gap artifact. T6 is deliberately not counted as an
executable fixture: the current dual-iron surface mine already reaches its
theoretical rate on one belt, while split and parallel-processor routing do not
exist. `PREP-02` must remain incomplete until an approved capability supplies a
real, positive, observable bottleneck that a normal player modification can
improve by at least 20%.

The generated manifest publishes fixed seed/version facts, camera suggestions,
initial-state assertions, SHA-256 values, and the structured T6 blocker. Tests
must prove byte-stable V7 encode/decode/fromSave/encode, checked-in artifact
hashes, task facts, tutorial state, a clean T4 public window, private-seed T4
block/recovery, public/private boundary scanning, atomic publication, and the
T6 measurement.
