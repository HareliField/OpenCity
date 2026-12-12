# Braking after the rain

[Engineering guide](README.md) / Streets, weather and vehicle physics

At 100 km/h, the sports car in the [braking test](../../commonstreet/tests/physics-test.js) travels **35.4 m on dry asphalt** and **38.2 m on saturated asphalt** before slowing below the test threshold. Put a roof above the same lane and leave the city saturated. The distance returns to **35.4 m**.

![The view from behind a car on Palm Street. Shop windows, painted crossings and traffic lights reflect in the wet road.](../../Meshy%20Sources/City%20Review/Palm%20Street.jpg)

*Palm Street in the [street reflection study](https://github.com/HareliField/OpenCity/commit/2dd3819b2b22b9bb82e297d4a151e9cc4a7532cf). The numerical runs use a flat test surface.*

## Reproduce the experiment

From the repository root, run `node commonstreet/tests/physics-test.js`. The harness loads the checked-in cannon-es build and the game’s vehicle code. It resets the sports car to 27.78 m/s, applies reverse input with the forward gear engaged and measures travel along the Z axis until speed falls to 0.4 m/s or below, with an eight-second limit. The driver must release the brake before changing direction.

| Surface | Wetness | Snow cover | Overhead cover | Distance |
| --- | ---: | ---: | --- | ---: |
| Dry | 0 | 0 | None | 35.4 m |
| Damp | 0.50 | 0 | None | 36.7 m |
| Saturated | 1 | 0 | None | 38.2 m |
| Snow | 0.05 | 0.88 | None | 55.1 m |
| Sheltered | 1 | 0 | 5 m | 35.4 m |

These readings came from [this revision](https://github.com/HareliField/OpenCity/commit/f3441ac6ce0697b111d664e04aa90781e67f80d3) on Node 24.13.0, rounded to one decimal place. The control loop runs at 60 Hz for the table. The test repeats the damp case at 30 Hz and requires the distances to differ by less than 0.25 m. The sheltered run must agree with dry asphalt within 0.01 m. These are simulation regression measurements for one vehicle. They exclude human reaction time and have no real-world calibration.

## Where the road gets its state

```mermaid
flowchart TD
    A["Weather front and sunlight"] --> B["Wetness and snow cover"]
    C["Roofs, decks and terrain"] --> D["Height map"]
    B --> E["Surface shader"]
    B --> F["Per-wheel contact"]
    D -->|"GPU texture"| E
    D -->|"CPU lookup"| F
    E --> G["Wet film and reflections"]
    F --> H["Traction and braking impulse"]
```

[CoastalWeather.advance](../../commonstreet/js/environment/weather.js) integrates rain, evaporation and melt. When rain stops, sunlight and wind help dry the surface. A manual sky change during play preserves existing ground conditions. The opening preset can initialize them immediately. Compare `setCityEnvironment` in [atmosphere.js](../../commonstreet/js/environment/atmosphere.js) with the [sunlight and night drying tests](../../commonstreet/tests/weather-test.js).

[WeatherCoverMap](../../commonstreet/js/environment/weather-cover.js) keeps the highest stamped surface in each 1.5 m cell. The 1,024 × 1,024 RGBA byte array occupies 4 MiB. Two channels store the height in sixteenths of a metre. The CPU decodes `(256 × red + green) / 16`. A shader receives normalized channel values, so [the shader decoder](../../commonstreet/js/environment/atmosphere.js) multiplies them by 4,080 and 15.9375 respectively.

A wheel at road level under a deck five metres overhead is sheltered. A wheel on the deck is exposed. Both the [wet material shader](../../commonstreet/js/core.js) and [StreetVehicle.updateFriction](../../commonstreet/js/vehicles/phys.js) use a 0.25 m tolerance. The shader adds local variation to puddles. The tyre model samples exposure and global wetness, so the edge of a visible puddle is not a precise grip boundary.

On exposed asphalt the traction factor is `0.88 − 0.20 × wetness − 0.49 × snowCover`. The wheel’s axle-specific grip scales that factor. The suspension load then limits the available longitudinal force. The solver takes braking as an impulse, so the code multiplies the limit by the fixed physics interval before clamping the brake input. Sand and concrete have their own coefficients.

**Limit of the model.** The height map can answer whether the sky is blocked. It cannot represent separate water histories for several levels in a single cell. A roof introduced over a wet lane would immediately mask the wetness contribution to grip.

## How traffic negotiates a turn

A car can put its front bumper in the correct lane and still drag a rear tyre over the curb. [city-traffic.js](../../commonstreet/js/streets/city-traffic.js) keeps the approach, junction and receiving lane together as a movement.

1. `planMovement` samples a quadratic curve at 13 points and accumulates the length of each segment. `pathProgress` projects the rear axle onto that path. `pathTarget` looks ahead by distance, so tighter parts of the curve use the same units as the straights.
2. `canEnter` checks the traffic control. Close to the junction it also checks pedestrians, the exit and conflicting movements. At a required stop, ordinary traffic must dwell for 0.85 s. `hasStopPriority` groups arrivals within 0.18 s and resolves conflicts, including opposing left turns.
3. `trafficDrive` passes the steering target to the physical car or advances a kinematic car. The route and intended receiving lane survive that choice. Only the physical model runs the wheel solver above.

Run `node commonstreet/tests/street-test.js`. The [movement sweep](../../commonstreet/tests/street-test.js) covers **6 junctions × 12 models × 2 driving modes × 4 approaches × 3 exits = 1,728 runs**. It samples tyre edges at 90 Hz, checks curb extensions and requires the correct exit and lane offset within 1.25 m. Separate crossing scenarios run at 30, 60 and 120 Hz. Passing this matrix leaves other layouts and combinations of road users open to testing.

[Weather implementation](https://github.com/HareliField/OpenCity/commit/72cac0dc8bd14130da49713bd0407ec0203c0901) · [Sunlight and frame stalls](https://github.com/HareliField/OpenCity/commit/56d16f9c3dda2e8ccfe924de2077780025a288a7) · [Next guide · A frame in the city](runtime.md)
