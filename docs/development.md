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

### Verify staged scripts alongside active editing

With changes staged on a shared checkout, run `python3 commonstreet/tools/staged_preview.py` for a [local staged-scripts preview](http://127.0.0.1:8766/index.html). It extracts the three game entry pages, scripts, styles and tests from the Git index once at startup. Asset directories are read from the local checkout, so freeze the files you are checking and verify their hashes. Stop the server with Control-C to discard the temporary script copy. Restart after staging another revision. This preview has no submission endpoint or contributor website.

Run `python3 commonstreet/tools/staged_preview.py --test` to test the same set of scripts sequentially, using the local runtime and editable source assets. Both commands leave the checkout, Git index and existing tabs untouched.

## Verify the change

For an asset or a furnished room, start with the [isolated Workshop](engineering/workshop.md) and its matching check below. It can open a single model without constructing the 256 blocks. Run the relevant integration route once the candidate is stable.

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
| Coupe body, instrument panel, cabin contacts and mirror release | `node tests/coastal-coupe-test.js` |
| Held objects and constrained contact | `node tests/handling-test.js` |
| Wind, grates, bark, flowers and tree culling | `node tests/urban-planting-test.js`, `node tests/planting-review-test.js` |
| Scheduled shifts, price ticket, LP contact and actual clothing motion | `node tests/shop-shifts-test.js`, `node tests/miro-test.js`, `node tests/ivy-test.js`, `node tests/suki-test.js` |
| [Coastal city](engineering/coastal-city.md), parcel contacts, guide and visitors | `node tests/compact-plan-test.js`, `node tests/compact-fronts-test.js`, `node tests/compact-guide-test.js`, `node tests/compact-neighbors-test.js` |
| Contact solver for the full city and coastal preview | `node tests/compact-physics-test.js` |
| Views, planting and distant terraces | `node tests/compact-foliage-test.js`, `node tests/compact-visibility-test.js`, `node tests/compact-render-test.js`, `node tests/outer-skyline-test.js` |
| Shore, market, pier and launch | `node tests/compact-harbor-test.js`, `node tests/quay-market-test.js`, `node tests/pier-beach-test.js`, `node tests/market-street-test.js` |
| Civic offices, park, florist and furnished courts | `node tests/public-reception-test.js`, `node tests/civic-fronts-test.js`, `node tests/park-pavilion-test.js`, `node tests/tide-florist-test.js`, `node tests/ferry-courts-test.js`, `node tests/bay-verandas-test.js` |
| Separate lane study | `node tests/lantern-gardens-test.js`, `node tests/lantern-services-test.js` |
| [Isolated streets](engineering/workshop.md#test-a-street), powered shopfronts, and sliding panes | `node tests/district-test.js`, `node tests/verve-studio-test.js`, `node tests/ferris-market-test.js`, `node tests/glazing-test.js` |
| [Shop interruption and recovery](../Character%20Sources/Coastal%20Cast/README.md#silent-reaction-study) | `node tests/shop-recovery-test.js` |
| [Vinyl lift and shop controls](engineering/verve-review.md#equipment-and-staff) | `node tests/vinyl-lift-test.js`, `node tests/shore-shops-test.js`, `node tests/ivy-test.js`, `node tests/juniper-tailor-test.js --street`, `node tests/verve-studio-test.js --street`, `node tests/suki-test.js` |
| [Coast, raincoat and laundry trials](engineering/verve-review.md#additional-local-trials) | `node tests/swell-review-test.js`, `node tests/coat-walk-test.js`, `node tests/wash-trial-test.js`, `node tests/lighthouse-test.js` |
| [Bakery, checkout and parked estate](engineering/verve-review.md#review-the-shops-and-parked-wagon) | `node tests/night-front-test.js`, `node tests/night-cases-test.js`, `node tests/night-kitchen-test.js`, `node tests/night-room-test.js`, `node tests/estate-test.js` |
| [Verve elevations and service passage](engineering/verve-review.md#upper-floors-and-the-service-passage) | `node tests/verve-elevations-test.js`, `node tests/verve-passage-test.js` |
| [Homes and water on the road](engineering/verve-review.md#homes-and-road-contact) | `node tests/fitted-homes-test.js`, `node tests/cottage-galley-test.js`, `node tests/verve-tread-film-test.js` |
| [Quay and freight studies](engineering/verve-review.md#harbor-and-freight) | `node tests/quay-review-test.js`, `node tests/freight-review-test.js` |
| [Ida in the Wash House](engineering/verve-review.md#basket-shift) | `node tests/wash-fitting-test.js` |
| [Ida basket fitting](../Character%20Sources/Coastal%20Cast/AH-R0001/README.md) | `node tests/ida-study-test.js` |
| [Pier contact and lighthouse lighting](engineering/verve-review.md#pier-and-cove) | `node tests/pier-review-test.js`, `node tests/swell-review-test.js`, `node tests/lighthouse-test.js`, `node tests/fitted-homes-test.js` |
| [Coastal camera visibility](engineering/verve-review.md#pier-and-cove) | `node tests/coastal-view-test.js` |
| [Verve ground and live contact](engineering/verve-review.md) | `node tests/verve-site-test.js`, `node tests/verve-roadbed-test.js`, `node tests/verve-paving-test.js`, `node tests/verve-clay-finish-test.js`, `node tests/verve-dig-motion-test.js`, `node tests/verve-soil-contact-test.js`, `node tests/verve-recovery-test.js` |
| [Fracture and wheel loads](engineering/verve-review.md) | `node tests/verve-fragments-test.js`, `node tests/verve-scar-finish-test.js`, `node tests/verve-tyre-contact-test.js` |
| [Verve installation and drainage](engineering/verve-review.md) | `node tests/verve-lab-test.js`, `node tests/verve-ironwork-test.js`, `node tests/verve-barriers-test.js`, `node tests/verve-runoff-test.js`, `node tests/verve-contact-test.js` |
| [High street visibility and shadows](engineering/verve-review.md) | `node tests/verve-bounds-test.js`, `node tests/verve-occlusion-test.js`, `node tests/verve-shells-test.js`, `node tests/verve-fitting-view-test.js`, `node tests/verve-render-test.js`, `node tests/verve-roof-light-test.js`, `node tests/verve-skin-pass-test.js`, `node tests/verve-sightlines-test.js` |
| [Verve measurements](engineering/verve-review.md) | `node tests/verve-evidence-test.js`, `node tests/verve-trials-test.js`, `node tests/verve-radiance-test.js` |
| [Verve drawing book](../commonstreet/verve-plan.html#city) | `node tests/verve-book-test.js`, `node tests/verve-works-plan-test.js`, `node tests/verve-parcel-plan-test.js`, `node tests/verve-household-plan-test.js` |
| Tailor, coffee and hospital | `node tests/juniper-tailor-test.js`, `node tests/mare-coffee-test.js`, `node tests/civic-lobby-test.js` |
| Lobby seat contacts and table service | `node tests/hospitality-review-test.js`, `node tests/civic-lobby-test.js --hospitality` |
| [Maré handoff](engineering/verve-review.md#additional-local-trials) | `node tests/coffee-pickup-test.js`, `node tests/handling-test.js` |
| Shore and container | `node tests/flotation-test.js`, `node tests/tide-bench-test.js`, `node tests/soundings-test.js`, `node tests/handling-test.js` |
| Catalog desk and first block | `node tests/atlas-desk-test.js`, `node tests/first-block-test.js`, `node tests/district-test.js` |
| Camera clearance, framing and scenery memory | `node tests/follow-camera-test.js`, `node tests/scenery-pool-test.js` |
| Full-city High reflections, visibility, light reuse and compressed texture fallback | `node tests/full-city-test.js`, `node tests/street-layer-test.js`, `node tests/static-buffers-test.js` |
| Frame timing and automatic quality | `node tests/frame-test.js`, `node tests/frame-profile-test.js` |
| Thin panels, compound bodies, walking and moving doors | `node tests/contact-stress-test.js`, `node tests/contact-motion-test.js` |
| Title loading, controls and debug controller | `node tests/launch-test.js`, `node tests/agent-test.js`, `node tests/motion-capture-test.js` |
| Visible surfaces, instancing, moving window leaves and distant foliage | `node tests/city-view-test.js`, `node tests/city-fixtures-test.js`, `node tests/scenery-lod-test.js`, `node tests/contact-light-test.js`, `node tests/texture-sharing-test.js` |
| Collision alignment, detached parts, re-entry and test cart | `node tests/assembly-test.js`, `node tests/fixture-stream-test.js`, `node tests/workshop-impact-test.js` |
| Street furniture and two-wheelers | `node tests/esplanade-test.js`, `node tests/cycle-works-test.js`, `node tests/cycle-ride-test.js` |
| Furnished floors, office and branch | `node tests/room-furniture-test.js`, `node tests/room-placement-test.js`, `node tests/fitting-pool-test.js`, `node tests/bank-hall-test.js`, `node tests/bookseller-test.js` |
| Cottages, retail equipment and exercise | `node tests/cottage-test.js`, `node tests/retail-fixtures-test.js`, `node tests/shore-shops-test.js`, `node tests/fitness-test.js` |
| [Keeper lever and stock visitor](engineering/verve-review.md#keeper-door-contact) | `node tests/door-reach-test.js` |
| [Awning cover at Marina Arcade](engineering/verve-review.md#narrow-awnings) | `node tests/weather-cover-test.js` |
| [Brisk and slow stride on the suited visitor](engineering/verve-review.md#stock-visitor-stride) | `node tests/stock-stride-test.js` |
| Stock suit hair, shared rig and motion | `node tests/suit-hair-test.js` |
| [Seabright exercise fit](engineering/workshop.md#exercise-contact) | `node tests/exercise-fit-test.js`, `node tests/exercise-room-test.js` |
| [Tile registration, fallback and room lighting](engineering/verve-review.md#market-flats-and-tidewater) | `node tests/quarry-floor-test.js` |
| Working market aisle, prep benches and routes | `node tests/market-floor-test.js` |
| South displays, brackets, cabinet support and approach | `node tests/market-frontage-test.js` |
| [Market Flats and Tidewater service routes](engineering/verve-review.md#market-flats-and-tidewater) | `node tests/supply-review-test.js` |
| Water plant, wharf buildings, ground and wheel contacts | `node tests/waterworks-test.js`, `node tests/repair-yard-test.js`, `node tests/microclimate-test.js`, `node tests/wheel-query-test.js` |
| [Character studio](../commonstreet/player-studio.html), anatomical controls, mirrored adjustments and extra joints | `node tests/player-studio-test.js`, `node tests/player-anatomy-test.js`, `node tests/player-shoulders-test.js`, `node tests/player-mirror-test.js`, `node tests/player-atlas-test.js` |
| Original studio motion and playable player fit | `node tests/player-wardrobe-test.js`, `node tests/player-study-test.js`, `node tests/player-fit-test.js` |
| Aim controls and camera | `node tests/aim-view-test.js`, `node tests/follow-camera-test.js` |
| Street cast and shop shifts | `node tests/street-wardrobe-test.js`, `node tests/mavis-test.js` |
| Player animations, driving and equipment | `node tests/player-actions-test.js`, `node tests/player-driver-test.js`, `node tests/player-equipment-test.js`, `node tests/player-ground-actions-test.js`, `node tests/player-tailor-test.js` |
| Walking controls, stairs and vehicle avoidance | `node tests/keyboard-travel-test.js`, `node tests/traversal-test.js`, `node tests/fleet-avoidance-test.js` |
| Houses and staffed interiors | `node tests/residential-test.js`, `node tests/seabright-hall-test.js`, `node tests/palm-breakfast-test.js`, `node tests/palm-hospitality-test.js`, `node tests/palm-return-test.js` |
| City sound and mixer | `node tests/soundscape-test.js` |
| [Road deck and kerb contact](engineering/verve-review.md#grades-and-tyre-support) | `node tests/road-review-test.js`, `node tests/kerb-review-test.js` |
| Hillside roads and shop transactions | `node tests/bluffs-test.js`, `node tests/retail-test.js` |
| Street inspection and artwork | `node tests/street-lab-test.js`, `node tests/street-textures-test.js` |
| Street surfaces, crossings and traffic | `node tests/street-test.js`, `node tests/traffic-flow-test.js`, `node tests/traffic-conflict-test.js` |
| Driving, vehicle components and fit | `node tests/physics-test.js`, `node tests/vehicle-components-test.js`, `node tests/roadster-test.js`, `node tests/road-mirrors-test.js` |
| Buildings, services and interactions | `node tests/building-construction-test.js`, `node tests/gameplay-test.js` |
| Environment and coast | `node tests/weather-test.js`, `node tests/lighthouse-test.js` |
| Scenery models and decoration | `node tests/city-asset-test.js` |
| Resident assets | `node tests/resident-cast-test.js`, `node tests/uniform-surface-test.js`, `node tests/resident-secondary-test.js` |
| Resident routines and roles | `node tests/resident-test.js`, `node tests/officer-rig-test.js`, `node tests/pavement-test.js` |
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
