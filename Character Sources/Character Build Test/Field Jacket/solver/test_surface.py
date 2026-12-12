"""Negative controls for the exact jacket, using Blender's built-in NumPy."""

from pathlib import Path
import runpy
import bpy
import numpy as np

root = Path(__file__).resolve().parent
test = runpy.run_path(str(root / "topology.py"))
mesh = bpy.data.objects["Field jacket"].data
rest = np.array([v.co[:] for v in mesh.vertices])
faces = np.array([t.vertices[:] for t in mesh.loop_triangles])
stats = test["check_surface"](rest, faces)
assert stats["boundaries"] == {"opening": 216, "leftCuff": 32, "rightCuff": 32}


def reject(function, *args):
    try:
        function(*args)
    except ValueError:
        return
    raise AssertionError("Damaged cloth passed validation")


# Delete a triangle in the torso, sleeve, collar and at the hem in memory.
for idx in (3301, 4052, 10953, 0):
    reject(test["check_surface"], rest, np.delete(faces, idx, axis=0))
# Two valid endpoints with a collapsed triangle inside the time interval.
p = np.array(
    [
        [[0.0, 0.0, 0.0], [1.0, 0.0, 0.0], [0.0, 1.0, 0.0]],
        [[0.0, 0.0, 0.0], [1.0, 0.0, 0.0], [0.0, -1.0, 0.0]],
    ]
)
reject(test["min_area"], p, np.array([[0, 1, 2]]))
print("Four omissions and a between-frame collapse were rejected.")

# Equal length endpoints can still lose length between samples. A quarter
# turn with linear vertex interpolation contracts the midpoint by sqrt(.5).
limits = runpy.run_path(str(root / "principal.py"))["stretch_limits"]
tri = np.array([[0, 1, 2]])
quarter = np.array(
    [
        [[0.0, 0.0, 0.0], [1.0, 0.0, 0.0], [0.0, 1.0, 0.0]],
        [[0.0, 0.0, 0.0], [0.0, 1.0, 0.0], [-1.0, 0.0, 0.0]],
    ]
)
peaks, lower = limits(quarter[0], tri, quarter)
np.testing.assert_allclose(peaks, 1.0)
assert 0.70 < lower <= np.sqrt(0.5)
stretch = quarter.copy()
stretch[1] = stretch[0] * [1.075, 1.0, 1.0]
peaks, lower = limits(stretch[0], tri, stretch)
np.testing.assert_allclose(peaks, [1.0, 1.075])
np.testing.assert_allclose(lower, 1.0)
print("Directional bounds catch interpolation shrinkage and tensile overload.")
