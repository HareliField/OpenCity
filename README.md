# Commonstreet

Explore a coastal city in your browser and help build its next block. Walk from the Wash House to the waterfront, drive across the viaduct in a storm, or follow one of 1,500 residents home through the [city stories](commonstreet/stories/residents/README.md).

[Watch the launch film](commonstreet/films/commonstreet-launch-trailer.mp4) · [Film credits](commonstreet/films/commonstreet-launch-credits.md) · [World map](docs/world-map.md) · [Project map](docs/README.md)

## Play locally

From the repository root, start the server with Python 3.9 or newer. The game runs from the checked-in files without a build step.

```sh
python3 commonstreet/tools/serve.py
```

Open [the game](http://127.0.0.1:8765/index.html) and press **Play**. Move with the arrow keys or touch stick. Press **C** or **Action** to interact. The round radar opens the map. Sound starts off.

[Player manual](commonstreet/README.md#play-locally) · [Rules of play](docs/play-rules.md) · [First checkout and disk space](docs/development.md#choose-a-checkout) · [Agent preview rules](AGENTS.md#launching-and-inspecting-the-game)

## Help build the city

The [local contribution site](http://127.0.0.1:8765/city/) shows examples and provides a [copy-ready prompt](commonstreet/city/contribute.txt). You can also drop a model onto the page. **Local submissions stay on your computer.** See [how to submit an original](submissions/README.md#for-artists) for the project review route.

| What you have | Start here | What to share |
| --- | --- | --- |
| A 3D model | [Source model inbox](submissions/README.md) | One self-contained GLB, artist credit, origin and terms. Standard review covers up to 250 MB. |
| A game-ready prop | [Model library](commonstreet/models/scenery/library/README.md) | A compact GLB, its record and a [preview](http://127.0.0.1:8765/model-preview.html). |
| A place to improve | [Decorations](commonstreet/world/decorations/README.md) or [building design](CONTRIBUTING.md#buildings-shops-and-trade) | A location, before and after views, and a nearby walking route. |
| A resident or adventure | [Resident directory](commonstreet/stories/residents/directory.md) · [Adventure brief](docs/product.md#adventure-brief) | The people, place, ordinary routine and what changes. |
| A fix or feature | [System owners](docs/architecture.md#system-ownership) · [Checks](docs/development.md#verify-the-change) | A reproducible preview, results and any gaps. |
| A bug report | [Open an issue](https://github.com/HareliField/OpenCity/issues/new/choose) | Where you started, what you tried and what happened. |

Read [Contributing](CONTRIBUTING.md) for the design guide and [the city rulebook](docs/collaboration.md#city-rulebook) for review scope. With the public agent prompt, you approve the local preview before submission. Maintainers decide what merges and ships.

## Find your way around

- [`commonstreet/`](commonstreet/README.md) contains the browser game, website, assets, tests and local tools.
- [`submissions/`](submissions/README.md) contains the source model service, review commands and approved originals.
- [`docs/`](docs/README.md) maps project decisions, contributor guides, and the [editable art libraries](docs/README.md#editable-art).
- [`AGENTS.md`](AGENTS.md) routes coding agents to directory-specific instructions.

[HareliField/OpenCity](https://github.com/HareliField/OpenCity) is the project repository. Check the [code and asset terms](docs/decisions.md#public-code-and-asset-terms) and each asset’s provenance before reuse.
