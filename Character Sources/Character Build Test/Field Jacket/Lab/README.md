# Fit another garment

[Open Fabric Lab](../Fabric%20Lab.html) · [Jacket study](../README.md) · [Solver notes](PHYSICS.md) · [Checks and reproduction](VERIFY.md)

The fastest path starts from a **fitted, single-layer mesh**. Save a copy of the character scene, put your new mesh on the character, name the two objects `Body` and `Garment`, then run [Build lab.command](../Build%20lab.command). The result is a self-contained HTML viewer with wind, pulling, replay, stretch and mesh inspection. No jacket vertex IDs, web server or external service are needed.

## First fitting

1. Open a **copy** of [the example scene](../Field%20Jacket.blend) in Blender. Keep the body, rig, UVs and body material. Set frame 1. Remove the example jacket in that copy. Leave the character in its fitted pose. A different rig also works with your own motion.
2. Fit one welded, consistently oriented, triangulated garment to the visible skin. Work in metres, Z up, with the character facing negative Y and centered near the origin. The supplied character stands on a mat at Z = −0.9506 m. The camera expects approximately this stature and position. Use real geometry for contact-bearing parts of the silhouette.
3. Leave room for cloth. Check from behind, underneath each arm and inside the collar, then inspect the wrists and hem. Make sure the arms actually pass through the cuffs. A mesh can avoid intersections by lying entirely beside the body. Start with a few millimetres of space at the supporting shoulders and more room around the arms and elbow. Preserve material length through the outside of a bent elbow. Increase the cut where necessary. Raising the stretch cap changes the material.
4. Give each object one material, an active UV layer and a base-color image connected to the Principled BSDF. A tangent-space image through a Normal Map node is optional for the cloth. Pack images or leave their local paths valid. The exporter uses the evaluated triangles and maps. Bake procedural detail to images beforehand. Keep sewn edges welded and UV islands separate per corner.
5. For structured sleeves, mark the cuffs as described below. For a vest, skip this step. Save the new scene as `Garment.blend` beside the launcher. Double-click **Build lab.command** on macOS. Alternatively run the commands below from the Field Jacket directory. Choose a fresh filename for every export.

The native tools were tested with Blender 5.2 on macOS, Apple Clang and libdispatch. Blender supplies the required Python and NumPy. The interactive viewer uses a bundled WebAssembly module. Zig is needed only to rebuild that module. Set `BLENDER` to the executable path if Blender is installed elsewhere.

```sh
bash 'Build lab.command' 'Garment.blend' --output 'Wind fitting.html'
```

During the first review, compare the reported boundary lengths with the intended openings. A new garment needs that human check once. After confirming the cut, copy [garment.json](profiles/garment.json), give it the correct name and object names, and set `boundaryLengths` to the complete list of approved perimeter vertex counts. The jacket has one outer opening through the front, collar and hem, and two cuffs. Its list is `[32, 32, 216]`. Another pattern can have a different list.

## From a cuff to a whole sleeve

For a sleeve built from regular rings of triangles, select **one vertex on the open cuff boundary** in Edit Mode. Assign it to a vertex group named `Cuff.L` with weight 1. Repeat for `Cuff.R`. A full selection of the same boundary also works. Save and run the launcher. [sleeves.py](sleeves.py) follows real mesh edges from the selected rim toward the armhole, aligns consecutive rows and stops where the tube branches. A transition row can remain free near the armhole. The source topology, corner UVs and Blender vertex ordering are preserved. The exported solver reorders its own arrays and stores a map back to the source in `sourceIndex`.

- For other group names, add `"cuffGroups": ["Left opening", "Right opening"]` to the copied profile. Use an empty array to disable automatic group discovery.
- Check the detected rows. If there are too few or they reach unrelated fabric, change the topology or skip tube support. All garments still get collision constraints, gravity, bending, drag, friction and in-plane limits.
- For known ordered topology, omit the group names and supply `hoops` as in [field.json](profiles/field.json). Each entry describes contiguous rows from the shoulder toward the cuff, with zero-based `start`, `count` vertices per row and `rows` rows. Each row must close on real edges. Consecutive rows need real connecting edges. Keep groups disjoint.
- The [regression test](tests/test_adapter.py) shuffles all 5,659 indices of the example, then checks the two selected cuffs. It recovers 58 original rows and checks every triangle corner and UV. This test covers the structured topology. Irregular or branched surfaces require separate inspection.

### Apply the same sleeve adjustment

Try the [roomier-sleeve profile](profiles/roomy.json) on a **copy of a fitted garment** with the two cuff groups. It adds cloth to the reference geometry before the solve. The input file and source vertex IDs stay unchanged.

```sh
bash 'Build lab.command' 'Garment.blend' --profile Lab/profiles/roomy.json --output 'More room.html'
```

