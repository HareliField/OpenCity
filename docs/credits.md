# Code, art and recordings

[Project map](README.md) · [Editable sources](README.md#editable-art) · [Public terms](decisions.md#public-code-and-asset-terms)

Commonstreet combines a game written for this city with third-party libraries, motion capture, procedurally built geometry and generated assets. The records below describe how the pieces fit together. Check the relevant source record before reusing an asset. The project has no blanket redistribution license.

## Code and collaboration

The repository contains the [city construction and game logic](architecture.md#system-ownership), [control and rendering loop](engineering/runtime.md), [authoring tools](../commonstreet/tools/README.md) and [runtime checks](development.md#verify-the-change). The browser loads vendored copies of [Three.js](../commonstreet/lib/three.min.js), [GLTFLoader](../commonstreet/lib/GLTFLoader.js), [SkeletonUtils](../commonstreet/lib/SkeletonUtils.js) and [cannon-es](../commonstreet/lib/cannon.js). The [vehicle integration](../commonstreet/js/vehicles/phys.js), for example, extends the library’s raycast vehicle with the city’s weather and surface rules.

Development includes AI-assisted coding, testing and documentation. The public [contribution prompt](../commonstreet/city/contribute.txt) describes the preview and approval process. The [commit history](https://github.com/HareliField/OpenCity/commits/main/) records individual changes. It cannot by itself establish who made every design decision or how much assistance went into a change.

The [title screen](../commonstreet/css/launch.css) uses [Anton](../commonstreet/css/type/Anton-Regular.ttf), by the Anton Project Authors. The unmodified TrueType font comes from [Google Fonts](https://github.com/google/fonts/tree/main/ofl/anton) with its [SIL Open Font License](../commonstreet/css/type/Anton-OFL.txt). The [Verve Street illustration](../commonstreet/tex/commonstreet-title.png), [coastal studies](../Blender%20Sources/Coastal%20Renewal/README.md) and leaf and bark artwork are original OpenAI image generations. The [Workshop](engineering/workshop.md) displays and records the actual Three.js meshes.

## People and movement

| Material | Source and use |
| --- | --- |
| Fitted clothing and work routines | [Player study](../Character%20Sources/Coastal%20Player/README.md) and [Miro Quade](../Character%20Sources/Coastal%20Cast/AH-R0046/README.md) each identify the original views, Meshy request, solver, reference files and fitted game meshes. |
| Resident stories | [Ten volumes](../commonstreet/stories/residents/README.md) and a [named directory](../commonstreet/stories/residents/directory.md) connect the fictional cast. Written events can exist without corresponding gameplay. |
| Character production | The [character guide](../Character%20Sources/README.md) records photographic fitting, ImageGen and Realistic Vision references, MediaPipe processing, MakeHuman and CharacterCreator sources. See [asset-level records](../Character%20Sources/Anatomy/asset_licenses.json) and [upstream notes](../Character%20Sources/Anatomy/LICENSE-NOTES.md). |
| Base avatars | Microsoft Rocketbox assets are used in the game’s actor system. See the [included license](../commonstreet/models/ROCKETBOX-LICENSE.md) and [avatar cast](../commonstreet/models/cast.json). |
| Captured movement | The [motion guide](../Character%20Sources/Motion/README.md) credits the Carnegie Mellon University Graphics Lab and the BVH conversion by Bruce Hahne. The [catalog](../Character%20Sources/Motion/catalog.json) identifies trials and checksums. The [Ida study](engineering/residents.md) shows how the game adapts movement to a prop. |

## Buildings, objects and environment

- [Blender libraries](../Blender%20Sources/README.md) contain editable collections, generators and source references. The [lighthouse](engineering/lighthouse.md) is one example of exporting appearance and collision geometry together.
- [Meshy production notes](../Meshy%20Sources/README.md) and the [asset manifest](../Meshy%20Sources/Asset%20Manifest.json) distinguish original generations from repaired or optimized exports. The [shop register](../commonstreet/models/scenery/library/shop-register.json) includes its own credit and the current status of its terms.
- [Poly Haven materials and sky](../Meshy%20Sources/README.md#natural-photos-generation) contribute to the environment. Street dimensions and markings also draw on [municipal design references](../commonstreet/README.md#streets-and-traffic).
- [Submitted originals](../submissions/approved/) retain their own artist credit, origin and redistribution terms. Approval for the source library is separate from inclusion in play.

## Recorded scenes

| Media | What it shows |
| --- | --- |
| [Launch film](../commonstreet/films/commonstreet-launch-trailer.mp4) | An edited introduction combining staged and recorded city scenes, real-world footage, graphics and synthesized narration. [Film credits and source links](../commonstreet/films/commonstreet-launch-credits.md) |
| [Ida at the Wash House](../commonstreet/films/ida-at-the-wash-house.mp4) · [Lev at the port](../commonstreet/films/lev-bellamy-at-the-port.mp4) | Recorded character studies. Compare them with the [production directory](../Character%20Sources/Directory.md). |
| [City screenshots](../Meshy%20Sources/City%20Review/) | The README and engineering guides use recorded city views. The [district index](../Meshy%20Sources/City%20reference%20index.md) separates those views from the source photos. |

For new contributions, record the artist, origin, terms and any generation or conversion steps where the asset lives. Keep private receipts out of public records. [Review checklist](collaboration.md#what-a-reviewer-checks)
