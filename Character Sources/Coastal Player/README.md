# Coastal player fitting study

**Hold for review.** This is a new candidate for the existing player slot. The ordinary game keeps its previous player. The optional `?study=player` path uses this candidate on foot. From the served game root, open `workshop.html?item=player` for the isolated model, motion and clothing controls.

[Uninterrupted world-space test](street-60hz.mp4) · [Walking and running details](street-detail.jpg) · [Elbow comparison](elbow-check.jpg) · [60 Hz playback](live-60hz.mp4) · [Cuff and neckline detail](live-detail.jpg) · [Four poses](fit.jpg) · [Comparison](comparison.jpg) · [Movement film](movement.mp4) · [Stride grid](stride.mp4) · [Fabric Lab film](fabric.mp4) · [Blender master](Coastal%20Player.blend) · [Runtime GLB](../../commonstreet/assets/residents/coastal-player/player.glb)

## Source and rig

- The [front](References/front.png) and [back](References/back.png) show one original adult in close-fitting boxer briefs. The [receipt](generation.json) identifies the two input hashes, Meshy 7.5 standard multi-image generation, Meshy 7 texture setting, 2K request and 30 credits. The unmodified [source](source.glb) has 240,000 triangles. The runtime retains their corners and UVs, reorders triangle indices by coverage, recompresses colour, reduces the normal map to 1024 px and uses a fixed skin roughness. The boxer briefs are integral to the body.
- The barefoot body is scaled to 1.80 m and stands on a 24 mm reference lift before animation correction. The [rig](rig.py) adapts the 81-joint hierarchy and local axes in [Male_Adult_07](../../commonstreet/models/Male_Adult_07.json) to this body, retaining two hands with five three-link finger chains, toe bases, jaw and facial landmarks. The scan landmarks and small-joint weights are approximations. [Microsoft Rocketbox MIT terms](../../commonstreet/models/ROCKETBOX-LICENSE.md)
- [Pattern generation](patterns.py) and [material fitting](tailoring.py) use a single [original clothing reference](References/outfit.png). The jacket has a welded torso and two sleeves, plus separate collar trim. Patch pockets and snaps are texture details. The crew shirt, trousers, socks, leather uppers, soles, crossed laces and eyelets are modeled separately. The cloth swatches retain some shading from the reference.
- The [runtime module](../../commonstreet/js/residents/player-wardrobe.js) reuses the original game retargeter and [motion source](../../commonstreet/models/anim_x.json). It hides covered faces with reversible index selections. A generic GLB viewer shows all surfaces and can expose underlying overlaps. The file has 266,592 triangles across ten skinned meshes. Fully dressed, the module submits 121,842 triangles. Switching off all five layers restores the entire base mesh.
- The editable master contains seven main actions and six transitions, with walk active, and reversible **Hide covered faces** modifiers on Body, Crew and Twill. Turn off these modifiers when inspecting concealed areas. The native file includes the packed textures, skinning and a driven eyelid shape key. The Field, Crew and Collar objects also contain the absolute fabric samples as shape keys. The animation selects samples through the drape control on the rig. Their original armature modifiers are preserved and disabled. To see the shirt by itself hide Field and Collar, disable coverage on Crew and set the rig's undercoat property to zero. The [previous editable master](Previous%20review/Coastal%20Player.blend) remains available. [Reopened master checks](master-check.json)

## Motion evidence

[Movement](movement.mp4) displays all 376 samples in [clips.json](clips.json) at 24 fps. Two fixed full-body views show the entire figure. Seven takes retain the game retargeter, with six 12-frame transitions. The source pose tracks each have a starting key and a terminal key. The review eases into the terminal stance over 0.75 s and holds it. [Timeline](movement-timeline.json) · [Facial detail](face-review.jpg)

The [film check](film-check.json) decodes the three 24 fps films. It tests for a large frame change followed by an immediate reversal. The earlier held-pose flicker is absent. At zero-based index 264 the new film is in a transition. Against frame 264, 10,175 image pixels change by over 20/255 in frame 265, and 17,820 change in frame 266. After the new stance settles, the largest consecutive-frame differences in the two holds are 400 and 86 pixels as fabric settles. Measurements ignore the top 60 pixels with the caption.

