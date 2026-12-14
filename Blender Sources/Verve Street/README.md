# Verve Street source views

[Drawing book](../../commonstreet/verve-plan.html#city) · [Reproduce a view](../../docs/engineering/verve-review.md) · [Street reference method](../../docs/engineering/realism.md)

The original street and drawing book belong to Commonstreet. This folder contains local game captures and generated design studies. The [editable ground plans](../../commonstreet/js/streets/verve/works-plan.js) and [procedural geometry](../../commonstreet/js/streets/verve/roadbed.js) use metres with Y up. No Blender scene is required for this part.

- [Survey](Survey/) holds the earlier 1152 × 648 game views, named by [camera station](../../commonstreet/js/streets/verve/survey.js). They establish positions, proportions and missing features. Capture the original again at matching High dimensions before judging image quality.
- [Targets](Targets/) holds generated photographs, detail sheets and material studies. The adjacent text files record their prompts. The [Studio crossing](Targets/studio-crossing.png), [coupe](Targets/coupe-contact.png), [wet soil](Targets/wet-bed-close.png), [fractured pavement](Targets/scar-inspection.png) and [spade](Targets/repair-spade.png) are targets. Compare them with actual game motion before approving an item.
- Only [native earth](../../commonstreet/tex/verve/native-earth.png) and [pavement minerals](../../commonstreet/tex/verve/pavement-minerals.png) supply texture inputs to the prototype. The other generated studies stay outside the game. The material code supplies scale, variation and live weather response. The [lab layouts](../../commonstreet/js/streets/verve/lab.js) reuse the street's components.

The private city photographs and external game imagery are visual references only. The [research log](../../docs/engineering/realism.md) links to the published sources. Keep original camera captures, generated interpretations and test results separately identifiable.

## Shop and vehicle studies

The [bakery front](Targets/night-shift-front.png) interprets [the original elevation](Survey/donuts-front.jpg). The [room](Targets/night-shift-room.png) uses that first study and the [entry survey](Survey/donuts-entry.jpg). Retain 105's actual 9.30 m frontage, right-hand hinge seen from outdoors and opposite block. The reverse reference invents a water view and reverses the door. The [estate study](Targets/estate-views.png) guides the window seals, roof posts, seats and door cards. The fleet owns the dimensions. All three studies are original generated design targets with prompts alongside. None is a game capture or a runtime texture. [Inspect the candidates](../../docs/engineering/verve-review.md#review-the-shops-and-parked-wagon).

## Above and beside the shops

[Upper works](Targets/upper-works.png) interprets the [corner elevation](Survey/studio-upper.jpg) and [overhead survey](Survey/street-overhead.jpg). The labels and window counts in this interpretation are unreliable. Keep the real shop names, sash openings, water tanks and existing stairs. [Passage works](Targets/passage-works.png) follows the [original walk](Survey/passage.jpg) between Paper & Pine and Night Shift. The lower views show the intended fittings. Keep the route open into the service lane. Both are generated photographic targets with the prompts alongside. [Inspection route](../../docs/engineering/verve-review.md#upper-floors-and-the-service-passage)
