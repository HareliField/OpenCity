# What drives the garment

[Interactive study](../Fabric%20Lab.html) · [Fit another garment](README.md) · [Checks and reproduction](VERIFY.md)

## What belongs to the pattern

The earlier fitting work rebuilt the visible jacket as one sewn surface. Its torso and sleeve grids meet at the armholes. The front bands extend the opening and a turned collar shares the main topology. Surface colour and normals were transferred onto per-corner UVs. The finish uses sampled cloth and material-space weave and stitching on regions that could not use a clean outward projection. This avoids transferring a piece of the lining or a different body panel onto an outer sleeve.

The current change keeps that repaired pattern, triangle ordering and UVs. It adjusts only the circumference of the sleeve rows in the reference cut. The [roomier profile](profiles/roomy.json) records the measured profile of this edit. The updated Blender file stores the result directly. The generic exporter expects an already fitted sheet with UVs. It does not regenerate a pattern or infer missing texture for a new asset.

For another multilayer source, keep an untouched master. Choose a continuous outer layer, separate pockets and loose trim for baking, join the sewn borders, and check the neckline, armholes, cuff rims and hem before simulating. Transfer colour and tangent normals in the rest pose. Inspect projected regions from inside and outside, especially where a sleeve comes close to the torso. Keep UV splits on face corners, so the solver has one node per welded position.

## What changed in the sleeves

The useful comparison is one material point over time. During the earlier lift a large region of the sleeve came within 6 mm of the skin, including areas away from the bend. The appearance resembled a sleeve losing its air. A larger numerical gap alone would leave the same length of cloth to stretch around the wrist and elbow.

The revised pattern adds ease to both sleeves while retaining the same 5,659 vertices, 11,040 triangles, corner UVs and opening loops. In the reference cut, each sleeve has 29 sections with 32 samples each. The [section definitions](../solver/sleeves.json) start at the upper arms and end at the cuffs. The solver can distinguish the sleeve from the yoke without looking at the moving arm's current world position.

For the main lift, the pre-roll stored in [fitting.npz](../solver/fitting.npz) is a sequence of **skin** samples that takes the arms from the cutting pose to the first visible pose. The native solver fits the jacket and lets it settle under gravity. Only the character's bones have authored motion. No point of cloth is attached to a bone. The Blender garment is a cache of the resulting surface.

Four mechanisms work together.

1. **Fit and slip.** Nominal working contacts start around 5 mm on the body and rise toward 10.9 mm in the sleeve. The change ramps in over the first six section rows. These distances represent fabric thickness and space allowed in the fit. A tight fold can use the smaller final projection gap. Sliding friction decreases along the sleeve, so a cuff can ride up a wrist while shoulders carry the jacket.
2. **Section shape.** For a ring of points, take the magnitude of the sum of successive cross products about a common origin and divide by two. This gives a projected cross-sectional area even when the ring is gently twisted. The area gradient distributes an outward correction across the whole loop. Worn sleeves have a compliant one-sided support term for a tube occupied by an arm. A free drop disables that term. The constraint does not force a circular shape.
3. **Venting.** Loss of area builds a bounded, nonnegative pressure proxy. Adjacent sections exchange excess, it decays over time and it escapes faster near an open cuff. Expansion discharges it. A sudden squeeze meets resistance but the model cannot generate suction. A sleeve laid on the mat can flatten under its own weight. This is a reduced model of air between fabric and skin. It does not solve a three-dimensional fluid field or measure pressure in pascals.
4. **Folds.** A nonlinear bending response, friction memory and longer strips resist tiny alternating folds. The main action has an additional crease pass followed by a time-coupled angular pass. The former spreads the load over adjacent rows. The latter damps rapid reversals while leaving a rigid translation unchanged. Each pass reapplies the contact and strain constraints.

[The section and material solver](../solver/physics.cpp), [crease broadening](../solver/broaden.cpp), [bend-rate regularization](../solver/rate.cpp) and [trajectory projection](../solver/project.cpp) are deliberately separated so the effect of each can be tested.

## Cloth, contact and stretch

Positions are in metres with Z up. Gravity is 9.81 m/s². The field preset uses 0.34 kg/m² as its base areal density, with extra weight near reinforced parts of the cut. Incident air uses density 1.225 kg/m³ and a normal drag coefficient of 1.14. These are model inputs. They have not been measured on a swatch from this garment.

The native solver estimates area-weighted mass for air loads. It uses separate relative mobilities for constraint corrections. The main yarn directions are stiffer under tension than a cell's diagonal. Yarn resistance rises as the slack straightens. The collar, plackets, cuffs, sleeves, underarm and lower panels use different folding and slip responses in the field preset. The portable preset avoids assuming the position of this specific neckline or hem.

For each face, the cut gives a local two-dimensional material basis. Comparing its two deformed edges with that basis gives a 3 × 2 map. Its largest and smallest singular values bound the length of every unit direction in the face. The **Stretch** display shows the positive part of the largest extension as a percentage. A value of 5% means a length factor of 1.05. A small red region can determine the global peak. The display reports strain, not force. The bake rejects extension above 6% or a lower length bound below 85%. These bounds protect against both stretching and collapsing material coordinates.

The collision surfaces are the rendered triangle sets. The 52,000 body triangles move with the supplied character. The same jacket triangles used for rendering participate in self-contact. The bounding trees only cull distant candidates. The native contact solver checks vertex against face in both directions and edge against edge. It counts a boundary edge even if the other triangle is missing by design at a cuff or hem. Contact impulses use barycentric weights, inverse mobilities and a friction bound. The projected trajectory is checked again with an independent swept test.

