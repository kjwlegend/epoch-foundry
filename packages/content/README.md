# @fluxloom/content

This package owns validated, immutable definitions for items, buildings, recipes, objectives, unlocks, tutorials, and balance values.

It may depend on the public `@fluxloom/sim` schema contracts. It must not import Preact, PixiJS, browser APIs, localized display strings, or Web application modules.

Public consumers import from `@fluxloom/content`. Run `npm test` for catalog validation and `npm run typecheck` for package boundaries.

The explicit `@fluxloom/content/qa/precision-splitter` subpath is reserved for
automated QA and test harnesses. It composes an isolated catalog, matching Sim
content, and a coherent test unlock snapshot with distinct QA-only versions.
Normal application code must keep importing the production root entry and must
not import this subpath.
