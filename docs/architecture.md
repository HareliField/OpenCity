# Architecture and technical stack

The game is a browser application served from `commonstreet/`. It loads checked-in scripts, models, textures and audio directly. The contribution site at `/city/` has an optional [model inbox](#model-submission-boundary). Play and the agent prompt work independently of the inbox.

For a guided route through the implementation, [follow a player interaction](engineering/residents.md#follow-the-input) or [trace a frame](engineering/runtime.md). See [credits](credits.md) for the origin of the libraries and assets.

## Stack

| Layer | What the repository uses |
| --- | --- |
| Game shell and controls | HTML and CSS, a full-screen canvas, and classic JavaScript scripts in the order defined by [index.html](../commonstreet/index.html). Specialized panels have their own stylesheets. |
| Contribution site | HTML, CSS, browser ES modules, video clips, a plain-text prompt and a same-origin upload form. [Site source](../commonstreet/city/index.html) |
| Rendering and assets | Vendored Three.js r128, GLTFLoader and SkeletonUtils. WebGL draws the scene with WebGL2 enabling additional post-processing. GLB/glTF packages, texture atlases, procedural geometry, and instancing cover different parts of the city. [Runtime libraries](../commonstreet/lib/) |
| Simulation | Vendored cannon-es for rigid bodies and vehicle suspension. JavaScript implements game state, resident behavior, streets, environment, access, utilities and fictional incidents. |
| Audio | Web Audio supplies synthesized game sounds. Checked-in media supplies recorded material. The game sound control starts off. |
| Development | Python loopback HTTP server. Focused Node scripts exercise browser source in a VM and use the shipped libraries where applicable. Conversion tools have a separate npm lockfile. [Development guide](development.md) |
| Asset production | Blender and Python tools for native models and exports. The Meshy source library preserves references, raw generations, and reviewed exports. The character pipeline fits individual assets and packages shared resources. [Production sources](README.md#repository-layout) |

## Runtime flow

The player, world and renderer share a browser tab. Arrows show the flow of inputs and state during play.

```mermaid
flowchart TD
    Input["Keyboard and touch"] --> Game["Interaction and city updates"]
    Controller["Optional agent controller"] --> Game
    Data["City layout and model records"] --> Game
    Game <-->|"Controls and body poses"| Physics["cannon-es physics"]
    Game --> View["Three.js scene"]
    Game --> Panels["HUD, map and directory"]
    Game --> Controller
    Assets["Models and textures"] --> View
```

1. **Boot.** `index.html` defines the UI and loads libraries and feature scripts. `core.js` establishes the renderer, world constants and graphics settings. `main.js` loads required assets, builds the city, and initializes player and simulation state.
2. **Simulate.** `main.js` advances weather, local geometry, interactions, vehicles, residents, and incidents. `phys.js` consumes accumulated simulation time at 90 Hz. Real-time updates then draw the HUD, map and scene as needed. The loop limits catch-up after a stall.
3. **Stream.** Proximity and graphics settings control what needs to be active. Scenery can reuse mesh and material data. Building fittings and collision are brought into range, and the resident loader shares and releases resources. Keep identity and gameplay state separate from replaceable render instances.
4. **Inspect.** Normal controls, the city map, and the resident and police panels use game state. The opt-in agent controller uses the same simulation and interaction entry points, with 1/30-second command ticks. The session starts paused between commands. [Controller reference](../commonstreet/README.md#agent-controller)

## System ownership

The links open the implementation in [commonstreet/](../commonstreet/). Start with the [script list](../commonstreet/index.html) for load order, then use the [focused checks](development.md#focused-game-checks) to see which scripts a test loads together.

| Area | Inspect first | Boundary to preserve |
| --- | --- | --- |
| Boot, player, camera and interaction routing | [main.js](../commonstreet/js/main.js), [game.js](../commonstreet/js/game.js), [index.html](../commonstreet/index.html) | Input and UI share the existing action resolver. Keep Play, player movement, help and debug entry points consistent. |
| Render, atmosphere and weather | [core.js](../commonstreet/js/core.js), [weather.js](../commonstreet/js/environment/weather.js), [weather-cover.js](../commonstreet/js/environment/weather-cover.js), [atmosphere.js](../commonstreet/js/environment/atmosphere.js), [precipitation.js](../commonstreet/js/environment/precipitation.js), [coast.js](../commonstreet/js/environment/coast.js) | Weather feeds lighting, shelter, precipitation, traction and coastal materials. |
| Scenery artwork and decoration | [scenery-library.js](../commonstreet/js/scenery/scenery-library.js), [models/scenery/library/](../commonstreet/models/scenery/library/), [city-decorations.js](../commonstreet/js/scenery/city-decorations.js), [world/decorations/](../commonstreet/world/decorations/), [scenery.js](../commonstreet/js/scenery/scenery.js) | A model ID selects artwork. A site record places it. The renderer decides when to show detail. |
| World and streets | [world.js](../commonstreet/js/world.js), [roads.js](../commonstreet/js/streets/roads.js), [street-plan.js](../commonstreet/js/streets/street-plan.js), [street-surface.js](../commonstreet/js/streets/street-surface.js), [street-signals.js](../commonstreet/js/streets/street-signals.js), [city-traffic.js](../commonstreet/js/streets/city-traffic.js) | Road design, collision, elevation, lanes, crossings and routes agree. |
| Vehicles and collision | [phys.js](../commonstreet/js/vehicles/phys.js), [fleet.js](../commonstreet/js/vehicles/fleet.js), [cargen.js](../commonstreet/js/vehicles/cargen.js), [vehicle-components.js](../commonstreet/js/vehicles/vehicle-components.js), [props.js](../commonstreet/js/scenery/props.js) | Vehicle definitions, instance state, geometry, moving parts and rigid bodies stay aligned. |
| Buildings and access | [interiors.js](../commonstreet/js/buildings/interiors.js), [access.js](../commonstreet/js/buildings/access.js), [building-construction.js](../commonstreet/js/buildings/building-construction.js), [suite-interiors.js](../commonstreet/js/buildings/suite-interiors.js), [fire-escapes.js](../commonstreet/js/buildings/fire-escapes.js) | Floors, stairs, doors, lifts and fittings use compatible surfaces and clearances. |
| Shops, networks and fixtures | [city-services.js](../commonstreet/js/city-services.js), [city-works.js](../commonstreet/js/city-works.js), [civic-fittings.js](../commonstreet/js/scenery/civic-fittings.js), [domestic-fittings.js](../commonstreet/js/buildings/domestic-fittings.js), [wash-house.js](../commonstreet/js/places/wash-house.js) | Interactions use the relevant service and update the state the rest of the game reads. |
| Coastal landmarks and logistics | [lighthouse.js](../commonstreet/js/places/lighthouse.js), [dock-yard.js](../commonstreet/js/places/dock-yard.js), [freight.js](../commonstreet/js/places/freight.js), [harbor.js](../commonstreet/js/places/harbor.js), [harbor-supply.js](../commonstreet/js/places/harbor-supply.js) | Preserve grades, entrances, utility connections, cargo clearances and designated routes. |
| Residents and performance | [cast.json](../commonstreet/assets/residents/cast.json), [resident-cast.js](../commonstreet/js/residents/resident-cast.js), [resident-assets.js](../commonstreet/js/residents/resident-assets.js), [resident-rig.js](../commonstreet/js/residents/resident-rig.js), [resident-motion.js](../commonstreet/js/residents/resident-motion.js), [resident-directory.js](../commonstreet/js/residents/resident-directory.js) | Preserve person IDs, fit, package references, resource ownership and state across appearance swaps. |
| Police and incidents | [department.js](../commonstreet/js/police/department.js), [dispatch.js](../commonstreet/js/police/dispatch.js), [police-world.js](../commonstreet/js/police/police-world.js), [street-incidents.js](../commonstreet/js/police/street-incidents.js), [traffic-police.js](../commonstreet/js/police/traffic-police.js), [police-desk.js](../commonstreet/js/police/police-desk.js), [case-camera.js](../commonstreet/js/police/case-camera.js) | Separate records and observed evidence from response logic, active units and presentation. |
| Map and agent access | [city-map.js](../commonstreet/js/ui/city-map.js), [agent-controller.js](../commonstreet/js/agent-controller.js), [main.js](../commonstreet/js/main.js) | Use shared destinations and coordinates. Preserve documented commands, units and output fields. |

### Assemblies and local detail

The [title screen](../commonstreet/js/ui/launch.js) starts world construction on the first Play click. A normal menu visit can go straight to one Workshop component. Agent mode prepares the city on entry and then waits for Play.

| Owner | Contract |
| --- | --- |
| [Street tests](../commonstreet/js/ui/district-test.js) and [map](../commonstreet/js/ui/city-map.js) | Test presets restrict the normal loader before creating lots, road meshes, actors and physics. Keep the logical grid indices and original street coordinates. |
| [Workshop](../commonstreet/workshop.html), [motion recording](../commonstreet/js/ui/motion-capture.js), [controls](../commonstreet/js/ui/workshop.js), [inspection lamps](../commonstreet/js/ui/workshop-light.js) and [room stations](../commonstreet/js/ui/room-tour.js) | One optional, silent view at a time. The [impact cart](../commonstreet/js/ui/workshop-impact.js) uses the same rigid bodies as the city. |
| [Assembly](../commonstreet/js/scenery/assemblies.js) and [placement](../commonstreet/js/scenery/street-furniture.js) | Named groups own shape, mass and release thresholds. The site keeps detached parts and state while physics and drawings stream. |
| [Street props](../commonstreet/js/scenery/esplanade.js), [cycles](../commonstreet/js/vehicles/cycle-works.js) and [riding](../commonstreet/js/vehicles/cycle-ride.js) | Parked rigid bodies yield the original mesh to the rider. The same body plan is rebuilt on parking. |
| [Furnishings](../commonstreet/js/buildings/room-furniture.js), [cottage fittings](../commonstreet/js/buildings/cottage-fittings.js), [branch](../commonstreet/js/buildings/bank-hall.js) and [retail fixtures](../commonstreet/js/buildings/retail-fixtures.js) and [bookseller](../commonstreet/js/buildings/bookseller.js) | Room layouts select a template, clearance, service connection and floor. |
| [Coastal stores](../commonstreet/js/places/shore-shops.js), [workout](../commonstreet/js/places/fitness.js), [repair yard](../commonstreet/js/places/repair-yard.js) and [waterworks](../commonstreet/js/places/waterworks.js) | Local mechanisms use the surrounding doors, weather, time and utility networks. |
| [Juniper](../commonstreet/js/buildings/juniper-tailor.js), [Maré](../commonstreet/js/buildings/mare-coffee.js) and [St. Mary](../commonstreet/js/buildings/civic-lobby.js) | The room owns its equipment, light, feedback and stock. Use [the counter payment](../commonstreet/js/places/palm-corner.js) once for a purchase. A paid product can provide a separate collection action. |
| [Scenery templates](../commonstreet/js/scenery/scenery-library.js) and [detail placement](../commonstreet/js/scenery/scenery.js) | Permanent geometry consumers and temporary nearby props have different lifetimes. Release only after the last user and idle allowance. [Memory and streaming](engineering/runtime.md#scenery-memory) |
| [Glazing](../commonstreet/js/buildings/glazing.js) | The stable opening owns damage. Detailed parts, rigid bodies, reflections and distant meshes follow its state. |
| [Shared shop geometry](../commonstreet/js/buildings/shop-geometry.js), [Verve](../commonstreet/js/buildings/verve-studio.js) and [Ferris](../commonstreet/js/buildings/ferris-market.js) | Each builder replaces the complete ground-floor kit at a specific address, binds to the room's power and uses the same assembly for inspection. |
| [Shop shifts](../commonstreet/js/residents/shop-shifts.js), [Miro](../commonstreet/js/residents/miro.js), [Ivy](../commonstreet/js/residents/ivy.js) and [Suki](../commonstreet/js/residents/suki.js) | The roster issues one identity per shift. A local performance owns its visible root, solver cache and contact volume only while it is in range. |
| [Street vegetation](../commonstreet/js/scenery/city-vegetation.js) and [planting templates](../commonstreet/js/scenery/urban-planting.js) | Shared trunk roots, custom fog and wind passes, shadow qualification and material-level detail pools. |
| [Handling](../commonstreet/js/scenery/handling.js) | A player grip contributes bounded acceleration to the existing body before a rigid step. Movement and reach limits stay active during the carry. |
| [Coastal Coupe](../commonstreet/js/vehicles/coastal-coupe.js) and [rear view](../commonstreet/js/vehicles/road-mirrors.js) | The Verve Street car owns the fitted body, steering and service assembly. Other fleet cars keep their normal geometry. |
| [Verve review street](engineering/verve-review.md) | The [loopback server](../commonstreet/tools/verve_preview.py) loads [one construction phase](../commonstreet/js/streets/verve/site.js). The [ground](../commonstreet/js/streets/verve/ground.js), [lighting](../commonstreet/js/streets/verve/lens.js), [test routes](../commonstreet/js/streets/verve/trials.js) and [isolated parts](../commonstreet/js/streets/verve/lab.js) belong to this preview. The ordinary city keeps its existing street. |
| [Verve proposal](../commonstreet/verve-plan.html#city) | The [drawing book](../commonstreet/js/streets/verve/book.js) presents the [peninsula](../commonstreet/js/streets/verve/peninsula.js), [road section](../commonstreet/js/streets/verve/works-plan.js), [floor plans](../commonstreet/js/streets/verve/parcel-plan.js) and [household proposals](../commonstreet/js/streets/verve/household-plan.js) separately from the playable map. |
| [Foot traffic](../commonstreet/js/residents/pavement.js) and [visible movement](../commonstreet/js/residents/pavement-pose.js) | Route choice, avoidance and the visible hand, gaze and holdall stay separate from saved resident identity. |
| [Local trials](engineering/verve-review.md#additional-local-trials) | [Laundry](../commonstreet/js/places/wash-trial.js) follows the existing washer cycle. [Swell](../commonstreet/js/environment/swell-review.js) varies optical slopes without changing the shared surface height. |
| [Ground](../commonstreet/js/environment/microclimate.js) | Local wind, surface heat, surface condition, grass and contact marks for feet and wheels. |
| [City view](../commonstreet/js/city-view.js), [static vertex storage](../commonstreet/js/streets/static-buffers.js), [stationary street layer](../commonstreet/js/streets/opaque-layer.js), [contact shading](../commonstreet/js/environment/contact-light.js), [draw audit](../commonstreet/js/ui/draw-audit.js) and [meter](../commonstreet/js/ui/frame-profile.js) | Distance and camera culling affect drawing only. The audit counts the last main pass. The meter includes secondary passes. |
| [Fitted player](../commonstreet/js/residents/player-wardrobe.js) and [city trial](../commonstreet/js/residents/player-study.js) | One verified model and motion cache for a development trial. The normal actor continues to own movement, body and actions. |

## State, assets, and compatibility

The [lighthouse floor calculation](engineering/lighthouse.md#walk-through-the-calculation), [weather map](engineering/driving.md#where-the-road-gets-its-state) and [resource lifetimes](engineering/runtime.md#three-different-lifetimes) show how these conventions apply to specific runtime queries.

- **Time and coordinates.** Simulation durations are seconds. One simulation second advances the city clock by one minute. World positions are metres, y is up, +x is east, and +z is south. Agent angles are radians. Include y for a stacked surface.
- **Browser storage.** Graphics settings use local storage, with a legacy key fallback in `core.js`. The department uses session storage for records such as cases and tickets. Test same-tab reload and fresh-session behavior when changing these contracts. A full city save format is an open project question.
- **Asset references.** Use the source library and catalog for each asset. Preserve relative references in glTF and avoid duplicating shared resident buffers or textures. Review loading, rotation, scale, pivots and collision in the browser, with an asset check to catch missing or stale files.
- **Local serving.** The game server decodes a stored `.glb.gz` when its plain `.glb` URL is requested and the plain file is absent. Verify the equivalent delivery path on a release host if it ships those packages. Keep script ordering, relative asset paths and existing local behavior intact when changing hosting.

## Model submission boundary

The [browser form](../commonstreet/city/models.js) checks the GLB header locally. The [inbox API](../submissions/api.py) streams submissions into private storage and records the queue in SQLite. The preview server and WSGI application use the same checks. The web API exposes no review action. Only the maintainer command stages files in Git.

A [maintainer command](../submissions/review.py) rechecks the chosen file, stages its Git LFS pointer and source record, and updates the receipt. The browser never loads a pending file as a game model. The [artist and operator guide](../submissions/README.md) owns the size rules, deployment configuration and review procedure.

## Contribution architecture

The [model library](../commonstreet/models/scenery/library/README.md) loads artwork by stable ID. An individual record and GLB can be added without editing a shared catalog. The [model preview](http://127.0.0.1:8765/model-preview.html) and the game use the same loader. In the [placement files](../commonstreet/world/decorations/README.md), Tideline Market references one library model at two positions. The counter and shop logic still live with the market. The renderer streams each appearance by view distance and graphics settings.

The table describes the intended ownership of new contributions. Only static models and decorative placements have the data-only path today. The other boundaries guide gradual extraction from the runtime owners above.

| Owns | Contribution and contract |
| --- | --- |
| **Artwork** | Meshes, materials, textures, levels of detail, pivots and credit. Review dimensions and named attachment points in isolation. An appearance can be reused across many places and entities. |
| **Motion and physics** | Motion clips and rig mappings describe how an object looks in motion. Collision shapes, contacts, mass and traction describe how it moves and supports other bodies. Bind them explicitly when a feature needs both. A moving door needs a hinge, animation and collider that agree throughout travel. |
| **Object types and instances** | An object type composes appearance, motion, physics and supported interactions. An instance owns its durable ID and state, such as placement, registration, ownership or inventory. A visible copy can be rebuilt when streaming resumes. |
| **Terrain, streets and buildings** | Districts, grades, building floors, surfaces, lane and walking graphs, access, water and utility links. Renderers, routing, physics and the map consume shared geography through the same coordinates and place IDs. A terrain edit must preserve their agreement. |
| **Placement, schedules and spawning** | Authored placements choose a transform. Schedules and population rules choose when, where and under what conditions an instance appears. Graphics streaming controls the detail presented to the player. A change in visibility must preserve simulation state. |
| **Rules and activities** | Actions, eligibility, economy, incidents, consequences and completion. Resolve through existing actions and services, using stable entity and place IDs. A mission can compose existing rules and places. A new rule needs explicit integration and review. |
| **Stories, interfaces and localization** | Narrative and dialogue reference stable people and places. The HUD, map, controls, accessibility and translations use exposed game state and action results. These give writers and interface contributors their own entry points. |

Extend the data formats when an existing feature provides a concrete test. Good next examples are a door with separate appearance, hinge and collision, a resident using the same motion in two places, and a site whose schedule changes without a landscape edit. Migrate one representative example at a time and keep it playable through both the ordinary entry point and the agent controller. [Contribution paths](collaboration.md#choose-a-contribution-path)

[Focused checks](development.md#verify-the-change) · [World map](world-map.md) · [Agent runtime instructions](../commonstreet/js/AGENTS.md)
