# Which step is under your feet?

[Engineering guide](README.md) / Lighthouse Cove

At the west side of the lighthouse, a player can occupy the same horizontal position four times during a climb. Each time, the correct floor is almost four metres higher. A lookup that always takes the highest surface would put a visitor near the top of the tower on their first step.

![Plan of a spiral staircase. One point on the highlighted tread intersects four turns at 0.3325, 4.2325, 8.1325 and 12.0325 metres.](stair-section.svg)

The plan uses the first tread’s footprint in the [shipped layout](../../commonstreet/models/scenery/cove-layout.json). The dot marks a test point 1.08 m from the centre. The four elevations come from the game’s floor query.

## Walk through the calculation

The foyer is at 0.17 m and the gallery at 15.77 m. There are 96 treads and 24 per turn. Each step rises `(15.77 − 0.17) / 96 = 0.1625 m`. Each turn rises `24 × 0.1625 = 3.90 m`.

Suppose you just finished the second turn, on tread 48 at **7.97 m**. [`groundY`](../../commonstreet/js/game.js) passes a reference height and the current terrain estimate to [`coveFloorAt`](../../commonstreet/js/places/lighthouse.js).

1. Convert the world position to tower coordinates. The origin is the tower axis.
2. Consider floor tops above the terrain estimate and no higher than `referenceY + 0.38`. In this example, the upper limit for a reachable step is **8.35 m**.
3. Reject points outside the bounding box, then check the point against each edge of the upper polygon. Keep the highest eligible top containing the point.

Tread 73 at 12.0325 m is too high. Treads 1 and 25 lie below tread 49. The result is **8.1325 m**, exactly one rise above the previous footfall. A caller that omits the reference height gets a reach limit based on terrain. Preserve the previous height when moving between stacked surfaces.

## One build produces two kinds of geometry

[The Blender generator](../../commonstreet/tools/art/blender-lighthouse.py) builds each structural solid from a lower loop and an optional upper loop. It uses the loops for the visible mesh and writes their footprints and elevations in metres. Negating the Blender horizontal Y coordinate gives the game’s Z coordinate. This keeps the taper, window openings and stair direction consistent between exports.

| Output | What the browser does with it |
| --- | --- |
| [Surface layout](../../commonstreet/models/scenery/cove-layout.json) | `prepareCove` builds bounds, faces, outward-facing planes and the subset of walkable tops. A temporary mesh makes the structure visible during loading. |
| [Detailed GLB](../../commonstreet/models/scenery/cove-lighthouse.glb) | Once loaded, it replaces the temporary mesh. The display owns the moving `LampOptic` and light materials. Replacing the mesh leaves the floor queries intact. |
| [Build record](../../Blender%20Sources/Lighthouse%20Cove.json) | Identifies the source photos, model ID and moving part for the next export. |

The [runtime](../../commonstreet/js/places/lighthouse.js) answers different questions with the same layout. `collideCove` interpolates the wall section at body height. `traceCove` clips a segment against solid planes. `coveBody` creates a static compound body with one convex shape per solid when the [physical region](../../commonstreet/js/game.js) streams in. A downward trace also supplies roof heights to the [weather map](../../commonstreet/js/environment/weather-cover.js).

This separation has a cost. Every structural edit must regenerate the layout and model together. Decorative grip strips on a stair can remain visual. A changed step height cannot.

## Try it

![The keeper house entrance at sunset, with the tower rising above the beach.](../../Meshy%20Sources/City%20Review/Keeper%20house%20at%20sunset.jpg)

[Start the game](../../README.md#play-locally), open the radar and travel to **Lighthouse Cove**. Enter from the west, follow the spiral up through the lantern room, then walk the gallery ring. On the way back, check that the camera can see through the open doorway and stops at the solid wall. Try the foyer beacon switch after dark.

From the repository root, run the geometry check.

```sh
node commonstreet/tests/lighthouse-test.js
```

The [test](../../commonstreet/tests/lighthouse-test.js) queries the four heights above, samples six positions per tread in both directions, checks 120 points around the gallery, and drops a small box onto tread 49. The box centre should settle within 8 mm of the tread height plus its half-height. The printed landing surface rounds to 8.133 m.

The test uses the actual layout, runtime functions and rigid-body library. It substitutes a power source and a simple optic to test the beacon. Visual alignment with the final GLB still needs the walk.

[Original lighthouse implementation](https://github.com/HareliField/OpenCity/commit/b41fba83a7ab30385aed52dc356734f907ea4fdd) · [Reference views](../../Meshy%20Sources/City%20reference%20index.md) · [Next guide · Rain and braking](driving.md)
