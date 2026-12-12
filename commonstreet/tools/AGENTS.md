# Local tools and verification

Read the relevant [development and verification](../../docs/development.md) section for the local server, Node checks, or release preview.

- Preserve loopback serving, the game-directory root, source reload behavior and compressed GLB fallback when changing `serve.py`.
- Find active generators in [art/](art/). Leave historical scripts in [legacy/](legacy/) out of the preview workflow. Runtime checks have [separate instructions](../tests/AGENTS.md).
- For generators, read the owning source guide first. Prefer rebuilding the smallest affected set and inspect generated paths, references, and binary changes before staging. Close over the required manifest or placement changes when they are part of the same output.
