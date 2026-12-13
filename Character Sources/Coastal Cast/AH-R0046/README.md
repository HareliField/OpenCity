# Miro Quade at Seabreeze Market

Miro is the [Old Town grocery stocker](../../../commonstreet/stories/residents/01/05-the-aquarium.md#ah-r0046), age 30. The split shift gives Miro time with a school-age child. At the west face of Seabreeze's first double grocery bay, Miro checks one shelf ticket. A nearby shopper gets a short turn and nod before the check resumes. The performance is silent. The scene owner handles work hours and existing resident claims.

[Original casting](References/casting.jpg) · [Front](References/front.png) · [Back](References/back.png) · [Outfit](References/outfit.png) · [Generation receipt](generation.json) · [Clothed scan](source.glb)

## Rebuild this one outfit

Use the repository layout. The build reuses the [GLB tools and shoe blocks](../../Coastal%20Player/README.md), the [Field Jacket solver](../../Character%20Build%20Test/Field%20Jacket/Lab/PHYSICS.md) and the game's Three.js distribution. The local Python tooling requires NumPy, Pillow, OpenCV and imageio-ffmpeg. Use a Mac with Clang, Blender and Node. Work from this directory and run one stage at a time.

```sh
mkdir -p .scratch
export VECLIB_MAXIMUM_THREADS=1 OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
python3 denim.py --solve
python3 build.py
python3 verify_delivery.py
python3 review_miro.py --film
python3 audit.py
python3 film_check.py
blender=/Applications/Blender.app/Contents/MacOS/Blender
"$blender" -b --factory-startup -t 1 --python-exit-code 1 -P master.py
"$blender" -b --factory-startup -t 1 --python-exit-code 1 -P master.py -- --check
python3 checksums.py
shasum -a 256 -c checksums.sha256
```

The `.scratch` outputs belong to this single build. Keep its exact cloth, poses and solver receipt together through review. Check the receipt before accepting or replacing any candidate. Changes to the cut, input scan, dimensions, surface weights or performance require a new bake.

## Runtime contract

[The shop actor](../../../commonstreet/js/residents/miro.js) exposes `MiroQuade.acquire()`. One caller can hold this appearance. A second caller receives `null`. The owner adds `lease.root` to the local scene, checks `lease.ready`, passes seconds and a cue to `lease.update(dt, {near, yaw, wind})` and calls `lease.release()` on departure. Yaw is local, positive to Miro's left. Wind is a secondary input for the suspended token. `lease.activity` reports the current phase. A cancelled load resolves to `null`. A failed load releases the resources and rejects. No existing cast record is replaced.

## Evidence and limits

This is a **fitting candidate** for one stationary task. The lean and nod belong to this worker. They cannot move the goods or perform transactions. There is no walking or carry take.

[Four views](fit.jpg) · [Face and upper body](details.jpg) · [Right palm and hand](hands.jpg) · [Normal and half-speed film](stock-check.mp4) · [Decoded frames](motion.jpg) · [Film receipt](film.json) · [Native master](Miro%20Quade.blend) · [Drawn surfaces](audit.json) · [Decoded cloth](delivered.json) · [VM test](../../../commonstreet/tests/miro-test.js) · [Checksums](checksums.sha256)

- The matched views are a new fitting of the existing casting, in a dark opaque exercise kit. The [original Meshy output](source.glb) remains unmodified. The standing scale of 1.695 m barefoot including the puff, sole lift of 26 mm and drape properties are artistic estimates. The custom 57-joint hierarchy fits the scan's shoulders, palms, individual fingers, spine, hips and feet. Joint centres and eye motion are approximations. The eyes retain their original painted iris and lashes.
- The dressed export keeps the face and hand surface and source UVs, rotates and curls the hands, opens the puff and tapers the hidden interfaces at the crew neck and wrists. Interior-edge simplification is confined to the puff. Hidden torso and leg polygons are omitted from the dressed package. The boot last and trouser block come from the local coastal player tools, fitted anew. The shoulder repair, chest pockets, jean fasteners and some seams are texture detail. The cargo flap, rolled hem, knit, plaid tail, brass token, cord, socks, boot uppers, soles, eyelets and laces are geometry. Clothing colour uses the casting and outfit swatches, so some original shading remains.
- The [game export](../../../commonstreet/assets/residents/coastal-cast/AH-R0046/miro.glb) and [cache](../../../commonstreet/assets/residents/coastal-cast/AH-R0046/jacket.bin) total 9,476,440 bytes, 13 meshes and 90,601 triangles. Use the actor module for playback. A generic GLB viewer cannot reconstruct a moving zipper attachment or the work take. The packed Blender scene holds the rig, controls and linear absolute jacket shapes. Reopening in Blender 5.2 reproduced the checked head, wrist and zipper transforms and sampled cloth coordinates within 0.008 mm per axis. The geometry check covers selected poses.
- On a 24 Hz clock the six-second inspection reaches the west-facing price card of the first double grocery bay. The proposed mount is (982.358, 0.17, 606.449) facing east. The target is (982.932, 1.448, 606.60) from the [shelf layout](../../../commonstreet/js/places/shore-shops.js). The test measures the nearest deformed right digit within 2 mm at 24, 30 and 60 Hz in the regular take and 2.1 mm during a 24 Hz interruption, checks both soles on the floor, interrupts the take for the nearby greeting, injects a delayed frame, cancels a pending lease, checks load failure and re-enters after disposal. These are VM checks with texture decode stubbed. The film uses the actual resulting poses and a software renderer. The first nine seconds run at normal speed, then the reach and greeting repeat at half speed from other angles. The camera and lighting are review settings.
- The denim has welded armholes, a partly closed front and four boundary loops. The native [Field Jacket](../../Character%20Build%20Test/Field%20Jacket/Lab/VERIFY.md) run uses 288 substeps/s, 84 solver iterations, gravity and a 0.38 kg/m² material estimate. The loose bake rides the full knit block with a continuous neck and jaw volume. Native projection and deformation-rate passes then fit the compressed knit lining. The last ten samples settle onto the initial frame. The cache stores 12.5 µm displacement units. The swept check covers the welded sheet and the closed knit driver through 144 intervals, including the loop. Its maximum extension is 5.736%, lower directional bound 0.854, with no uncleared body or self pairs at 1 mm. Right cuff to knit rib centre distance reaches 137 mm on the extended arm. Knit, shirt, trousers and footwear use skinning. There is no live whole-garment response to external wind or shopper contact.
- The separate drawn-surface audit checks 217 poses. The token cord intentionally meets the jacket at the zipper stop. The other seven checked surface pairs, including the folded collar against the neck and knit, have zero sampled crossings. A further 102 samples of a shopper interrupting the extended arm from the opposite side also clear the three checked upper-body pairs. This is finite evidence. The solver certificate covers the welded denim and its fitted collision volume. The independently moving token, decorative trim, arbitrary poses and hidden inner surfaces have no general collision guarantee.

## What changed in the fitting

The first underarm averaged adjacent sleeve rows onto almost the same position. Opening that turn and separating the two layer profiles restored usable triangles. The longer reach needed a different projection of the sweater allowance. A flat cap at the neckline passed a swept test against its own volume, but the rendered collar still crossed Miro's neck. [The final collision pose](denim.py) continues the sweater rim through six rings around the throat and jaw throughout gravity settling and movement. [The delivery check](verify_delivery.py) verifies the actual decoded cache after the UV split, including loop closure. When fitting a new worker, check the deformed draw surface as well as the proxy.

The previous wardrobe and resident assets are unchanged. To roll back this appearance, release the owner and omit its scene hook. The ordinary resident record, photograph and biography remain available.
