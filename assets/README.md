# Epoch Foundry assets

This public tree owns runtime asset identity, provenance, publication manifests,
and generated game-ready outputs.

V5 uses functional 2D feedback plus fixed-camera pseudo-2.5D identity sprites.
Blender pre-rendering is the primary source for machines, headquarters,
settlements and era identity; GPT-generated images are concept references, and
licensed free assets are supporting inputs rather than core product identity.

- `manifests/` is the reviewed mapping from stable Asset IDs to generated
  Runtime files and acceptance criteria.
- `licenses/` contains license texts and provenance for every external
  visual, audio, and font dependency.
- `generated/` is created only by an approved pipeline and is never
  hand-edited.

Local ImageGen references, concept explorations, rejected directions and
visual-review captures live in the ignored root `reference-assets/` directory,
with their former repository-relative paths preserved. They are not product
assets, are not committed, and must never be copied into a Runtime bundle.

Editable art/audio masters and their production metadata are kept in the local,
ignored internal archive. They are not needed to run or build the public game
and are not distributed in this repository.

Every external input needs author, source URL, exact license, download date,
file hash, permitted use, modifications and final runtime use under
`licenses/` before publication.

Nothing under this tree may be copied from the upstream shapez repository.
