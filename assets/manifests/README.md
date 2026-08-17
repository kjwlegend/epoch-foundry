# Asset manifests

Manifests map stable Asset IDs to their real source implementation, states,
format, geometry, color space, licensing status, and acceptance criteria.
Catalog manifests are hand-maintained metadata. An accepted asset-pipeline
spec may also place a deterministic generated atlas mapping here; that file
must carry source/output hashes, a pipeline version, and an explicit approval
state and must never be edited by hand.

Every Asset ID referenced by `packages/content` must be present in the
current manifest and is checked by the content catalog test.

`world-surface-v1.json` is a planned manifest name reserved by the accepted
[seamless world-surface atlas specification](../../docs/art/10-seamless-world-surface-atlas-spec.md).
It must not be added until the corresponding editable masters, internal license
record, export specification, and real hashes exist. A plan is not a runtime
asset registration.

`fullscreen-ui-shell-v1.json` is the generated U2 mapping for the 15 original
desktop shell assets. It remains `runtimeApproved: false` until U3 static and U4
in-game review pass; its presence does not authorize runtime loading.
