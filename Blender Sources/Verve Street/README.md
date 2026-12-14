# Verve Street source views

[Drawing book](../../commonstreet/verve-plan.html#city) · [Reproduce a view](../../docs/engineering/verve-review.md) · [Street reference method](../../docs/engineering/realism.md)

The original street and drawing book belong to Commonstreet. This folder contains local game captures and generated design studies. The [editable ground plans](../../commonstreet/js/streets/verve/works-plan.js) and [procedural geometry](../../commonstreet/js/streets/verve/roadbed.js) use metres with Y up. No Blender scene is required for this part.

- [Survey](Survey/) holds the earlier 1152 × 648 game views, named by [camera station](../../commonstreet/js/streets/verve/survey.js). They establish positions, proportions and missing features. Capture the original again at matching High dimensions before judging image quality.
- [Targets](Targets/) holds generated photographs, detail sheets and material studies. The adjacent text files record their prompts. The [Studio crossing](Targets/studio-crossing.png), [coupe](Targets/coupe-contact.png), [wet soil](Targets/wet-bed-close.png), [fractured pavement](Targets/scar-inspection.png) and [spade](Targets/repair-spade.png) are targets. Compare them with actual game motion before approving an item.
- Only [native earth](../../commonstreet/tex/verve/native-earth.png) and [pavement minerals](../../commonstreet/tex/verve/pavement-minerals.png) supply texture inputs to the prototype. The other generated studies stay outside the game. The material code supplies scale, variation and live weather response. The [lab layouts](../../commonstreet/js/streets/verve/lab.js) reuse the street's components.

The private city photographs and external game imagery are visual references only. The [research log](../../docs/engineering/realism.md) links to the published sources. Keep original camera captures, generated interpretations and test results separately identifiable.
