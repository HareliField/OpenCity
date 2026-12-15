# Commonstreet Workshop

[Project map](../README.md) · [Replacement procedure](renewal.md) · [Checks by system](../development.md#focused-game-checks) · [Source views](../../Blender%20Sources/Coastal%20Renewal/README.md)

Run `python3 commonstreet/tools/serve.py` at the repository root. Open the [isolated Workshop](http://127.0.0.1:8765/workshop.html) in its own in-app browser tab. No game boot, player save, audio, traffic or background cast is required. In particular, this page does not instantiate [the city](../../commonstreet/js/main.js). One selected model, outfit or room owns the scene. Changing the model, finish or geometry reloads the page to release the previous scene and graphics context.

For the unapproved Verve surface and the isolated grate, cover, paving and spade, use the [local Verve review](verve-review.md). Its extra controls and stations load only through the dedicated server.

## Test a street

For a small integration test, expand **Test a street** below the model list. Choose a location and activity, select **Open street test**, then press **Play**. Verify **Sound off**. The previous model closes. The label at the top takes you back to the Workshop. Open the radar for local travel, time and weather.

| Preset | Area to inspect |
| --- | --- |
| [Verve Street](http://127.0.0.1:8765/index.html?district=verve&activity=walk&q=2) | Compare the two shop rows, enter both stockrooms and test the coupe on a crossing. |
| [Seabreeze and Coastal Vinyl](http://127.0.0.1:8765/index.html?district=shore&activity=walk&q=2) | Visit Miro and Ivy on shift, then try the bicycle and motorcycle. |
| [Coast Ridge Road](http://127.0.0.1:8765/index.html?district=ridge&activity=quiet&q=2) | Follow the three north–south lots between the two approaches. Add `&road=review` on loopback to compare the alternate deck, supports and wheel contacts. |
| [Lighthouse Cove](http://127.0.0.1:8765/index.html?district=cape&activity=quiet&q=2) | Walk east to the keeper’s door. Cross the road to visit the apartments. Add `&home=review&beacon=review` on loopback for the bedside lamp and rotating optic. |
| [Pier Beach](http://127.0.0.1:8765/index.html?district=pier&activity=quiet&q=2) | Walk from boardwalk to beach to pier. Follow the deck out and back. Add `&swell=review` on loopback for the alternate waves and landing. |
| [Cottages](http://127.0.0.1:8765/index.html?district=cottages&activity=quiet&q=2) | Walk through a garden, a home and a neighboring gate. |
| [East lobby](http://127.0.0.1:8765/index.html?district=civic&activity=quiet&q=2) | Open the slider from the street, step through and close it from inside. |
| [Bank](http://127.0.0.1:8765/index.html?district=bank&activity=walk&q=2) | Approach the entrance, stairs, teller area and offices. |
| [Waterworks](http://127.0.0.1:8765/index.html?district=water&activity=quiet&q=2) | Inspect the pump system and its connection to the market. |
| [Seabright Court](http://127.0.0.1:8765/index.html?district=court&activity=quiet&q=2) | Enter the gym and check a pose alongside the equipment. |
| [Wharf garage](http://127.0.0.1:8765/index.html?district=wharf&activity=walk&q=2) | Inspect the bay, gate and breaker. |
| [Palm Street](http://127.0.0.1:8765/index.html?district=diner&activity=walk&q=2) | Walk between the diner and the arcade. |

The [area selector](../../commonstreet/js/ui/district-test.js) bounds the normal street, building and signal builders. Omitted cells retain small index records so existing surface and utility queries keep the same addresses. Exterior rails mark the edge. At the Cove and pier they end on sand. Both sites keep the full water grid, relief and horizon. The road surface ends at the boardwalk. The Cove alone loads the keeper building and the pier alone builds the long deck. Distant neighborhoods, elevated routes outside the Ridge test, citywide traffic replenishment and incident progression are absent. The local simulation retains ground, weather, collision, individual shop actions, resident leases, lighting and time. Only the waterworks test builds the service gallery. A test uses separate in-memory incident records. Return to [ordinary Play](http://127.0.0.1:8765/index.html) for travel across districts, persistent cases or whole-game measurements.

**No passing traffic** starts without random walkers or through vehicles. Local staff, site equipment and the parked coupe still belong to their addresses. **Light traffic** starts with four walkers. **Busy junctions** increases this to twelve with up to fifteen moving vehicles. The number of cars depends on available roads and clearance. Four base appearance templates load for quiet and light, eight for busy. Streaming may add individual outfits. For controller inspection, append `&agent=1&profile=1` to a test URL. `{"op":"observe"}` reports the selected lots, actual traffic, road tiles and body counts in `district`. `places` and map travel stay within the test area. A smaller run cannot establish a whole-city frame rate.

## Choose a test

| View | Procedure | What can go wrong |
| --- | --- | --- |
| [Promenade bench](http://127.0.0.1:8765/workshop.html?item=bench) | Inspect each detail level. Turn on **Show boundaries**. Press **Impact**, pause and advance one tick. Reset before a **Drop 1 m** test. | An offset body, moving intact copy, unsupported fragment, detached board that returns after streaming |
| [Coastal Coupe](http://127.0.0.1:8765/workshop.html?item=coupe) | Compare finishes. Inspect Wheel, Driver and Cockpit. Follow Service with Impact, then Side. **Save detail views** covers cabin, wheel, overhead and front three-quarter. | Static suspension, dashboard obstruction, door travel retained on switching views, mirror left behind after a repair |
| [Sycamore](http://127.0.0.1:8765/workshop.html?item=sycamore), [palm](http://127.0.0.1:8765/workshop.html?item=palm), [beach roses](http://127.0.0.1:8765/workshop.html?item=roses) | Change wind and surface moisture. Check base, bark, canopy and individual blooms. | Branch tips become detached, leaf rectangles face the camera, bark or grates run through a wall |
| [Bicycle](http://127.0.0.1:8765/workshop.html?item=bicycle) and [motorcycle](http://127.0.0.1:8765/workshop.html?item=motorcycle) | Check **On a service stand**, then **Show rider**. Sweep steering, reverse wheel speed, zoom to the pedals. Return to the rigid test to hit the parked assembly. | Unreachable handles, toe against mudguard, tyres rotating around the wrong origin, two active owners |
| [Bookseller](http://127.0.0.1:8765/workshop.html?item=bookseller), [Seabreeze](http://127.0.0.1:8765/workshop.html?item=seabreeze) and [Coastal Vinyl](http://127.0.0.1:8765/workshop.html?item=vinyl) | Walk the fixed sights from each window to the counter. Turn on **Run turntable**, interrupt power and watch the pickup and platter. | Door against display case, implausible spacing, a disconnected receiver or the stylus playing beside the record |
| [Living room](http://127.0.0.1:8765/workshop.html?item=cottage) and [bank](http://127.0.0.1:8765/workshop.html?item=bank) | Switch stations. Look from the entrance, desk and seating area. Compare daylight with sunset and district power off. | Repeated empty rooms, decorative entrances, counters hiding access, a screen that stays lit on an isolated circuit |
| [Fleet bay](http://127.0.0.1:8765/workshop.html?item=yard) | Inspect the broken roof from above. Slide the gate and switch between the apron and inside. | Floating trusses, shifted shutter, obstructed personnel door or unrecoverable exit |
| [Tidewater](http://127.0.0.1:8765/workshop.html?item=pump) | Wait for the outlet reading to settle. Change supply and power independently. Check the gauges, shaft and return. | Pressure changes without a flow path, a spinning shaft during prolonged outage, double counting a sample as demand |
| [Exercise room equipment](http://127.0.0.1:8765/workshop.html?item=spin-bike) | Use **Run mechanism** and inspect the pedal arc and belt. Use the game to check a resident actually exercising. | Tube clearance, unloaded mount travel or a rotating belt on an unpowered treadmill |
| [Shore](http://127.0.0.1:8765/workshop.html?item=ground-0) and [wet verge](http://127.0.0.1:8765/workshop.html?item=ground-1) | Compare surf, blades, footprints, soil wetness and material under each light. Repeat on the street with an actual traveller. | Moving roots, permanent floating tracks, covered road water, mismatched contact surface |

Try [Verve](http://127.0.0.1:8765/workshop.html?item=verve) and [Ferris](http://127.0.0.1:8765/workshop.html?item=ferris) at matching street and entrance angles. Check the shop lighting and doors with power on and off. At the [slider](http://127.0.0.1:8765/workshop.html?item=glazing), compare the **Tracks** and **Wet tracks** views, then **Half open** and **Wet sash**. The four-view sheet briefly selects each resting condition, then restores the original travel position. Workshop fracture is a preview only. In the game a damaged opening retains its state across a detail change. Repair waits for 480 seconds of active simulation and for both detailed geometry and the associated bodies to unload.

For [Juniper](http://127.0.0.1:8765/workshop.html?item=juniper), choose **Stitch** to watch the thread guide, wheel, needle and fabric. Select **Fitting** to draw and gather the pleats, then use the street test to walk through the sweep. The hanging clothes are shaped display meshes. The curtain preserves the cut using calculated pleats. These pieces do not use the resident coat solver.

At [Maré](http://127.0.0.1:8765/workshop.html?item=mare) choose **Espresso**. Let the pressure return to rest and check that the drink remains visible. Choose another station and return for a fresh test. In the [hospital](http://127.0.0.1:8765/workshop.html?item=hospital), switch between the street window, reception, terminal and office. Try a power interruption during **Drinks**. The [street-level test](http://127.0.0.1:8765/index.html?district=civic&activity=quiet&q=2) uses real transactions, stock and the entrance routes.

The local [St Mary seating study](http://127.0.0.1:8765/index.html?district=civic&activity=walk&q=2&hospitality=review) separates the seat pad from the arms and back. Check a small object resting on the pad, then cross the lobby from the street window to the vending bay. Verify wayfinding, reflections, clearance and keypad access in both directions. The [service study](../../commonstreet/js/places/hospitality-review.js) also supports a guided breakfast tray and clearing an intact, stationary diner table where the separate Palm kitchen is installed. The fixture check reports when the kitchen is absent. Ordinary play uses the previous fittings.

The guided test cart weighs 62 kg. Its wheels stay on a single axis. The [fixed solver](../../commonstreet/js/vehicles/phys.js) advances at 90 Hz. The one-tick button advances a single physics step. A street interaction may have additional conditions such as installation, a person's presence or district supply. Breaking an uninstalled machine in the Workshop does not damage the city's installed machines.

Orbit by dragging. On the focused canvas use arrow keys and **+** or **−**. Use **Save view** for the current angle or **Save four views** for an unedited contact sheet from the active WebGL renderer, with camera and lighting labels. Record variant, detail, action, speed, angle and source revision separately. Compare the actual screenshots with the source views. The preview reports draw submissions including its own passes. The triangle count refers to visible model geometry. A resting scene does not redraw continuously.

## Motion clips

On supported browsers, **Record 6 s** records the Workshop canvas. Set a speed, then move the steering, let the mechanism run or use the pace controls. Press **Save video** after recording. In a paused city controller, `{"op":"film","seconds":5,"lookYaw":1.05}` gives a five-second side view of the current action. The optional `moves` list supplies up to 16 ordinary movement inputs with durations in seconds. Unused time has no movement input. The real-time clock stops automatically even if the move list is shorter than the take.

The source is the active WebGL canvas, without audio or browser controls. There is no access to a microphone, desktop video or other tabs. The last recording stays local until it is replaced or the tab is closed. Clip duration is limited to 1–8 seconds and output to 12 MiB. The browser selects MP4 or WebM and aims for up to 30 frames per second. Encoding can slow play, so measure performance in a separate run. A 60 Hz motion audit needs its own offline samples.

## Shop routines

Open [Miro at work](http://127.0.0.1:8765/workshop.html?item=AH-R0046). Select **Show workstation** for the same grocery rack as the one at Seabreeze. Pause at full reach, then step to compare fingers against the shelf edge. **Visitor nearby**, visitor angle and draft exercise the head, shoulders and train token. This routine checks a shelf ticket and leaves the goods in place. Pausing and stepping does not require a running city.

Try [Ivy at Coastal Vinyl](http://127.0.0.1:8765/workshop.html?item=AH-R0384). Turn on **Show workstation** and follow the lower corners of the sleeve. Trigger a visit halfway through reading. The clerk should look up, lower the album with both hands and stop at the wood surface. [The motion test](../../commonstreet/tests/ivy-test.js) follows the original joints, grip, cover and jacket in real time and on interruption.

For [Suki](http://127.0.0.1:8765/workshop.html?item=AH-R0101), compare **Front**, **Side** and **Show workstation**. Check that ten swatches remain attached at the pivot as she turns toward the aisle, then use **Visitor nearby** and a negative angle to inspect her wrist and gaze. [Contact checks](../../commonstreet/tests/suki-test.js)

An empty product slot can retain its own price. [The shift test](../../commonstreet/tests/shop-shifts-test.js) finds the 94 × 25 mm ticket in the actual geometric batch and checks the same transform in the inspection room. [The actor test](../../commonstreet/tests/miro-test.js) independently measures skinned fingertips. A coordinate-only reach test once passed even though the original shelf builder had skipped the target.

## Player fitting

The [fitting room](http://127.0.0.1:8765/workshop.html?item=player) loads one calibrated performance and the garments in the [build record](../../Character%20Sources/Coastal%20Player/README.md). Inspect normal and quarter speed, transitions, both supported outfits, then step around the loop boundary. The shirt is required below the jacket. Layer toggles support visual inspection. A covered triangle can still intersect another layer.

For a development-only world check, use [the optional street fitting](http://127.0.0.1:8765/index.html?agent=1&q=2&study=player). Press **Play**, verify **Sound off**, open **Agent controller**, and run `{"op":"help"}`. Inspect `player.study` in `observe`. The visual child follows the player's own transform and uses measured walking and running speeds. Exercising, riding, vehicle entry, falls, held poses and unsupported hand actions restore the standard actor. Ordinary game URLs do not fetch this additional GLB or cloth cache. The trial makes no changes to resident records.

## Add a component

1. Start with the [city plan](renewal.md#replacement-procedure). Document a real location and name the depiction, obstacle, action and owner the change will replace.
2. In the owning system expose a stable item ID, a size in metres, mass in kilograms and a builder that returns a fresh root with its origin at the support plane. Keep local +y up. Specify front direction and hand, hinge and cable anchors. Share materials and immutable geometry. Put per-instance changes on the instance.
3. For rigid assemblies use a named child per separable group. Store `userData.physics` with positive mass, joint release energy and a list of `{center, size, rotation?}` boxes in the root frame. Dimensions are full sizes. Rotations are XYZ Euler angles in radians. Zero strength starts loose. A very high threshold holds a core together. The [assembly implementation](../../commonstreet/js/scenery/assemblies.js) recomputes the centre of mass after detachment. Nonuniform fits conservatively enclose the eight transformed corners of each oriented box. This can overestimate support.
4. Register the family in [the Workshop](../../commonstreet/js/ui/workshop.js) and load its script in the two relevant entries. Use [a station layout](../../commonstreet/js/ui/room-tour.js) for a building. Supply a group, size, lights, fixed viewpoints and four export indices. Do not construct an unrelated neighborhood just to inspect one shop.
5. Use [placement](../../commonstreet/js/scenery/street-furniture.js) for moving furniture. Keep one site across finish, power, close, distant, sleeping and damaged states. Choose dimensions that preserve doors and circulation at every supported site. A disturbed assembly leaves its shared visual batch before independent drawing. Its transform survives unloading in the running session.
6. Add a focused Node test, record it in the [check matrix](../development.md#focused-game-checks), then verify one ordinary and one adverse use in the [muted game](../../AGENTS.md#launching-and-inspecting-the-game). Check the same site after travel. Use [timed samples](runtime.md#measure-active-frames) to assess the combined scene.

On an 8 GB laptop, close other test tabs and pause large exports for the final city visit. Use a single selection and bounded tests. Watch free disk as well as RAM because swap can grow during a city boot. The complete cast check is sequential. Do not run concurrent copies.

## Lobby service and public counters

On loopback in the [hospital lobby](http://127.0.0.1:8765/index.html?district=civic&activity=quiet&q=2&hospitality=review) check the low counter and the return aisle at normal height. Try check-in before and during a drink purchase. Watch a single can leave its slot before it reaches the chute. Check again with the waiting seats between the visitor and the counter. The world label and beam are replaced by a small floor ring only when the visitor can reach service. The contextual action and map are unchanged.

In the [branch study](http://127.0.0.1:8765/index.html?district=bank&activity=quiet&q=2&weather=rain&branch=review), compare the wet steps with the covered portico. Inspect the monitor mount, stone edge and jar at the counter, the belt between two queue posts and the glass office corner from both sides. Try pushing the offset visitor chair, leave and return. On the [Workshop bench](http://127.0.0.1:8765/workshop.html?item=bank&branch=review), check power and compare material details against daylight. The study uses the same local marker rule as the hospital.

## Exercise contact

Start at [Seabright Court](http://127.0.0.1:8765/index.html?district=court&activity=quiet&q=2&exercise=review&hour=10) on loopback. Press **Play** with **Sound off**. Use the default suit. The [exercise fitting](../../commonstreet/js/places/exercise-fit.js) targets that actor's skeleton and preserves its clothes. The optional player study retains its own movement path.

Use **C** at the guided press, indoor bike or treadmill. Wait for contact before counting the set. Try a full set, move away during entry and stop during a working stroke. Watch for planted soles and stable head and back support on the press. Follow the hands, seat, straps and pedals for a full crank turn. Check the shoe sliding into the open heel of the pedal cage. The stock exercise trial fits its toe restraint to the existing shoe. The press wrist follows the moving bar and the treadmill hand passes inside the rail. Check belt travel at 1.8 m/s. Contact targets are measured against this suit. They do not describe every outfit or independent cloth motion.

In the [room study](../../commonstreet/js/places/exercise-room.js), inspect the guided plates, travel stops and treadmill lead. At the west rail use **C** near (931.83, 339.78) to return or lay out the mat. Step into the travel area to test the obstruction response. For a close motion check, add `&agent=1&frames=1` and follow the [controller guide](../../commonstreet/README.md#agent-controller).
