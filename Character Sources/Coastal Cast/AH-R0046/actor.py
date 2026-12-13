"""Miro Quade. One fitted rest pose, two planted feet, a quiet shop-floor take."""
from pathlib import Path
import sys

import numpy as np

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / 'tools'))
from cast import GLB, GAME, Skeleton, center, unit, ramp, skin, compact, apply_transform

OUT = GAME / 'assets/residents/coastal-cast' / ROOT.name
FPS, DURATION = 24, 6
SIDES = ((1, 'L'), (-1, 'R'))
DIGITS = ('Thumb', 'Index', 'Middle', 'Ring', 'Little')


def section(v, height, tol=.009):
    return v[abs(v[:, 1] - height) < tol]


def base():
    src = GLB(ROOT / 'source.glb')
    v, n, uv, faces = src.body()
    v -= [0, .024, 0]
    v *= 1.695 / 1.80
    v[:, 1] += .026
    foot = v[v[:, 1] < .062, 2]
    if (foot.max() + foot.min()) < 0:
        v[:, [0, 2]] *= -1
        n[:, [0, 2]] *= -1
    return src, v, n, uv, faces


def take(t):
    # Pause over the card, follow two lines of small print, then lower.
    def hold(a, b, c, d):
        return ramp(a, b, t) * ramp(d, c, t)
    raise_arm = hold(.55, 1.93, 3.46, 4.63)
    count = hold(2.01, 2.36, 2.45, 2.74) + .7*hold(2.80, 3.13, 3.18, 3.5)
    read = hold(.84, 1.88, 3.10, 4.20)
    breath = 1 - np.cos(t * np.pi / 3)
    turn = hold(.03, .72, 2.12, 3.49)
    return {
        'Waist': [.08*read, -.028*turn, .016*read],
        'Chest': [-.006*breath + .058*read, -.055*turn, .015*turn],
        'ClavicleR': [-.05*raise_arm, .07*raise_arm, -.022*raise_arm],
        'ArmR': [-1.148*raise_arm, -.060*raise_arm, .065*raise_arm],
        'ElbowR': [-.32*raise_arm-.020*count, -.015*raise_arm, .10*raise_arm],
        'HandR': [.061*raise_arm-.020*count, -.03*raise_arm, -.028*count],
        'ArmL': [.065*read, -.02*turn,  .014*read],
        'ElbowL': [-.085*read, .06*turn, .013*read],
        'HandL': [.025*turn, -.07*read, -.03*read],
        'Neck': [.078*read, -.052*turn, -.023*turn],
        'Head': [.28*read+.023*count, -.14*turn-.088*raise_arm, -.035*read],
        'IndexR1': [-.03*count, 0, -.17*raise_arm],
        'IndexR2': [0, 0, -.22*raise_arm],
        'IndexR3': [0, 0, -.11*raise_arm],
    }


