# Coastal Renewal reference library

[Object library](../README.md) · [Inspect a built model](../../docs/engineering/workshop.md) · [Production checks](../../docs/engineering/renewal.md)

These original, generated photographic studies were made with OpenAI image generation for Commonstreet. Each PNG has the same stem as the text of its prompt under [References](References/). They provide proportion, material and lighting targets. Details can change between generated views. The measured geometry in each linked builder controls dimensions and clearances. The renderers construct editable parts in metres, with no city photographs projected onto a single flat face.

| Reference views | Source of the game geometry |
| --- | --- |
| [Street trees](References/avenue-trees.png), [shore planting](References/coastal-planting.png) | [Fitted trunks, grates and roses](../../commonstreet/js/scenery/urban-planting.js) · [Live foliage](../../commonstreet/js/scenery/city-vegetation.js) |
| [Coupe exterior](References/coastal-coupe.png) and [inside the coupe](References/coupe-interior.png) | [Coastal Coupe](../../commonstreet/js/vehicles/coastal-coupe.js) |
| [Promenade](References/promenade.png) and [street furniture](References/street-fixtures.png) | [Benches, bins, newspaper boxes and signs](../../commonstreet/js/scenery/esplanade.js) |
| [Market bicycle](References/bicycle.png) and [commuter motorcycle](References/motorcycle.png) | [Cycle assemblies](../../commonstreet/js/vehicles/cycle-works.js) |
| [Verge](References/verge.png) and [shore](References/shore.png) | [Soil, tracks and grass](../../commonstreet/js/environment/microclimate.js) and [surf](../../commonstreet/js/environment/coast.js) |
| [Sofa](References/sofa.png), [oak table](References/coffee-table.png) and [workstation](References/workstation.png) | [House and office furniture](../../commonstreet/js/buildings/room-furniture.js) |
| [Street elevation](References/cottage.png) and [inside a home](References/cottage-room.png) | [Garden cottages](../../commonstreet/js/places/garden-cottages.js) and [fittings](../../commonstreet/js/buildings/cottage-fittings.js) |
| [Bank](References/bank.png) | [Bank of the Coast](../../commonstreet/js/buildings/bank-hall.js) |
| [Books and grocery shelves](References/retail-shelves.png), [counters and drinks](References/retail-counters.png), [diner and café tables](References/retail-tables.png) | [Shop and dining assemblies](../../commonstreet/js/buildings/retail-fixtures.js) |
| [Treadmill](References/gym-treadmill.png), [cycle](References/gym-bike.png) and [press](References/gym-bench.png) | [Seabright Court Fitness](../../commonstreet/js/places/fitness.js) |
| [Supported press](References/guided-press-contact.png), [spin contacts](References/spin-bike-contact.png) and [storage](References/gym-storage.png) | [Station-specific fit](../../commonstreet/js/places/exercise-fit.js) and [equipment](../../commonstreet/js/places/exercise-room.js). The generated press has a different pad seam and grip spacing. Preserve the installed pivots, heights and stroke. |
| [Water plant](References/waterworks.png) and [pump skid](References/waterworks-skid.png) | [Tidewater](../../commonstreet/js/places/waterworks.js) |
| [Feed and needle plate](References/juniper-feed.png) and [alterations rail](References/juniper-rail.png) | [Juniper Tailor](../../commonstreet/js/buildings/juniper-tailor.js) |
| [Work mat and lamp](References/verve-tools.png) | [Verve Nail Studio](../../commonstreet/js/buildings/verve-studio.js) |
| [Listening deck](References/listening-deck.png) and [passenger lift](References/vinyl-lift.png) | [Coastal Vinyl](../../commonstreet/js/places/shore-shops.js) and its [telescoping lift doors](../../commonstreet/js/places/vinyl-lift.js) |
| [Nightstand and writing desk](References/cape-bedroom.png) and [cottage galley](References/cottage-galley.png) | [Furniture and lights](../../commonstreet/js/buildings/fitted-homes.js) and [cottage appliance study](../../commonstreet/js/buildings/cottage-fittings.js) |
| [Working launch](References/quay-workboat.png), [sloop](References/quay-sloop.png) and [dock](References/harbor-dock.png) | [Hull studies](../../commonstreet/js/places/quay-craft.js) and [mooring and landing](../../commonstreet/js/places/quay-review.js) |
| [Crane and container terminal](References/harbor-freight.png) | [Working freight study](../../commonstreet/js/places/freight-review.js) |
| [Weathered decking, pile hardware and shore landing](References/pier-landing.png) | [Pier Beach materials and fittings](../../commonstreet/js/environment/pier-review.js) |
| [Cups, extraction and croissant sections](References/mare-service.png) | [Maré service](../../commonstreet/js/buildings/mare-coffee.js) uses the fitted counter and cup spacing. |
| [Approach and bowl grip](References/mare-grip.png) | [Carrying a cup](../../commonstreet/js/buildings/coffee-pickup.js) uses the actor’s measured reach and the existing cup. Use the hand sequence as a pose guide. Handle orientation varies across the generated views. |
| [Curved viaduct, concrete parapet and underside](References/coastal-viaduct.png) | [Graded roads](../../commonstreet/js/streets/roads.js) and the [grade and contact study](../../commonstreet/js/streets/road-review.js) use the existing road spline, widths and supports. |
| [Counter, glass vase, chairs and wet stone](References/branch-fittings.png) | [Bank of the Coast](../../commonstreet/js/buildings/bank-hall.js) and its [fitting study](../../commonstreet/js/buildings/branch-details.js). One stand supports the screen. The secondary arm in the photo is omitted. |
| [Cashier side and pitched key bank](References/shore-till.png) | [Shared Seabreeze and Coastal Vinyl till](../../commonstreet/js/places/shore-shops.js). The visible keys seat on a wedge with a flat underside. Preserve the existing customer LCD and cabinet scale. |
| [Produce island and stockroom](References/market-receiving.png) | [Ferris receiving study](../../commonstreet/js/buildings/market-stock.js) adapts the four views to the existing width of the shop, fruit bins and two cartons. The [Ferris register](../../commonstreet/js/buildings/ferris-market.js) uses a separate fifty-key layout. |
| [Keeper entrance, approach and ironwork](References/keeper-details.png) | [Lighthouse study](../../commonstreet/js/places/lighthouse.js) uses the measured building and stair dimensions. The generated exterior has a shorter tower. |
| [Clay colour sample](References/tideline-clay.png) | [Tile shader](../../commonstreet/js/buildings/quarry-floor.js) samples the clay in world space. The [runtime JPEG](../../commonstreet/tex/tideline-clay.jpg) preserves the 1254 × 1254 source dimensions. Grout, glaze and edge relief are evaluated separately. |
| [Sorting benches and preparation room](References/tideline-floor.png) | The [trading floor](../../commonstreet/js/places/market-floor.js) retains the market’s central crossing, separating the bakery work area from dry storage. |
| [Balance, shop-side display and frontage](References/tideline-fittings.png) | [Tideline scale](../../commonstreet/js/places/supply-review.js) and [double-sided signs](../../commonstreet/js/places/market-frontage.js). The scale has an eight-kilogram dial. Each tenant retains its actual trading name. The signs share the glazing transoms. |
| [Fruit counter and customer aisle](References/market-counter.png) | [Market Flats](../../commonstreet/js/places/supply-review.js) uses the open shelf, painted stiles, clipped price and slatted tray. One sale is a portion. The rest of the display stays on the stand. |
| [Wharf inspection floor and tray](References/wharf-inspection.png) | [Wharf 02](../../commonstreet/js/places/garage-review.js) fits the pads to the measured front track. The entry lane stays clear of the loose reference lamp. |
| [Damaged workshop](References/yard.png) and [service bay](References/yard-bay.png) | [Wharf Street buildings](../../commonstreet/js/places/repair-yard.js) |
| [Seabreeze](References/seabreeze.png) and [Coastal Vinyl](References/vinyl.png) | [Coastal market and music shop](../../commonstreet/js/places/shore-shops.js) |
| [Hospital reception](References/st-mary-reception.png) and [waiting room](References/st-mary-waiting.png) | [St. Mary lobby, seats and kiosks](../../commonstreet/js/buildings/civic-lobby.js) |
| [Juniper](References/juniper-tailor.png) and [Maré](References/mare-coffee.png) | [Tailoring and sewing](../../commonstreet/js/buildings/juniper-tailor.js) and [coffee and pastry service](../../commonstreet/js/buildings/mare-coffee.js) |
| [Wash House drum, towels and hems](References/washer-drum.png) | [Terry folds, wash liquor and spin](../../commonstreet/js/places/wash-trial.js) |
| [Slider](References/coastal-glazing.png) and [wet glass](References/glazing-weather.png) | [Window mechanisms, condition and material](../../commonstreet/js/buildings/glazing.js) |
| [Verve Nail Studio](References/verve-studio.png) and [Ferris Market](References/verve-market.png) | [Salon](../../commonstreet/js/buildings/verve-studio.js), [grocer](../../commonstreet/js/buildings/ferris-market.js) and [mesh builder](../../commonstreet/js/buildings/shop-geometry.js) |
| [Paper & Pine](References/bookshop-front.png) | [Shopfront and display](../../commonstreet/js/buildings/bookseller.js) |

[Palm bark](References/palm-bark.png), [sycamore bark](References/sycamore-bark.png), [plane-tree foliage](References/sycamore-spray.png) and [rose leaflet](References/rose-leaf.png) are also used directly as surface maps. The [title illustration](References/commonstreet-title.png) combines the coupe and the bookshop reference. It is separate from gameplay imagery.

The character's separate front, back, wardrobe, moving cloth and source receipt are in the [Coastal Player study](../../Character%20Sources/Coastal%20Player/README.md). The runtime shares the existing city's licensed textures and skies. The source sheets stay outside the served tree. Use **Save four views** in the Workshop for actual renderer comparisons.
