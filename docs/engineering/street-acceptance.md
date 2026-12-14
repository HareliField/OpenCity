# Final street acceptance

[Street renewal](renewal.md) · [Development checks](../development.md#verify-the-change) · [Engineering index](README.md)

**When to use this list.** Save it with the street plan. Run it after the whole street is built and populated, before marking any street complete, adding it to the city map or replacing the live street. Verve Street is the first application, on both sides between Studio Boulevard and Foundry Street. Keep the current game available until the complete candidate clears review.

**Current status — deferred.** All boxes below are open. Record observations now and address them at final integration. Previous improvements stay in place and must pass the same checks in context. Replace remaining legacy stand-ins. A passing component test alone cannot close a street check.

## Coverage and proof

- [ ] Walk both sides in both directions, both crossings, back lanes, passages, roofs, service areas and every accessible floor. Account for every space, household, worker, restaurant, shop, couch, fixture and product in a location inventory. Mark missing areas explicitly.
- [ ] Check the populated street in ordinary play. Run one street, shop or floor at a time. Include daylight, night, dry weather, rain and relevant interruptions. Revisit after leaving the area and unloading it. Confirm state, collisions, lighting and sound settings remain consistent.
- [ ] Match each location to its original game views and photographic references. Supply actual in-game recordings of approach, use, failure and recovery. A fresh reviewer must check motion, visual fidelity, collisions and gameplay. Log missing details, fix, repeat the same view and retain the new verdict. Keep generated targets distinct from game footage.
- [ ] Record street, build revision, location and item ID, device, settings, conditions, expected and observed behavior, clip, reviewer, verdict and retest for every issue. Only close a check with passing evidence. Preserve unresolved defects as release blockers.

## Graphics and frame pacing

- [ ] Review resolution, text and material clarity, edge shimmer, popping, broken shadows, flicker and unstable surfaces on **High**. Preserve prior Low reports as historical observations. Use High for new comparisons.
- [ ] Reproduce the reported sluggish or erratic movement on **High**. Repeat the same route on High without automatic fallback or resolution reduction. Include a sprint, fast drive, busy activity, wet roads and room entry. Record actual drawing resolution, cold and warm intervals, worst stalls, dropped frames, memory and swap. Aim for 60 fps, especially at speed. Flag every interval longer than 1/30 second against the 30 fps minimum. Identify which hardware was actually measured.

## Buildings and homes

- [ ] Every building has a working elevator. Call it, wait, enter, travel, stop level, leave and return. Check every served floor, moving doors, obstruction, power loss, recovery and occupants remaining supported in motion.
- [ ] Enclose each stair in a dedicated stairwell. Fix the exposed sides. Check walls, landings, handrails, doors, headroom, upper exits and continuous foot contact in both directions.
- [ ] Every floor has a believable use. Compare apartments side by side. Similar plans are fine. Furniture, arrangements, finishes, possessions, wear and daily routines must distinguish each household. Check against its story.
- [ ] Inspect every window from both sides. Where geometry and clearance allow, offer a contextual climb or vault through a usable opening. Test blocked, closed, open and broken states, the sill, the landing and interrupted movement. Do not teleport through intact glass or walls.

## Player and residents

- [ ] Rebuild and review the main character completely. Check silhouette, face, hands, rig, wardrobe, fabric, weight shifts and transitions in normal gameplay and close views.
- [ ] Give the player natural movement beyond nudging and kicking. Verify jumping, rolling, climbing and vaulting where appropriate. Show an action only when useful and reachable. Keep controls readable without a permanent bank of buttons. Test keyboard and touch.
- [ ] Fix stiff or stuck punching motion. Review the whole body through approach, contact, missed contact, recoil and recovery. Check both hands, feet, balance and clothing. Verify reactions to different surfaces and resistance.
- [ ] Residents respond plausibly to contact. Check surprise, stagger, loss of balance, falls and recovery as appropriate. Avoid frozen poses, sliding, clipping, unnatural launches or identical reactions. Keep behavior silent.
- [ ] Walking off an edge causes an actual fall. Check a low step, a ledge, an upper window and a roof. Landing speed, height and surface must affect the consequence, from a safe landing to injury or death. Check interrupted falls and recovery.

## Mechanical behavior, impact and damage

- [ ] For each object, identify what holds it up, what drives it and which parts can be used, moved, removed, deformed or broken. Model relevant connections, electricity, water and internal mechanisms. Test loss of support or supply and the response of connected parts. Keep fixed assemblies fixed where that makes physical sense.
- [ ] In-game projectile impacts can break windows. A punch may leave glass intact, crack it or break it, depending on impact and pane strength. Consider hand injury or bleeding after glass contact. Check fragments, remaining frame, visible opening and collision agreement after damage.
- [ ] Cars deform and shed appropriate parts in severe crashes. Review against real vehicle damage references. Test slow contact and fast impacts against buildings, poles and other vehicles. In a car-to-building impact, expect the vehicle to take damage while the main building stays standing. Check detached parts, remaining operation and follow-up collisions.
- [ ] Check street columns, posts, poles, bins and other fixtures individually. Direction, mass, foundation, anchor strength and connections determine whether each stays fixed, tips, bends, detaches or fails. A loose bin need not fracture. Check attached fixtures and utility response after damage.
- [ ] Keep damage consistent when returning to the area. Verify detached pieces retain contacts, no duplicate intact object appears, and eventual repair restores the right geometry, power, operation and boundaries.

## Soil and road surfaces

- [ ] Walk, run, turn and fall on dry soil, wet clay and paving. Check heel-to-toe contact, sinking, traction, prints and transfer from the point of contact to soles, hands and clothes. Follow the marks onto clean pavement and check wear, drying and rain.
- [ ] Dig into exposed soil. Watch the blade enter, lift and tip. Check that the cut, carried mass and pile agree throughout, including interrupted strokes. Verify that feet, tires and loose objects use the changed surface after departure and return.
- [ ] Observe a surface impact in the game. Check the onset, displacement, debris, settling, exposed layers, painted lines and runoff. Drive over the cut, across a loose piece and in reverse. Verify loaded wheels, suspension, contact and clearance before and after repair.

## Vegetation, lighting and water

- [ ] Compare neighboring trees at street level and from upper windows. Vary species, age, trunk, branching, canopy shape and health. Remove the flat paper-leaf appearance. Check leaf depth, light transmission, wind, moving shade, roots and planting direction.
- [ ] Review streetlights as complete fixtures. Check scale, position, orientation toward the actual route, fasteners, base, lens, light distribution, power, night operation and response to an impact. Check clearance from neighboring trees and windows.
- [ ] Inspect water on the road at full High resolution. Follow rainfall, pooling, flow along the grade, blocked drains, moving reflections, tire response, splash, runoff and drying. Avoid floating sheets, abrupt boundaries and motionless repeating patterns.

## Cleaning and repair

- [ ] Add working city cleaners and repair crews. Some may commute from other areas. Give them feasible routes, appropriate equipment, shifts and limited carrying capacity. They collect what they can reach, leave unfinished work for later and avoid occupied paths.
- [ ] Choose repair delays by consequence and workload. Starting proposal in game time — litter on the next collection round, ordinary cleanup within a shift, damaged street fixtures within a day and major repairs over several days. Make urgent hazards safe first. Verify that crews or scheduled work actually resolve the damage without resetting the whole street or making objects reappear through people.
- [ ] Record a complete incident from damage through discovery, cleanup and repair. Revisit during the delay and after the work. Verify that the timeline, remaining debris, changed access and restored services agree.

## Release record

Keep a separate result for each street. Leave this template reusable.

| Street | Build | Gameplay recording | Independent review | Open blockers | Map decision |
| --- | --- | --- | --- | --- | --- |
| Verve, Studio to Foundry | In development | Final recording pending | Pending | All final checks above | Hold |