During the sample walk, the exporter saves ten extra integrated positions in each of seven short intervals where arms pass the torso. Around the fastest fold rotations it repeats local deformation damping and projection over small windows, keeping the endpoint poses fixed. The [scenario recipes](scenarios.py) contain the exact times and passes.

During a walk, damping acts relative to the panel's common horizontal velocity. When the upper yoke rests on an upward-facing shoulder contact, the solver can accumulate a contact impulse through the iterations of a step. The tangential part is limited by normal pressure. When contact unloads the friction bound vanishes. There is no stored reference to a shoulder bone or target location. An opening cut too wide can still slide off. The [shoulder check](tests/shoulders.py) measures coverage separately from collision clearance.

## Air and impact

Each triangle sees a relative velocity **u** between the air and its moving centre. Its two-sided normal contribution is proportional to the current face area times **n** (u · n) |u · n|. Reversing triangle winding reverses both the normal and its dot product and leaves the force unchanged. Tangential drag is smaller. The free-drop model attenuates the incident vertical flow behind a leading layer in a projected depth grid. The wind worker estimates exposure in the selected wind direction using the garment and the body. The on-screen streaks indicate direction and speed. They are illustrative.

All three release heights start from the same [fitted resting shape](profiles/release.npy) before the final arm-clip crease pass. The garment is rotated by −82° around X, translated to the chosen clearance and released from rest. Pairs use identical geometry, orientation, timestep, gravity and mat contact. **Air off** suppresses external aerodynamic drag and transient pressure. Dry material damping, constraints, gravity, friction and the landing-pad response remain active. The release pose is restored after temporal filtering so both members of each pair have exactly the same first sample. The first-contact readout is the first saved sample with any garment vertex within 5 mm of the nominal mat. It is a timing diagnostic.

The character's test motions are generated in memory by [poses.py](poses.py). Walking includes ankle roll, shifting support, hip sway, counter-rotating shoulders and a relaxed hand. The jump uses a ballistic approximation for the body centre of mass while the feet are airborne. The back fall corrects contact heights for hands, heels and head while retaining space for cloth between the torso and the floor. These are one-way kinematic body drivers. The garment moves dynamically in response. The jacket does not drive the skeleton and the character is not an uncontrolled ragdoll.

## Live input and recorded motion

| Mode | Computation | What can be changed |
| --- | --- | --- |
| Arm lift | Native solver at 270 substeps per second, 148 displayed poses | Camera, playback rate, timeline, mesh and strain |
| Walk | Upright transport solve at 330 substeps per second | Follow, side, back and jacket views plus timeline and overlays |
| Jump | 300 substeps per second with extra samples around landing | Camera, playback and overlays |
| Back fall | 420 substeps per second with extra samples around impact | Camera, playback and overlays |
| Jacket drop | 450 substeps per second, six separate releases | Height, air on or off, synchronized comparison, camera and playback |
| Wind & pull | Live WebAssembly worker on the standing body | Speed, direction, gusts, material grip, replay and overlays |

The [worker](web/worker.js) normally takes ten 1/300 s steps per update and 18 solver iterations per step. It uses an independent [single-precision implementation](engine/kernel.cpp), including proximity queries, opposite-side contacts, yarn, hinges, strip constraints, sectional resistance and relative wind. Its lower iteration count needs different gains. It approximates the sleeve response with the current and previous cross-sections. The full offline solver retains a separate venting reservoir. The two implementations share the exact cut and topology but their trajectories are not numerically interchangeable.

A drag first raycasts the visible body and garment. The solver follows the mesh edges around the chosen point, distributing a damped force over a patch with a radius of up to 53 mm. A target can move up to 31 cm from the grip's start. The input force is capped at 1.6 N, with an additional per-point velocity cap for small triangles. The marker reports the solver's applied force estimate. The cloth can lag or slip if the load exceeds the available stretch. Moving a hem by 20 cm is possible with much less than 20 cm of material elongation because a free panel can rotate and unfold.

The live [acceptance test](engine/sweep.hpp) checks the whole proposed presentation interval. When necessary the worker retries at a smaller timestep, scales the elastic response with that step and rechecks. If it cannot certify a safe step, it holds the last accepted pose. Change the input or reset. The live badge shows simulation time relative to wall time. The recent history can be played back at normal speed. The other tests already contain verified motion and can play without waiting for a new simulation.

## Evidence and limitations

The lab supports one fitted, open sheet. Pocket faces, buttons, edge stitching and fabric grain are visual surface details. The rendered reverse face is shaded more darkly. There is no independent lining, separate pocket contents or second garment. Mesh spacing limits the smallest physically resolved wrinkle. Skin and clothing are assumed to retain their indexed topology. New meshes need new fit and motion checks.

The reference photographs of a [bent sleeve](https://www.flisco.jp/SHOP/orslow-01-6065-76.html) and a [straight sleeve in side view](https://reggieshop.com/products/the-real-mccoy-s-m-65-field-jacket) informed the visual review of ease, cuff shape and diagonal creases. The moving open panels were also reviewed against examples from [ETH Zurich’s 4D-DRESS video](https://www.youtube.com/watch?v=dEQ4dvO8BsE&t=191s). Those captures cover different outfits and actions, so they provide qualitative comparisons only. No reference imagery is packed into the model. The design also draws on work about [nonlinear cloth elasticity](https://escholarship.org/uc/item/6vx480ph), [internal friction](https://studios.disneyresearch.com/2013/11/01/modeling-and-estimation-of-internal-friction-in-cloth/), [air between layers](https://www.youtube.com/watch?v=p5uhnSw8_Xw) and [geometry-aware airflow](https://ieeexplore.ieee.org/abstract/document/11685929/). These references describe related methods. The numerical coefficients and approximations in this implementation are its own. No material scan, matched motion-capture session or comparison with a commercial game engine was available.