class Miro(Skeleton):
    """Mesh-specific landmarks in metres, +Y up, Miro facing +Z."""
    def __init__(self, v):
        super().__init__()
        self.bone('Root', 'Cast', np.zeros(3))
        self.bone('Zip', 'Root', np.zeros(3))
        self.bone('Pelvis', 'Root', np.array([0, .894, -.036]))
        self.bone('Waist', 'Pelvis', np.array([0, 1.022, -.022]))
        self.bone('Chest', 'Waist', np.array([0, 1.192, -.042]))
        self.bone('Neck', 'Chest', np.array([0, 1.414, -.057]))
        self.bone('Head', 'Neck', np.array([0, 1.492, -.026]))
        self.bone('Puff', 'Head', np.array([0, 1.663, -.035]))
        self.bone('Jaw', 'Head', np.array([0, 1.53, .018]))
        self.arms, self.legs = {}, {}
        for s, label in SIDES:
            self.bone('Eye'+label, 'Head', np.array([s*.033, 1.566, .06]))
            leg = v[(v[:, 0]*s > .01) & (v[:, 0]*s < .21)]
            knee, ankle = (center(section(leg, h)) for h in [.505, .12])
            foot = leg[leg[:, 1] < .055]
            toe = center(foot[foot[:, 2] > .058])
            ankle[2] = foot[:, 2].min() + .052
            self.legs[s] = np.array([[s*.091, .89, -.036], knee, ankle, toe])
            for bone, parent, point in zip(['Hip','Knee','Ankle','Toe'], ['Pelvis','Hip'+label,'Knee'+label,'Ankle'+label], self.legs[s]):
                self.bone(bone+label, parent, point)
            arm = v[v[:, 0]*s > .224]
            elbow, wrist = [center(section(arm, h, .007)) for h in [1.081, .902]]
            sh = np.array([s*.176, 1.317, -.049])
            tip = np.array([s*.445, .743, -.005])
            self.arms[s] = np.stack([sh, elbow, wrist, tip])
            self.bone('Clavicle'+label, 'Chest', np.array([s*.066, 1.338, -.05]))
            self.bone('Arm'+label, 'Clavicle'+label, sh)
            self.bone('Elbow'+label, 'Arm'+label, elbow)
            self.bone('Hand'+label, 'Elbow'+label, wrist)
            # Metacarpophalangeal joints and two hinges per finger.
            for name, start, end in zip(DIGITS,
                    [(437,880,31),(441,833,7),(427,826,-3),(413,828,-14),(399,834,-25)],
                    [(477,842,55),(465,763,9),(445,743,-4),(419,750,-16),(398,768,-25)]):
                prev = 'Hand'+label
                for i, amount in enumerate([0, .45, .75], 1):
                    joint = name+label+str(i)
                    p = (np.array(start)*(1-amount) + np.array(end)*amount) * [s, 1, 1] / 1000
                    self.bone(joint, prev, p)
                    prev = joint
        self.bind()

    def relaxed(self):
        # Rotate each limb onto its own hanging axis, without baking a twist into the elbow.
        pose = {}
        for s, label in SIDES:
            sh, el, wr, tip = self.arms[s]
            up, fore = unit(el-sh), unit(wr-el)
            ang = np.arctan2(up[0], -up[1])
            pose['Arm'+label] = [.075 if s>0 else .001, 0, s*.274-ang]
            pose['Elbow'+label] = [-.160 if s>0 else -.236, 0, ang - np.arctan2(fore[0], -fore[1]) - s*.187]
        return pose

    def hand_weights(self, v):
        w = np.zeros((len(v), len(self.nodes)))
        for s, label in SIDES:
            mask = np.flatnonzero(s*v[:, 0] > 0)
            ids = [self.id[name+label+str(i)] for name in DIGITS for i in range(1, 4)]
            d = v[mask, None] - self.points[ids]
            scores = np.exp(-.5*np.sum((d/[.008, .013, .009])**2, axis=2))
            x, y, z = v[mask].T
            active = np.maximum(ramp(.852, .819, y), ramp(.422, .46, x*s)*ramp(.02, .04, z))
            w[mask, self.id['Hand'+label]] = 1-active
            w[np.ix_(mask, ids)] = active[:, None] * scores / scores.sum(1)[:, None]
        return compact(w)

    def hang(self, v, n):
        # First place the two wrists. Rotate each hand about its own wrist, then
        # curl the long fingers. Keep all original visible corners and UVs.
        select = np.flatnonzero((abs(v[:, 0]) > .31) & (v[:, 1] < .975))
        weights = self.hand_weights(v[select])
        pose = self.relaxed()
        forearm = self.pose(pose)
        for s, label in SIDES:
            idx = self.id['Hand'+label]
            hand = forearm[idx]
            sh, el, wr, tip = self.arms[s]
            axis = hand[:3, :3] @ unit(tip-wr)
            from cast import rotation
            q = rotation(-.13, -1.17*s, -.01*s) @ rotation(z=-np.arctan2(axis[0], -axis[1]))
            p = apply_transform(wr, hand)
            for name in ['Hand'+label] + [d+label+str(i) for d in DIGITS for i in range(1, 4)]:
                m = forearm[self.id[name]]
                m[:3, :3] = q @ m[:3, :3]
                m[:3, 3] = p + q @ (m[:3, 3]-p)
            self.arms[s] = np.array([sh, apply_transform(el, forearm[self.id['Arm'+label]]), p,
                                      apply_transform(tip, forearm[idx])])
        for i, m in enumerate(forearm):
            self.points[i] = apply_transform(self.points[i], m)
            if i:
                self.nodes[i]['translation'] = (self.points[i]-self.points[self.parent[i]]).tolist()
        self.bind()
        curl = {d+label+str(i): [0, 0, -s*val*(.8+.16*j)] for j, d in enumerate(DIGITS[1:])
                for s, label in SIDES for i, val in enumerate([.23,.31,.16],1)}
        arc = self.pose(curl)
        v[select] = skin(v[select], weights, arc @ forearm)
        n[select] = skin(n[select], weights, arc @ forearm, direction=True)
        for i, m in enumerate(arc):
            self.points[i] = apply_transform(self.points[i], m)
            if i:
                self.nodes[i]['translation'] = (self.points[i]-self.points[self.parent[i]]).tolist()
        self.bind()
        return select, weights