The two columns of `sleeveEasePercent` are fractional distance along the rows and percentage change in circumference. Each section expands about its own centre. The example tapers from 0% at the sewn shoulder to 4.5% in the upper sleeve, 8.4% near the elbow, 6.1% in the forearm and 3.5% at the cuff. Transferring this curve to the previous field cut reproduced every revised float32 cut coordinate exactly. It does not increase the 6% stretch limit during motion.

Always compare the ordinary and roomier fits on the new body. The same curve can be too large for another pattern. The supplied `Field Jacket.blend` already contains that adjustment. Use `--solve` to recalculate motion for a changed cut. A pre-existing cache has a different rest shape.

## Animate the body

Animate the character, keeping the first frame fitted. The solver samples the evaluated body every frame. Mesh topology and triangle order must stay constant. For a new cut the first garment pose provides its material reference. Keep it unstrained. A previously stretched or heavily folded surface carries those lengths into its new material.

```sh
bash 'Build lab.command' 'Garment.blend' --profile 'My garment.json' --solve --output 'Motion test.html'
```

**Wind only** exports the fitted first pose directly. **--solve** settles the new garment, advances it against the animated skin and verifies the result. **--cached** exports and checks an existing cloth animation with the same topology. Use one of those motion options at a time. The viewer includes the motion tab only when a motion was supplied. The animation in the input file remains untouched.

Use `--tests` to add optional trials. The free drops use the fitted garment alone. The sample body motions use the supplied character and bone names. They run in a fresh background Blender process. For other skeletons use `--solve` with the desired action on that rig.

```sh
bash 'Build lab.command' 'Garment.blend' --tests drops --output 'Drop test.html'
bash 'Build lab.command' 'Garment.blend' --solve --tests walk jump fall --output 'Full movement.html'
```

The six matched drops are separate numerical solves. A complete suite can take substantially longer than the first wind preview. Make short tests while fitting. For an already fitted sleeveless test cut, the first wind export took seconds and a 26-frame solve about a minute on the development Mac. Mesh preparation, testing on other rigs, and the long impact cases are additional work.

## What to tune first

| Symptom | First adjustment | How to judge it |
| --- | --- | --- |
| Sleeve tightens as soon as the simulation begins | Add circumference to the cut, check the tube discovery and inspect the inner elbow | Compare the elbow area and nearest-skin distances through the lift |
| Jacket slips off | Check yoke fit, shoulder slope, neck opening and friction at loaded contacts | Walk forward and stop. Inspect the top of both shoulders |
| Sharp, rapidly reversing creases | Check the faces and yarn direction, then increase bending resistance or the finish passes slightly | Replay at quarter speed and watch the fold travel |
| Hem responds too quickly to wind | Check density, then drag and reinforcement | Repeat the same wind input and stop it at the same time |
| Cloth behaves like a rigid tube after release | Verify that the free-drop case is running without occupied-sleeve support | Check that the empty cuff flattens and settles |
| A blocked live frame or a failed bake | Check fit and seams, reduce pose changes per frame, review the reported interval and add solver samples | Rerun the same scenario and verify the encoded result |

## Profile and input limits

| Profile field | Meaning |
| --- | --- |
| `name`, `garment`, `body`, `units` | Label, Blender object names and metres (`m`) |
| `density` | Base mass per unit area in kg/m² before the heuristic reinforcements |
| `drag` | Normal-flow coefficient. Increase for a stronger wind response |
| `bend`, `nativeBend` | Bending gains for the live worker and the offline solver. Their step counts and iteration schedules differ. Change them proportionally and retest both |
| `skinFriction`, `clothFriction` | Baseline slip coefficients for contact. The field preset also distinguishes loaded shoulders and sleeve regions |
| `transport` | For a moving, upright upper garment on this rig, damp relative to the moving panel and carry weight through pressure-limited yoke friction. The sample walk enables it automatically |
| `finishPasses`, `limitFoldSpeed` | Optional offline crease broadening and temporal smoothing on the main motion. Zero passes bypass broadening |
| `reinforced` | Non-overlapping half-open vertex index ranges for the live solver. The boundary receives reinforcement automatically |
| `pairedTriangles` | Enable only for deliberately ordered grid cells. In each pair, the first triangle's first and third vertices form the shared diagonal |
| `sleeveEasePercent` | Optional curve for extra circumference on a new pattern before simulation. Omit it for the original dimensions |
| `hoops`, `cuffGroups`, `boundaryLengths` | Tube layout or source groups and an optional approved list of perimeter sizes |

The current live memory layout supports up to 12,288 garment vertices and 24,000 faces, 65,000 body vertices and 130,000 body faces, 38,000 edges, 38,000 hinges, 72,000 longer strips and 256 cross-sections of 4–96 points. Each garment triangle needs area of at least 0.1 mm². Use one connected garment sheet and a closed, consistently wound body. The builder checks the initial fit and rejects an unverified motion. Separate lining meshes, loose buttons, arbitrary multilayer outfits, remeshing during motion and automatic tailoring of an arbitrary download are outside this workflow.
