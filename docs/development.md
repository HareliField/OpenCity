# Development and verification

Use the [project instructions](../AGENTS.md) for checkout and delivery. The playable tree is `commonstreet/`. Keep the native source directories alongside it when running asset checks or rebuilds.

## Choose a checkout

For play and development, clone with Git LFS smudging disabled to avoid fetching large source-only models. The runtime has its own checked-in assets.

```sh
GIT_LFS_SKIP_SMUDGE=1 git clone --filter=blob:none --no-checkout https://github.com/HareliField/OpenCity.git
cd OpenCity
git sparse-checkout set --no-cone '/*' '!/Character Sources/Residents/' '!/Meshy Sources/Original GLBs/' '!/commonstreet/Visual Target References/'
GIT_LFS_SKIP_SMUDGE=1 git checkout main
```

For a full art checkout, use a regular clone with Git LFS installed. In an existing sparse checkout, inspect `git sparse-checkout list` and `git status` before changing your selection. To restore all ordinary sources, run `GIT_LFS_SKIP_SMUDGE=1 git sparse-checkout disable`. A partial clone may need the network. For a specific LFS collection, use `git lfs pull --include="Meshy Sources/Character Build Test Originals/**"` or a narrower path.

The reduced selection omits editable resident masters, original Meshy generations and photo references. They remain in Git. Restore the relevant files before following native source links, rebuilding art, or comparing a photograph. Keep the source library locations intact.

## Start a local preview

From the repository root, run:

```sh
python3 commonstreet/tools/serve.py
```

