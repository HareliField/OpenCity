# Reproduce the study

[Viewer](../Fabric%20Lab.html) · [Fit a new garment](README.md) · [How the solver works](PHYSICS.md)

Run these examples from the directory containing `Field Jacket.blend`. The HTML files can be viewed without Blender. The developer checks below use macOS, the Xcode command line tools and Blender's Python. Commands that call `python3` directly require NumPy. Use an empty scratch directory for generated files.

## Verify the actual delivered viewer

Double-click [Check lab.command](../Check%20lab.command) to audit the default HTML and save a dated JSON receipt. The command also accepts a different lab file and a new output filename. The extraction tool verifies the stored hashes, decodes the displayed float32 positions, and invokes the native double-precision tests on the decoded motion. An export or a JPEG alone does not establish clearance.

```sh
blender=/Applications/Blender.app/Contents/MacOS/Blender
scratch="$(mktemp -d)"
"$blender" -b --factory-startup -t 2 --python-exit-code 1 \
  -P Lab/archive.py -- 'Fabric Lab.html' --extract "$scratch/study" \
  --report "$scratch/tracks.json"
```

`Lab/archive.py` can also run under Python with NumPy. Add `--only lift` for a single clip. `--unpack-only` checks payload hashes without running the contact tests. `--repack "$scratch/Rebuilt.html"` uses the current `Lab/web` files and the supplied study's embedded geometry and textures after all selected checks pass. Use the full check for repacking. Never use an edited web template to imply that a different cloth trajectory was verified.

[verify_pack.py](verify_pack.py) checks the frame clock, release height, first and last samples, first-contact readout, floor, pairwise equality of initial drop positions, body and cloth contact and the bounds on stretch. The embedded clip positions are rounded in 2 µm increments per coordinate before lossless compression. Every published track is checked **after** this rounding. The worker instead transmits binary float32 arrays.

## Test the solver and the Blender cache

```sh
"$blender" -b 'Field Jacket.blend' --python-exit-code 1 \
  -P solver/test_surface.py -P solver/check_viewer.py \
  -P solver/check_bvh.py -P solver/check_cuffs.py

clang++ -std=c++20 -O2 solver/test_contacts.cpp -o "$scratch/contact"
clang++ -std=c++20 -O2 solver/test_material.cpp -o "$scratch/fabric"
"$scratch/contact"
"$scratch/fabric"
for air in 0 1
do
  clang++ -std=c++20 -O2 -DFABRIC_FLOOR=1 -DFABRIC_DROP=1 -DFABRIC_AIR=$air \
    solver/test_air.cpp -o "$scratch/air-$air"
  "$scratch/air-$air"
done
```

- [Topology](../solver/topology.py) checks a connected, consistently oriented sheet, edge incidence, connected vertex fans, perimeter loops and a lower bound on triangle area through interpolation. The field cut must have exactly the expected 216-edge outer opening and two 32-edge cuffs. [Negative tests](../solver/test_surface.py) remove faces at different locations and include a triangle collapse between acceptable endpoints.
- [Swept tests](../solver/verify.cpp) use moving boxes and separating directions. If separation cannot be certified for an interval, the test recursively subdivides time. Disjoint faces require a 1 mm margin. A shared vertex or edge has a separate non-overlap test because a seam must touch its neighbor. The [contact fixtures](../solver/test_contacts.cpp) include a case in which two surfaces exchange sides between disjoint endpoints.
- [Directional bounds](../solver/principal.py) cover every in-plane direction. The largest length factor is bounded at the segment endpoints. A quadratic Gram matrix bound with subdivision protects the minimum between samples.
- [Blender BVH](../solver/check_bvh.py) independently checks the displayed frames and initial inside/outside status. [Cuff checks](../solver/check_cuffs.py) separately test whether a forearm or hand axis passes through each opening at every sampled pose. Merely knowing the gap or the cuff centre position cannot establish this.
- [Material fixtures](../solver/test_material.cpp) cover load stiffening, bias response, momentum, fold memory and translation. [Air fixtures](../solver/test_air.cpp) check zero load, normal versus tangential motion, sign, two-sided winding invariance, quadratic velocity scaling, venting and the air-off path.

