# The coastal city preview

Run `python3 -B commonstreet/tools/compact_city.py` from the repository root. Open [Commonstreet on port 8848](http://127.0.0.1:8848/) and press **Play**. For gameplay review follow the [muted preview instructions](../../AGENTS.md#launching-and-inspecting-the-game). The server binds to loopback. The normal index still opens the original city.

The review opens in third person on Verve Street at 10:09 in scattered clouds. Press **M** to search for a place, pin it or travel there. Use **C** for the current interaction and **V** to change view. On foot the compact edition includes eye level, follow and aerial views. Time and weather are in the map. Daylight and nighttime visits are separate checks.

## Where to walk

Six north–south streets and seven east–west streets connect 30 playable blocks through 42 intersections. The waterfront continues on foot beyond the roads. These place names and street numbers belong to this preview. The far hills provide scenery.

| Street | Landmarks and checks |
| --- | --- |
| Juniper Street | The print block, two residential courts and the west shops. The north garden has an herb tap. The south court has a moving wash line. |
| Union Avenue | The station faces Union. The central desk opens public records. The directory display and page binder use separate positions. South of Studio Boulevard is the paint shop. |
| Verve Street | Compare the print and book passages north of Park Street with the original seven shops south of Studio. The cart by Paper & Pine sells books in pairs. |
| Market Street | The hospital entrance, clinic visitors, park kiosk, pump hall, market and vehicle services form a continuous walk. Check the gauge with and without pressure. |
| Port Avenue | Follow the service side of the retail blocks to the covered market. Leave the western loading approach clear. |
| Ocean Drive | Hotels give way to recreation, groceries, music and the food hall. Cross the promenade to reach the beach or the harbor. |
| Cedar Street | Small print and repair trades in the west, guest rooms and coastal businesses in the east. |
| Ferry Street | Tide & Stem faces the hospital block. Buy one posy, take the same package, walk, put it down and check cash. |
| Broadway | Look through Vela and the office lobby. Compare the two ends of the crossing and the central passage. |
| Park Street | Visit the branch, fountain, lemon tart kiosk, lighting shop and waterworks. Watch the counter and take the order after it moves into place. |
| Studio Boulevard | Independent shops on the park side precede the original Verve blocks. The grocer and record shop face each other further east. |
| Foundry Street | Check the garage shutter, its clearance, the stock unloading space and access to the market. |
| Bay Avenue | The arcade, diner and wheel yard share the southern street. Inspect the air gauge, the covered hall and its stalls. |

The east promenade leads to a beach lookout, foot rinse, the public pier and Lighthouse Cove. At South Shore Harbor walk along the center of the crossing, take the middle dock and use **C** at berth 02. The launch follows a guided circuit. Aboard, **C** changes speed during the cruise. After it moors, use **C** to step ashore. Wait for clear ground at the landing.

## Geometry and simulation

The [grid](../../commonstreet/js/streets/compact-plan.js) retains the shared 64 m address keys. Its six north–south centerlines span x128 to x448 and its east–west centerlines span z64 to z448. [Parcel assembly](../../commonstreet/js/places/compact-facilities.js) places each relocated address before the generic lot builder. [Shop plans](../../commonstreet/js/streets/compact-fronts.js) map entrances, windows, interactive panels and furnishings into one local frame. [Portico](../../commonstreet/js/streets/portico.js) dresses return walls. The [guide](../../commonstreet/js/ui/compact-guide.js) uses live place and building records and tests the final landing with game collision. The [render pass](../../commonstreet/js/streets/compact-render.js) restores temporary submissions after each camera.

The [launcher](../../commonstreet/tools/compact_city.py) assembles classic scripts before their consumers. The source roster lives in a dormant template on the [review page](../../commonstreet/verve-plan.html). Start this server again after changing its assembly list. Reload the game after changing JavaScript. A checkout with other local studies may have different characters, shop fittings or water details. Verify an isolated index snapshot before delivery.

All 34 detailed infill addresses are in the normal review layout. The separate residential experiment at `?arrival=lane` substitutes two blocks and uses a different shop count. Its plots, poles, residents and paths should be reviewed together. The ordinary city and other study entry points should not inherit its geometry.

## Design sources

Use the shaded street and balcony proportions visible in the [Carrer de Verdi photograph](https://commons.wikimedia.org/wiki/File:Barcelona_-_Gr%C3%A0cia._Carrer_de_Verdi_(2).jpg), the [Lisbon avenue](https://www.hfhotels.com/en/what-to-do-near-the-hf-fenix-lisboa/) and the [Lisbon waterfront](https://commons.wikimedia.org/wiki/File:Lissabon-vom_Meer-02-2011-gje.jpg) as comparisons. The [Ferry Plaza market](https://foodwise.org/markets/ferry-plaza-farmers-market/) and [Vancouver waterfront service](https://theaquabus.com/dock/6-yaletown/) inform the link between public stalls, supply access and boat travel. These are proportion, use and composition references. The signs, street names, prints and layouts are original. No downloaded reference images are required at runtime.

## Verification

Follow the [focused checks](../development.md#focused-game-checks) and [street acceptance procedure](street-acceptance.md). Add `?agent=1&frames=1&profile=1` to the local launcher. Run help, inspect places, step and observe. Use `town-vela`, `town-posy`, `town-air`, `town-paint`, `town-citron` and `town-boat` as controller jumps. Keep pose and camera identical for paired captures. State the clock, weather and any difference in available artwork. Check passersby, service clearance, low cash and an interruption before calling a purchase complete.

Record a normal player-clock walk on High, including the cold approach. Keep all frame intervals. Report averages, long stalls and the count over 41.67 ms separately. A fixed-step contact pass at 24, 30 or 60 Hz measures simulation behavior and cannot be used as a rendering benchmark. This is a local review edition. Promotion of a replacement depends on an independent review of gameplay and performance.

## Graphics recovery

On a WebGL context loss the coastal review pauses and keeps the active world in memory. After restoration it rebuilds the sky and pavement textures, invalidates the sun depth comparison and mirror targets, and redraws. The frame recorder binds the renderer’s current counters. A raw interval that spans a device reset is not an ordinary frame. Keep the report and rerun the comparison on a healthy device.

To test this explicitly on loopback, open the review with `?agent=1&profile=1&frameBudget=restore`. Follow the normal muted launch procedure. With the controller paused, select **Test graphics recovery**. The test affects this WebGL canvas only. Verify that the same camera, resident and cash balance return, that the street and sky are visible, and that a later measurement counts geometry again. Browser support for the diagnostic extension varies.
