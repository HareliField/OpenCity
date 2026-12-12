"""Generate body-only test motions on the supplied rig inside a disposable Blender run."""

import bpy, math, numpy as np, sys
from mathutils import Matrix, Vector
from pathlib import Path
from math import pi
import argparse

FLOOR = -0.95032525
SIDES = [("L", 1), ("R", -1)]


def cubic(t, pairs):
    x, y = np.array(pairs).T
    i = np.searchsorted(x, t) - 1
    if i < 0:
        return y[0]
    if i >= len(x) - 1:
        return y[-1]
    u = (t - x[i]) / (x[i + 1] - x[i])

    def slope(k):
        if k == 0 or k == len(x) - 1:
            return 0
        a = (y[k] - y[k - 1]) / (x[k] - x[k - 1])
        b = (y[k + 1] - y[k]) / (x[k + 1] - x[k])
        return 2 * a * b / (a + b) if a * b > 0 else 0

    return (
        y[i]
        + (3 - 2 * u) * u * u * (y[i + 1] - y[i])
        + u * (1 - u) * (x[i + 1] - x[i]) * ((1 - u) * slope(i) - u * slope(i + 1))
    )


def smooth(lo, hi, x):
    t = min(1, max(0, (x - lo) / (hi - lo)))
    return t * t * (3 - 2 * t)


def rot(theta, axis="X"):
    return Matrix.Rotation(math.radians(theta), 3, axis)