The [runtime test](../../commonstreet/tests/player-wardrobe-test.js) loads the actual GLB and game motion source with the shipped Three.js loader in a Node VM. It stubs texture loading. It exercises all 32 clothing switch inputs, including the rule requiring a shirt beneath a jacket, and checks 81 joints, normalized weights, a repeated pose, a stalled interval, hold stability, eyelid motion and support through a walk-to-run transition. The lowest walk sole touched the local floor within numerical precision at 24, 30, 60 and 120 Hz. The test also checks selected deformed jacket, shirt and collar vertices against the binary cache at all 376 samples, including the cited underarm edge. CPU pose timing excludes rendering. No whole-city performance conclusion follows.

### Ground contact

The [stride review](stride.mp4) shows the actual soles over a fixed 25 cm grid at quarter speed. The camera advances along world +Z at a constant speed derived from the motion. Each heel-to-toe handoff integrates displacement using the same material point on both adjacent sole samples. The mixer keeps residual sway. Two-bone leg IK lifts a swinging foot if it would push the supporting foot off the floor. The run uses two authored flight intervals inferred from support changes. Height includes a gravity term and a smooth toe-clearance term. The controller drives the gait kinematically.

| 24 fps sample | Forward speed | Both soles above 2 mm | Peak gap | Median / peak slip |
| --- | ---: | ---: | ---: | ---: |
| Walk | 1.64 m/s | 0 of 24 | 0 mm | 1.09 / 8.71 mm |
| Run | 3.50 m/s | 6 of 17 | 59.28 mm | 2.48 / 3.40 mm |

[Per-foot heights and slip](gait-check.json) use all sole vertices, including the rounded outsole. Slip compares one material point within 6 mm of the ground in consecutive supported samples. The largest walk value occurs during double support. Actual gameplay speeds, turning, slopes, shadow appearance and variable-time clip mixtures still require independent review.

### Geometry and clothing

The underarm is a curved gusset, turning from the side seam into the biceps section. Short sleeves end in full oblique rings. Visible arm geometry continues inside both cuffs. The collar follows actual yoke triangles with weighted attachment points, including at the folded tips. The [performance helper](performance.js) controls chest lean, eye direction, head turns, arm response and hand grip. The blink compresses the skin surface over the eyes. No eyeballs were reconstructed separately.

- The [default audit](motion-check.json) and [shirt-only audit](shirt-motion-check.json) report zero unresolved contacts across 21 and 13 selected pairings, respectively. Each checks 376 displayed samples and all 375 connecting linear vertex intervals with eight levels of subdivision and a 0.001 mm numerical threshold. The [narrow phase](pairs.cpp) uses the existing Fabric Lab separation test. Self-pairs sharing a vertex are excluded. The two tests cover the recorded timeline with the listed reversible coverage masks. They omit arbitrary clip blends, loop wraparounds and nonlinear motion between keys. The shirt-only track is identical in the final relaxation pass.
- The [layer checks](layers-check.json) include eight representative poses. [Without the jacket](shirt-check.jpg), all eight checks passed. [Open jacket on a bare chest](open-jacket-check.jpg) still has skin contacts in six poses. This diagnostic variant requires explicit `allowUnsupported: true`. The workshop keeps the shirt on when the jacket is selected. [Restoring all covered faces](unmasked-check.jpg) reveals many garment and skin crossings. The actor is held for review. The original body triangles and UVs remain available.
- [Coverage measurements](strain-check.json) test both arms through the jacket and shirt openings. The projected arm axis stayed inside the rim. Minimum overlap measured along the arm to the fifth percentile of visible skin was 41.3 mm for the coat and 34.7 mm for the tee. [Connected components](silhouette-check.json) found no separate region in either 376-frame upper-body film view. A silhouette test cannot certify every view or interior surface.

## Continuous playback and speed trial

The workshop validates the GLB against the SHA-256 in the version 2 performance cache. It uses Web Crypto, so serve the workshop from localhost or a secure origin. [Packing](playback.py) stores all 81 skinning matrices and eyelid closure with each solved garment sample. Playback interpolates the skinning matrices themselves to match linear vertex motion between the cloth samples. This maintains alignment at the cuffs even while the wrist rotates. Matrix blending can compress the skin slightly.

