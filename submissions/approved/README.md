# Approved originals

Each folder is one reviewed model. Use its folder name as the source ID. See the [review procedure](../README.md#for-reviewers) before adding a file.

| File | Stored information |
| --- | --- |
| `model.glb` | Original binary, tracked with Git LFS. |
| `source.json` | Model ID, title, artist credit, origin, redistribution terms, byte count and SHA-256. |

To retrieve one original, replace `harbor-bench` with the chosen ID and run `git lfs pull --include="submissions/approved/harbor-bench/model.glb"` from the repository root. Verify the digest against the adjacent record before conversion.

Keep this original intact. Put a separate, optimized [game export](../../commonstreet/models/scenery/library/README.md) in the runtime and link it back to this folder. Propose [where to place it](../../commonstreet/world/decorations/README.md) separately.
