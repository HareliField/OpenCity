# Rebuilding the city in small, testable pieces

[Engineering](README.md) · [Local checks](../development.md#verify-the-change) · [World map](../world-map.md) · [Runtime owners](../architecture.md#system-ownership)

The game uses Three.js for drawing, cannon-es for rigid bodies and Commonstreet scripts for the city. The scripts know which business has power, who lives in a flat, and which surface a wheel touches. Build replacements against those interfaces. Keep metres, +y up, +z south and seconds consistent. A larger texture alone cannot correct a bad silhouette, a misplaced hinge or an impassable room.

## Replacement procedure

1. **Inventory and isolate.** Trace the old artwork, proxies, body, action, route, fallback, saved identity and generator. Remove the old representation from the test scene. Keep a recoverable source. In the playable city, retire the old placement together with the verified replacement so there is never a duplicate or a hole in the street.
2. **Plan a specific use.** Name the district, entrance or coordinates, responsible person or business and hours if relevant. Draw the operating envelope, door swing, service access, curb and walking space. Give an ordinary use and a plausible failure, then identify which shared state should survive streaming.
3. **Collect consistent views.** Use original or cleared reference photographs from the front, side, rear, above and close to a moving detail as appropriate. Record the source and any mismatches. For people use matched, straight front and back views in the same stance. For a fluid or a surface compare several viewpoints and weather states instead of treating it as a rigid prop.
4. **Build named parts.** Keep an editable master in metres. Set real pivots, material regions, fasteners and separate moving assemblies. Account for volume, mass, centre of mass, friction, stiffness, connection limits and breakage where applicable. Label artistic estimates. Specify what remains attached, what can detach, how a mechanism is powered and how it stops when obstructed. Preserve collision and identity when detail changes. Share templates, then vary age, finish, arrangement and wear deterministically by place.
5. **Review independently.** Give a second reviewer the references, same-angle candidate renders, dimensions and measured drawing budget without the builder's verdict. Judge silhouette and proportion, material response, construction, motion, contact and district fit separately. Reject floating supports, obvious intersections, baked-in lighting that breaks at night, missing working parts or visibly flat close-ups. Record the defect, fix it, then rerender the same view before grading again.
6. **Exercise the physics.** Repeat at 24, 30 and 60 Hz and with an occasional stalled frame. Sweep initial offsets, very thin obstacles, oblique hits, high speed, resting contact, adjacent bodies, sleep, stream out and return, wet or unpowered operation and blocked paths as applicable. Check finite transforms, energy or travel bounds, mass accounting, event deduplication, cleanup and visible contact. A finite sample cannot prove absence of all intersections.
7. **Walk the site.** Test normal entry and exit, the next route, an alternate condition, pickup or interaction priority where relevant, cold load, different graphics settings and subsequent return. Keep audio off. Compare both raw intervals and submitted geometry with the previous revision under the same conditions. A 60 fps target allows 16.67 ms per frame and 24 fps allows 41.67 ms. Record outliers and any frame below the floor. A single-object preview cannot qualify a whole-city frame rate.
8. **Record the outcome.** Link the exact asset, dimensions and settings, tests, remaining defects and rollback. Separate source generation, reviewer acceptance, placement and measured performance. Only promote an item after its relevant checks. Preserve the existing city when a candidate is held.

Before a completed block replaces the live street, run the [final street acceptance checklist](street-acceptance.md). Keep each unresolved inspection open until a fresh reviewer passes the in-game retest.

## Work by location

This is the work queue. Existing facilities in the baseline are starting points, not evidence of a completed rebuild.

| Work package | Where it belongs and how it connects | Critical checks |
| --- | --- | --- |
| Air, wind, light and temperature | Sky, shade, day cycle, building shelter, coastal gusts and district lighting | Enter shade or a dry room in a storm, cut power, restore at night |
| Water, pipes and machines | Beach, pump house, street mains, drains, basin taps, laundries and roof plant | Source, pressure, downstream shutoff, recovery, flow conservation and shelter |
| Ground, roads, mud, grass and sand | Verges, Ferry Street gardens, crossings, wet wheel tracks, paths and foreshore | Same height for feet and wheels, surface-dependent grip, drying and washout |
| Trees and bushes | Street planting, sheltered gardens and palms along the coast | Grounded trunks, sway with fixed roots, canopy density and distant transitions |
| Doors, gates, glass and windows | Shopfronts, cottages, service shutters, docks and lift landings | Handle and hinge alignment, obstruction in both directions, edge damage and safe exit |
| Buildings, abandoned structures and garages | Existing block shells, weathered warehouse bays, yard gates and service forecourts | Clear pedestrian and fire routes, exposed structure, supported debris and vehicle fit |
| Shops, books, groceries, food, drinks and bottles | Paper & Pine, market and deli shelves, coolers, café counters and restocking areas | Avoid floating inventory, duplicate transactions, blocked staff and broken stock state |
| Restaurants, tables and counters | Diner booths, Marina Coffee, kitchen service and street tables | Chair access, clearance, equipment behavior and counter reach |
| Offices, banks, supplies and technology | Avenue bank, desk rows, terminals, stationery and document storage | Staff routes, power loss and recovery, cabinets, doors and accessible fixtures |
| Homes, sofas, furniture and household equipment | Garden cottages and upper flats with distinct living, kitchen and utility areas | Working clearances, door travel, fixtures and plausible differences between households |
| Gym and exercise equipment | Existing service frontage or a suitable shared room | Space for a full range of motion, safe resting stops and room exit |
| Bicycles, motorcycles, traffic and cars | Cycle track, parked commuter vehicles, mixed crossings, garages and service fleets | Ownership, contact patches, turning clearance, yielding and movement under impact |
| Benches, street advertising and sparse litter | Parks, boardwalk, shop row, newsstands and pavement signs | Stable supports, readable local businesses, wind exposure and swept impacts |
| People, clothing and silent behavior | Player and stable cast identities, work, home and street reactions | Skeleton landmarks, deformation, contact, performance under movement and continuity |
| Fictional handheld visuals | Existing inventory and animation attachments | Nonfunctional visual fit only, no internal weapon design |
| Final neighborhood review | Visit the above places before proposing additional everyday objects | Find an actual use or conspicuous gap. Stop adding clutter when it obscures routes, cues or views |

## Resident production

Build one person at a time. Keep a source receipt with view hashes, geometry and texture settings, untouched output and the derived game export. Preserve the original surface where possible. Check feet, wrists, digits, face, shoulder lines and weight normalization against the person's actual dimensions. Separate the original shoes, socks, trousers, top and optional outerwear. Check inner and outer layers under motion. A hidden patch of skin is an optimization and cannot establish collision-free cloth.

Use the [Field Jacket method](../../Character%20Sources/Character%20Build%20Test/Field%20Jacket/Lab/PHYSICS.md) and its [verification guide](../../Character%20Sources/Character%20Build%20Test/Field%20Jacket/Lab/VERIFY.md) for new fabric. Inspect the fitted pattern, welded seams, intended openings and UV continuity. Measure stretch, body crossings, self-crossings, sleeve clearance, sliding and recovery. Recheck any new motion, fabric or cut. View the actual clothed motion at normal and slow speed from multiple angles, including transitions, interruption, wind and contact. Keep behavioral reactions readable without speech. Record limitations of cheaper runtime approximations separately from offline simulation.

## Working on a small machine

On an 8 GB machine, run one component at a time. Use the individual Node harness before a visual review. Close the previous preview and heavy exporters before opening a city tab. Check free disk and swap before large exports. Test only the resident and fitted outfit being changed. Reserve whole-city runs for integration and frame-time measurements. Avoid multiplying loaded assets by the number of workers. Preserve the sparse checkout and use original or streamed sources selectively.
