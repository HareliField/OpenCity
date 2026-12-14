# Inspect the Verve Street ground

[Street drawings](../../commonstreet/verve-plan.html#city) · [Reference method](realism.md) · [Running checks](../development.md#verify-the-change) · [Final acceptance](street-acceptance.md)

The review area covers the facing blocks between Studio Boulevard and Foundry Street. The [local server](../../commonstreet/tools/verve_preview.py) inserts the review modules into the real game and Workshop. The ordinary city keeps its existing Verve Street. A lab result cannot release the street or qualify the whole map.

## Play or inspect one part

From the repository root run `python3 commonstreet/tools/verve_preview.py`. Use one preview at a time. To inspect the Git index during a shared edit, use `python3 commonstreet/tools/verve_preview.py --staged --port 8792` and change the port in these links. The staged option reads scripts, styles and HTML from the index. Both modes read local art.

| Open | What to try |
| --- | --- |
| [Workshop spade](http://127.0.0.1:8790/workshop.html?item=verve-spade) | Inspect the cutting edge, folded steps, socket, pins, grip and wood grain. |
| [Paving courses](http://127.0.0.1:8790/workshop.html?item=verve-paving) | Separate and reseat the layers. Check the change in height and the return to the original grade. |
| [Grate](http://127.0.0.1:8790/workshop.html?item=verve-grate) and [cover](http://127.0.0.1:8790/workshop.html?item=verve-cover) | Attach the lifting frame, cycle the load and return it to its seat. Inspect the moving clearance from another angle. |
| [Free play](http://127.0.0.1:8790/index.html?district=verve&activity=quiet&q=2&hour=10&weather=clear&revision=ground) | Press **Play** and verify **Sound off**. Stop facing the wet cut on the west side. Press **C** or the contextual action when **Dig** appears. Walk out onto the road to inspect the track. |
| [High test routes](http://127.0.0.1:8790/index.html?district=verve&activity=quiet&q=2&hour=10&weather=clear&revision=ground&profile=1&agent=1&lab=1&test=rolling) | Use the same game, physics and camera controls with a repeatable approach. The simulation waits while the controller is paused. |
| [Rain](http://127.0.0.1:8790/index.html?district=verve&activity=quiet&q=2&hour=10&weather=rain&revision=ground&profile=1&agent=1&lab=1&test=drive) and [traffic](http://127.0.0.1:8790/index.html?district=verve&activity=busy&q=2&hour=10&weather=clear&revision=ground&profile=1&agent=1&lab=1&test=drive) | Compare the sprint and drive, note the initial wetness and actual traffic, then repeat at a different time of day. |

The movement keys and touch controls are described in the [player manual](../../commonstreet/README.md). The spade has a location. If the player walks away without it, go back to the tool before trying another scoop. The ground changes survive local streaming. Reloading the review starts a fresh session.

## Record a comparable run

1. Press **Play**, verify **Sound off**, expand **Agent controller**, run `{"op":"help"}` and collapse the controller. Use **Run test** for wall time without a video encoder. Repeat with **Record** to inspect the movement. Export **Save measurements** and **Save video** in the controller before a new run replaces the sample.
2. The [route definitions](../../commonstreet/js/streets/verve/trials.js) restore the local ground before each take. **Running turn** uses sprint and turn input. **Slip and recover** starts a repeatable fall. **Third scoop** prepares the first two strokes. Use **Wheel crossing**, **Wheel over loose stone** and **Back over the break** separately. **Reverse angle** changes the camera only.
3. **60 km/h approach** seeds the coupe at 16.67 m/s just before the crossing in the quiet test. The ordinary tire, throttle and drag calculations take over. Compare it with **Drive**, which accelerates from rest. Read the actual speed in every frame. A short two-block route leaves little time at the higher speed.
4. Keep **High** and the full drawing size throughout. Report the output width and height, device, density, weather, population, eye, initial state and capture mode. Use every completed interval in `all`. The minimum is 30 fps. Count each interval over 1000/30 ms. Aim for 60 fps, especially at speed. Report the longest interval alongside the average. A short run may have no `warm` sample.
5. The [measurement export](../../commonstreet/js/streets/verve/evidence.js) includes active wall intervals, individual speeds in m/s, pass counts, the trial setup time and measurements at both ends. Reject hidden or truncated samples and runs with unexpected settings changes. Keep cold and repeated runs. Startup before the first live frame, time between commands and the last incomplete interval are separate. A video has its own presentation clock. Use the [frame meter](runtime.md#measure-active-frames) for game timing.

## Inspect the state behind a frame

Use the controller in a paused session. The [camera list](../../commonstreet/js/streets/verve/survey.js) uses world metres. A survey station hides the operator for the photograph. An observer camera keeps the actor in frame. Use the ordinary moving view as well.

| Command | Meaning |
| --- | --- |
| `{"op":"survey","station":"list"}` | List the active stations. |
| `{"op":"survey","station":"studio-crossing"}` | Match the Studio approach. Repeat with `revision=survey` to see the earlier street. |
| `{"op":"survey","station":"clear"}` | Return to the player's camera. |
| `{"op":"works","action":"read"}` | Inspect grade, moisture, shifted volume, runoff, services, contacts and render configuration. |
| `{"op":"works","action":"blockage","id":"east-inlet","ratio":1}` | Obstruct one inlet. Step the wet simulation, read the sump and repeat with ratio 0. |
| `{"op":"works","action":"supply","side":"west","service":"power","on":false}` | Test the west shop row at night, then repeat with `true`. The opposite branch should stay live. |
| `{"op":"works","action":"cycle","id":"east-inlet"}` | Use only in the [closed service phase](http://127.0.0.1:8790/index.html?district=verve&activity=quiet&q=2&agent=1&revision=service). Step the clock, inspect the seat and release the rig when seated. |
| `{"op":"works","action":"reset-ground"}` | While standing on foot, restore the local test bed and pavement. This is a test reset, separate from any eventual city repair. |

## What shares a surface

- The [roadbed](../../commonstreet/js/streets/verve/roadbed.js), [paving](../../commonstreet/js/streets/verve/paving.js) and [ironwork](../../commonstreet/js/streets/verve/ironwork.js) follow the [surveyed stations](../../commonstreet/js/streets/verve/works-plan.js). The [drainage model](../../commonstreet/js/streets/verve/runoff.js) has a separate water budget. The visual rain film is an approximation. The solver integrates changing rain and evaporation over each 125 ms flow step. In the ground trial, `works` reports `runoff.soil` in litres. Direct rain reaches the cut first. The estimated 20 L pore store takes additional water from the bordering film (`runonL`) and sheds excess water back to the road. The street balance deducts absorption once. The soil balance compares initial moisture, absorption, evaporation and measured storage, with `externalL` for test resets. This layer has no deeper aquifer.
- The [height field](../../commonstreet/js/streets/verve/ground-field.js) supplies the mesh, foot height and rigid terrain. [Wet clay](../../commonstreet/js/streets/verve/clay.js) retains compaction, [the blade](../../commonstreet/js/streets/verve/dig-motion.js) carries a load and each arriving clod contributes once. Check displaced volume, the active load, the pile and compaction separately. [Contact masks](../../commonstreet/js/streets/verve/soil-contact.js) use the posed actor. [Recovery](../../commonstreet/js/streets/verve/recovery.js) handles a fall on that bed.
- A local [surface event](../../commonstreet/js/streets/verve/fracture.js) replaces only affected asphalt with a displaced field. The six larger pieces have [physical hulls](../../commonstreet/js/streets/verve/fragments.js). Fine bonded grains are visual relief. [Tire contact](../../commonstreet/js/streets/verve/tyre-contact.js) accounts for tread width. Check `end.works.pass.loads` for substep contact, load and peak piece travel. A wheel seen in front of a piece may have missed it.
- High keeps the primary buffer at scale one, 2048-pixel sun maps, HDR on supported devices, ambient occlusion, bloom and half-size planar reflections. The [review filter](../../commonstreet/js/streets/verve/lens.js) follows local edges at the full pixel count. Append `&lens=coverage` for the ordinary four-sample coverage comparison. The [reflection scheduler](../../commonstreet/js/streets/verve/render-budget.js) can reuse a projected reflection for several frames. Check the edges during turns, rain and movement behind glass. GPU work can stall a later frame. Submission times alone cannot identify GPU duration.

These are game estimates on a short section of road. The [source views](../../Blender%20Sources/Verve%20Street/README.md) identify the originals and design targets. Visual review, mechanical checks and the full populated-street review remain separate.

## Review the shops and parked wagon

Run the loopback review server described above. Use one link at a time. These are candidates. The default game keeps the existing sites and fleet. Disable the relevant query and reload for the earlier representation. Use [the source views](../../Blender%20Sources/Verve%20Street/README.md#shop-and-vehicle-studies) as design targets.

- At [Night Shift Donuts](http://127.0.0.1:8790/index.html?district=verve&activity=quiet&q=2&revision=ground&hour=10&weather=clear&agent=1&profile=1&lab=1&bakery=1&test=counter) use **Run test**, then **Record**. Select the doorway, counter, mixer and sign views separately. To try the shop normally, omit `agent=1` and `lab=1`. Choose Night Shift Donuts on the street map. Open the central door, follow the left side to the till, then take the open end of the counter to the preparation area. The right-hand mixer switch stops and starts the drive. A west-side power cut stops the mixer and the till. Restart the motor manually after supply returns.
- The [room](../../commonstreet/js/streets/verve/night-room.js) replaces the generic shop just at 105. The [front](../../commonstreet/js/streets/verve/night-front.js) uses breakable fixed lights and one rigid glazed entrance. The [cases](../../commonstreet/js/streets/verve/night-cases.js) have anchored housings, captive pans and individual pieces that slide under impact. A paid sale removes one piece at its marked price. Inventory survives viewing distance changes in the session. Reload resets it. The [kitchen](../../commonstreet/js/streets/verve/night-kitchen.js) has a rotating beater and fan, an estimated thermal load and fixed closed decks. Read `bakery` in the controller's `works` report for stock, last sale, impact count, motor speed, temperature and estimated demand. The estimate does not load the district grid. Water service does not drive an already filled mixer.
- The [parked estate](http://127.0.0.1:8790/index.html?district=verve&activity=quiet&q=2&revision=ground&hour=10&weather=clear&agent=1&profile=1&lab=1&estate=1&test=estate) replaces the red coupe in its existing bay for the test. Use the side pass and roof route. The [review shell](../../commonstreet/js/vehicles/estate.js) shares panels between the nearby vehicle and distant body. Compare the 48 m transition. The distant version still uses opaque window material. Use the normal wheel, steering and braking checks on dry and wet surfaces. With the estate omitted the Verve coupe trial splits a single mirror atlas into three measured views. Check the reflections during a pass on both sides and when steering, then repeat at dusk. Run `node commonstreet/tests/coastal-coupe-test.js --review` for the review vehicle.
- In [Maré Coffee](http://127.0.0.1:8790/workshop.html?item=mare) compare **Espresso** with **Extraction**. The two liquid threads, contact surface and release drops follow the same pressure cycle as the paid order in `revision=street`. Turn power off partway through a pour, walk away and return. One paid order should still yield one coffee. Check **Collection** at the till and **Pastry shelf** after a purchase. The cup swaps between the machine and a supported saucer. The brief reset blocks another order. The nine croissants restock after a powered day change. Follow [the serving study](../../Blender%20Sources/Coastal%20Renewal/References/mare-service.png) for detail comparisons.
- On the ordinary loopback game server, add `vinyl=review` at Coastal Vinyl or `beacon=review` at the lighthouse for separate studies. Check both sides of each record table and the route to Ivy, the counter and both entrances. At the lighthouse compare the physical rocker and lamp downstairs with the lens, mount and bulb upstairs through a full power cycle.

For matched camera commands use `donuts-front`, `bakery-sign`, `bakery-counter`, `bakery-trays`, `bakery-reverse`, `bakery-mixer` and `wagon-near`, `wagon-curb`, `wagon-side`, `wagon-row`, `wagon-far`, `wagon-horizon`. Eye distance alone does not prove which vehicle detail level was active. Check the renderer and current physical owner. The [full street checklist](street-acceptance.md) remains open.

## Additional local trials

Check only the intended place. Use the same view with the query omitted for a comparison. Start with **Play**, confirm **Sound off**, and use **High**. The [replacement procedure](renewal.md#replacement-procedure) still applies.

| Query | Scope and check |
| --- | --- |
| `swell=review` | On the loopback coast, compare calm and storm from the sand and above the water. The short optical waves, foam and damp shoreline leave the shared contact surface unchanged. |
| `beacon=review` | At Lighthouse Cove inspect the apron in rain, door sweep, metal stair supports, switch and optical assembly. The apron uses a local estimate of absorption and runoff. Check the outer gallery and the inside of the final steps separately. The [keeper study](../../Blender%20Sources/Coastal%20Renewal/References/keeper-details.png) is a material reference. The existing 96 treads and the landing elevations govern. |
| `district=verve&activity=busy&coat=trial` | When Lionel Wu is present, compare lateral weight transfer, contact, elbows and sleeve reactions. This adjusts the original outfit and recorded body motion. It cannot establish the fit of a newly simulated jacket. |
| `district=verve&laundry=trial` | Visit Ida on shift at the Wash House. Check the carrying speed and both hands, start a wash and watch water, drum and load through an interruption. Confirm supply recovery and return after leaving. The existing jacket still needs a separate fit at the underarm and waist. |
| `district=verve&staff=trial` | Inspect the four rear bookcases of Paper & Pine from both directions. The current test reserves variants 100–103 for this passage shop. Other shops keep their original shelves. The optional bookseller and map desk depend on separate resident assets. |

Keep the camera inside a shop and turn towards the street to check visibility. The bakery review suppresses neighboring draws only when the complete view points into a closed room. Its front opening, mirrors and ordinary city stay independent. Measure the route on the target machine. A short camera pass inside one shop cannot establish whole-city performance.
