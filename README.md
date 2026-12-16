# Commonstreet

**Commonstreet is a browser-based 3D game set in a coastal city.** Walk into a laundromat, interrupt a resident’s shift, or drive from the shop row to a lighthouse with 96 climbable steps. Contributors add places, people and routines to the same map.

[Play locally](#play-locally) · [Launch film](commonstreet/films/commonstreet-launch-trailer.mp4) · [Engineering guide](docs/engineering/README.md) · [Contribute](CONTRIBUTING.md) · [Documentation](docs/README.md)

![A player facing the shopfronts on Foundry Street, with windows and a parked saloon reflected in the wet road.](Meshy%20Sources/City%20Review/Riverside%20shop%20row.jpg)

*Foundry Street after rain. [How wet surfaces affect driving](docs/engineering/driving.md) · [Scene and film credits](docs/credits.md#recorded-scenes)*

## Play locally

Use Python 3.9 or newer and a WebGL-capable browser. The [smaller checkout](docs/development.md#choose-a-checkout) includes the playable game. The full repository also contains several gigabytes of editable art.

From the repository root, start the local server. No build or package installation is required for play.

```sh
python3 commonstreet/tools/serve.py
```

Open [Commonstreet](http://127.0.0.1:8765/index.html) and enter your email on the early access page. Press **Play** to enter the city, then **Back to site** to return. See [Playground storage](playground/README.md) for details. Move with the arrow keys or touch stick, use **C** or **Action** to interact and open the round radar to travel. Sound starts off. For a slower device, try [Low graphics](http://127.0.0.1:8765/index.html?q=0).

| [Ferry Street](docs/world-map.md) | [Lighthouse Cove](docs/engineering/lighthouse.md) |
| --- | --- |
| ![Tile roofs, front gardens and marked crossings in the western residential blocks.](Meshy%20Sources/City%20Review/Ferry%20Street%20cottages.jpg) | ![Aerial view of the stone lighthouse between the beach and the coastal road.](Meshy%20Sources/City%20Review/Lighthouse%20Cove.jpg) |
| Walk from a garden gate to the next crossing. Watch where vehicles stop. | Enter from the west, climb the spiral and walk around the lantern gallery. |

[Player manual](commonstreet/README.md#play-locally) · [Rules of play](docs/play-rules.md) · [Resident stories](commonstreet/stories/residents/README.md)

## Inside the city

Each browser tab runs its own simulation. Players explore independently, and contributions become part of the city through repository review. The 16 × 16 grid spans 1,024 metres on each side, with the coast and freight terminal extending beyond it.

The game uses JavaScript, Three.js and cannon-es. These four guides follow a feature from a visible result to the source and its tests.

- **[The Wash House](docs/engineering/residents.md)** — Follow a single press of **C** through the action resolver, a basket animation and a second check that the customer is still there. See how a directory of 1,500 residents fits into a much smaller set of active character models.
- **[Lighthouse Cove](docs/engineering/lighthouse.md)** — Trace the same Blender layout through a walkable staircase, camera obstruction and the landing of a falling parcel.
- **[Palm Street](docs/engineering/driving.md)** — Compare braking on dry, wet, snowy and sheltered surfaces. Follow a car’s rear tyres through a turn.
- **[The frame loop](docs/engineering/runtime.md)** — See how the game responds to a 400 ms stall and when it trades reflection detail for shorter frames.

To run the game checks from the repository root with Node.js, use `node commonstreet/tests/run.js`. The [verification guide](docs/development.md#verify-the-change) covers individual tests, the source model inbox and documentation checks.

## Help build the city

[Open the local contribution site](http://127.0.0.1:8765/city/) for examples and a [copy-ready coding prompt](commonstreet/city/contribute.txt). Public agent contributions stay local until the contributor approves submission. Maintainers decide what merges and ships.

| Start with | First step |
| --- | --- |
| A 3D original | [Submit a GLB for review](submissions/README.md#for-artists). Standard review covers up to 250 MB. The local drop area saves to your computer only. |
| A game-ready object | [Add a library model](commonstreet/models/scenery/library/README.md), then inspect it in the [model preview](http://127.0.0.1:8765/model-preview.html). |
| A place or story | [Place a decoration](commonstreet/world/decorations/README.md), [find a resident](commonstreet/stories/residents/directory.md) or [plan an adventure](docs/product.md#adventure-brief). |
| A bug or feature | [Open an issue](https://github.com/HareliField/OpenCity/issues/new/choose) with a starting point and a short example. Check the [city rulebook](docs/collaboration.md#city-rulebook) for review scope. |

## Find your way around

[System ownership](docs/architecture.md#system-ownership) · [Repository layout](docs/README.md#repository-layout) · [Editable art](docs/README.md#editable-art) · [Agent instructions](AGENTS.md)

See [credits and production sources](docs/credits.md) for the libraries, motion capture, generated assets and recorded scenes. Check [project terms](docs/decisions.md#public-code-and-asset-terms) and the individual source records before reuse.
