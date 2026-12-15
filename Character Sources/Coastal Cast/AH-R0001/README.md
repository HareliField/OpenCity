# Ida Mercer and the folded laundry

[Ida Mercer](../../../commonstreet/stories/residents/01/01-the-blue-suit.md#ah-r0001) operates the Wash House. In this silent studio fitting she takes a basket off the braked trolley, presents it with both hands and returns it to its seat. Her feet stay planted throughout the short transfer. The scene does not replace her ordinary shift.

[Normal and half speed](wash-house.mp4) · [Decoded sequence](motion.jpg) · [Neutral registration](neutral.jpg) · [Three views](fit.jpg) · [Fingers](hands.jpg) · [Face](face.jpg) · [Visitor comparison](visitor.mp4) · [Blink and gaze](blink.jpg) · [Editable master](Ida%20Mercer.blend)

## Local review only

Run `python3 commonstreet/tools/serve.py` from the repository root. Open [Ida in the Workshop](http://127.0.0.1:8765/workshop.html?item=AH-R0001) in its own Codex in-app browser tab. The isolated Workshop starts without sound or a city session. The item is available on loopback only. The regular Wash House and roster stay unchanged.

The [review loader](../../../commonstreet/js/residents/ida-study.js) reads the [runtime GLB](../../../commonstreet/assets/residents/coastal-cast/AH-R0001/ida.glb) and [runtime packet](../../../commonstreet/assets/residents/coastal-cast/AH-R0001/jacket.bin). A [recovery correction](../../../commonstreet/assets/residents/coastal-cast/AH-R0001/recovery.bin) completes the set. All three match the local study files byte for byte. Use them together. The workstation simulation and full street still require independent acceptance before any ordinary placement.

### Wrist and interruption review

In the [side view](http://127.0.0.1:8765/workshop.html?item=AH-R0001&view=side) use **¼ speed** around grip closure and release. Compare the [front view](http://127.0.0.1:8765/workshop.html?item=AH-R0001&view=front) with **Visitor nearby** checked. Set the visitor angle to −34° and trigger **Door closes** during **Hold**. Ida blinks, glances toward the cue and steadies the basket. Both hands stay attached until the load is back on the trolley.

The loader's `fitWrist` rounds and bends the heel of each palm and both copies of the sewn rim once before playback. The bend tapers to zero 30 mm forward of the wrist pivot. The recorded GLB, native master, studio films and original reports below describe the base fitting. Use the loader to see the revised contour. Check both sides again after any change to the hand bind pose or sleeve pattern.

A rising `startle` cue accepts `sourceYaw` in radians and defaults to the visitor angle. A single cue adds 378 ms to the take. The arms, padded grips, basket and recorded jacket slow and resume together. The head stays on its authored path. The [runtime fixture](../../../commonstreet/tests/ida-study-test.js) checks the seam, two material points on the grips, wrist targets and the return to the tray through interruptions during grip, hold and lowering, including a stalled update.

### Rest and recovery

Omit `work` in the update cue for the Workshop loop. For a task-driven shift send an explicit boolean on every update. Start with `work:false`. A false-to-true change starts one transfer. The basket returns safely even if the signal clears during the lift. A held request cannot start another lift. At rest the basket is seated, the hands relax asymmetrically and the visitor and door cues remain active. The phase stays at zero until the next request. The shop owns the work signal.

The [recovery builder](recovery.py) uses the drape at frame 154 in chest coordinates to guide the upper front panels. It runs the original native contact projector after each small adjustment, then damps and projects again across the loop boundary. It rebuilds the trim from that solved sheet. Separate empty-hand keys roll the left wrist first, curl the fingers by different amounts and ease off before regripping. The [decoded jacket check](recovery.json) covers the entire cycle at the original strain and contact thresholds. Peak opening at chest row 16 changed from 233.93 mm to 120.25 mm. The gap still varies across the take.

The [additional packet](study/recovery.bin) contains 40 records for frames 151–167 and 0–22. Its four little-endian 32-bit header values are the IDA1 magic, original jacket tag, record length in shorts and FNV-1a checksum of the payload. Each record stores 9,141 signed 16-bit jacket coordinate corrections at the original 124,000 units per metre, then 150 signed rotation corrections in track order at 50,000 units per radian. The decoder adds them once before playback. Frames 23 through 150 retain the original cloth and joint tracks. The base film and native master omit these runtime corrections.

## Casting, scan and fitted rig

[Portrait](References/casting.jpg) · [Front](References/front.png) · [Back](References/back.png) · [Work outfit](References/outfit.png) · [Generation receipt](generation.json) · [Untouched scan](source.glb) · [Section measurements](landmarks.json)

The casting photo supplies the identity and clothing direction. Generated front and back studio studies supplied the two views for the scan. The [front](References/front.txt), [back](References/back.txt) and [wardrobe](References/outfit.txt) prompts are retained with their images. The work outfit image supplies swatches. The torso, sleeves, trousers and shoes adapt the shared Coastal Cast and Coastal Player pattern tools to this fitting. The trolley, basket, stacked towels, grip targets, lift and silent expression timing were constructed for Ida. No captured performance or provider-generated rig was used.

The two matched views show a grey T-shirt and knee-length shorts, with open palms. The requested 240,000-triangle Meshy 7.5 standard scan uses Meshy 7 textures. The original is retained alongside the work study. Standing height of 1.66 m and the extra 26 mm under the feet are fitting estimates.

[The surface fit](portrait.py) keeps the head, hair, neck insertion, hands and wrist ends at source resolution, including 107,648 original triangles, their UVs and all three original texture payloads. The hands are turned into a relaxed grip. The neck tapers underneath a lowered crew collar. Fine crease shading sits on the source vertices and the crown normals are softened. The eyelids use a shaped closing line in the face surface. The remaining volume of the hair follows the generated ridges. The fingertips curl around two transverse bars. No triangles from the previous fitted jacket or its web are reused. The covered body is represented by a new closed collision driver, without an extra drawable torso or legs underneath. Removing every work layer would expose these omissions. This is a dressing study for this one combination.

[Joint positions and controls](movement.py) use metres, +Y up and +Z forward. Ida's left side is +X. Each palm has three articulated joints per digit. The [landmark check](landmarks.py) compares both legs to the scan by section, reports nearest vertex distances and nonzero influences per phalanx, and checks wrist targets across the 168 poses. The knee pivots are within 3.4 mm of their section midpoints, the ankles within 2.2 mm. The first fit used a 530 mm arm against a 456 mm estimate, a 74 mm discrepancy. The [neutral registration](neutral.py) now places an estimated socket 55 mm below the acromion, then measures narrow sections perpendicular to the scan arm near the elbow and wrist. It shows the front, back, side profiles, straight reach and arms beside the hips. The named crease and olecranon markers indicate surface extremes of the elbow section. Neither the scan nor those inferred sections establish clinical joint centres.

| Arm | Measured reach | Upper arm and forearm | Added length | Maximum task reach |
| --- | --- | --- | --- | --- |
| Left | 471.58 mm | 260 + 217 mm | 5.42 mm | 474.37 mm |
| Right | 468.89 mm | 260 + 217 mm | 8.11 mm | 462.50 mm |

The trolley and target moved 50 mm closer. Both arms retain fixed lengths during the take. The pelvis descends up to 33 mm across the bend and settling motion. The leg solve keeps the ankles at their marks at authored frames. The stationary root carries the shoe geometry to prevent tiny excursions below the floor during interpolation. The [support check](support.json) samples 420 poses at 60 Hz. It estimates a 70 kg body and 3 kg load. The estimated centre of mass projects at least 89 mm inside the convex hull of the soles. This quasi-static estimate cannot establish dynamic balance or force capacity.

[Workwear](workwear.py) separates the grey crew shirt, jeans, shoes, soles, socks, eyelets and laces. The heather swatch comes from inside the open fronts. The short sleeves meet the exposed forearm mesh at two 32-point seams. The [wrist joins](wrists.py) connect the other ends to 88 boundary points in the matching hand scans. The new forearms use fine surface grain from the front fitting and take their edge colour from those wrist UVs. The [surface comparison](shade-check.json) matches the preceding candidate outside the two bind-normal buffers. The [wrist check](seam-check.json) repeats the posed angle test on frames 35 and 65. Median divergence dropped from 30.81° and 30.52° to zero. Peak divergence is below 0.000002° on both frames, including UV duplicates. [Side-light frames](wrist-light.jpg) show the remaining angular notch at the wrist. This revision changes shading only. It retains the original contour and calls for further close-up review. The jeans settle just over the shoe uppers. The hem and indigo waistband are nested. These base layers use skin weights. The [closed driver](lining.py) extends over the jeans and the throat to protect the free coat. Those extensions only support contact. They are absent from the draw meshes.

## Windbreaker

[Cut and simulation](windbreaker.py) · [Original Field Jacket method](../../Character%20Build%20Test/Field%20Jacket/Lab/PHYSICS.md) · [Verification guide](../../Character%20Build%20Test/Field%20Jacket/Lab/VERIFY.md) · [Delivered garment checks](jacket-delivery.json)

The red outer layer begins as one sewn open-front sheet, with two cuff rims and welded armholes. A free solve under gravity uses a moving driver. The native projector and rate limiter follow the first solve. The compressed gussets use the Lab’s 0.894 setting during projection only. The final ten poses blend into the resting loop. Damping and projection repeat over three short windows around the armhole folds. The verification thresholds stay unchanged. The hood, facings and small fastenings are derived from the solved surface. They do not have independent fabric or impact dynamics.

The decoded 2,271-node sheet has 4,352 triangles. The exporter duplicates 133 UV seam vertices and adds 1,042 trim triangles. The native check covers the closing interval, 1 mm clearance for disjoint sheet faces and the driver, the compression bound, extension and all 336 sampled cuff-axis tests. The 169-pose verification including loop closure recorded zero unresolved body or self pairs, 5.685% peak stretch, a 0.8698 minimum directional length bound and a 22.43 mm minimum cuff radius. The median projected opening was 69 mm at the hem, 58 mm at the waist and only 10 mm across the chest. The plackets still come very close at the upper chest. The separate trim sweep uses a 0.001 mm threshold. Material constants are estimates. A new cut, motion, wardrobe arrangement or wind condition requires another solve and tests.

## Playback

[GLB](study/ida.glb) · [Motion packet](study/jacket.bin) · [Decoded reference implementation](study_ida.py) · [Contact checks](audit.json) · [Blender checks](master-check.json) · [Film checks](film-check.json)

Use a single looping seven-second clock for all samples. The Windbreaker node holds the order, frames, basket, pelvis, squeeze, pressure, hz, tag and units fields in its extras. At 24 Hz interpolate the two surrounding frames and wrap the last index to zero. Each order entry consumes three local rotation values, XYZ radians. Apply the basket and pelvis offsets to the original local positions of the Basket and Pelvis bones. Basket rotation is included in the main track. Interpolate squeeze into the Grips mesh Squeeze target, and pressure into the fifth Ida target. Save the initial windbreaker positions, check the little-endian 32-bit packet tag, then decode the signed little-endian 16-bit XYZ displacements in frame order. Divide by units, add to the initial float positions and recompute normals. The first four Ida expression channels are Blink, Smile, Read and Glance.

| Phase | Seconds | Check |
| --- | --- | --- |
| Reach and close | 0–1.48 | Palms approach independently and clear the stays |
| Lift | 1.48–2.51 | Grip is secure before the basket leaves the trolley |
| Present | 2.51–4.12 | The basket shifts toward the visitor with a small roll |
| Lower | 4.12–5.26 | The base seats on the tray before release |
| Release and recover | 5.26–7 | Both hands withdraw, shoulders settle, clock wraps |

The [trolley](laundry.py) is centred at local (0, 0.500, 0.389) on its upper surface, 842 × 452 mm. The basket bone rests at (0, 0.872, 0.389). The working grips are at (±0.310, 0.862, 0.376). The shell fits inside 642 × 388.08 mm. The raised crossbars and mounts extend outboard to about ±0.387 m. The casters, brakes and folded towels stay rigid in this study. The soft cover contracts from a 16.1 to a 14.5 mm radius. A [corrective shape](contact.py) seats each digit against the grip as both hands take the load. Basket displacement is authored, including settling, with matching two-arm inverse kinematics. There is no independent drop, grip-force, caster or brake solver.

The [runtime fixture](../../../commonstreet/tests/ida-study-test.js) samples the matching review assets at 24, 30 and 60 Hz, with a stalled update, interrupted load and malformed packet. It uses blank GPU textures. Run `node commonstreet/tests/ida-study-test.js` from the repository root with the review assets in place.

The complete study has 159,562 triangles including the trolley and basket. The 56-joint rig uses 50 rotation tracks and two translation tracks. The maximum measured weight-sum error is 0.00000012. The basket bone rises 156.63 mm. With the tilt, the lowest part of the base clears the tray by up to 151.06 mm and returns to zero clearance. The packed Blender scene was reopened and compared at 19 sampled frames. The sampled hands, eye regions and grips agree to within 0.72 µm per axis. Peak jacket coordinate error was 2.21 µm. The silent film was decoded at 1280 × 720 and 24 fps, with all 504 frames present.

The [triangle audit](audit.py) reconstructs delivered weights, transforms and deltas, then sweeps piecewise linear paths between 48 Hz samples. Static footwear is checked once. All 336 intervals include the sewn wrists and hands. The separate finger self-check welds UV duplicates and sweeps the 159 intervals around curling and release. The [loaded grip check](held.json) covers the other 177 intervals. It tracks one fixed material point per hand during the transfer. Neither moves more than 0.06 mm relative to the bar. The projected distance from the nearest triangle on each digit to the analytical grip surface is between 0.026 and 0.104 mm under load. A small positive gap protects against crossing. The separate polygon sweep checks the drawn foam. The JSON identifies every tested pair and interval count. The complete take had zero unresolved pairs in the tested layer, hand and basket sweeps. A deliberate 13 mm handle displacement produced 655 contact pairs in the negative control. Contact is an authored deformation. It does not measure pressure. The audit excludes unrelated internal hardware joints, arbitrary unsampled rotations and free changes to the motion. The studio film uses the same exported geometry at normal speed and a separately sampled half-speed replay. The [visitor comparison](attention.py) repeats the runtime gaze and smile equations with and without an arrival at −0.60 radians. The visitor appears 17 frames into this 96-frame crop and leaves at frame 50. The eyes and expression return to the task. [Eyelid checks](attention.json) sweep the eye regions in head space for both variants. The hands and load remain on the verified path. There is no sudden physical interruption, alternative basket path, ambient gust, locomotion or rolling trolley in this fixed-air study. Independent gameplay review, streaming, timing and physical recovery still belong to the review scene.

## Rebuild one study

Use this directory on macOS with Clang, Blender 5.2, Arial Bold, NumPy, Pillow, OpenCV and imageio-ffmpeg. The runtime fixture uses Node. Keep the shared character source layout. Run stages in order, one at a time. The cached native bake is disposable.

```sh
mkdir -p .scratch
export VECLIB_MAXIMUM_THREADS=1 OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
python3 windbreaker.py
python3 build.py
python3 windbreaker.py --verify > jacket-delivery.json
python3 recovery.py
python3 neutral.py
python3 landmarks.py
python3 support.py
python3 audit.py
python3 held.py
python3 study_ida.py
python3 seam_check.py
python3 review_film.py
python3 attention.py
python3 master.py
blender=/Applications/Blender.app/Contents/MacOS/Blender
"$blender" -b --factory-startup -t 1 --python-exit-code 1 -P master.py
"$blender" -b --factory-startup -t 1 --python-exit-code 1 -P master.py -- --check
python3 manifest.py
shasum -a 256 -c checksums.sha256
```

For an unchanged checkout, compare the output to the installed review pair from this folder.

```sh
runtime=../../../commonstreet/assets/residents/coastal-cast/AH-R0001
cmp study/ida.glb "$runtime/ida.glb"
cmp study/jacket.bin "$runtime/jacket.bin"
cmp study/recovery.bin "$runtime/recovery.bin"
```

The [manifest](manifest.json) identifies this fitting by its source and delivered hashes. Regenerating a cache or video may produce new hashes. Recheck the rebuilt files before replacing an existing candidate.