The server binds to `127.0.0.1`. Add `--port 8766` if the default port is in use. The entry points are [the game](http://127.0.0.1:8765/index.html), [the contribution site](http://127.0.0.1:8765/city/), [model preview](http://127.0.0.1:8765/model-preview.html), and [agent mode](http://127.0.0.1:8765/index.html?agent=1). Play uses the checked-in runtime without an npm install or bundling. Agents follow the [muted browser instructions](../AGENTS.md#launching-and-inspecting-the-game).

Check [tools/package.json](../commonstreet/tools/package.json) when a conversion script imports npm packages. Run `npm ci --prefix commonstreet/tools` from the root if you need those dependencies. The focused checks are launched directly with Node. Asset rebuilding has its own dependencies and entry points in the [Blender library](../Blender%20Sources/README.md) and [character pipeline](../Character%20Sources/README.md).

## Verify the change

Start at the repository root. All three checks run without installing the art conversion packages.

| Scope | Command | What it checks |
| --- | --- | --- |
| Repository and docs | `python3 commonstreet/tools/check_repo.py` | Staged Markdown links, fragments, website resources, tool paths, script inclusion and approved LFS records. Stage the intended paths first. The check reads the Git index, including sparse sources. |
| Source model inbox | `python3 -m unittest -v submissions.test_inbox` | Size tiers, malformed files, rights fields, capacity, review decisions, isolated LFS staging and the WSGI route. Install Git LFS for the staging check. |
| Game | `node commonstreet/tests/run.js` | All focused runtime checks. The runner starts each check in a fresh process. |

For the site, verify [Copy agent prompt](http://127.0.0.1:8765/city/), the readable fallback and [model drop at narrow and wide sizes](../submissions/README.md#verification). Confirm the server location before sending a test file.

### Focused game checks

Run the relevant command below from `commonstreet/`. These scripts exercise specific contracts. Visible behavior, actual browser loading, input placement, and playability still need a game preview when affected.

| Changed area | Focused commands |
| --- | --- |
| Frame timing and automatic quality | `node tests/frame-test.js`, `node tests/frame-profile-test.js` |
| Thin panels, compound bodies, walking and moving doors | `node tests/contact-stress-test.js`, `node tests/contact-motion-test.js` |
| Debug controller | `node tests/agent-test.js` |
| Street surfaces, crossings and traffic | `node tests/street-test.js` |
| Driving, vehicle components and fit | `node tests/physics-test.js`, `node tests/vehicle-components-test.js`, `node tests/roadster-test.js` |
| Buildings, services and interactions | `node tests/building-construction-test.js`, `node tests/gameplay-test.js` |
| Environment and coast | `node tests/weather-test.js`, `node tests/lighthouse-test.js` |
| Scenery models and decoration | `node tests/city-asset-test.js` |
| Resident assets | `node tests/resident-cast-test.js`, `node tests/resident-secondary-test.js` |
| Resident routines and roles | `node tests/resident-test.js`, `node tests/officer-rig-test.js` |
| Police, traffic tickets and cases | `node tests/police-test.js`, `node tests/traffic-ticket-test.js`, `node tests/street-case-test.js`, `node tests/scene-response-test.js` |

The [engineering guide](engineering/README.md) pairs test cases with code and playable routes. The [frame check](../commonstreet/tests/frame-test.js) supplies synthetic intervals to the runtime loop. The [physics check](../commonstreet/tests/physics-test.js) repeats the braking run under cover. The [lighthouse check](../commonstreet/tests/lighthouse-test.js) probes stacked floors at one horizontal position. The [resident check](../commonstreet/tests/resident-test.js) compares staying and leaving while Ida puts her basket down. These are controlled cases. They do not measure live frame rates or prove visual quality.

For a gameplay or visual change, first use the normal entry point. Start from a known location and try the regular path plus one condition likely to expose a regression. Examples include rain on a ramp, a lift door with an obstruction, or a service with power off and restored. Use agent mode to set up, isolate and reproduce the scene. Record starting conditions, commands and events for a scripted reproduction. Traffic and pedestrians can vary between sessions.

Check a cold load or a second graphics setting when changing streamed assets or rendering. Check touch and keyboard when changing an interaction. For documentation, verify local paths, heading anchors, commands and any moved inbound links. Report the checks you exercised, their results, and the affected behavior you could not verify. [Review evidence](collaboration.md#a-reviewable-proposal)

## Release handoff

The maintainer verifies the proposed revision, merges through the applicable workflow, and verifies the merged preview before publishing. Use the current release configuration and confirm who controls publication.

- Verify the play entry point at `/index.html`, the contribution page at `/city/`, and **Copy agent prompt** on the staged build.
- Test the [inbox configuration](../submissions/README.md#running-the-inbox) with a disposable file. Verify the receipt and rejection. For a static-only deployment, confirm that unavailable uploads are reported before transfer.
- Verify first load, asset responses, Play, **Sound off**, the map, and the most important changed route or interaction. Use the agent launch rules when checking the game.
- Verify any host-specific behavior the game relies on, including relative paths and compressed model delivery when used. A loopback preview establishes local behavior.
- Publish notes with contributor credit and the source revision. Record the previous tested build and how to restore it without losing later repository work.

[Open release decisions](decisions.md) · [Scheduled review proposal](review-automation.md)

## Updating an older checkout

The entry points and local server command are unchanged. Update local scripts and bookmarks after pulling the reorganization.

| Previous path | Current path |
| --- | --- |
| `commonstreet/js/<name>.js` | See [system ownership](architecture.md#system-ownership). Shared startup files remain at the top level. |
| Game styles at the root or inline | [commonstreet/css/](../commonstreet/css/) |
| `commonstreet/tools/*-test.js` | [commonstreet/tests/](../commonstreet/tests/). The former `ptest.js` is [physics-test.js](../commonstreet/tests/physics-test.js). |
| Art scripts directly under tools | [art/](../commonstreet/tools/art/) and [legacy/](../commonstreet/tools/legacy/). See [tool map](../commonstreet/tools/README.md). |
| Top-level game ZIP | [Historical snapshot](../archive/README.md) |

Deploy the HTML, CSS and scripts from one revision together. Keep the previous tested tree for rollback. A stale shell can request the old script locations.
