# Suki Mossman at Verve Nail Studio

[Fay March](../../../commonstreet/stories/residents/01/11-ten-fingers.md#ah-r0102) asked ten friends to choose one colour each. [Suki Mossman](../../../commonstreet/stories/residents/01/11-ten-fingers.md#ah-r0101), 47, saved a place for the shade Fay's husband once bought by mistake. In this fitting Suki spreads ten samples in the light, points to the turquoise one, then turns the fan towards a visitor. The choice stays with the customer. Turquoise is the colour chosen for this performance. The written episode leaves the shade unnamed.

[Two-angle film](ten-fingers.mp4) · [Decoded sequence](motion.jpg) · [Blink](blink.jpg) · [Profile comparison](profile.jpg) · [Face](face.jpg) · [Fitting](fit.jpg) · [Working grips](swatches.jpg) · [Blender master](Suki%20Mossman.blend)

## Source and identity

[Historical casting](References/casting.jpg) · [Matched front](References/front.png) · [Matched back](References/back.png) · [Outfit study](References/outfit.png) · [Generation receipt](generation.json) · [Unmodified Meshy output](source.glb) · [Inputs and file hashes](manifest.json)

The existing photograph informs the face and cardigan. The story describes a dark undercut and a longer wave. The newer fitting photographs gather the hair into a low knot and expose the ears. The work appearance keeps that knot, the centre part and greying strands. The standing scale of 1.63 m plus 26 mm of shoe height, timings and cloth parameters are artistic estimates.

The matched inputs use a charcoal top and opaque sports shorts. The original Meshy 7.5 and texture model 7 output retains its 240,000 triangles. The dressed fit reuses the original face, hands, forearms, UV islands and source colour, registers facial detail from the matched front and reduces dense interior edges at the crown and back. The covered torso and leg polygons are omitted from the game package. [Anatomy and grips](anatomy.py) · [Colour registration and export](build_suki.py)

The 67-joint rig includes two articulated hands, ten swatch pivots and a central brass eyelet pivot. The left hand wraps the wound grip. The opposite index follows an independent two-link arm target just outside the lacquered edge. Individual tips spread between 1.112 and 1.991 radians in total and stay in separate axial layers. Each sample's shade is recorded on its pose bone in the master. [Performance and palette](bench.py) · [Bound fan](fan.py)

## Profile and grip revisions

An earlier neck fit extended too high and compressed the underside of the jaw and the low knot. The final fit limits the taper to the hidden neck insertion. The [profile check](profile-check.json) compares two cross sections with the raw scan. The midline chin projection is 65.25 mm in both, and the rear knot differs by 0.39 mm. The [four profiles](profile.jpg) show the raw and resting fitted surfaces first, then the live poses at frames 37 and 84.

The free hand has a rounded thumb pad and a staggered curl. The middle, ring and little fingers begin folding in order while the index remains extended towards the turquoise sample. During the offer the hand settles toward the forearm axis while the fan moves just over 4 cm vertically. Its largest measured elbow–wrist to wrist–index angle is 23.8° on the regular pass and 29.1° with an interruption. The clock slows without stopping the shoulders or fingers.

The planted stance turns 0.729 radians from the wall towards the aisle. The swatches turn up to 0.861 radians farther. Between 1.33 and 4.67 seconds the dot product of the fan normal with local −X stays above 0.70. This measures orientation. It cannot establish visibility through a plant, shelf or another resident from a particular viewpoint.

## Clothing and movement

The [open cardigan](cardigan.py) adapts the existing coastal block to Suki's full torso and bent arms, shortening both sleeve runs to 16 rows. The hem sits below the shirt and the sleeves gather above the exposed forearms. The [knit finish](wardrobe.py) adds two pockets, a small shopping list and clip, a stitched flower, the grey knit shell, warm graphite twill, wine socks, slate canvas shoes, ivory laces and sprung rubber toes. Some fabric shading is sampled directly from the outfit study.

The [native Field Jacket solver](../../Character%20Build%20Test/Field%20Jacket/Lab/PHYSICS.md) uses gravity, 0.295 kg/m² knit, 288 substeps per second and 84 solver iterations. The [single-thread build](serial.hpp) runs the same frame groups sequentially during projection. A full closed inner drive continues the torso through the throat, jaw and forearms. The visible shell ends higher up the arm. A final deformation-rate and contact pass covers the loop seam. The cache stores displacements in 6.25 µm units.

- The [delivery audit](delivery.json) reopens the actual GLB and binary. Its welded 1,951-point sheet has three perimeter loops and 123 duplicate UV corners with identical motion. Across 144 interpolated intervals, including closure, the 1 mm swept check has no uncleared body or self pairs. Maximum directional extension is 5.51% and the lower directional bound is 0.912.
- The [surface audit](audit.json) covers 217 ordinary samples and another 88 during an interruption. Its twelve moving surface pairs and two static footwear pairs have zero sampled crossings. The left hand comes within 1 mm of the grip in all 305 samples. The right hand is within 1 mm of the turquoise tip in 46 samples. The motion envelope stays more than 108 mm behind the nearest edge of the counter. Across 610 cuff checks, each opening surrounds its forearm axis. The nearest skin insertion measured along that axis is 78 mm inside the sleeve. The cuff centres range from 87.0 to 109.0 mm below the elbow.
- [VM checks](runtime.json) use the [shipped Three.js loader](../../../commonstreet/tests/suki-test.js) with texture decode stubbed. They exercise 24, 30 and 60 Hz, a delayed frame, a shopper interrupting the colour selection, bad cache pairing, cancellation, exclusion of a second lease, floor support, disposal and return. The [software film](film-check.json) uses the recorded runtime poses and actual textures. The first nine seconds run normally. A second approach repeats at half speed.
- [Blender verification](master-check.json) reopens the packed scene, checks all ten swatch transforms and both wrists, and compares cloth coordinates at eleven poses. The maximum axis difference was below 0.001 mm.

The continuous test covers the welded base knit against the closed driver. The pockets and clipped note follow the surface. The other clothes are skinned, wind influences the knot and gaze deforms the textured eye region. Sampled checks cannot guarantee arbitrary future motions or every possible contact. This actor handles a stationary comparison and a silent greeting. There is no live swatch exchange or appointment transaction.

## Placement and replay

The station origin is (240.09, 0.174, 339.7), facing +Z at yaw zero. Keep that yaw. The loaded skeleton applies the diagonal stance inside the slot. The [cabinet](../../../commonstreet/js/buildings/verve-studio.js) starts 0.464 m ahead and the worktop is 0.866 m above the floor. The visitor approach is on local −X. [The appearance module](../../../commonstreet/js/residents/suki.js) exports `SukiMossman.acquire()`. The shop owns scheduling and the original ID. Await the lease's ready promise, add its root and call `update(dt, {near,yaw,wind})` in seconds. The lease exposes the fan, ten ordered swatches, phase and activity. Release on departure. A second active acquisition returns null.

The [actor](../../../commonstreet/assets/residents/coastal-cast/AH-R0101/suki.glb) and [cardigan track](../../../commonstreet/assets/residents/coastal-cast/AH-R0101/jacket.bin) total 8,274,060 bytes. Thirteen meshes submit 90,271 triangles. The base GLB needs the appearance module for the correct pose, fabric and fan opening. Disable the station hook and release the lease to return to the original resident path.

## Rebuild

Run from this folder with the existing cast layout, Python with NumPy, Pillow, OpenCV and imageio-ffmpeg, macOS Clang, Avenir, Node and Blender 5.2. One process at a time is sufficient.

```sh
export VECLIB_MAXIMUM_THREADS=1 OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
python3 cardigan.py --solve
python3 build_suki.py
node ../../../commonstreet/tests/suki-test.js --record .scratch/take runtime.json
python3 verify_suki.py
python3 viewing.py
python3 profile_check.py
python3 film.py
blender=/Applications/Blender.app/Contents/MacOS/Blender
"$blender" -b --factory-startup -t 1 --python-exit-code 1 -P master.py
"$blender" -b --factory-startup -t 1 --python-exit-code 1 -P master.py -- --check
python3 manifest.py
shasum -a 256 -c checksums.sha256
```

[Checksums](checksums.sha256) identify the candidate. Keep intermediate poses, fabric and checks for one build together. Re-run fitting, verification and visual review after a change to the body, hand targets, gesture or garment.
