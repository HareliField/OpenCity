# Game tools

Run commands from the repository root. Play requires Python 3.9+ and the game files.

| Task | Entry point |
| --- | --- |
| Serve the game and contribution site | `python3 commonstreet/tools/serve.py` · [Preview guide](../../docs/development.md#start-a-local-preview) |
| Check staged links and file references | `python3 commonstreet/tools/check_repo.py` |
| Test model intake and review | `python3 -m unittest -v submissions.test_inbox` · [Inbox setup](../../submissions/README.md) |
| Run all game checks | `node commonstreet/tests/run.js` · [Choose one check](../../docs/development.md#verify-the-change) |
| Rebuild scenery | [art/](art/) · [Blender build order and dependencies](../../Blender%20Sources/README.md) |
| Extract named animations | `node commonstreet/tools/art/anim.mjs input.glb output.gltf Walk,Speak` after `npm ci --prefix commonstreet/tools` |
| Fit a resident | [Character factory](../../Character%20Sources/Factory.md) |

[legacy/](legacy/) keeps early import, texture and capture experiments for provenance. Some depend on another machine's absolute paths and browser setup. Use the [current preview workflow](../../AGENTS.md#launching-and-inspecting-the-game) for verification.
