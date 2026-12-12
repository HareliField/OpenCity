# Runtime checks

- Run a single check with `node commonstreet/tests/<name>-test.js` from the repository root. Run `node commonstreet/tests/run.js` after moving scripts or changing shared behavior. The runner discovers files ending in `-test.js`.
- Load the [shipped scripts](../index.html) and libraries. Set the starting conditions the assertion depends on, including weather and time. Keep both the ordinary case and a realistic variation.
- Verify visible changes in a [muted game preview](../../AGENTS.md#launching-and-inspecting-the-game). The VM checks exercise selected contracts. See the [check matrix](../../docs/development.md#verify-the-change).