The original capture entered non-idle actions through a 12-key transition. Three.js retained the last transition weight when an action was reset. Explicitly restoring that calibrated influence before capture makes independent starts reproducible. Direct starts now match the recorded samples within 0.00000005 per matrix element in both the runtime and capture tests. A fresh capture also matched the original `clips.json` checksum. The nominal duplicate terminal frame in agree now receives a full return interval.

At the cyclic join the short-sleeved shirt and jacket get local fold and wrist corrections on the affected keys and their immediate neighbours. A smaller interpolated correction spans the last-to-first interval. Both the straight endpoint join and intervening samples are tested. The shirt-only view restores 4,545 source triangles under its wider neckline. The [close-up sheet](live-detail.jpg) uses actual skinned vertices at fractional walk, run, idle and headshake times. The [elbow comparison](elbow-check.jpg) stacks the top 620 rows of frames 129 and 172 of the 60 Hz review, counting from zero.

- [Jacket playback](live-jacket-check.json) and [shirt playback](live-shirt-check.json) each tested 1,033 samples. The checks include individual starts, the seven motions at 60 Hz, six transitions, held poses, twelve subdivisions across each cyclic seam and samples beyond wrap. The stream uses the real Three.js `boneTransform` and object world matrix. All tested endpoint and interframe pairings cleared the narrow phase.
- [Jacket speed changes](live-jacket-drive-check.json) and [shirt speed changes](live-shirt-drive-check.json) each cover 450 ticks at 60 Hz with acceleration, steady walk, run, braking, stopping and reverse. The same pairings cleared those samples and intervals. These tests cover the specified trajectories, not every possible speed or jump in time.
- [Live film](live-60hz.mp4) shows 562 frames per outfit using the same runtime path. Its [frame sheet](live-60hz-check.jpg) includes cyclic joins. [Silhouette checks](live-silhouette-check.json) measure the two upper-body views only. This is a CPU-rendered motion review and does not measure the browser frame rate.

### Trial interface

```js
const lab = await PlayerWardrobe.preview()
scene.add(lab.root)
// Each visual tick, after moving lab.root through game-owned coordinates
const sample = lab.advance(dtSeconds, signedSpeedMPS)
// When reattaching or relocating, before the next advance
lab.resetDrive()
// On visual retirement
lab.dispose()
```

The caller owns position and heading. The signed speed drives distance per stride, with reference speeds 1.6421 m/s and 3.4961 m/s. Walking and running share a phase, aligned by the supporting sole in each take. The blend starts immediately and tracks speed. The clock runs backwards for reverse travel. A pose update consumes at most 0.12 seconds after a stall. The result identifies the active motion, time, stride frequency, reference speed and transition state. The recorded bridges remain available in the direct motion review. Speed-driven playback no longer waits for them.

The controller keeps the current supporting sole point fixed relative to the world through a heel-to-toe transfer. The correction varies continuously along the leg and is bounded, with the hip as its fixed end. A short recovery step places the trailing foot on a stop. Turns use the transformed parent, and a large discontinuous position change releases both anchors. A stationary turn releases world locks, keeps each ankle on its own side and eases the stance towards neutral. The shoes pivot with the actor in this case, so expect some sliding in a stationary turn. A reset clears gait timing, planted contacts and offsets, then samples idle at time zero. The hand returns outside the waist and the sleeve opens around the rotating wrist during a blend.

### Uninterrupted movement test

[Both outfits](street-60hz.mp4) use the same uncut 450-tick sequence. The [camera](street_film.py) follows the translated parent from a constant world direction. The half-metre paving joints stay fixed in the world. Each frame uses the actual runtime skinned positions. The [sheet](street-60hz-check.jpg), [close-ups](street-detail.jpg) and [decode check](street-film-check.json) are separate from the original in-place movie. It is an isolated CPU render. It does not measure WebGL frame times.

[Ground measurements](ground.js) use a 60 Hz time step, move the parent before calling `advance`, and use all rendered outsole vertices. For each frame with a sole within 2 mm of the floor, the main measure is horizontal displacement since the previous frame of the material point currently lowest. The second measure tracks the point with the lowest sum of heights over the two frames, when that sum is below 8 mm. A locked point can remain stationary while the shoe rolls and the rest of the foot moves. Contact thresholds omit airborne intervals. Reported times measure completed gait changes, not the first movement of a blend.

