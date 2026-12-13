# Coastal Cast

[Characters](../README.md) · [Test one routine](../../docs/engineering/workshop.md#shop-routines) · [Runtime shift ownership](../../commonstreet/js/residents/shop-shifts.js)

A shift has one slot in the existing resident roster. During scheduled hours the slot is reserved from random assignments. Spawn the actor only near the working floor and release the loaded wardrobe on departure. Outside the shift the existing biography, street model and other activities remain available.

| Resident | Place and routine | Fitting evidence |
| --- | --- | --- |
| [Miro Quade](../../commonstreet/stories/residents/01/05-the-aquarium.md#ah-r0046) | Check an empty grocery slot at Seabreeze Market, then acknowledge a visitor | [Source, fabric checks and film](AH-R0046/README.md) |
| [Suki Mossman](../../commonstreet/stories/residents/01/11-ten-fingers.md#ah-r0101) | Select and offer ten nail colours from the wall cabinet at Verve | [Fit, profile, gesture and film](AH-R0101/README.md) |
| [Ivy Knight](../../commonstreet/stories/residents/03/09-the-upstairs-piano.md#ah-r0384) | Check a track list at Coastal Vinyl, turn towards a visitor and show the sleeve | [Rig, fabric sweep, eyelid checks and film](AH-R0384/README.md) |

Use the [clothing method](../../docs/engineering/renewal.md#resident-production) for a new fit. Keep the original actor's ID, source portrait, matched front and back views, generation receipt, untouched source, edited master, cloth solver records and game pair together. The [shop shift check](../../commonstreet/tests/shop-shifts-test.js) exercises late load cancellation, failure recovery and duplicate identities. Measure the actual rig with its prop after the motion is built, including interruptions and returns. The shared [fabric tools](tools/fabric.py) use the existing Field Jacket solver.
