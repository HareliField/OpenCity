# Field jacket · Fabric Lab

[Open the full lab](Fabric%20Lab.html) · [Compare the earlier sleeves](Compare.mp4) · [Open the Blender scene](Field%20Jacket.blend)

Use **Arm lift → Sleeve** to see the elbow close up. Try **Walk → Jacket** to watch the collar and front panels as the character shifts his weight. For hands-on testing, choose **Wind & pull**, set the wind to **Still**, drag a point on the hem and release it. Repeat at the cuff. All of the clothing in this study belongs to one continuous jacket.

## Controls

| Test | What to try |
| --- | --- |
| Arm lift | Scrub through the raised arm and bent elbow. The percentage measures elbow area relative to the first pose |
| Walk | Check both shoulders from behind, then use the close jacket camera as the character stops |
| Wind & pull | Set 0–6 m/s, change direction or send a gust. Drag any visible part of the cloth to pull it. Drag the background or Shift-drag to orbit. Choose **Replay at 1×** to see the recorded motion at normal speed |
| Jump | Watch the hem lag behind the hips at takeoff and compress after landing |
| Back fall | Switch between follow and side views. Look at the sleeves, hands and hem as the back reaches the mat |
| Jacket drop | Choose 0.65, 1.45 or 2.2 m. Compare air on and off in sync. The two first-contact buttons stop on the corresponding impact |

On a narrow screen, open **Controls** in the top left for wind and drop settings. Drag to orbit, scroll or pinch to zoom, and use the timeline to pause at any moment. The arrow keys step through saved poses, including the smaller intervals around impacts. The speed button cycles through normal, half and quarter speed. Drop playback begins at half speed.

**Mesh** shows the actual contact triangles. **Stretch** measures the largest positive length change over all directions in each triangle. Dark blue is slack or nearly unchanged, yellow is about 3% and red is near 6%. The peak can come from a very small region. The scale includes gravitational loading at rest.

Wind and pulling run live on the standing character. The worker checks each proposed interval before displaying it, which can run slower than wall time. The controls show the current simulation speed. Playback uses the recent history. A hold preserves the last accepted pose if an input cannot advance safely. Change the input or restart. The other tabs play precomputed, checked motion. The full lab runs from one HTML file with local textures and WebAssembly. It requires WebGL, Web Workers and browser support for deflate decompression.

## What changed

The earlier sleeve tightened around the skin as soon as the arm lifted. The revised cut gives the arm more room. Occupied sleeves resist sudden flattening, pressure can escape toward an open cuff, and friction is lower along the arm. A loaded shoulder can carry the jacket without attaching any garment vertex to a bone. Empty sleeves lose the support term, fold under their own weight and flatten on the mat.

The comparison used the same character trajectory and the same sleeve vertices in both exports. In each of 148 poses, [the measurement script](solver/sleeve_clearance.py) measures distances to the nearest visible body triangle at 29 rings of 32 points per sleeve. The elbow reading sums the areas of eight adjacent sections. The lift and bend interval covers frames 31–90, counting from one.

| Raised sleeve | Earlier | Revised |
| --- | ---: | ---: |
| Sleeve samples within 6 mm of skin during lift and bend | 21.15% | 1.21% |
| Median clearance during lift and bend | 11.12 mm | 15.21 mm |
| Lowest elbow area relative to the first pose | 87.17% | 94.12% |
| Lowest area of any individual ring | 83.29% | 91.79% |
| Raised-side hem travel during the action | 39.91 cm | 32.92 cm |

The [motion measurements](Lab/timing.json) also show how different parts respond. The hand reaches halfway through its upward travel at 0.950 s. The raised-side hem reaches half of its own rise at 1.134 s. During the jump, the lower edge rises as much as 5.15 cm relative to the torso. These values describe this particular movement and fit.

A tighter fold can still occur under the arm. The 95th-percentile hinge-angle change is 1.68° per frame in the revised sleeve and 1.59° in the earlier one. The improvement is primarily in the room around the arm and the range of hem motion. These are geometric diagnostics. They cannot establish a percentage match to a real textile.

| Free release | Air off | Air on |
| --- | ---: | ---: |
| 0.65 m | 0.364 s | 0.389 s |
| 1.45 m | 0.542 s | 0.618 s |
| 2.20 m | 0.669 s | 0.811 s |

The times refer to the first saved sample within 5 mm of the nominal mat. The paired releases start at identical positions and use the same numerical rate. With air on, the two empty sleeves from 2.2 m finish at about 37% and 38% of their original mean section area. This is distinct from the elbow reading while the arm is inside.

## Reuse and verification

- [Fit another garment](Lab/README.md) covers the mesh, openings, marking cuffs, material profile, one-command export and retargeting an animated body.
- [How the physics works](Lab/PHYSICS.md) describes contact, material response, pressure, drag, landing, grip and model limits.
- [Reproduce the checks](Lab/VERIFY.md) covers Blender, the exported lab, the live worker and rendering.
- [Recorded tracks](Lab/verification.json), [wind and pull tests](Lab/worker-tests.json), [shoulder coverage](Lab/shoulders.json), [sleeve measurements](measurements.json) and [arm comparison](verification.json) contain the numerical results.

The garment has 11,040 visible triangles and the [character](../character.glb) has 52,000. The jacket's only open boundaries are two cuffs and a continuous outer rim. The woven maps, buttons and pocket detail share that surface. The supplied GLBs have been left unchanged.

The ten recorded tracks contain 1,969 displayed poses. The 15 short live tests contain 1,440 accepted updates. A separate [20-second stress test](Lab/endurance.json) includes another 600 updates with changing directions, gusts, a pocket pull and a return to calm. The checks report no unresolved cloth-to-body or self-contact pairs across the tested playback intervals. The tests also cover length bounds, missing faces and the intended openings. The guarantee is limited to the tested geometry, inputs, numerical tolerances and interpolation. Body motion is rig-driven, the airflow is approximate, and the fabric is visually tuned. This is an offline study and reusable local solver for a single layer, independent of the city runtime.

## Edit the arm lift

1. Open a copy of [Field Jacket.blend](Field%20Jacket.blend) and expose **BodyRig** in the Outliner. Animate the character in Pose Mode. The sample uses `clavicle.L`, `upper_arm.L` and `forearm.L`. Keep the supplied frame 1, topology and identity object transforms.
2. Save the edited file as `Motion.blend` beside [Rebake.command](Rebake.command). The displayed garment is a cache of the last bake.
3. Double-click **Rebake.command** to produce a new dated Blender scene and an arm-only HTML viewer. The launcher checks the motion before exporting. Keep the solver and [arm viewer template](Jacket.html) together. To generate the full test interface for that movement, use [Build lab.command](Build%20lab.command) with `--field --solve`.

[Standalone arm viewer](Jacket.html) · [Arm movie](Jacket.mp4) · [Verify the lab](Check%20lab.command) · [Third-party notices](Lab/THIRD_PARTY.md)