To repeat the native arm bake and compare its standalone geometry on the same toolchain, run

```sh
"$blender" -b 'Field Jacket.blend' --python-exit-code 1 \
  -P solver/rebake.py -- "$scratch/Again.blend"
cmp Jacket.html "$scratch/Again.html"
```

Version changes to the compiler, Blender or math libraries can change floating-point trajectories. In that event, recheck the measurements and inspect the changed motion. To compare the current viewer against a saved earlier `Jacket.html` from the same body animation, run

```sh
python3 solver/compare_motion.py '/path/to/earlier/Jacket.html' Jacket.html
"$blender" -b --factory-startup --python-exit-code 1 -P solver/sleeve_clearance.py \
  -- '/path/to/earlier/Jacket.html' Jacket.html "$scratch/sleeves.json"
```

## Exercise the shipped wind and pull worker

The test harness uses Node, tested with Node 24. Use the extracted directory from the first command. The exact embedded worker and WebAssembly bytes execute outside the browser. The harness only supplies events, advances callbacks and records output. To check all gestures, allow several minutes.

```sh
node Lab/tests/wind.cjs "$scratch/study" "$scratch/recordings" \
  turn hem combined 0 1 2 3 blast calm cuff sleeve shoulder pocket collar back endurance
"$blender" -b --factory-startup -t 2 --python-exit-code 1 \
  -P Lab/tests/worker_audit.py -- "$scratch/study" "$scratch/recordings" "$scratch/worker.json"
"$blender" -b --factory-startup -t 2 --python-exit-code 1 \
  -P Lab/tests/shoulders.py -- "$scratch/study/data" "$scratch/coverage.json" --wind "$scratch/recordings"
"$blender" -b --factory-startup --python-exit-code 1 \
  -P Lab/tests/test_adapter.py -- "$scratch/study/data"
```

The test names 0–3 correspond to right, back, left and front in the initial front view. `turn` changes the direction every 24 updates at maximum wind. `blast` varies the speed and adds two gusts. `combined` pulls the hem in a crosswind and fires a gust during the pull. The `endurance` case schedules 600 consecutive updates across several speed changes, four gusts, a pocket pull and a final calm interval. A held step fails that run. The independent audit prepends the resting pose and checks every displayed interval. The force and travel readings describe the solver and the chosen gestures. They are not calibrated measurements of a physical hand.

The [shoulder diagnostic](tests/shoulders.py) selects upward-facing shoulder triangles once in the fitted rest pose, then casts outward from the same skin triangles along their current normals. A hit within 105 mm counts as coverage. It is a sparse diagnostic, useful for finding a coat that drifts off during a walk. Review the actual images and time sequence as well. The [adapter test](tests/test_adapter.py) checks shuffled indices on the supplied cut and rejects several invalid profiles.

## Compare motion with a reference

Use [timing.py](tests/timing.py) on the unpacked data to measure the lift, jump and walk. The script uses the same hand and garment vertices throughout each action. It measures halfway through each region’s own rise. The difference between those times is a useful comparison across runs. It is not a fitted time constant.

```sh
python3 Lab/tests/timing.py "$scratch/study/data" "$scratch/timing.json"
```

For a closer comparison with an actual garment, film the same action from the front and side at a known frame rate, with the camera fixed. Mark the shoulder seam, outside of the elbow, cuff and hem in the footage. Match the body motion first. Compare sleeve width before and after the lift, when each mark changes direction, the hem’s maximum travel and how long movement continues after the person stops. For a drop, use the same height, starting orientation and landing surface. Measure the garment’s mass and cut area if known.