[Direct commands](ground-step.json) reproduce the [earlier measurements](ground-before.json). Acceleration requested at tick 120 reaches run at 127, down from 162. A stop requested at 300 reaches idle at 306, down from 344. After reverse stops at 400 the actor settles by 406. Median lowest-point drift during acceleration, braking and stop is under 0.1 mm per tick, compared with 24.84, 34.66 and 26.96 mm previously.

[Smoothed commands](ground-straight.json) and [turns](ground-city.json) use 8/s movement and 14/s stopping, matching the game mover. Command targets use the measured reference speeds and −1.4 m/s reverse. The turn test changes heading with a 14/s steering response. Run starts nine ticks after the request. The two stops take twelve and eleven ticks. The maximum observed single-tick lowest-point slip across the turn sequence is about 13.6 mm at support transfer. These numbers describe this flat test route. Steering over obstacles and other speeds need separate inspection.

The [planted turn regression](ground-turns.json) tests clockwise and counterclockwise pivots at 2.85 rad/s. It covers 70 ticks of smoothed steering from idle followed by 70 ticks of release. After braking from reverse it also tests 133 ticks at constant turn rate followed by a 70-tick hold. The ankles stayed on their original sides through both half and full turns. The closest ankle to the centreline during the post-brake pivots was 57.1 mm away.

On toe-off, a height-dependent velocity limit releases the trailing toe while the opposite heel takes load. The per-tick maximum displacement across **all** outsole vertices within 10 mm of the ground at either endpoint reached 30.7 mm in the turn route, 34.8 mm in the straight route and 42.2 mm with abrupt commands. On turn-route ticks 51, 109 and 299, the previously snapping right toe now travels 59.1, 57.4 and 67.9 mm respectively at heights of 30.6, 30.2 and 31.8 mm. The original 139–143 mm jumps were around 5 mm off the floor. On abrupt stops the lowest contact can still shift by 38.1 mm during support transfer.

The [jacket](live-jacket-city-check.json) and [shirt](live-shirt-city-check.json) interval tests cover the same 450 translated and turning ticks in the film. No tested triangle pairing flagged a contact. Peak extension on the jacket reached 37.5% during the moving trial, with the collar reaching 40.6%. Compression still occurs at the short sleeves. Neither this test nor the ankle-order checks certify every possible turn or every garment surface.

## Fabric Lab performance

The [workshop](../../commonstreet/workshop.html) requires both [player.glb](../../commonstreet/assets/residents/coastal-player/player.glb) and [fabric.bin](../../commonstreet/assets/residents/coastal-player/fabric.bin), about 13.36 and 22.77 MB. The [paired review](fabric.mp4) shows the final solved jacket and shirt. The workshop shares a clock across the sampled skeleton, garment surfaces and eyelid controls. The nominal sample rate is 24 Hz, with interpolation to the display time and fresh surface normals. A standalone GLB viewer has no fabric track or automatic coverage. The rigged fallback and older 490-point hem approximation are retained for making the initial motion capture. The workshop and opt-in trial use the full recorded surface.

The [native simulation](performance_cloth.py) uses the existing [Field Jacket solver](../Character%20Build%20Test/Field%20Jacket/solver/physics.cpp), moving a welded 10,320-triangle proxy through 35 preparation frames followed by the same performance. The shirt and coat were solved separately. Both use 52 constraint iterations and nine substeps per displayed frame. The temporary jacket solver increases this to 32 substeps through samples 105–127 to resolve the returning elbow. It preserves elapsed time. Friction, gravity, sleeve sections, resistance to stretching and bending, and aerodynamic drag are active. The assumed base areal densities are 0.34 kg/m² for the coat and 0.19 kg/m² for the tee. The [solver notes](../Character%20Build%20Test/Field%20Jacket/Lab/PHYSICS.md) explain the approximations.

