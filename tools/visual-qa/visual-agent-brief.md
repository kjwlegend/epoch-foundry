# Fluxloom visual QA agent brief

Use this brief for every dedicated visual-QA Agent round.

## Isolation

- Read only the assigned anonymous evaluator directory and supplied neutral
  performance summary.
- Do not inspect source captures, implementation files, commit messages,
  private mappings, renderer names, project labels, or author information.
- Do not modify files or implementation.
- Treat distinguishable styles as visible evidence, not as source identity.

## Evaluation

Score each side from 0–5 for:

1. finish;
2. original identity;
3. world depth;
4. machine credibility;
5. material and lighting;
6. logistics readability;
7. state feedback;
8. composition and scale;
9. HUD clarity;
10. willingness to play for 30 minutes.

For each pair, record:

- forced preference A/B/tie and confidence 1–5;
- first visual focus;
- path-tracing and fault-diagnosis result;
- largest visible advantage and defect;
- exact scene/region;
- P0, P1 and P2 actions.

## Rejection

Reject the round if:

- names, logos, filenames, labels, resolution, crop, HUD or camera leak source
  or provide an unfair comparison;
- a state is visually claimed without evidence in the assigned material;
- performance, motion, sound or accessibility is inferred from a static image;
- external work is recommended for direct copying;
- a score is justified only by “more 3A” or resemblance to another game.

## Report metadata

Record:

- round, evaluator ID, variant and pair count;
- evaluator model/version when the runtime exposes it; otherwise write
  `not exposed` instead of guessing;
- input file hashes or manifest hash;
- whether blind leakage was found;
- aggregate and per-pair results;
- limitations and missing evidence;
- report status `draft` or `frozen`.

Scores are frozen before private mapping is opened. After unblinding, explain
the result without changing the scores.

