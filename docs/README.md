# Commonstreet project map

[Start the game](../README.md#play-locally) · [Contribute](../CONTRIBUTING.md) · [Review rules](collaboration.md#city-rulebook) · [Agent instructions](../AGENTS.md)

## Explore the systems

Start with [one model used at two counters](engineering/README.md#trace-a-change-across-files), then follow a question into the runtime.

[Interrupt a laundry shift](engineering/residents.md) · [Climb the lighthouse](engineering/lighthouse.md) · [Brake after rain](engineering/driving.md) · [Handle a slow frame](engineering/runtime.md)

[Inspect one asset or room](engineering/workshop.md) · [Plan and verify a replacement](engineering/renewal.md) · [Original reference sets](../Blender%20Sources/Coastal%20Renewal/README.md)

## Choose the right guide

| Question | Read first | Follow up |
| --- | --- | --- |
| What is the city like? | [Product direction](product.md) | [World map](world-map.md) and [resident directory](../commonstreet/stories/residents/directory.md) |
| What can I do today? | [Player manual](../commonstreet/README.md) | [Rules of play](play-rules.md) |
| What can I add? | [Contribution paths](collaboration.md#choose-a-contribution-path) | [Design guide](../CONTRIBUTING.md) and [visual design system](design-system.md) |
| How do I submit a model? | [Artist guide](../submissions/README.md#for-artists) | [Reviewer commands](../submissions/README.md#for-reviewers) |
| How do I use art in the game? | [Game model library](../commonstreet/models/scenery/library/README.md) | [Decorative placements](../commonstreet/world/decorations/README.md) |
| How do I change a system? | [Runtime ownership](architecture.md#system-ownership) | [Local setup and checks](development.md) |
| Who can approve or release? | [Roles and authority](collaboration.md#roles-and-authority) | [Review checklist](collaboration.md#what-a-reviewer-checks) and [release checks](development.md#release-handoff) |
| Where did the code, movement and art come from? | [Credits and production sources](credits.md) | [Project terms](decisions.md#public-code-and-asset-terms) |
| Where does a rule belong? | [Knowledge maintenance](knowledge.md) | [Decisions and open questions](decisions.md) |

## Repository layout

The local server exposes `commonstreet/`. Paths in this table start at the repository root.

| Directory | Responsibility |
| --- | --- |
| [commonstreet/](../commonstreet/AGENTS.md) | Game shell, [styles](../commonstreet/css/), player manual and [model preview](../commonstreet/model-preview.html). |
| [commonstreet/js/](../commonstreet/js/AGENTS.md) | Startup and shared state at the top level. Subdirectories group [runtime systems](architecture.md#system-ownership). |
| [commonstreet/city/](../commonstreet/city/AGENTS.md) | Contribution page, videos, file picker and [agent prompt](../commonstreet/city/contribute.txt). |
| [commonstreet/models/](../commonstreet/models/AGENTS.md) and [world/](../commonstreet/world/) | Reusable scenery, legacy models and site-specific placement records. |
| [commonstreet/stories/](../commonstreet/stories/AGENTS.md) and [assets/](../commonstreet/assets/AGENTS.md) | Resident canon, appearances, rigs and motion. |
| [commonstreet/lib/](../commonstreet/lib/), [tex/](../commonstreet/tex/) and [audio/](../commonstreet/audio/) | Vendored runtime libraries, textures and recordings. |
| [commonstreet/films/](../commonstreet/films/) and [Visual Target References/](../commonstreet/Visual%20Target%20References/) | Recorded scenes and reference images. |
| [commonstreet/tests/](../commonstreet/tests/AGENTS.md) and [tools/](../commonstreet/tools/README.md) | Runtime checks, local server, repository checks, art generators and legacy scripts. |
| [submissions/](../submissions/README.md) | Server-side review code and approved source files. The private queue lives outside the checkout. |
| [docs/](AGENTS.md) and [.github/](../.github/pull_request_template.md) | Guides, decisions and contribution templates. |
| [archive/](../archive/README.md) | Historical game snapshot. |

## Editable art

The native libraries sit beside the game. Some Blender masters and glTF files refer to runtime resources by relative path. Preserve those paths when editing and [restore omitted sources](development.md#choose-a-checkout) before rebuilding.

| Source | Find an asset | Instructions |
| --- | --- | --- |
| [Blender Sources](../Blender%20Sources/README.md) | Named collections, generation order and metric exports | [Blender rules](../Blender%20Sources/AGENTS.md) |
| [Character Sources](../Character%20Sources/README.md) | [Cast](../Character%20Sources/Directory.md), [factory](../Character%20Sources/Factory.md) and [motion](../Character%20Sources/Motion/README.md) | [Character rules](../Character%20Sources/AGENTS.md) |
| [Meshy Sources](../Meshy%20Sources/README.md) | [Generation receipts](../Meshy%20Sources/Asset%20Manifest.json) and [photo index](../Meshy%20Sources/City%20reference%20index.md) | [Meshy rules](../Meshy%20Sources/AGENTS.md) |
| [Submitted originals](../submissions/approved/) | One folder per approved model with its original and source record | [Submission rules](../submissions/AGENTS.md) |

## Maintainers

Read [the review and rollback procedure](development.md#release-handoff) before publication. The [scheduled review handoff](review-automation.md) is a proposal. See [project decisions](decisions.md) for open questions.