Change one feature at a time. Start with pattern length and room around the arms. Then evaluate slip, bending, mass distribution and drag. Reserve at least one different action to check whether the change generalizes. A tuned image at a single instant is insufficient evidence of a realistic trajectory.

## Repeat the alternate cut test

The [vest fixture](tests/vest.py) creates a temporary 3,803-vertex, 7,328-face sleeveless cut from the supplied jacket for the first 26 frames. It exercises a different topology, the generic material preset and the no-sleeve path. The launcher does not require the fixture. This test does not establish universal compatibility with unrelated assets.

```sh
"$blender" -b 'Field Jacket.blend' --python-exit-code 1 -P Lab/tests/vest.py -- "$scratch/Vest.blend"
bash 'Build lab.command' "$scratch/Vest.blend" --output "$scratch/Wind fitting.html"
bash 'Build lab.command' "$scratch/Vest.blend" --solve --output "$scratch/Native fitting.html"
```

On the development Mac, the last run took 4.2 seconds for the wind-only viewer and 47.7 seconds for the 26-frame solve and export, measured inside the builder. A [separate wind replay](vest-test.json) accepted all 120 updates through repeated changes in direction. Startup, other workloads and the input mesh affect these timings.

The [named-cuff test](cuff-test.json) used a fitted copy of the earlier jacket, renamed `Garment`, with one vertex each in `Cuff.L` and `Cuff.R`. The generic [roomier profile](profiles/roomy.json) found 29 rows per sleeve. It exported a wind lab in 5.3 seconds. A cuff pull and release passed the independent sweep and strain checks for all 75 updates.

## Rebuild, render and inspect

Rebuild just the embedded worker if the C++ source changes. The bundled binary needs no compiler at playback. The toolchain used here was Zig 0.17.1 installed as the Python package `ziglang`. Use an isolated environment. [build.sh](engine/build.sh) writes the binary under `Lab/web`. Repack and rerun the worker audit after any such change.

```sh
sh Lab/engine/build.sh
```

To regenerate the whole example from its packed Blender scene, use

```sh
bash 'Build lab.command' 'Field Jacket.blend' --field --cached \
  --tests walk jump fall drops --output "$scratch/Rebuilt study.html"
```

Use `--solve` instead of `--cached` to regenerate the main motion from the animated skin. The additional tests are solved independently either way. For the field profile the release shape is held fixed to make the six free-drop trials comparable. Do not use that fixed reference for a different cut.

The optional Cycles renderer reads the checked tracks directly and can also render the recorded worker motion. It writes numbered frames under the destination. Use the same options to resume. Choose a new destination when changing quality, cameras or sources. Add `--only 0 45` for two test frames or `--cpu` to use the CPU. `--reserve-mib` stops a long render at a frame boundary if storage runs low.

```sh
"$blender" -b 'Field Jacket.blend' -t 3 --python-exit-code 1 \
  -P Lab/render.py -- "$scratch/study/data" "$scratch/renders" \
  --wind "$scratch/recordings" --shots lift detail walk wind pull jump fall drop
```

The [reel encoder](encode.py) requires Python with NumPy, Pillow and imageio-ffmpeg. Use the default 1440 × 900 render settings and the worker recordings generated above. It labels the tests, marks the pulled point and checks the decoded frame count. The default caption font is Avenir Next on macOS. Select another local font with `--font`.

```sh
python3 Lab/encode.py "$scratch/renders" "$scratch/recordings" "$scratch/Fabric Lab.mp4"
```

## Interpretation

These checks cover the included visible surfaces and the lab's linear interpolation. They do not certify arbitrary edits, every possible interactive gesture, Blender's independent fractional bone interpolation, a real garment's material properties or a real-time game integration. A geometric pass is only one acceptance criterion. Also check for shoulder loss, inflated empty sleeves, loose cuffs that slide past the hands, unnatural fold reversals, missing texture and stale or occluded controls.
