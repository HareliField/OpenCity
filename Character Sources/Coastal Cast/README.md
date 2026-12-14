# Coastal Cast

[Characters](../README.md) · [Test one routine](../../docs/engineering/workshop.md#shop-routines) · [Runtime shift ownership](../../commonstreet/js/residents/shop-shifts.js)

A shift has one slot in the existing resident roster. During scheduled hours the slot is reserved from random assignments. Spawn the actor only near the working floor and release the loaded wardrobe on departure. Outside the shift the existing biography, street model and other activities remain available.

| Resident | Place and routine | Fitting evidence |
| --- | --- | --- |
| [Miro Quade](../../commonstreet/stories/residents/01/05-the-aquarium.md#ah-r0046) | Check an empty grocery slot at Seabreeze Market, then acknowledge a visitor | [Source, fabric checks and film](AH-R0046/README.md) |
| [Suki Mossman](../../commonstreet/stories/residents/01/11-ten-fingers.md#ah-r0101) | Select and offer ten nail colours from the wall cabinet at Verve | [Fit, profile, gesture and film](AH-R0101/README.md) |
| [Ivy Knight](../../commonstreet/stories/residents/03/09-the-upstairs-piano.md#ah-r0384) | Check a track list at Coastal Vinyl, turn towards a visitor and show the sleeve | [Rig, fabric sweep, eyelid checks and film](AH-R0384/README.md) |

Use the [clothing method](../../docs/engineering/renewal.md#resident-production) for a new fit. Keep the original actor's ID, source portrait, matched front and back views, generation receipt, untouched source, edited master, cloth solver records and game pair together. The [shop shift check](../../commonstreet/tests/shop-shifts-test.js) exercises late load cancellation, failure recovery and duplicate identities. Measure the actual rig with its prop after the motion is built, including interruptions and returns. The shared [fabric tools](tools/fabric.py) use the existing Field Jacket solver.

## Silent reaction study

The [Verve review](../../docs/engineering/verve-review.md) loads the optional [response](../../commonstreet/js/residents/shop-recovery.js) after a worker's outfit is ready. Visit Verve Nail Studio on shift. Walk up normally, then try a visible approach faster than 3.2 m/s from beyond 1.85 m. A blink and head turn briefly interrupt work. The visitor has to remain in sight across the approach. A jump across the room, a hidden approach and a long frame must not trigger it. Each take slows the hand, prop and jacket together. No other city entry loads the study.

The [24 fps studio film](shop-recovery.mp4) shows Miro at 0 s, Suki at 8.25 s and Ivy at 16.50 s. Each normal-speed take has a half-speed replay. The camera shows the loaded rigs without the shops. Miro's shelf is absent. Check the grip, the side of the turn and the return to work. Use [the harness](../../commonstreet/tests/shop-recovery-test.js) for a second interruption from the other side. Run `python3 -B "Character Sources/Coastal Cast/tools/shop_recovery.py"` from the project root with the cast tools, OpenCV and imageio-ffmpeg to rebuild the film. The studio cannot establish in-game clearances or performance.

## Wash House fitting

Open the [isolated basket fitting](http://127.0.0.1:8765/workshop.html?item=AH-R0001) on the loopback server. Pause on handle closure and compare the side and front views at quarter speed. Look for the small knee bend, the wrist seam under the sleeve and the return of the basket to the trolley. The visitor control changes the gaze. The jacket follows a recorded indoor motion. The [source and tests](AH-R0001/README.md) describe this fit separately from Ida’s ordinary walking shift. No second resident is registered.
