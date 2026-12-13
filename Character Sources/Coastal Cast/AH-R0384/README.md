# Ivy Knight at Coastal Vinyl

[Ivy Knight](../../../commonstreet/stories/residents/03/09-the-upstairs-piano.md#ah-r0384), 50, listens for the working bass register on the landing. In this silent shop fitting Ivy reads a track list, turns towards the customer, lowers the sleeve and presents the cover with its bottom edge on the oak counter. The album stays in both hands. The service is a visual recommendation. No goods or money change hands.

[Counter film](landing-light.mp4) · [Decoded frames](motion.jpg) · [Blink timing](blink.jpg) · [Standing views](fit.jpg) · [Face and cloth](close.jpg) · [Hands](hands.jpg) · [Blender master](Ivy%20Knight.blend)

## Counter placement

The [vinyl layout](../../../commonstreet/js/places/shore-shops.js) measures the floor from its northwest corner. Place Ivy at shop-local (34.035, 0, 10.406) with heading π. The actor looks down local +Z. The worktop begins at +0.260 m in that frame and its surface is 0.950 m above the floor. The upright album centre is (0, 1.1075, 0.408) in actor space. Its 315 × 315 × 5 mm board reaches the surface without a stand. The [cover art](sleeve.py), fictional group The Second Flight and record *Landing Light* belong to this fitting. The stair and piano imagery follows the episode. The sleeve stays with the record clerk when the scene unloads.

The [runtime](../../../commonstreet/js/residents/ivy.js) exposes `IvyKnight.acquire()`. A second acquisition returns `null`. The owner receives a root, a ready promise, `update(seconds, {near, yaw, wind})` and `release()`. A departed owner cannot leave a second visible Ivy. The store owner supplies the shift, claim, sight cue and actor pose. A shopper can interrupt a read. The head turns and the hands finish placing the album before the offer pauses. The active lease exposes its activity, phase within the six-second take, album mesh and centre bone. Releasing the lease and removing the workstation hook restores the existing cast path.

## Sources

[Original casting](References/casting.jpg) · [Fitted front](References/front.png) · [Back](References/back.png) · [Wardrobe reference](References/outfit.png) · [Generation settings](generation.json) · [Unmodified scan](source.glb) · [Build manifest](manifest.json)

The existing composite casting established the wavy cut, high cheeks and wardrobe. The paired views put the same adult in an opaque sports top and fitted shorts. Meshy 7.5 with texture model 7 returned 240,000 triangles. The [surface fit](fitting.py) retains the visible scan triangles and original UVs around the face and digits, reposes both hands around the board, moves the nape away from the collar and reduces dense interior edges around the hair. The [colour pass](colour.py) registers the matched front photo to the original facial UV islands and corrects pink hairline spots. The eyes are part of the textured scan. Sparse shape keys coordinate the eyelids, reading gaze, side glance and expression with head motion. Joint positions, 1.655 m barefoot height and fabric coefficients are artistic estimates.

An earlier [sewn work coat](../AH-R0046/denim.py) supplies the starting topology. [Ivy's new cut](cutting.py) splits the placket down to the hem, extends and gathers the lower edge and turns the sleeves around bent elbows. The open sheet has three boundary loops. Each elastic cuff ends on a ring perpendicular to its own forearm. The rose knit, dark denim, separate socks, shoe uppers, laces, eyelets and soles follow the new actor. The sleeve folds and pocket seams use sampled wardrobe colour with some baked shading. The [folded hood, facings, five rolled press studs and three blue repair crosses](material.py) are additional geometry carried on the simulated surface.

## What the checks cover

- The [deployed model](../../../commonstreet/assets/residents/coastal-cast/AH-R0384/ivy.glb) and [cloth track](../../../commonstreet/assets/residents/coastal-cast/AH-R0384/nylon.bin) total 11,011,448 bytes. Eleven meshes submit 115,150 triangles. There are 57 joints. The Blender scene contains the clothed performance with packed images and editable poses. The original scan is separate. The [reopened master](master-check.json) matched the tested bone transforms and sampled cloth coordinates within 0.005 mm per axis.
- The [game test](../../../commonstreet/tests/ivy-test.js) loads real Three.js, ResidentAssets, the GLB and the track with texture decode stubbed. [Clock checks](runtime-check.json) include 24, 30 and 60 Hz, a delayed frame, a mid-read interruption, an invalid pair, cancellation and reacquisition. Four sampled pads, front and back on both sides, remain within 1.2 mm of the printed board. The bottom edge moves from 0.950 m to 1.07567 m. These checks measure one actor. They do not establish city frame rate.
- The [native Field Jacket solver](../../Character%20Build%20Test/Field%20Jacket/Lab/PHYSICS.md) uses a 0.19 kg/m² material estimate, gravity, 288 substeps/s and 84 iterations. The final sixteen samples blend into the offered pose. The first simple blend compressed a crease under the right shoulder. Native strain and contact projection over the ending fixed it. The [delivery verification](delivery.json) reloads the exact 6.25 µm displacement stream. Its 144 swept intervals, including the loop, have no uncleared body or self pairs at 1 mm. Peak extension is 5.49% and the lower directional bound is 0.911. All 133 duplicated UV corners match the welded positions. The continuous check covers the main windbreaker and the animated closed driver through the knit, neck and jaw.
- [Drawn surface checks](audit.json) cover 217 ordinary samples and 90 samples from an interruption on the opposite side. Ten selected pairs show zero sampled crossings. Static footwear pairs need one pose. The cuffs move up to 32.4 mm and 16.5 mm from the wrist centres. The [film](film-check.json) uses the recorded Three.js performance and a software renderer with the measured countertop. It plays nine seconds at normal speed followed by a second arrival at half speed. It omits the rest of the shop.
- The prop and fingers have a two-handed presentation grip. There is no independent vinyl removal, handoff, walking or general-purpose manipulation. Only the outer sheet is simulated. The other clothes follow bones. The hood and thread geometry have no separate dynamics. The live wind cue affects loose hair. New cuts, poses and timing require renewed checks. Finite sampling cannot certify every contact or input.

## Eye registration and sleeve fit

The matched frontal reference maps both iris centres to 1.573 m and the lip corners to 1.503 m. An earlier lower mask stretched the dark iris at maximum closure. The game check now measures the deformed iris span at closure and verifies downward gaze before the record reaches reading height. [Frame 70](blink.jpg) on the normal pass and frame 300 in the slow pass show the same blink. The head follows the first glance. The second shoulder moves forward as the sleeve tips, then the elbows relax while the record returns to the counter.

The second fit brings the side panel closer at the hem, turns back the collar points, and reduces the boot stack under longer denim. A broad photo swatch spans each side seam. The hand surface is smoothed across UV splits before shaping the opposing pads. Each grip retains four fingers visible to the customer with the thumb on the reverse.

## Reproduce locally

Run in this folder using macOS Clang, the system Avenir fonts, Node, Blender 5.2 and Python with NumPy, OpenCV, Pillow and imageio-ffmpeg. Keep the existing [coastal tools](../tools/cast.py) and character source layout. Run each stage separately on a small host.

```sh
export VECLIB_MAXIMUM_THREADS=1 OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
python3 cutting.py --solve
python3 export_ivy.py
node ../../../commonstreet/tests/ivy-test.js --record .scratch/take runtime-check.json
python3 check_fit.py
python3 review_ivy.py
python3 film.py
blender=/Applications/Blender.app/Contents/MacOS/Blender
"$blender" -b --factory-startup -t 1 --python-exit-code 1 -P editor.py
"$blender" -b --factory-startup -t 1 --python-exit-code 1 -P editor.py -- --check
python3 manifest.py
shasum -a 256 -c checksums.sha256
```

[File digests](checksums.sha256) identify this exact candidate. Rebuilding with another toolchain may change binary output. Recheck the new output before adopting it.