class Performer:
    def __init__(self, walking=False):
        scene = self.scene = bpy.context.scene
        scene.frame_set(1)
        rig = self.rig = bpy.data.objects["BodyRig"]
        rig.animation_data_clear()
        body = self.body = bpy.data.objects["Body"]
        rig.hide_set(False)
        rig.hide_viewport = False
        bpy.context.view_layer.objects.active = rig
        rig.select_set(True)
        self.groups = {}
        names = {vg.index: vg.name for vg in body.vertex_groups}
        for v in body.data.vertices:
            k = names[max(v.groups, key=lambda g: g.weight).group]
            self.groups.setdefault(k, []).append(v.index)
        bpy.ops.object.mode_set(mode="EDIT")
        for side, sign in SIDES:
            if walking:
                wrist = rig.data.edit_bones["hand." + side]
                direction = Vector((0.45 * sign, -0.135, -0.88)).normalized()
                joint = rig.data.edit_bones.new("fingers." + side)
                joint.head = wrist.head + direction * 0.097
                joint.tail = wrist.head + direction * 0.144
                joint.parent = wrist
                end = rig.data.edit_bones.new("tips." + side)
                end.head = joint.tail
                end.tail = wrist.head + direction * 0.206
                end.parent = joint
                knee = Vector((0.16 * sign, 0.024, -0.49))
                rig.data.edit_bones["thigh." + side].tail = knee
                rig.data.edit_bones["shin." + side].head = knee
            bone = rig.data.edit_bones.new("ankle." + side)
            bone.head = (0.217 * sign, 0.056, -0.858)
            bone.tail = (0.247 * sign, -0.118, -0.925)
            bone.parent = rig.data.edit_bones["shin." + side]
        bpy.ops.object.mode_set(mode="OBJECT")
        for side, sign in SIDES:
            if walking:
                palm = body.vertex_groups["hand." + side]
                finger = body.vertex_groups.new(name="fingers." + side)
                tips = body.vertex_groups.new(name="tips." + side)
                direction = Vector((0.45 * sign, -0.135, -0.88)).normalized()
                origin = rig.data.bones["hand." + side].head_local
                for i in self.groups["hand." + side]:
                    z = (body.data.vertices[i].co - origin).dot(direction)
                    a = smooth(0.075, 0.113, z)
                    b = smooth(0.127, 0.16, z)
                    base = palm.weight(i)
                    if a > 0:
                        palm.add([i], base * (1 - a), "REPLACE")
                        finger.add([i], base * (a - b), "REPLACE")
                        tips.add([i], base * b, "REPLACE")
            ankle = body.vertex_groups.new(name="ankle." + side)
            shin = body.vertex_groups["shin." + side]
            for i in self.groups["shin." + side]:
                v = body.data.vertices[i]
                w = smooth(0.781, 0.89, -v.co.z)
                if not w:
                    continue
                base = shin.weight(i)
                shin.add([i], base * (1 - w), "REPLACE")
                ankle.add([i], base * w, "REPLACE")
        self.pb = rig.pose.bones
        for bone in self.pb:
            bone.rotation_mode = "QUATERNION"
            bone.matrix_basis = Matrix.Identity(4)
        self.rest = self.get()
        self.basis = {b.name: b.bone.matrix_local.to_3x3() for b in self.pb}
        self.feet = [
            np.array(
                [i for i in self.groups["shin." + side] if self.rest[i, 2] < -0.90]
            )
            for side, _ in SIDES
        ]
        self.heel = [int(ids[self.rest[ids, 1].argmax()]) for ids in self.feet]
        self.toe = [int(ids[self.rest[ids, 1].argmin()]) for ids in self.feet]
        self.axial = sum(
            [
                v
                for k, v in self.groups.items()
                if k in ["pelvis", "spine", "chest", "clavicle.L", "clavicle.R"]
            ],
            [],
        )

    def setRot(self, name, r):
        m = self.basis[name]
        self.pb[name].rotation_quaternion = (m.inverted() @ r @ m).to_quaternion()

    def put(self, v):
        self.pb["pelvis"].location = self.basis["pelvis"].inverted() @ Vector(v)

    def get(self):
        bpy.context.view_layer.update()
        verts = self.body.evaluated_get(
            bpy.context.evaluated_depsgraph_get()
        ).data.vertices
        p = np.empty((len(verts), 3), "f")
        verts.foreach_get("co", p.ravel())
        return p.astype(float)

    def heights(self, p):
        return (
            np.array(
                [
                    p[self.groups[g], 2].min()
                    for g in ["hand.L", "hand.R", "shin.L", "shin.R", "head"]
                ]
            )
            - FLOOR
        )

    def fall(self, t):
        def ev(*pts):
            return cubic(t, pts)

        thigh = ev(
            (0.13, 0),
            (0.36, 8),
            (0.55, 28),
            (0.73, 54),
            (0.91, 91),
            (1.04, 108),
            (1.21, 99),
            (1.45, 104),
            (1.86, 99),
            (2.4, 99),
        )
        shin = ev(
            (0.16, 0),
            (0.45, -4),
            (0.69, 6),
            (0.91, 22),
            (1.015, 45),
            (1.12, 78),
            (1.23, 82),
            (1.33, 77),
            (1.51, 73),
            (1.83, 76),
            (2.08, 74),
        )
        lean = ev(
            (0.13, 0),
            (0.35, 5),
            (0.58, 17),
            (0.74, 29),
            (0.9, 48),
            (1.0, 65),
            (1.127, 90),
            (1.22, 85),
            (1.39, 90.7),
            (1.53, 89.5),
            (1.8, 90.5),
        )
        curl = ev(
            (0.32, 0), (0.68, 7), (0.98, 12), (1.16, 3), (1.29, 7), (1.63, 3), (2.2, 2)
        )
        pelvis = lean + curl
        self.setRot("pelvis", rot(-pelvis))
        self.setRot("spine", rot(curl * 0.6))
        self.setRot("chest", rot(curl * 0.4))
        tuck = ev(
            (0.26, 0), (0.6, 7), (0.94, 17), (1.2, 13), (1.49, -2), (1.85, 0), (2.1, -5)
        )
        self.setRot("head", rot(tuck * 0.44))
        residual = []
        for index, (side, sign) in enumerate(SIDES):
            delay = 0.035 if side == "R" else 0

            def e(*pairs):
                return cubic(t - delay, pairs)

            stretch = e(
                (0.19, 0),
                (0.5, 3.6),
                (0.79, 7),
                (0.99, 5),
                (1.27, -5),
                (1.74, 2),
                (2.1, 1.6),
            )
            thighSide = thigh + sign * stretch
            shinSide = shin + sign * stretch * 0.45
            self.setRot("thigh." + side, rot(pelvis - thighSide))
            ankle = e(
                (0.28, 0),
                (0.59, 0),
                (0.74, -3),
                (0.95, -18),
                (1.03, -44),
                (1.135, -86),
                (1.31, -92),
                (1.56, -93),
                (1.85, -89),
                (2.28, -94),
            )
            self.setRot(
                "ankle." + side,
                rot(ankle + shinSide)
                @ rot(-sign * (8 if index else 14) * smooth(1.08, 1.85, t), "Z"),
            )
            flare = e(
                (0.20, 0),
                (0.48, 11),
                (0.72, 27),
                (1.01, 37),
                (1.24, 41),
                (1.52, 35),
                (2.05, 36),
            ) + sign * 2.4 * smooth(0.54, 1.0, t)
            lift = e(
                (0.23, 0),
                (0.55, 10),
                (0.83, 4),
                (1.04, -18),
                (1.135, -12),
                (1.34, -26),
                (1.55, -22),
                (1.91, -22.5),
            )
            flex = e(
                (0.17, 0),
                (0.53, 14),
                (0.81, 27),
                (1.05, 17),
                (1.19, 30),
                (1.39, 11),
                (1.65, 14),
                (2.14, 6),
            )
            self.setRot("upper_arm." + side, rot(-lift) @ rot(-sign * flare, "Y"))
            # The wrist relaxes and turns on landing rather than retaining the fitting pose.
            twist = e(
                (0.29, 0), (0.77, -9), (1.08, -28), (1.26, 4), (1.55, 28), (1.97, 33)
            )
            relax = e(
                (0.19, 0),
                (0.73, -11),
                (0.98, 16),
                (1.22, -13),
                (1.45, 10),
                (1.74, 7),
                (2.2, 9),
            )
            self.setRot("hand." + side, rot(relax) @ rot(sign * twist, "Z"))
            residual.append((thighSide - shinSide, -flex, twist))

        def adjust(q):
            for i, (side, sign) in enumerate(SIDES):
                self.setRot("shin." + side, rot(residual[i][0] + q[2 + i]))
                self.setRot(
                    "forearm." + side,
                    rot(residual[i][1] + q[i])
                    @ rot(-sign * residual[i][2] * 0.38, (0.55 * sign, 0, -0.82)),
                )
            self.setRot("neck", rot(tuck * 0.56 + q[4]))

        self.put((0, 0, 0))
        q = np.zeros(5)
        adjust(q)
        p = self.get()
        dy0 = self.rest[self.heel[1], 1] - p[self.heel[1], 1]
        dy1 = ev(
            (0.16, 0),
            (0.32, 0.04),
            (0.55, 0.127),
            (0.75, 0.244),
            (0.94, 0.387),
            (1.09, 0.515),
            (1.24, 0.572),
            (1.56, 0.584),
        )
        dy = dy0 + (dy1 - dy0) * smooth(0.42, 0.9, t)
        pad = ev(
            (0.86, 0),
            (1.04, 0.013),
            (1.14, 0.019),
            (1.19, 0.028),
            (1.26, 0.015),
            (1.45, 0.011),
        )
        stand = FLOOR - p[:, 2].min() + pad
        laid = FLOOR - p[self.axial, 2].min() + pad
        dz = stand + (laid - stand) * smooth(1.08, 1.19, t)
        self.put((0, dy, dz))
        x = self.get()
        if t > 1.08:
            gap = self.heights(x)
            alpha = np.array(
                [
                    smooth(1.24, 1.49, t),
                    smooth(1.26, 1.56, t),
                    smooth(1.15, 1.39, t),
                    smooth(1.24, 1.64, t),
                    smooth(1.28, 1.61, t),
                ]
            )
            desired = np.maximum(
                0.00028,
                gap + (np.array([0.0006, 0.001, 0.0005, 0.0005, 0.001]) - gap) * alpha,
            )
            # Solve five disjoint kinematic chains together. The hand and ankle heights
            # refer to skin, not bone endpoints. No cloth coordinates enter this solve.
            for _ in range(6):
                gap = self.heights(x)
                if abs(gap - desired).max() < 0.00006:
                    break
                adjust(q + 0.35)
                y = self.get()
                grad = (self.heights(y) - gap) / 0.35
                q += np.clip(
                    (desired - gap) / np.where(abs(grad) < 1e-6, -0.002, grad), -6, 6
                )
                adjust(q)
                x = self.get()

        return x

    def launch(self, t):
        def e(*pairs):
            return cubic(t, pairs)

        sink = e(
            (0.12, 0),
            (0.52, 1),
            (0.61, 0.94),
            (0.825, 0.015),
            (0.905, 0.04),
            (1.067, 0.29),
            (1.18, 0.235),
            (1.323, 0.075),
            (1.495, 0.95),
            (1.58, 0.94),
            (1.88, 0.19),
            (2.13, 0),
            (2.31, 0.019),
            (2.58, 0),
        )
        lean = e(
            (0.09, 0),
            (0.51, 23),
            (0.83, 1),
            (1.06, 5),
            (1.295, 3),
            (1.507, 21),
            (1.65, 16),
            (2.13, 0),
        )
        self.setRot("pelvis", rot(lean * 0.54))
        self.setRot("spine", rot(lean * 0.26))
        self.setRot("chest", rot(lean * 0.20))
        self.setRot("neck", rot(-lean * 0.17))
        self.setRot("head", rot(-lean * 0.46))
        for side, sign in SIDES:
            self.setRot("thigh." + side, rot(-lean * 0.54 - 51 * sink))
            self.setRot("shin." + side, rot(77 * sink))
            foot = e(
                (0.72, 0), (0.816, 15), (0.948, 25), (1.13, 19), (1.34, 12), (1.435, 0)
            )
            self.setRot("ankle." + side, rot(foot - 26 * sink))

            def ev(*pairs):
                return cubic(t - 0.027 * (sign < 0), pairs)

            swing = ev(
                (0.15, 0),
                (0.5, -16),
                (0.75, 15),
                (0.945, 45),
                (1.05, 49),
                (1.32, 14),
                (1.55, -12),
                (1.94, 6),
                (2.33, 0),
            )
            out = ev((0.2, 0), (0.5, 10), (0.97, 27), (1.22, 18), (1.5, 15), (2.2, 0))
            self.setRot("upper_arm." + side, rot(-swing) @ rot(-sign * out, "Y"))
            self.setRot(
                "forearm." + side,
                rot(
                    -ev(
                        (0.12, 0),
                        (0.45, 6),
                        (0.89, 28),
                        (1.12, 23),
                        (1.62, 9),
                        (2.14, 0),
                    )
                ),
            )
            self.setRot(
                "hand." + side,
                rot(
                    ev(
                        (0.2, 0),
                        (0.58, 8),
                        (0.86, 16),
                        (1.083, -8),
                        (1.34, 3),
                        (1.56, -11),
                        (1.92, 3),
                        (2.2, 0),
                    )
                ),
            )
        self.put((0, 0, 0))
        p = self.get()
        # Keep the front of each planted foot level through the squat.
        dy = np.mean(self.rest[self.toe, 1] - p[self.toe, 1])
        dz = FLOOR - p[:, 2].min()
        torsoMass = {
            "pelvis": 0.145,
            "spine": 0.2,
            "chest": 0.098,
            "neck": 0.014,
            "head": 0.073,
        }
        limbMass = {
            "thigh": 0.1,
            "shin": 0.067,
            "clavicle": 0.012,
            "upper_arm": 0.029,
            "forearm": 0.016,
            "hand": 0.006,
        }
        mass = {
            **torsoMass,
            **{g + "." + s: w for g, w in limbMass.items() for s, _ in SIDES},
        }
        com = sum(w * p[self.groups[g]].mean(0) for g, w in mass.items()) / sum(
            mass.values()
        )
        return np.array([0.0, dy, dz]), com

    def jump(self, t):
        start = 0.810
        end = 1.321
        flight = end - start
        if not hasattr(self, "jumpEnds"):
            self.jumpEnds = [sum(self.launch(v)) for v in [start, end]]
        delta, com = self.launch(t)
        if start < t < end:
            f = (t - start) / flight
            target = (1 - f) * self.jumpEnds[0] + f * self.jumpEnds[1]
            target[2] += 4.905 * (t - start) * (end - t)
            delta = target - com
        self.put(delta)
        return self.get()

    def walk(self, t):
        # Four heel-to-toe steps with a weight shift into the first step and a
        # short gathering step at the end. The ankles, pelvis and chest determine
        # the balance. Garment motion is never sampled here.
        advance = cubic(
            t,
            [
                (0.08, 0),
                (0.40, 0.033),
                (0.82, 0.224),
                (1.06, 0.392),
                (1.45, 0.735),
                (2.05, 1.235),
                (2.58, 1.703),
                (2.98, 1.917),
                (3.19, 1.949),
                (3.54, 1.913),
                (3.86, 1.919),
            ],
        )
        lateral = cubic(
            t,
            [
                (0.09, 0),
                (0.50, -0.07),
                (0.67, -0.058),
                (1.13, 0.044),
                (1.25, 0.047),
                (1.74, -0.042),
                (1.89, -0.039),
                (2.35, 0.043),
                (2.49, 0.037),
                (2.95, -0.033),
                (3.45, -0.008),
                (3.8, -0.012),
            ],
        )
        phase = (t - 0.89) * pi / 0.575
        pace = smooth(0.14, 0.81, t) * (1 - smooth(2.58, 3.27, t))
        ease = smooth(0.08, 0.83, t)
        stance = smooth(0.12, 0.72, t)
        pelvisYaw = -5.3 * math.cos(phase) * pace
        tilt = -3.45 * pace * math.sin(phase)
        incline = 4.6 * pace + smooth(0.08, 0.42, t) * (1 - smooth(0.42, 0.70, t)) * 4.0
        hipTurn = rot(pelvisYaw, "Z") @ rot(tilt, "Y") @ rot(incline * 0.4)
        self.setRot("pelvis", hipTurn)
        chestYaw = (6.8 * math.cos(phase - 0.22)) * pace
        mid = rot(chestYaw * 0.39, "Z") @ rot(incline * 0.7) @ rot(-tilt * 0.18, "Y")
        self.setRot("spine", hipTurn.inverted() @ mid)
        upper = (
            rot(chestYaw, "Z")
            @ rot(incline * 0.83 + 1.7 * ease)
            @ rot(-tilt * 0.34, "Y")
        )
        self.setRot("chest", mid.inverted() @ upper)
        glance = cubic(
            t,
            [(0, 0), (0.67, -5), (1.48, 1), (2.16, 9), (2.88, 6), (3.45, -1), (3.9, 0)],
        )
        goal = rot(glance, "Z") @ rot(
            1.05 * pace + math.sin(phase * 2 - 0.3) * 1.25 * pace
        )
        turn = upper.inverted() @ goal
        self.setRot("neck", Matrix.Identity(3).lerp(turn, 0.54))
        self.setRot("head", Matrix.Identity(3).lerp(turn, 0.46))
        origin = self.pb["pelvis"].bone.head_local
        steps = {
            "L": [(0.395, 0.89, 0.495), (1.547, 2.045, 1.473), (2.694, 3.171, 1.902)],
            "R": [(0.967, 1.469, 0.986), (2.116, 2.613, 1.948)],
        }
        legs = []
        for idx, (side, sign) in enumerate(SIDES):

            def reference(b):
                return self.pb[b + "." + side].bone.head_local.copy()

            hip, knee, ankle = map(reference, ["thigh", "shin", "ankle"])
            x = ankle.x
            travel = 0
            angle = 0
            yaw = 0
            lift = 0
            for rise, land, destination in steps[side]:
                if t < rise - 0.13:
                    break
                u = np.clip((t - rise) / (land - rise), 0.0, 1.0)
                f = u * u * (3 - 2 * u)
                end = destination > 1.87
                stride = destination - travel
                travel += f * stride
                x += (sign * (0.117 if not end else 0.146) - x) * f
                yaw += (-sign * (6 if not end else 2) - yaw) * f
                angle = cubic(
                    t,
                    [
                        (rise - 0.136, 0),
                        (rise, 8 if rise < 0.5 or rise > 2.65 else 22),
                        (rise + 0.125, 24 if rise < 2.65 else 15),
                        (land - 0.08, -2),
                        (land, -7 if not end else -2),
                        (land + 0.105, 0),
                    ],
                )
                lift = (0.044 if rise < 2.65 else 0.036) * math.sin(pi * u) ** 1.35
                if t <= land + 0.105:
                    break
            rotFoot = rot(yaw, "Z") @ rot(angle)
            # Pivot at the ball during push-off, at the heel on arrival.
            pivot = Vector((0.0, -0.176 if angle >= 0 else 0.064, -0.091))
            dy = pivot.y - (rot(angle) @ pivot).y
            target = Vector((x, ankle.y - travel + dy, ankle.z))
            foot = self.rest[self.feet[idx]] - np.array(ankle)
            target.z = FLOOR + lift - float((foot @ np.asarray(rotFoot).T)[:, 2].min())
            H = origin + hipTurn @ (hip - origin) + Vector((lateral, -advance, 0.0))
            thigh = (knee - hip).length
            shin = (ankle - knee).length
            maxD = thigh + shin - 0.0016
            dx, dy = H.x - target.x, H.y - target.y
            dz = target.z - H.z + math.sqrt(max(0.01, maxD * maxD - dx * dx - dy * dy))
            legs.append((H, knee - hip, ankle - knee, target, rotFoot, dz))
        nominal = -0.014 * ease - (0.007 + 0.015 * math.cos(phase) ** 2) * pace
        bound = min(legs[0][-1], legs[1][-1])
        # Smooth minimum avoids a bounce as support changes legs.
        dz = 0.5 * (nominal + bound - math.sqrt((nominal - bound) ** 2 + 0.006**2))
        dz *= smooth(0.0, 0.37, t)
        if hasattr(self, "path"):
            self.path.append(dz)
            return
        dz = self.heightsByFrame[self.scene.frame_current - 1]
        self.put((lateral, -advance, dz))
        for idx, (side, sign) in enumerate(SIDES):
            H, v, w, ankle, rotFoot, _ = legs[idx]
            H.z += dz
            distance = (ankle - H).length
            axis = (ankle - H).normalized()
            pole = Vector((0.19 * sign, -1.0, 0))
            pole = (pole - pole.dot(axis) * axis).normalized()
            d = (v.length_squared - w.length_squared + distance * distance) / (
                2 * distance
            )
            knee = H + axis * d + pole * math.sqrt(max(0.0, v.length_squared - d * d))
            T = v.rotation_difference(knee - H).to_matrix()
            S = w.rotation_difference(ankle - knee).to_matrix()
            blend = smooth(0.0, 0.25, t)
            T = Matrix.Identity(3).lerp(T, blend)
            S = Matrix.Identity(3).lerp(S, blend)
            self.setRot("thigh." + side, hipTurn.inverted() @ T)
            self.setRot("shin." + side, T.inverted() @ S)
            self.setRot("ankle." + side, S.inverted() @ rotFoot)
            # A shoulder leads its wrist on the return swing.
            swing = -sign * 19.5 * math.cos(phase - 0.21) * pace
            spread = -stance * (17.6 + 0.65 * sign) + 1.45 * pace * math.cos(2 * phase)
            relaxed = cubic(
                t,
                [
                    (0.1, 0),
                    (0.61, 7.0),
                    (1.0, 9.0),
                    (2.64, 9.0),
                    (3.2, 12.3),
                    (3.62, 9.0),
                    (3.90, 10.0),
                ],
            )
            elbow = relaxed + 4.6 * pace * (1 - sign * math.cos(phase - 0.53))
            self.setRot("clavicle." + side, rot(0.4 * sign * tilt, "Y"))
            self.setRot(
                "upper_arm." + side,
                rot(-swing + 3.4 * stance) @ rot(-sign * spread, "Y"),
            )
            self.setRot(
                "forearm." + side, rot(-elbow) @ rot(-sign * 1.45 * stance, "Y")
            )
            self.setRot(
                "hand." + side,
                rot(1.9 * stance + 5 * math.sin(phase - 0.4) * pace)
                @ rot(sign * 18 * stance, (0.46 * sign, -0.09, -0.88)),
            )
            grip = stance * (1.0 + 0.13 * pace * math.cos(phase + sign))
            for part, degrees in [("fingers.", 21), ("tips.", 16)]:
                self.setRot(
                    part + side, rot(sign * degrees * grip, (-0.43 * sign, 0.90, -0.11))
                )
        x = self.get()
        if x[:, 2].min() < FLOOR or t < 0.3:
            self.put((lateral, -advance, dz + FLOOR - x[:, 2].min()))
            x = self.get()
        return x

    def frames(self, name):
        data = []
        self.scene.frame_start = 1
        self.scene.frame_end = 117 if name == "walk" else 79
        self.scene.render.fps = 30
        if name == "walk":
            self.path = []
            for i in range(self.scene.frame_end):
                self.walk(i / 30)
            top = np.array(self.path)
            self.heightsByFrame = top.copy()
            for _ in range(14):
                q = self.heightsByFrame
                q[1:-1] = np.minimum(top[1:-1], 0.25 * (q[:-2] + q[2:] + 2 * q[1:-1]))
            del self.path
        for i in range(self.scene.frame_end):
            self.scene.frame_set(i + 1)
            x = getattr(self, name)(i / 30)
            data.append(x)
        return np.array(data)


def capture():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("motion", choices=["walk", "jump", "fall"])
    parser.add_argument("output", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    if args.output.exists():
        raise FileExistsError("Choose a new output")
    performer = Performer(args.motion == "walk")
    poses = performer.frames(args.motion)
    if np.min(poses[:, :, 2]) < FLOOR - 0.00015:
        raise ValueError("Body crosses the floor")
    with args.output.open("xb") as out:
        np.savez(
            out,
            positions=poses,
            pelvis=np.asarray(performer.groups["pelvis"], dtype="i"),
        )


if __name__ == "__main__":
    capture()
