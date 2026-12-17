# Commonstreet

An original browser-based 3D coastal city. The 16 × 16 city blocks cover 1,024 × 1,024 metres, and the freight terminal extends south from the warehouse district. Two graded roads add a second level and a curved route across the grid. Follow a storm across the waterfront, pull over to visit the shops, or head east to the boardwalk and lighthouse.

[Play locally](#play-locally) · [Time and weather](#time-and-weather) · [Places](#places-to-look) · [Driving](#streets-and-traffic) · [Residents](#city-residents) · [Agent controller](#agent-controller) · [Contribute](#collaborative-city-website)

## Play locally

From the game directory, run:

```sh
python3 tools/serve.py
```

Open [Commonstreet](http://127.0.0.1:8765/index.html). Choose **Settings** for the hour and weather. **Play** builds the city. Graphics adapt automatically. Phones keep a stable drawing size and reduce distant detail and shadow updates under load. Desktop can reduce drawing size or switch to Low. Diagnostic URLs can pin a tier with `?q=0`, `?q=1` or `?q=2`. Old graphics preferences are ignored.

Click the round radar or press **M** to open the city map. Choose a destination under **Travel to**, a landmark, or a point on the map, then confirm to travel. The time slider and weather buttons update the scene as you use them. Close the map with **×** or **Escape** to return to the radar.

| Action | Desktop |
| --- | --- |
| Walk or drive | Arrow keys |
| Automatic movement | Tap Shift to toggle auto-run on foot or auto-drive in a car. Steer with ← and →. In a car, ↓ cancels auto-drive and brakes. |
| Main action | X jumps on foot, tosses a held object, boosts a bicycle or applies the handbrake in a car |
| Interact | The C prompt shows the available action by name. Tap C to perform it. With no icon, tapping C does nothing. Hold C to open the actions menu. Arrows select, Enter confirms and Esc cancels. |
| Brake while moving | Press the opposite arrow. Once stopped, release it and press again to change direction. |
| Punch or shoot | Space |
| Aim on foot | With a ranged item equipped, hold S until the reticle appears, then release it. Use W/S to look up/down and A/D to turn left/right. Aim stays on until you tap Q or toggle Aim. Space fires. Auto movement keeps its heading while you aim, at a slower pace. You can also hold Q or the right mouse button and drag, or tap Aim. Fit optics in the bag for zoom on compatible weapons. |
| City map, destinations and weather | M or the minimap |
| Look around | Drag the view |
| Cycle follow, low, aerial and cockpit on the Coastal Coupe or MX-5 | V |
| Signal left or right | [ or ]. Press the same key again to cancel |
| Hide or restore the HUD and world markers | H |
| Cycle equipment | Tap Z to cycle the weapons shown on the lower strip |
| Exit a car beside a garage service or shutter | E |

Touch devices show an on-screen stick, action controls, camera and HUD buttons. To sell or respray a car, open the garage shutter, stop on the marker inside, and press the action button.

## City performance lab

Open the [full city with live readings](http://127.0.0.1:8765/index.html?game=1&bench=after&profile=1&hour=10&weather=clear). Use **Run before** for the original artwork and retention policy. Choose a fixed diagnostic tier for frame comparisons if adaptive graphics switch during capture. Adding `phone=1` to a `profile=1` URL exercises phone rendering budgets on a desktop without emulating the device.

### Shopping and travel

The speaker below the clock toggles audio. The selector underneath changes graphics for this visit. Press **B** for the bag. At participating shops, use **C** at a shelf and again at that shop’s register. Return the item at its shelf or leave with it unpaid. A stolen firearm triggers an immediate alarm. Juniper sells two outfits. Fit an optic to an SMG, carbine or precision rifle from the bag. **X** vaults obstacles and crosses clear open windows. At an open sash **C** can also climb through.

Use the map to visit Pacific Steps or Marisol Terrace. Direct starts include `?visit=bluffs` and `?visit=lock-load`.

## Verve Street performance lab

Run `python3 tools/verve_preview.py --port 49183` from the game directory. Open [Original](http://127.0.0.1:49183/index.html?district=verve&activity=quiet&q=2&hour=10&weather=clear&revision=street&profile=1&timings=gpu&bench=before), press **Play** and keep Sound off. Stay at the starting view for 12 seconds. **Run after** reloads the game with the 512 px artwork policy. Press **Play** again and leave the view unchanged. Keep the same window dimensions, light and weather. Moving, changing the view or pausing can invalidate a run. Reload to retry. The matching results are stored in this browser on this local port.

- **Live** shows the recent 180 active frame intervals and the session's longest interval. The chart marks intervals above 33.33 ms in red. **Compare** includes the first 12 active seconds, including warmup. Loading is timed separately from Play to street readiness. Compare repeated runs because browser caches, compilation and other work can affect timing.
- **Models** ranks scenery templates by estimated image and geometry storage, shows owners and recent glTF loads, and compares opening load durations including time waiting for the main thread. **Save** exports JSON locally. **Hide** folds the panel. **Clay** and **Wire** replace materials for inspection and change rendering cost. Return to **Normal** for timing.
- The memory counter estimates 2D texture uploads, mipmaps and render storage. It excludes geometry buffers, cube maps, driver overhead and process memory. GPU timings require a supported timer and count only active passes with available results. A dash means unavailable.
- Game model imports automatically scale oversized artwork to 512 px on the long side. Source files, simulation data, live displays and render targets retain their native dimensions. For optional local compression install Pillow 11.3 and astc-encoder-py 0.1.12 and run `python3 tools/art/street_cache.py` after adding artwork. It produces verified ASTC and DXT5 mip chains for qualifying images in `tex/astc/`. Publish only both street manifests and the blocks they reference. Missing, changed or incompatible entries use the runtime fallback.

## Coastal city preview

For a local 30-block walk from Verve Street to South Shore Harbor, follow the [coastal city guide](../docs/engineering/coastal-city.md). **M** opens the street guide, **C** uses the nearby object and **V** changes view. The original city stays available at the normal game entry point.

## Workshop

Open the [character studio](player-studio.html?view=bones&pose=a&frame=portrait) for a silent inspection of the Coastal player. **Bones** and **Muscles** show illustrative anatomy inside the moving body. Pick a muscle group to isolate it and select a related joint. Choose **Back** to watch the shoulder blades, or **Side** to see forearm movement. See [shoulder mechanics](https://pmc.ncbi.nlm.nih.gov/articles/PMC2657311/) and [upper limb muscle attachments](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs) for the anatomical references. Locations are estimates fitted to the external mesh. The current bone pose changes muscle length and the contour of exposed skin. The studio fits bone and muscle surfaces inside the posed mesh each frame and masks them against the same skin silhouette during playback and export. The model approximates contraction from attachment distance and does not estimate muscle force.

In **Joints**, select a shoulder and choose **Arm** to lift or reach. **Mirror edits** links the two sides without replacing the motion. **Rotate** acts on one joint, **Move** carries its children and **Pivot** changes its bend point while preserving the resting surface. Drag a dot in Move or Pivot. **Add joint** inserts a control on the chosen segment. It drives downstream bones through their existing skin weights. **Reset all joints** clears offsets. **Remove** deletes an added control. **Save fit** and **Load fit** keep adjustments and extra joints in a local JSON file. These changes stay in the studio. Use **Outfit** to check for stretching at large angles. The [T-shirt fitting](player-studio.html?view=shirt&pose=idle) opens with the field jacket off. Toggle **Field jacket** to compare the exposed knit with its lining cut. Each sleeve opening follows the posed upper arm.

For a small, silent test, start the same local server and open the [Workshop](http://127.0.0.1:8765/workshop.html). Choose one model or room. The [Workshop guide](../docs/engineering/workshop.md) covers loading one rider, checking moving joints, dropping furniture, comparing lighting and saving four views. The Workshop has its own frame counter and does not start the city.

For the separate [Verve ground review](../docs/engineering/verve-review.md), run `python3 commonstreet/tools/verve_preview.py` from the repository root. In [free play](http://127.0.0.1:8790/index.html?district=verve&activity=quiet&q=2&revision=ground), press **Play** and leave **Sound off**. Stop facing the soil and press **C** when **Dig** appears. The review runs at full High resolution. It leaves the street in the ordinary city untouched.

Select **Test a street** in the Workshop to walk or drive through one to four blocks. [Verve Street](http://127.0.0.1:8765/index.html?district=verve&activity=walk&q=2) includes the shops on both sides of the road. The [quiet hospital block](http://127.0.0.1:8765/index.html?district=civic&activity=quiet&q=2) starts within reach of a window. Press **Play** and leave **Sound off**. Use the map to travel within the test. Return to the Workshop before changing districts. The [street test guide](../docs/engineering/workshop.md#test-a-street) explains which parts of the simulation run there.

[Coast Ridge Road](http://127.0.0.1:8765/index.html?district=ridge&activity=quiet&q=2) follows the north–south ramp, with an approach car and the ground route underneath. The long east–west viaduct remains in the full city.

In the local [freight terminal study](http://127.0.0.1:8765/index.html?district=freight&freight=review&activity=quiet&q=2) you start by crane 3. Use **C** to hold and resume. Watch the red selector and the pilot light as the carriage slows. This quiet test includes the berth and its own service gates. [Control and rail checks](../docs/engineering/verve-review.md#harbor-and-freight).

Walk from the [Cove boardwalk](http://127.0.0.1:8765/index.html?district=cape&activity=quiet&q=2) across the beach to the keeper’s door or start at [Pier Beach](http://127.0.0.1:8765/index.html?district=pier&activity=quiet&q=2) for the stairs and timber deck. Both use the ordinary coastal terrain, ocean and walking surfaces. The edge rails stop on the sand.

## Handling objects

Approach a receiving carton at the port, the capped Soundings bottle on the South Shore quay, or a loose cup or receipt by a litter bin. Face it and stop close enough to reach it. Use **C** to pick it up. Press **X** for a short toss, or use **C** by itself to lower the object. On touch, hold the toss modifier and press the action button together. Large fixtures retain their regular nudge and interaction controls. The existing body stays in the simulation, so a door or narrow gap can interrupt the movement.

The [harbor test](http://127.0.0.1:8765/index.html?district=quay&activity=quiet&q=2) opens beside the bottle. Toss it clear of the timber rail and watch it turn onto its side. The [shoreline test](http://127.0.0.1:8765/workshop.html?item=tide) compares this bottle with a carton and a sinking weight. Reset the isolated test to repeat a drop.

## Time and weather

One real second of play advances the city clock by one minute. A full day takes 24 minutes of simulation. The fictional coast sits at 40° north. The starting season follows the calendar, and sunrise, sunset and shadows move with the day of the year. The moon has its own rising time and phase. The sun travels from east (+x) to west, with south along +z. [NOAA solar position equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF)

The city normally starts with scattered clouds and dry streets. Fronts move gradually through clear skies, overcast, sea fog, drizzle, rain and thunderstorms. Cold air brings mixed precipitation, snow and blizzards. Rain collects along gutters, and puddles shrink as sun and wind dry the pavement. Exposed pavement and roofs hold snow, which melts into water as the air warms. Traffic slows in poor visibility and tyres lose grip on wet or snowy surfaces. Streetlights still depend on their district feeder. Headlights also respond to daylight, fog and precipitation.

For a particular scene, choose **Sunset** and **Thunderstorm** on the title screen, or launch with `?light=sunset&weather=storm`. For a winter night use `?hour=23&weather=snow`. Starting conditions evolve during play. Storms illuminate the clouds and thunder arrives later according to strike distance. Weather audio follows **Sound**, which starts off. [National Weather Service on thunder](https://www.weather.gov/safety/lightning-science-thunder)

Snow catches on tree crowns and parked cars. Driving sheds it from the bodywork. On the beach, breaking waves wash snow away at the waterline, and stronger winds build whitecaps farther out. The lighthouse optic brightens as daylight or visibility falls and follows its local power switch.

Shore materials use the same `climateUniforms` as the sky. `uSun` points toward the sun in world space, `uSunlight` gives its cloud-filtered linear RGB, and `uWind` gives eastward and southward wind in metres per second. `uWindSpeed` follows the gusts. Run `node tests/weather-test.js` to check seasonal fronts, storm timing, melt, drying and shelter.

## Places to look

- **Nail studio and shop row.** The game starts by Verve Nail Studio and the maroon coupe. Follow the same sidewalk to Paper & Pine Books, the brick passage, Night Shift Donuts, and the Wash House.
- **Verve and Ferris.** Look through the studio glazing at the waiting seat, manicure lamps and equipment. Move a chair or go through to the supplies behind the workroom. Across Verve Street, Ferris Market has a fruit stand, a scale, chilled shelves and a produce register. Use **C** by the register for a bag of fruit. The coolers and receiving cartons are separate interactions.
- **Juniper Tailor.** On the other side of the crossing, try the sewing machine and fitting-room curtain. The cloth sample advances as the needle clears it. The needle motor needs power and the curtain responds to someone in its path.
- **Maré Coffee Co.** Use **C** at the till to pay for coffee. The machine pauses through power loss. Wait for **Collect coffee**. The cup remains ready if you leave and come back, and the collection adds five health points. Pastries are available at the display case.
- **St. Mary Hospital.** The public lobby has seating, offices and a visitor counter. At the kiosk, take a ticket once the printer finishes. Check its number at the front desk. Order a drink for $2 from the vending machine, then collect it from the tray. Each location starts with 24 drinks per session. These are optional activities separate from the original hospital service.
- **Opening windows.** On foot, look for **Slide window open** near a sliding pane, then use **C**. Step clear of the sash before closing it. A nearby door has priority. A broken pane can leave the frame and lower sill in place. Only a clear low opening allows passage.
- **Bank and downtown avenue.** Cross the park on its diagonal paths or loop around the fountain. The bank across the avenue has climbable stone steps.
- **Residential streets.** Head west from downtown for tile-roof houses, picket fences, and parked cars. Look for the three covered front porches on the quieter side street.
- **Harbor Viaduct and Coast Ridge Road.** Follow the green ramp signs in the southern half of the city. The viaduct runs east–west above the street. Coast Ridge Road bends through the greenway and crosses above the viaduct’s eastern ramp.
- **Barber and beaches.** The barber is on the palm-lined avenue east of downtown. Take the boardwalk steps down to the umbrellas at Pier Beach, or follow the shore south to the benches and rocks at Lighthouse Cove.
- **South Shore Harbor.** The small private marina sits on the boardwalk south of Lighthouse Cove. It has three timber docks, four moored boats and a stone breakwater. Look for the anchor on the minimap when you get close.
- **Port of Asphalt.** Take either signed gate south from the warehouse district. Follow the marked truck lanes to the container yards, rail loading sidings and quay, where four cranes move cargo beside two berthed ships. Look for the container symbol on the minimap.

## Streets and traffic

The Verve Street intersection at Studio Boulevard has mast-arm signals, pedestrian countdowns and a setback stop bar. Walk one block south for a priority intersection. Drive west to Juniper Street for the residential speed hump, or east to Breakwater Way for the parking-protected, two-way cycle track.

The city uses right-hand traffic. Four-lane avenues carry through traffic, collectors have marked parking bays, and neighborhood streets use two-way or all-way stops. Drivers choose an appropriate lane before turning, signal, queue by bumper distance, yield on permissive left turns and wait for people using the crossing. Signals run an offset 60-second cycle with a pedestrian head start, amber and all-red clearance. On the waterfront, parked cars and a raised buffer sit between the traffic lanes and the cycle track.

At all-way stops, drivers release in arrival order. Tied arrivals yield to traffic on their right, and a left-turning driver waits for conflicting through traffic. A blocked receiving lane holds the next car behind the bar. Walkers wait just behind the ramp lip, keep right when passing and clear the crossing at their walking pace. [California Driver’s Handbook](https://qr.dmv.ca.gov/portal/handbook/california-driver-handbook/laws-and-rules-of-the-road/) · [FHWA pedestrian signal intervals, §4I.06](https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/mutcd11theditionhl.pdf)

A driver follows the curve through a turn, allows a longer gap on wet streets, checks for a rider coming along the cycle track, and slows in advance of a hump. A driver waiting for space beyond a junction can let another approach proceed. The traffic tests cover simultaneous arrivals and the case where a walker arrives too late for the next driver to stop before the stripes.

Street geometry uses metres. The midblock pavement drains from a 2% crown toward curbside catch basins. A neighborhood hump rises 76 mm over 3.66 m. The wheel collision surface follows the visible profile through the hump, utility repairs, driveway aprons and curb ramps. Selected retail and residential corners extend into the parking strip to shorten the crossing.

**Municipal drawings used for the game**

- Seattle standard plans 436a and 712 informed the hump profile, 3.05 m crosswalk, stop-bar widths and setback. [Construction drawings](https://www.seattle.gov/documents/Departments/SPU/Construction-Resources/standards-guidelines/specifications-plans/2026-Standard-Plans.pdf)
- Seattle's Alaskan Way sheet RS1 informed the order of the cycle track, buffer, parked cars and motor lanes on Breakwater Way. The game fits that arrangement into its 16 m roadway. [Alaskan Way typical sections](https://www.seattle.gov/documents/departments/sdot/bikeprogram/alaskan%20way%20pbl/alaskan%20way%20safety_100percent.pdf#page=7)
- New York's pole elevations and curb-extension details informed signal hardware and the extended corners. San Francisco's intersection plans informed parking setbacks, crossing visibility and ramp placement. [NYC pole drawings](https://www.nyc.gov/html/dot/downloads/pdf/nycdot-street-lighting-standard-drawings.pdf) · [NYC curb extensions](https://www.nycstreetdesign.info/geometry/curb-extension) · [San Francisco intersection design](https://sfbetterstreets.org/design-guidelines/intersection-design/index.html)

The civilian fleet includes original procedural models inspired by the Honda Civic, Toyota Corolla, Prius and RAV4, Volkswagen Golf GTI, MINI Cooper, Ford Mustang GT and F-150, Mazda MX-5, Porsche 911 Carrera, Volvo 240 Estate and Jeep Wrangler. They have individual body proportions, wheelbases, wheel finishes, tyre widths and lamp patterns. The arrows beside the model name operate the turn signals. The signal cancels after the driver turns and straightens the wheel.

The maroon Coastal Coupe at Verve has a driver view with working gauges and rear glass. While seated, press **V** to cycle cameras. The three mirrors share a single small rear view. It shows the nearest traffic and selected street surfaces. Small fittings, pedestrians and much of the scenery are omitted. The desktop radar moves below the mirror. Door mirrors can stop showing the view when a mount is displaced.

The green MX-5 is parked beside the starting shop row. Its cockpit view follows the seat and suspension. The driver grips the moving wheel and rests both feet in the footwell. The speedometer reads the car’s measured speed and the tachometer follows the simulated engine pitch. [Mazda MX-5 reference gallery](https://www.mazdausa.com/vehicles/2025-mx-5-miata/gallery)

Run `node tests/street-test.js` to check all 16 speed humps, opposing pedestrian paths, stop priority, blocked exits and tyre clearance through 1,728 intersection movements. Each of the 12 cars drives straight, left and right from all four approaches at six junction layouts with both near and distant traffic simulation. A shared intersection checks vehicle and pedestrian clearance at 30, 60 and 120 updates per second.

The same test sweeps all 1,376 straight ground lanes against the actual bridge decks, rails, supports and signposts. It drives the F-150, panel van and Harbor Supply delivery truck south on Coastal Avenue. Both commercial vehicles also drive over Harbor Viaduct and Coast Ridge Road in both directions.

Run `node tests/roadster-test.js` to check the floor clearance and steering-wheel reach of the seated character meshes in the MX-5.

## Ferry Street cottages

Between Maple Street and Ridge Road, four blocks each contain six furnished cottages around a shared garden. Enter through the side door facing the garden. Each kitchen tap draws from the water main and discharges to the sanitary return. The window grilles, clay tile edges, gutters and overhead service leads follow the houses in reference 017.

Use **C** at the hob to heat the kettle or turn off the ring. It turns off after 30 seconds or when the district loses power.

## Cycles and equipment

Step into Seabreeze Market for seasonal fruit or Coastal Vinyl for a record. Browse the window bins and use **C** at the listening station to run the turntable. It plays a twelve-second original sample when game sound is already on. Walking away or losing power stops playback. The tonearm returns to its rest while the platter coasts down.

At Seabreeze Market, Miro Quade checks the price ticket of an empty slot near the west entrance. Visit from 06:30 to 11:30 or 15:30 to 19:30. Miro acknowledges a visitor with a glance and a small nod. Use **Residents** to find the worker on a shift. The [one-worker build](../Character%20Sources/Coastal%20Cast/AH-R0046/README.md) includes the original casting and the motion study.

At Verve Nail Studio, [Suki Mossman](../Character%20Sources/Coastal%20Cast/AH-R0101/README.md) checks ten colours for a birthday appointment. Watch from the aisle near the polish cabinet. She points to the turquoise sample and turns to greet a visitor. Her work periods run from 09:30 to 13:30 and 14:30 to 18:00.

At Coastal Vinyl, [Ivy Knight](../Character%20Sources/Coastal%20Cast/AH-R0384/README.md) checks the back of a record sleeve, then shows the cover of *Landing Light* to a visitor. Visit the counter from 09:00 to 13:00 or 14:00 to 18:00. Buying an LP is a separate action.

Seabreeze Market has a bicycle with a delivery crate. Coastal Vinyl has a motorcycle beside the shop. Approach on foot and use **C** to ride. Steer and move with the stick or arrow keys. **X** increases pedalling effort. Brake with Down. At a standstill hold **X** and Down to walk the machine backwards. Use **C** to brake to a stop and park. If the side is obstructed, move to a clear spot. Damaged wheels can keep a cycle off the road.

Seabright Court Fitness opens from 06:00 to 22:00. Enter from the south and find a station by the north windows. Use **C** for a 20-second walk, cycle or guided press. Watch distance, turns or repetitions on the action control. Move or use **C** to stop early. The treadmill needs power.

Wharf 02 faces Wharf Street between Port and Cypress. Use **C** beside the lift gate or the separate smaller door. The lights depend on southwest power. The adjoining engine works has a broken roof and a boarded entrance.

## Vehicle service panels

The garnet Coastal Coupe outside Verve has a fitted driver and cockpit view. Its steering wheel, instruments, front doors, glass, lights and exterior mirrors belong to the same car as the suspension and body. Use **V** to reach the cockpit when seated. The [coupe inspection](http://127.0.0.1:8765/workshop.html?item=coupe) has two more finishes, an overhead view and separate service and damage demonstrations.

Stand at the nose of a parked car and use **C** to open the bonnet. On the rear-engined coupe, the engine lid opens at the tail. Inside are the radiator, fan, coolant bottle, battery, rocker covers, manifolds, accessory pulleys and wiring. These mechanical layouts are inferred from vehicle type. On the reference saloons, each window is cut from the fitted shell, with seats and a dashboard behind it. A severe impact can crack the laminated windscreen or shatter an individual side or rear pane. Respray service repairs the glazing. Use **C** at a passenger door’s trailing edge to swing it open.

At the back of the Harbor Supply truck, **C** rolls the cargo shutter along its overhead tracks. Five boarding treads deploy when the door reaches the roof. The treads, cargo floor, body sides, front bulkhead and moving shutter support independent rigid bodies.

## Palm Street, Marina Street and the civic squares

The 24-Hour Diner and Marina Coffee face each other at Palm Street and Marina Street. Use **C** at the diner counter for breakfast or at the café for coffee. The coin box outside sells a newspaper. The graphite saloon is parked on the west curb of Palm Street, between Commerce and Marina. Follow Marina east to Breakwater Way for fruit at Seabreeze Market or an LP at Coastal Vinyl. All four buildings have independent passenger lifts, stairs, upper flats and roof landings.

The 27 upper flats and 24 Ferry Street garden cottages have gravity-fed six-litre cisterns. Flush with **C** in front of a fixture. A filled cistern can discharge with the inlet closed. Restoring pressure refills the tank. The civic squares on King Street, Market Street and Coastal Avenue have tiled basins with limestone spheres. Their jets respond to municipal water pressure and the local electric feeder.

## Dock Street and Lighthouse Cove

Harbor Supply faces Dock Street, just west of Ocean Drive. The front shop and stock yard have separate entrances. Use **C** at the counter to buy a portable work light, beside the loading shutter to raise it, or beside the white truck to drive it out through the lowered curb. The silver sedan is parked on Dock Street and the brick-red crossover on Park Street.

East of Ocean Drive, the keeper’s door opens onto a 96-tread spiral stair. The gallery is 15.77 metres above the beach. Use **C** at its electrical switch to operate the rotating beacon. The lens also follows the southeast district feeder.

## Market Street and the service gallery

Tidewater’s two boosters share an outlet header. Use **C** beside a sample tap and watch the pressure and flow. Closing the main or cutting power changes the machines and the pressure available to buildings. A leaking hydrant adds demand to the local branch.

Tideline Market sits one block east of the starting shop row. Harbour Bakery shares its ground floor. Use **C** at the fruit or bread counter to buy food. On Foundry Street, the maroon four-door saloon is parked outside Harbor Books & Café, between Riverside Donuts and Coastal Nails. Each shop opens onto its furnished interior.

Enter Market Flats through the west door. The stairs and lift connect the cellar, shops, flats and roof terrace. Use **C** inside the lift to travel to the displayed floor, or use the panel beside a landing to call it. The cab carries loose objects on its moving collision deck. A person or a load in the doorway holds the doors open. Ferry Street Rooms in the west, Foundry Lofts near the warehouses, and Seabright Court near the beach each have their own shop, upper floors and roof access. Harbour Supply in Foundry Lofts sells a portable work light for use in the service gallery.

The dry ledge in the cellar gallery crosses under Studio Boulevard to Tidewater Pump House. The power switch operates the market registers, lift and service lighting. The water valve controls tap pressure. The drain pump changes the storm sump level. Running a basin in the flats sends water into the separate sanitary line and its sight gauge.

Buried water mains, electrical ducts and sanitary returns serve all 256 blocks. Four labelled district breakers on the pump house’s south wall operate the street lighting, nearby shop lights, and lifts on their feeder. Water pressure falls with distance and floor height. Flow from sinks and cisterns returns along the sanitary branches to the plant. At Wash House, use **C** in front of a machine to run a wash. Its intake depends on pressure, its drum needs district power, and its measured discharge joins the sanitary line. The sliding glass cases at Tideline Market open from either side.

## Driving, buildings, and assets

Vehicles use a 90 Hz physics step, individual suspension and wheel contact, separate steering angles for the front wheels, and different traction on wet roads, concrete, and sand. Store entrances, house doors, and warehouse shutters open and close on real collision shapes. Many loose objects, including salon chairs and street bins, move when pushed. Trunks, counters, fences, poles, fountains, and railings are solid. Avatar falls use articulated constraints.

The coupe bench test measured 6.00 seconds to 100 km/h on the default damp road. From 100 km/h the same coupe stopped in 35.4 metres on dry asphalt, 38.2 metres on saturated asphalt and 55.1 metres on snow. Release the accelerator to slow down gradually, or hold the down arrow for firmer braking.

Run `node tests/physics-test.js` to check acceleration, braking, steering, curbs, wall collisions, surface traction, object toppling, and consistency across update rates.

Reviewed GLBs load as the player approaches. The city uses Meshy 7.1 source models with 4K PBR textures and a separate editable Blender collection. The latter includes photographed finishes, independently moving equipment, store displays and two levels of detail for the street trees. The runtime shares meshes and materials between instances. The featured shop rooms, entrances, furniture, streets, and vehicles have 3D geometry. Upper window interiors and distant storefronts use shaders, and vegetation combines 3D branches with foliage textures.

## Police department

Add `?visit=police` to the game URL to start facing Old Town headquarters. Both police buildings on the minimap share one department. Enter either building and use **C / CASE DESK** at reception to see cases, fugitives, the watch roster and the radio log. The 48 named staff rotate across three watches. Patrol, Detectives, Metro SWAT, Communications, Forensics, Air Support and Command draw from that roster. Approach an officer on foot and use **TALK** to read their assignment and the biography written for their city resident ID. The same staff profiles are available from **Watch**.

At reception, **Watch** lists the current shift. Use the stairs or lift to visit the detective bureau and evidence lab, the dispatch consoles and watch command, or the staff break room and equipment desk. The evidence terminal tracks each exhibit from collection to storage. Booking and equipment desks show linked bookings and the kits issued to the current watch.

During ordinary play, two pedestrians can get into a dispute over a carried holdall. A bystander can call 911 about a shooting. The caller has to finish the call. Someone who finds the victim later can report the scene without naming the offender.

Dispatch assigns up to five available on-duty patrol officers to a street homicide. The scene lead handles the handover. The others take the witness account, keep incident notes, manage access and help bystanders. Officers arrive by patrol car where they have a usable curb approach, or on foot. An available detective takes the file. A witness identification corroborated by an exhibit can support a bulletin. Inconclusive files stay open.

When an encounter is underway, press **Y** to watch the people involved, the call desk, the scene investigator and the lab. Select **Return to player** to leave the camera. At reception, **Cases** shows the victim, caller’s statement, exhibit history and decision. **Follow live case** in an active file opens the same camera.

The [Downtown homicide film](films/old-town-homicide.html) follows Toby Lin’s 911 call outside Verve Nail Studio, a five-officer patrol response and Detective Kai Chen’s finding at Old Town headquarters. Eight chapters jump to the recorded events. The same page includes a second, unresolved Old Town case and four in-game photographs of headquarters.

The **Cases** desk also offers three playable training reports. Follow a homicide from the first call to a supervisor’s bulletin, follow a gunfire report with an unidentified shooter, or open two homicides together and see how the detectives share one analyst. The files advance on the game clock while you explore. Their timelines record the sender, recipient and finding. Dispatch stays silent during play.

Homicides, robberies, gunfire and vehicle thefts create case files. A civilian can call 911 about gunfire they hear. An identified shooter can trigger a pursuit. A detective takes the file and the evidence desk reviews game-world prints, DNA, witness statements and vehicle sightings. The **Gloves** button changes the character’s hand covering. A homicide bulletin can survive a search cooldown and a reload in the same browser tab. A patrol that recognizes the person or a reported plate can reopen the search. Booking updates linked files at both desks.

## Police searches

Traffic officers in reflective vests work Verve Street at Studio Boulevard, Juniper Street at Park Street and Coastal Avenue at Elm Street. Marked motor patrols also issue tickets. The roadside speed signs read in mph. The speedometer displays the equivalent limit in km/h.

Officers can cite speeding, running a red light or stop sign, wrong-way driving, driving on the sidewalk or cycle track, entering an occupied crosswalk, hitting someone, and damaging or destroying property. A civilian who sees property damage can complete a 911 call. Each ticket records the offense, location, fine, officer, witness source and observed plate. Approach a traffic officer on foot and press **C** to open **Traffic tickets**, or choose **Tickets** at either police desk. Pay from the player's cash balance. Paid and outstanding records survive a reload in the same tab.

Run `node tests/traffic-ticket-test.js` to check lawful and unlawful crossings, witness calls, crash attribution, duplicate tickets, payment and reload.

A confirmed minor incident starts a one-star search. Independent witness statements add corroboration. Further reported crimes and dangerous driving observed by an officer can raise the response. Gunfire heard through a wall can send police to check the area. A pursuit needs an identification or a confirmed sighting.

Dispatch assigns existing patrols and station cruisers. At one star, officers drive to the reported area, continue on foot and check nearby streets. At higher levels they search more sectors. Officers chase a confirmed suspect and attempt an arrest when they catch up to a suspect who poses no immediate threat. They return fire against an active threat and can set a temporary street closure during a confirmed vehicle pursuit.

Witnesses who recognize the suspect can call again. Officers can link a plate when they see the suspect enter the car or receive a witness report. A known plate can restart a search after the stars clear. An unseen car switch leaves police following the previous lead.

A star can clear after the searches below and a quiet period with no fresh leads. An unresolved search can run up to twice that quiet period before winding down, for example if no units are available. New reports and confirmed sightings restart the quiet period. After losing contact, patrols begin a fresh sweep around the last confirmed sighting.

| Wanted level | Search areas checked | Minimum time without a lead |
| --- | --- | --- |
| 1 | 2 | 65 seconds |
| 2 | 3 | 90 seconds |
| 3 | 3 | 110 seconds |
| 4 | 4 | 135 seconds |
| 5 | 4 | 165 seconds |

## City residents

Use the resident directory in the agent controller. Search 1,500 people by name, occupation, neighborhood or ID. Each profile includes its casting photograph, a render of the standing Blender model, family links, work, agenda and three decisions under pressure. **Meet in the city** finds a resident on foot or in their assigned vehicle. **Watch movement** plays a selected motion on that resident in the game. Ida works at the Wash House.

The city streams fitted appearances around the player. Officers retain their department IDs, issued gear and active assignments. Civilian drivers keep their identity when they leave a vehicle. At conversational distance, face a resident and use **Action**. The shared movement library includes greeting, carrying, cleaning, evasion and injury recovery. [Browse the written stories](stories/residents/directory.md) · [Open the native character directory](../Character%20Sources/Directory.md) · [Watch Lev at the port](films/lev-bellamy-at-the-port.mp4)

## Agent controller

Start the local server and open [agent mode](http://127.0.0.1:8765/index.html?agent=1) in your own Codex in-app browser tab. Press **Play**, verify **Sound off**, and expand **Agent controller**. Enter a JSON object and select **Run command**. Each tab has its own player, simulation clock and command history.

| Task | Example command |
| --- | --- |
| Discover commands or read the current player, camera, HUD, menu and available actions | `{"op":"help"}` or `{"op":"observe"}` |
| Inspect the environment or set the sky and solar hour while preserving ground conditions | `{"op":"environment"}` or `{"op":"environment","hour":17,"weather":"storm"}`. Use `help.weatherTypes` for the available fronts. |
| Find destinations and jump there on foot or with the current vehicle | `{"op":"places"}`, then `{"op":"jump","to":"harbor"}` |
| Jump to coordinates facing south | `{"op":"jump","x":256,"z":320,"yaw":0}` |
| Walk or drive forward for half a second | `{"op":"step","forward":1,"ticks":15}` |
| Turn, sprint or handbrake, fire, or look around | `{"op":"step","ticks":5,"turn":0.5,"sprint":true,"fire":false,"lookYaw":0.3}` |
| Use the current interaction or a listed menu action | `{"op":"act","action":"interact"}` |
| Inspect or release a carried object | `{"op":"observe"}` includes `handling`. Use the listed `interact` or `toss` action. A bin's `loose` entries report its individual pieces. |
| Check an object in the sea | `{"op":"world","group":"props","radius":9}` includes a wet body's `water` record with its centre, surface height, submerged fraction and mass. Check the event stream for `splash`. |
| Find the nearest doors, people, vehicles, props, pickups, helicopters, junctions or blocks | `{"op":"world","group":"doors","radius":40,"limit":10}` |
| Inspect cases, evidence, police staffing and radio calls | `{"op":"police"}` |
| Set up a test with health, armor, money or a wanted level | `{"op":"stats","health":100,"armor":50,"cash":1600,"wanted":2}` |
| List vehicle models and spawn one in a clear nearby lane | `{"op":"models"}`, then `{"op":"spawn","model":"sport"}` |
| Read timestamped commands, messages, damage, collisions, dispatch and errors | `{"op":"events","after":0}` |
| Resume real-time play or pause for inspection | `{"op":"clock","paused":false}` or `{"op":"clock","paused":true}` |
| Run for a fixed time and pause automatically | `{"op":"clock","paused":false,"seconds":14}` accepts 1–60 seconds. Add `&profile=1` to the game URL for a [frame report](../docs/engineering/runtime.md#measure-active-frames). |
| Repeat a recorded route without the video encoder | Give the timed clock the same `moves`, `lookYaw` and `lookPitch` as the film. Start in the same position with the same settings. Both support up to 16 moves. |
| Read the complete timed sample, including an early stall | `{"op":"profile"}` after the timed run. Include `"offset":0,"limit":60` for individual frame intervals in milliseconds. |
| Check locations, inventory and loaded room furnishings | `{"op":"fixtures"}` |
| Count submissions and triangles in the last main camera pass | `{"op":"draws"}` |
| Save the last timed run as JSON | Add `&profile=1` before launch. Use **Save timings** after the clock or film stops. The separate Verve survey provides **Save measurements**. |
| Inspect from a fixed point within 12 m | With `&frames=1` on loopback, pause, then send `{"op":"tripod","eye":[941,1.3,338],"aim":[942.1,0.95,337.2],"fov":46}` near the press. Use `{"op":"tripod","clear":true}` to release it. The operator stays visible. Repeat with the normal camera before judging the result. |
| Record a short walk at a steady input | On loopback with `agent=1&frames=1`, pause on foot with **Sound off**. Enter `{"op":"step","forward":0.586}` in the command box and choose **Record move** directly, then **Save frames**. The first pose and 59 following ticks use the current camera. Optional `turn` accepts −1 to 1 and `sprint` accepts a boolean. Omit `ticks` and camera inputs. |
| Inspect every pose during a short contact | Add `&frames=1` to agent mode. Pause, start an action, choose **Record 60 frames**, then **Save frames**. The [fixed-step recording](../docs/engineering/runtime.md#measure-active-frames) includes the current view and 59 subsequent ticks. |
| Save the current scene as a JPEG without controls | **Save scene** or `{"op":"capture"}` |
| Film movement and stop automatically | `{"op":"film","seconds":6,"moves":[{"seconds":2,"forward":1},{"seconds":1.5,"forward":1,"sprint":true}]}`, then `{"op":"filmStatus"}` and **Save video**. [Recording scope](../docs/engineering/workshop.md#motion-clips) |

One tick advances 1/30 second. A step accepts 1–120 ticks and releases its inputs when it finishes. Forward and turn range from −1 to 1. Coordinates are metres, with +x east and +z south. Angles are radians. An optional jump `y` selects a surface at an overpass. Jump returns the actual landing position after collision adjustment and one settling tick.

World queries sort by distance and return a `nextOffset` for the next page. Entity IDs are stable within a session. For a bug report, capture the starting observation, run the commands, then request events after the starting `cursor`. The last 512 events are retained. `missed` counts older entries that expired. Random traffic and pedestrians can differ between launches.

The panel and `window.commonstreetAgent.run(command)` use the same dispatcher. Browsers with WebMCP support also expose the page tool `commonstreet` with a `command` object.

## Collaborative city website

Open the [local contribution site](http://127.0.0.1:8765/city/) to watch examples, [copy the agent prompt](city/contribute.txt) or try the [model drop](../submissions/README.md). The local inbox stays on this computer.

### How contributions work

[Choose a contribution path](../CONTRIBUTING.md#choose-your-first-step) and follow the [preview and submission workflow](../docs/collaboration.md#how-contributions-work).

### City rulebook

See the [city rulebook](../docs/collaboration.md#city-rulebook) for review scope and evidence.

### Scheduled GitHub review handoff

The [review automation proposal](../docs/review-automation.md) awaits setup.

## Credits and implementation

The game uses [Microsoft Rocketbox avatars](models/ROCKETBOX-LICENSE.md) (MIT license), Poly Haven textures and sky (CC0), Three.js and cannon-es. [Credits and sources](../docs/credits.md) · [Engineering walkthroughs](../docs/engineering/README.md)
