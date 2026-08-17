# MVP procedural audio originality and license record

- Batch: `MVP-AUDIO-CANDIDATE-001`
- Production date: `2026-08-06`
- Author: Epoch Foundry audio production / AG-07 worker
- Method: deterministic procedural synthesis implemented in repository-owned Node.js modules and
  executed locally
- Generator: `tools/audio/generate-candidates.mjs`
- Synthesis: `tools/audio/mvp-audio-synthesis.mjs`
- WAV evidence: `tools/audio/mvp-audio-wave-evidence.mjs`
- Parameters: `assets/source/audio/mvp-candidates-params.json`
- Verification: `tools/audio/verify-candidates.mjs`
- Runtime: Node.js 24 or newer; built-in `node:fs`, `node:fs/promises`, `node:path`, `node:url`, and `node:crypto` only
- Output: PCM `48,000 Hz`, `24-bit` WAV; one-shot candidates mono, optional loop stereo

## Rights statement

This batch's audio bytes are generated locally by the repository-owned deterministic procedural
synthesizer. It contains no external sample, field recording, purchased library, downloaded file,
Suno output, external generative audio service, model-generated audio bytes or samples, reference
audio, third-party stem, recognizable melody, living-artist imitation, game/film/brand prompt, or
other external audio contribution. GPT-5.6 Luna xhigh in Codex assisted authoring of the
synthesis code and parameters; it did not output audio bytes or samples. Node.js deterministic
execution produced the WAV bytes.

The project may modify, review, replace, and embed the candidate later only after separate Owner
and independent QA approval. This record does not itself grant Runtime approval. The generated
manifest is fail-closed with `status: candidate-only`, `runtimeApproved: false`, and
`runtimeConsumer: null`.

## Reproducibility and audit

The parameter JSON contains the fixed production date, generator version, fade values, target
peak, cue recipes, stable IDs, route metadata, and optional-loop timing. The loop duration is
derived from `bars * beatsPerBar * 60 / bpm`: `2 * 4 * 60 / 84 = 5.714286 s`. The generator uses no
wall-clock value or nondeterministic RNG. The manifest records SHA-256 hashes of the parameter
source, generator, and every generated WAV. Re-running the generator with the same source must
produce byte-identical WAV and manifest output.

External audio sources: none (`[]`). External generative audio service: none. Model-generated
audio bytes or samples: none. Authoring assistance: GPT-5.6 Luna xhigh in Codex assisted synthesis
code/parameter authoring. Recording session: none. DAW/plugin/preset: none. Any future replacement
source must receive a new license record and a separate review.