The [finishing pass](cloth_fit.cpp) applies contact, yarn and strain projections with fitted guides at the yoke, plackets and hem. The [sleeve finish](polish.py) rounds the elbow and fits the jersey neckline and wrist openings against the original moving triangles. The [recording step](record.py) fits the exposed front of the inner shirt to the torso when the coat is worn. The short-sleeve view uses its own solved sheet. The [local corrections](relax.py) relax folds and lift the hem around detected thigh contacts, with influence across adjacent rows and times. This combination leaves residual compression in tight folds. It is a recorded performance and does not solve simultaneous interacting layers during arbitrary game motion.

### Stretch measurements

[All recorded edges](strain-check.json) use the deformed length divided by the revised pattern length. The numbers below show extension over rest. No sampled edge exceeded 50% extension in these four measured regions. The most compressed jacket edge fell to 43.7% of its rest length. Some folds in the short sleeves were compressed as far as 11.7%. The edge checks do not bound every principal strain or material direction.

| Region | Unique edges | 99th percentile extension | Peak extension |
| --- | ---: | ---: | ---: |
| Jacket | 9,598 | 6.9% | 29.8% |
| Short-sleeved shirt | 5,968 | 16.8% | 19.7% |
| Collar | 5,298 | 19.3% | 40.6% |
| Visible tee front under jacket | 940 | 20.7% | 21.5% |

At zero-based frame 111, jacket edge 1393–1433 measures 13.06 mm at rest and 13.24 mm in motion. The new cut changed the rest length. The 99th percentile extension on that frame is 9.5%. Across the take the tips are within 5.75 mm of their corresponding points on the jacket triangles. Distance to any nearer part of the surface can be smaller.

## Rebuild

Use Apple Clang, Node, Blender 5.2 and Python 3 with NumPy, Pillow, OpenCV and imageio-ffmpeg. Run in this directory. Save manual edits separately. Rebuilding replaces the generated files and synchronizes the performance helper into the classic script. Each native pass takes several minutes. The temporary directory keeps unsmoothed samples and the intermediate package outside the repository.

```sh
export PYTHONDONTWRITEBYTECODE=1 VECLIB_MAXIMUM_THREADS=1 OPENBLAS_NUM_THREADS=1
blender=/Applications/Blender.app/Contents/MacOS/Blender
cache=$(mktemp -d)
python3 build.py
"$blender" -b -t 2 --python-exit-code 1 --python proxy.py -- "$cache"
"$blender" -b -t 2 --python-exit-code 1 --python fit_shirt.py -- "$cache"
python3 build.py --fitted "$cache"
python3 performance_cloth.py "$cache" 9 52 --adaptive
python3 performance_cloth.py "$cache" 9 52 --shirt
python3 cloth_fit.py "$cache"
python3 polish.py "$cache"
python3 -c 'from record import *; assemble(Path(sys.argv[1]),"tailored-sim.npy","tailored-tee-sim.npy",Path(sys.argv[1])/"initial.bin")' "$cache"
python3 relax.py "$cache/initial.bin"
python3 hip_fit.py ../../commonstreet/assets/residents/coastal-player/fabric.bin "$cache/clearance.bin"
python3 -c 'from playback import *; pack(Path(sys.argv[1]), ASSET/"fabric.bin")' "$cache/clearance.bin"
node ../../commonstreet/tests/player-wardrobe-test.js
node ../../commonstreet/tests/player-study-test.js
node ground.js .
python3 strain.py
python3 audit.py
python3 audit.py --shirt
python3 live.py
python3 live.py --shirt
python3 live.py --drive
python3 live.py --shirt --drive
python3 live.py --drive --city
python3 live.py --shirt --drive --city
python3 layers.py
python3 gait.py
python3 review.py
python3 compare.py
"$blender" -b -t 2 --python-exit-code 1 --python master.py
"$blender" -b -t 2 'Coastal Player.blend' --python-exit-code 1 --python check_master.py
python3 film.py
python3 check_film.py
python3 live_film.py
python3 live_detail.py
python3 street_film.py
```

The [earlier review](Previous%20review/) and [first cut](first-cut/) retain historical diagnostics. Their solver checks concern different cuts or motions. Inspect [movement frames](movement-check.jpg), [stride frames](stride-check.jpg) and [paired fabric frames](fabric-check.jpg) for this version. The films use CPU rasterization, simplified lighting and a synthetic floor shadow. The workshop and live city need separate visual review.
