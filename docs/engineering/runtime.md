# A frame in the city

[Engineering guide](README.md) / Runtime and rendering

A browser tab stalls for 400 milliseconds. How much time should pass in the city when it wakes up? Commonstreet uses that delay twice. The simulation catches up by at most 100 ms. The graphics controller sees the full 400 ms, so it can react to sustained slow frames.

## Before Play

[The game shell](../../commonstreet/index.html) loads classic scripts in order. They share bindings. A file that defines a function can refer to a later script if that function runs after setup, but an expression evaluated at load time needs its dependencies immediately. Keep that distinction in mind when moving a definition.

In [main.js](../../commonstreet/js/main.js), `boot` starts loading decorative placements, sky, scenery catalog, resident roster and motion data. `buildCityRest` seeds each block from its grid coordinates, handles authored sites and reserved roads, then fills the remaining lots by district. Every four rows it flushes geometry and yields to the browser. After street construction, physics setup, weather cover and the first render, the Play button becomes available. Detailed appearances can still arrive later.

The grid seed helps keep buildings in place across runs. Traffic choice and resident selection also use `Math.random`, so two sessions can have different occupants on the same block.

## The frame boundary

```mermaid
flowchart TD
    Frame["400 ms since last frame"] -->|"Clamp to 100 ms"| City["Two 50 ms updates"]
    Frame -->|"Full interval"| Sample["Auto quality sample"]
    City --> Bodies["Nine physics steps"]
    Bodies --> View["Updated scene and HUD"]
    View --> Draw["Render one frame"]
    Sample --> Draw
```

The diagram follows a stall during active play with Auto sampling enabled and an empty physics accumulator. The browser skips the update and render when the tab is hidden, the map is open or the controller is paused. [`loop`](../../commonstreet/js/main.js) divides a long interval into equal slices. For the 400 ms example it calls `step(0.05)` twice, then renders once. The skipped 300 ms never becomes a backlog. This trades continuity with wall time for a bounded amount of catch-up work.

[`physStep`](../../commonstreet/js/vehicles/phys.js) adds each slice to an accumulator. It advances lifts, doors and freight mechanisms before stepping the rigid-body world at 90 Hz. The first 50 ms slice yields four physics steps. The next yields five because the accumulator carries the remainder forward. A separate cap limits the accumulator to six physics intervals per call.

In [agent mode](../../commonstreet/README.md#agent-controller), the browser loop yields while paused. Each requested tick advances the same `step` function by 1/30 s. The [controller](../../commonstreet/js/agent-controller.js) draws after the command. This makes it possible to inspect changes between ticks without evaluating the automatic quality policy on the command’s wall time.

## Three different lifetimes

| System | What becomes active | What happens on departure |
| --- | --- | --- |
| [Local collision](../../commonstreet/js/game.js) | `refreshPhysicalWorld` gathers terrain and ordinary building bodies within two grid cells in each direction of the player. Construction and doors have their own updates. | Changing grid cell removes bodies outside the required set. The underlying world records remain. |
| [Outdoor scenery](../../commonstreet/js/scenery/scenery.js) | About every 0.65 simulation seconds, `updateOutdoorModels` checks a 43 m radius on Low or 68 m otherwise. A fallback can stay visible while a detailed model loads. | An installed display is hidden when distant. Moving away does not evict the shared [model template](../../commonstreet/js/scenery/scenery-library.js). |
| [Resident appearances](../../commonstreet/js/residents/resident-cast.js) | Roughly every 0.15 simulation seconds, visible candidates compete for five fitted appearances, or nine on High. Selection considers explicit priority and distance with extra weight on vertical separation. | A fitted instance can be released while the named actor remains bound. The cache retains up to four unused, non-loading templates. |

For residents, 52 m is the entry threshold and 62 m is the retention threshold. A walker hovering near 52 m does not continually gain and lose a fitted model. The slot limit still applies. At most two template loads can be pending in this selector. The [Wash House](residents.md) uses a separate loader.

[ResidentAssets](../../commonstreet/js/residents/resident-assets.js) shares eligible external glTF resources. For instance, two accessors can reference different slices of one buffer. Their keys include the view range, stride and accessor details. A per-owner set avoids counting the same resource twice within one load. Disposal frees private assets and releases the owner’s keys. The pool removes a shared entry when its last reference goes away.

## The cost of drawing the street twice

[`capturePlanar`](../../commonstreet/js/core.js) reflects the camera across a plane and renders the scene into a texture. It hides selected objects during capture, turns off shadow updates for that pass and restores the previous render state afterward. The [wet road shader](driving.md#where-the-road-gets-its-state) samples the result.

Low disables this reflection pass. On Medium, a sufficiently small change in viewpoint can reuse the last capture for up to 75 ms of simulation time. A dry scene with no tracked water bounds in the camera frustum can skip it entirely. On WebGL2, `renderFrame` also runs a final composition pass with optional occlusion and bloom. Otherwise it renders the main view directly.

## Test a slow frame without a slow computer

Run `node commonstreet/tests/frame-test.js`. The [test](../../commonstreet/tests/frame-test.js) substitutes a clock, controls and a render recorder around the shipped frame loop. It measures decisions, not GPU performance.

| Input to the loop | Result to look for |
| --- | --- |
| Hidden tab, open map or paused controller | No simulated time or rendered frames from the loop. |
| One 400 ms stall in play | Two 50 ms updates, one render. |
| Steady 60 Hz | Auto stays at Medium. |
| Sustained 40 ms frames | Auto first reduces the render scale to 80%, then selects Low if overload persists. |
| Sustained 60 ms frames | Auto goes directly to Low. A manual Medium selection stays put. |

After a one-second grace period, a sample needs at least 1.2 s and three frames. Three intervals over 50 ms or a mean over 1/30 s signal overload. Full-scale Medium tries 80% scale only when the mean is at most 1/24 s. The policy steps down during play. It has no automatic promotion path.

[Change to the sampling policy](https://github.com/HareliField/OpenCity/commit/91690d5385031b8ed1fa916c2af58bc7d3231b80) · [Runtime ownership map](../architecture.md#system-ownership) · [Engineering guide](README.md)
