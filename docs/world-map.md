# Commonstreet world map

The playable city uses a 16 × 16 grid of 64-metre blocks. The main grid spans 1,024 metres on each side. The shore extends east and the freight terminal extends south. In code and agent mode, +x is east, +z is south, and y is height. In game, open the round radar for a north-up map. The map and agent command `{"op":"places"}` provide the current destinations.

| Area | Find it in play | Connected systems |
| --- | --- | --- |
| Starting shop row and Old Town | Start by Verve Nail Studio. Follow the row to Paper & Pine Books, Night Shift Donuts, and the Wash House. Visit Old Town headquarters from the map or use the `?visit=police` start. | Shop entrances, residents and nearby crossings, the opening on-foot route, and police cases and watches. |
| Downtown and Market Street | Cross the park toward the bank or visit Tideline Market and Market Flats. The flats have a cellar path to Tidewater Pump House. | Shared lift, shop counters, roof access, feeders, pressure, drainage, and sanitary return. |
| Western residential streets | Visit the Ferry Street garden blocks between Maple Street and Ridge Road. Look for furnished cottages, gardens, and service leads. | Residential access, pedestrian clearances, water and sanitary services. |
| Palm Street and Marina Street | Start at the 24-Hour Diner or Marina Coffee, then follow Marina east toward Seabreeze Market and Coastal Vinyl. | Shops, independently accessible lifts and stairs, upper flats, and coastal street traffic. |
| Breakwater Way and Pier Beach | Find the parking-protected cycle track and follow the boardwalk to the steps down to Pier Beach. | Street and pedestrian paths, shelter, beach weather, and changes in the grade and surface. |
| Lighthouse Cove and South Shore Harbor | Follow the shore south to the keeper's house and lighthouse. Continue to the marina with the anchor marker. | Walkable lighthouse stairs, optic and feeder, surf, docks, and shoreline access. |
| Warehouses and Port of Asphalt | Harbor Supply faces Dock Street. Take either port gate south of the warehouse district for yards, rail sidings and the quay. | Delivery clearance, moving cranes, cargo and shutters, service vehicles, and water edges. |
| Harbor Viaduct and Coast Ridge Road | Follow the ramp signs in the southern half of the city. Coast Ridge Road crosses above an eastern ramp of the viaduct. | Layered road surfaces, support and sign clearance, turning routes, and travel at different elevations. |

[Player manual and landmarks](../commonstreet/README.md#places-to-look) · [District photo comparisons](../Meshy%20Sources/City%20reference%20index.md)

## Locations for short inspections

| Place | Starting point in metres | What to verify |
| --- | --- | --- |
| Seabright Court Fitness | Map entrance at x 935.625, z 371.6, facing north | Floor markings, exercise controls and daylight at the north windows |
| Wharf 02 | Wharf Street between Port and Cypress. Face south from x 413, z 974 | Lift gate, separate exit on the left as seen from inside the bay, powered lamps, parts storage, adjoining abandoned works |
| Tidewater Pump House | Sample tap at x 340.34, z 281.6 | Gauge response to the main valve and loss of power |
| Seabreeze Market and Coastal Vinyl | Look for the delivery bicycle at x 968.8, z 607 and the motorcycle at x 962.65, z 672 | Stable vehicle identity on mounting, parking and returning |

The [Workshop](engineering/workshop.md) has independent tests for the corresponding mechanisms. Use the [agent controller](../commonstreet/README.md#agent-controller) for actual city travel. The `fixtures` survey returns the current cycle sites.

## Record a place consistently

When changing a place, use its current in-game name, street, building entrance or floor, and nearest map landmark. Add coordinates and facing if a contributor needs them to reproduce the scene. Include y at an overpass, lift, or other stacked surface. Verify the affected walking, driving, delivery or service routes.

For people use the [resident directory](../commonstreet/stories/residents/directory.md) and existing resident IDs. Police staff also have department IDs. An existing business or room should retain relationships and access that other contributions rely on. If an entry in this map changes, update it with the relevant code or canon change. [Runtime system ownership](architecture.md#system-ownership)
