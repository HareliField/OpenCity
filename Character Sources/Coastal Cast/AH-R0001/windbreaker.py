"""Ida's open, storm-red windbreaker. Surface positions are in metres, Y up."""
import json
from unittest.mock import patch

import numpy as np

from movement import CACHE, FPS, ROOT, SECONDS, SIDES, Ida
from cast import apply_transform, ramp, rigid, unit
from cutting import bind
import fabric
from swatches import jacket_uv

PRECISION = 124000
SERIAL = ROOT.parent / 'AH-R0101/serial.hpp'


def pattern(rig):
    # Reuse the coastal cast's open set-in block. The front opening, yoke,
    # cuff gather and waist band are fitted in the cut, before settling.
    sheet, _ = bind(rig, True)
    for j, ids in sheet.grid.items():
        q = sheet.v[ids].copy()
        a = np.linspace(0, 2*np.pi, len(ids))
        edge = np.interp(j, [2, 7, 14, 18, 22, 26], [.074, .066, .063, .079, .082, .064])
        for s, row in [(1, slice(0, 6)), (-1, slice(-1, -7, -1))]:
            x = q[row, 0]
            x += (s*edge - x[0])*ramp(5, 0, np.arange(6))
        hem = ramp(10, 2, j)
        q[:, 1] += .025*hem
        width = np.interp(j, [2, 3, 4, 5, 7, 9, 11, 14, 18],
                          [1.156, 1.153, 1.127, 1.099, 1.083, 1.109, 1.046, 1.025, 1.])
        q[:, 0] *= width
        q[:, 2] += (.005*np.cos(a)+.004)*ramp(19, 14, j)*ramp(7, 12, j)
        q[:, 2] += .006*np.cos(a)*hem
        # Only write the two surviving sides of the cut-out armholes.
        # The compact grid folds removed interior indices onto the last edge.
        use = np.ones(len(q), bool)
        if 12 < j < 20:
            use[7:14] = use[27:34] = False
        sheet.v[ids[use]] = q[use]
    # Keep the generous cuff pleats off the high hip in the narrower rest
    # pose. Bias the cut outboard only where the forearm passes the waist.
    for (s, _), hoop in zip(SIDES, sheet.hoops):
        row = np.arange(hoop['rows'])
        ids = hoop['start'] + row[:,None]*hoop['count'] + np.arange(hoop['count'])
        sheet.v[ids,0] += s*.006*ramp(8,12,row)[:,None]*ramp(20,17,row)[:,None]
    return sheet


def encode(samples):
    first = samples[0].astype('f')
    units = np.rint((samples-first)*PRECISION)
    if not np.isfinite(units).all() or np.max(abs(units)) >= 32767:
        raise ValueError('Windbreaker displacement outside packet range')
    return first, units.astype('<i2')


def registration(sheet):
    # The front edges need separate tape islands. Leave ~4 pixels between
    # them so JPEG chroma bleed cannot turn both plackets into one zip.
    ids, f, uv = jacket_uv(sheet)
    uv *= 1024
    for j, row in sheet.grid.items():
        uv[row[0], 0] += 3
        uv[row[-1], 0] -= 3
    if not np.array_equal(ids[f], sheet.f) or len(np.unique(f)) != len(ids):
        raise ValueError('Draw corners do not reconstruct the sewn shell')
    return ids, f, uv/[1024, 1280]


def cuffs(rig, sheet, q, matrices=None):
    clearance, slide, opening = [], [], []
    for i, p in enumerate(q):
        m = matrices[i] if matrices is not None else rig.sample(i/FPS)
        # Measure the material gap in the local chest direction. A camera
        # projection can make these edges appear closed during the turn.
        torso = m[rig.id['Chest'], :3, 0]
        opening.append([(p[row[0]]-p[row[-1]]) @ torso for row in
                        (sheet.grid[2], sheet.grid[10], sheet.grid[16])])
        for k, (s, label) in enumerate(SIDES):
            a, b = apply_transform(rig.arms[s][1:3], m[rig.id['Elbow'+label]])
            axis = unit(b-a)
            r = p[sheet.rims[2+k]] - b
            radial = r - np.outer(r @ axis, axis)
            after = np.roll(radial, -1, axis=0)
            winding = np.arctan2(np.cross(radial, after) @ axis, (radial*after).sum(1)).sum()
            if abs(winding) < np.pi:
                raise ValueError(f'Cuff lost arm {s} in frame {i}')
            clearance.append(np.linalg.norm(radial, axis=1).min())
            slide.append(r.mean(0) @ axis)
    spans = np.round(1000*np.percentile(opening, [0, 50, 100], axis=0), 2).T
    return dict(placketProjectedMinMedianMaxMM=dict(zip(('hem', 'waist', 'chest'), spans.tolist())),
                axisThrough=len(slide), minCuffRadiusMM=1000*min(clearance),
                cuffAlongAxisMM=np.round(1000*np.percentile(slide, [0, 50, 100]), 3).tolist())


def audit(rig, sheet, bodies, faces, q, matrices=None):
    # Accept only the decoded coordinates, including the loop interval.
    def loop(points):
        return np.concatenate([points, points[:1]])
    report = fabric.verify(sheet, loop(bodies), faces, loop(q))
    report.update(cuffs(rig, sheet, q, matrices))
    report['loopStepMM'] = float(1000*np.max(np.linalg.norm(q[-1]-q[0], axis=1)))
    return report


def settle(sheet, driver, faces, raw, spec):
    """Reproject the reach after the native crease and rate passes.

    The two-handed lift pulls the rear armholes taut. Allow local compression
    in the closed gussets instead of stretching the whole panel. Select the
    Lab's 0.894 compression limit in the *projector only* (Sim::limit). The
    main worn solve still uses gravity, skin friction and vented sleeves.
    The swept verifier and acceptance limits are unchanged.
    """
    import ctypes as C
    import tempfile
    from pathlib import Path

    native = fabric.native
    ptr = native['ptr']
    cut, tri = fabric.z_up(sheet.v), sheet.f
    edges = native['links'](tri)[0]
    start = [len(cut), ptr(cut), len(tri), ptr(tri)]
    flags = [*native['material_flags'](spec), '-DFABRIC_DROP=1',
             '-DFABRIC_AIR=1', '-DFABRIC_FLOOR=0']
    q = fabric.z_up(raw)
    poses = fabric.z_up(driver)
    # Start the return only once both forearms are nearly at rest. At
    # fifteen frames out they are still more than 10 cm from their marks.
    q[-10:] += ramp(0, 9, np.arange(10))[:,None,None]*(q[:1]-q[-10:])
    with tempfile.TemporaryDirectory() as tmp:
        project = native['compile_lib'](tmp, 'project', flags)
        damp = C.CDLL(str(Path(tmp)/'project.dylib')).damp
        damp.restype = C.c_double

        def constrain(lo, hi, iterations):
            project(*start, len(poses[0]), ptr(poses[lo:hi]), len(faces), ptr(faces),
                    len(edges), ptr(edges), hi-lo, ptr(q[lo:hi]), C.c_double(1.053), iterations)

        constrain(0, len(q), 148)
        # Around the change of grip the creases reverse under the arms.
        # As in the Lab walk, damp the material directions in those windows
        # and reapply both contacts and principal strain on each pass.
        for lo, hi, passes in [(70, 87, 4), (90, 103, 4), (122, 135, 8)]:
            for _ in range(passes):
                damp(*start, hi-lo, ptr(q[lo:hi]), C.c_double(.146), 8)
                constrain(lo, hi, 4)
    return fabric.y_up(q)


def bake(rig):
    from collisions import Contacts
    from lining import bodies
    sheet = pattern(rig)
    driver, faces = bodies(rig)
    spec = fabric.profile('Ida / weathered nylon', sheet, sheet.hoops,
                          density=.205, nativeBend=.014, skinFriction=.415)
    check = Contacts()
    for name, p, f in [('self', sheet.v, sheet.f), ('lining', driver[0], faces)]:
        hit = check.pairs(sheet.v, sheet.f, p, f, name == 'self', eps=.0015)
        if hit.any():
            raise ValueError((name, hit.sum(), sheet.f[hit>0][:5]))
    native = fabric.native
    compile_lib = native['compile_lib']

    def single(tmp, name, defines=()):
        flags = ['-include', str(SERIAL)] if name in ('project', 'broaden') else []
        return compile_lib(tmp, name, [*defines, *flags])

    CACHE.mkdir(exist_ok=True, parents=True)
    with patch.dict(native, compile_lib=single), patch.dict(native['simulate'].__globals__, compile_lib=single):
        raw = fabric.bake(sheet, driver, faces, FPS, spec)
        np.save(CACHE/'loose.npy', raw)
        track = settle(sheet, driver, faces, raw, spec)
        first, delta = encode(track)
        report = audit(rig, sheet, driver, faces, (first+delta/PRECISION).astype('f'))
    (CACHE/'verify.json').write_text(json.dumps(report, indent=2)+'\n')
    if not report['passed']:
        raise ValueError(report)
    np.save(CACHE/'drape.npy', track)
    return report


def shell_print(photo):
    """Cut grain, abrasion and fading from Ida's costume sheet in material space."""
    import cv2
    from PIL import ImageDraw
    from swatches import tile, weave
    cv2.setNumThreads(1)
    if photo.shape != (941, 1672, 3):
        raise ValueError('Check registration against References/outfit.png')

    # Red cloth only. Reject any sample from the exposed neckline, hardware,
    # hands or studio. Attenuate broad lighting gradients on the source folds.
    def stock(u, v):
        q = cv2.remap(photo, np.asarray(u, 'f'), np.asarray(v, 'f'), cv2.INTER_LINEAR)
        r, g, b = q.astype('f').transpose(2,0,1)
        mask = (r < 1.45*g) | (r < 1.32*b)
        q[mask] = tile(photo[276:350, 881:917], q.shape[1], q.shape[0])[mask]
        shade = cv2.GaussianBlur(q[:,:,0].astype('f'), (0,0), 13)
        gain = np.clip((142/np.maximum(shade, 48))**.62, .77, 1.61)
        return np.clip(q*gain[...,None], 0, 255).astype('uint8')

    canvas = tile(photo[262:411, 879:963], 1024, 1280)
    y, x = np.indices((498, 1024))
    # The left front is a clearer view of the pocket construction. Register
    # the opposite welt from a neighbouring piece, leaving the trim separate.
    u = abs(x-512)
    h = np.interp(y, [0, 30, 89, 184, 299, 435, 476], [152, 175, 208, 266, 353, 451, 478])
    inner = np.interp(h, [152, 211, 276, 329, 413, 478], [326, 330, 349, 362, 361, 349])
    side = np.interp(h, [152, 211, 285, 357, 441, 478], [311, 292, 281, 265, 258, 266])
    outer = inner + (side-inner)*np.minimum(1, u/185)
    front = stock(outer + np.where(x>512, 3*np.sin(.045*y), 0), h)
    # The folded facing is real geometry. Leave only the yoke underneath.
    plain = stock(918 + 44*np.sin(.025*x), 280 + .38*y)
    blend = (ramp(106, 149, y)*ramp(209, 165, u))[:,:,None]
    canvas[:498] = front*blend + plain*(1-blend)

    back = (x-12+500)%1000-500
    h = np.interp(y, [0, 50, 120, 288, 435, 476], [194, 227, 249, 344, 443, 463])
    width = np.interp(h, [194, 308, 443], [58, 76, 104])
    rear = stock(919-back*(width/196), h)
    # Continue the waistband under both side seams.
    hem = np.interp(y, [382, 435, 476], [399, 443, 463])
    rib = stock(878+98*np.sin(.012*x)**2, hem)
    blend = ramp(215, 168, abs(back))[:,:,None]
    canvas[:498] = rear*blend + canvas[:498]*(1-blend)
    blend = (ramp(381, 438, y)*ramp(138, 192, u)*ramp(138, 192, abs(back)))[:,:,None]
    canvas[:498] = rib*blend + canvas[:498]*(1-blend)
    # Use the macro placket to carry thread and wear continuously on the zip.
    tape = cv2.resize(photo[14:180, 1346:1392], (20, 457), interpolation=cv2.INTER_AREA)
    canvas[28:485, 515:535] = tape
    canvas[28:485, 490:510] = tape[:,::-1]

    for k, side in enumerate([1, -1]):
        y, x = np.indices((504, 512))
        h = np.interp(y, [0, 64, 180, 290, 402, 472, 497],
                      [208, 230, 278, 339, 388, 423, 444])
        m = np.interp(h, [208, 245, 314, 353, 392, 428, 444],
                      [462, 482, 511, 531, 550, 566, 570] if side>0 else
                      [260, 246, 212, 188, 156, 134, 128])
        span = np.interp(h, [208, 249, 300, 381, 412, 438], [5, 15, 24, 26, 22, 11])
        a = 2*np.pi*(x-8)/480
        u = m+side*span*np.cos(a)
        v = h-.48*span*np.cos(a)
        arm = stock(u, v)
        canvas[520:1024, k*512:(k+1)*512] = arm

    # Folded hood and its two facings occupy their own islands.
    # The hood attachment narrows as it rounds the neck. Register each
    # source row inside that red silhouette, including the tucked corners.
    y, x = np.indices((232,400))
    h = 157+85*y/231
    radius = np.interp(h, [157,165,181,212,242], [31,54,74,68,37])
    canvas[1032:1264, 8:408] = stock(920+radius*(x/199.5-1), h)
    y, x = np.indices((232,178))
    canvas[1032:1264, 420:598] = stock(293+49*x/177, 162+53*y/231)
    out = weave(canvas, 2.91, .047)
    d = ImageDraw.Draw(out)

    def seam(x, y0, y1):
        d.line((x,y0,x,y1), fill=(92,33,39), width=3)
        for j in range(y0, y1, 5):
            d.line((x+2,j,x+2,j+2), fill=(189,99,96))
            d.line((x-3,j,x-3,j+2), fill=(163,77,74))

    for x in [262, 762]:
        seam(x, 295, 442)
    for x in [498, 526]:
        seam(x, 38, 476)
    for x in [509, 515]:
        d.line((x,32,x,476), fill=(78,44,41), width=4)
        for j in range(42, 476, 4):
            d.line((x,j,x+(-2 if x<512 else 2),j+1), fill=(165,124,104), width=2)
    for dx in [0, 512]:
        seam(dx+245, 524, 982)
        for y in [970, 974, 988, 1013]:
            d.line((dx+3,y,dx+503,y), fill=(103,41,41), width=2)
    for i, colour in enumerate([(60,41,38), (128,106,95), (222,207,184),
                                (154,135,120), (80,62,54), (175,48,49)]):
        d.rectangle((818,1040+36*i,1008,1074+36*i), fill=colour)
    return out


def normalize(a):
    return a / np.maximum(1.e-10, np.linalg.norm(a, axis=-1, keepdims=True))


class Trim:
    """Pressed and stitched decorations follow material coordinates on the bake."""

    def __init__(self, sheet, track):
        self.sheet, self.track = sheet, track
        ids, f, uv = registration(sheet)
        self.positions = [track[:,ids]]
        self.faces = [f]
        self.tex = [uv]
        self.count = len(ids)

    def strip(self, rows, uv, close=False):
        from cast import Panel
        q = np.stack(rows, axis=1)
        n, h, w, _ = q.shape
        grid = self.count + np.arange(w*h).reshape(h,w)
        surface = Panel()
        for a, b in zip(grid, grid[1:]):
            surface.join(a, b, close)
        self.positions.append(q.reshape(n, -1, 3))
        self.faces.append(np.asarray(surface.f, dtype='i'))
        self.tex.append(np.asarray(uv).reshape(-1, 2)/[1024, 1280])
        self.count += w*h

    def frame(self, x, y):
        # Use the very same triangle split as the front panel.
        i, j = int(x), int(y)
        a, b = x-i, y-j
        p, q = self.track[:,self.sheet.grid[j][i:i+2]].transpose(1,0,2)
        r, s = self.track[:,self.sheet.grid[j+1][i:i+2]].transpose(1,0,2)
        dx, dy = (q-p, s-q) if a>b else (s-r, r-p)
        normal = normalize(np.cross(dx, dy))
        tangent = normalize(dx)
        return p + a*dx + b*dy, tangent, np.cross(normal, tangent), normal

    def hood(self):
        # The centre fold hangs low on the back and rolls under at the edge.
        rows, tex = [], []
        u = np.linspace(1, -1, 13)
        for j in range(11):
            f = j/10
            p = self.track[:,self.sheet.grid[26-j][14:27]].copy()
            fullness = np.sin(np.pi*f)
            p[:,:,0] += .012*fullness*u
            p[:,:,0] += .009*ramp(.45, 0, f)*u**5
            p[:,:,1] += .032*f**2*u**2 + .005*fullness*np.sin(9*u+f)
            p[:,:,2] -= .005+(.031-.015*u**2)*fullness+.016*f*f + .004*fullness*np.cos(14*u+2*f)
            rows.append(p)
            tex.append(np.stack([207-186*u, np.full_like(u, 1045+211*f)],1))
        self.strip(rows, tex)

        for s in [1, -1]:
            rows, tex = [], []
            ids = [self.sheet.grid[j][0 if s>0 else -1] for j in range(19, 27)]
            u = np.linspace(0, 1, len(ids))
            # The open front may turn over and close on itself during the
            # lift. Carry each lapel on the two adjacent columns, following
            # their changing tangent and normal through the fold.
            edge = self.track[:,ids]
            bands = [self.track[:,[self.sheet.grid[j][k if s>0 else -1-k]
                                  for j in range(19,27)]] for k in range(3)]
            for d in [0, .16, .52, .89, 1]:
                across = 1.00*d*(.22+.78*np.sin(np.pi*u)**.74)
                p = bands[0]+(bands[1]-bands[0])*np.minimum(1,across)[:,None]
                p += (bands[2]-bands[1])*np.maximum(0,across-1)[:,None]
                along = normalize(np.gradient(edge, axis=1))
                normal = normalize(np.cross(bands[2]-edge, along))*s
                # Turn both ends into the placket instead of leaving the
                # top of a 7 mm fold suspended above the collar edge.
                taper = ramp(0, .23, u)*ramp(1, .66, u)
                lift = .00082 + .00025*d + taper*(.002+.005*np.sin(np.pi*d)+.004*d)
                p += normal*lift[:,None]
                p -= along*(.004*d*np.sin(np.pi*u)+.00048*ramp(.76, 1, u))[:,None]
                rows.append(p)
                tex.append(np.stack([np.full_like(u, 428+160*d), 1250-208*u],1))
            self.strip(rows, tex)

    def fastenings(self):
        # Rolled dark rims, weathered nickel and a recessed centre.
        a = np.arange(10)*np.pi/5
        for x, y in [(.48, 2.56), (.48, 5.27), (.48, 7.93), (.48, 15.3),
                     (39.52, 2.56), (39.52, 7.93), (39.52, 15.3)]:
            p, right, up, n = self.frame(x, y)
            circle = np.cos(a)[:,None]*right[:,None] + np.sin(a)[:,None]*up[:,None]
            rows, tex = [], []
            for i, (r, h) in enumerate([(6.2, 1.4), (6.5, 2.6), (5.2, 3.6), (3.8, 3.2), (.19, 2.2)]):
                rows.append((p+.001*h*n)[:,None]+.001*r*circle)
                tex.append(np.stack([840+21*np.cos(a), 1057+36*i+6*np.sin(a)],1))
            self.strip(rows, tex, True)

        # Frayed crimson pull below the lower press stud.
        p, right, up, n = self.frame(.17, 2.36)
        rows, tex = [], []
        a = np.arange(5)*2*np.pi/5
        path = [(0,0), (-1,5), (-3,10), (-2,13), (1,14), (3,11), (2,7),
                (4,5), (6,8), (6,13), (4,19), (6,26), (4,31), (6,36)]
        # Let the free end tend toward gravity below the seam.
        line = np.stack([p+.004*n+.001*x*right-.001*y*(.31*up+[0,.69,0])
                         for x, y in path], axis=1)
        along = np.gradient(line, axis=1)
        across = normalize(np.cross(along, n[:,None]))
        front = normalize(np.cross(across, along))
        for i, v in enumerate(line.transpose(1,0,2)):
            tube = np.cos(a)[:,None]*across[:,i,None]+np.sin(a)[:,None]*front[:,i,None]
            rows.append(v[:,None]+.00072*tube)
            tex.append(np.stack([841+17*np.cos(a+.25), 1228+i*1.50+4*np.sin(a)],1))
        self.strip(rows, tex, True)

    def output(self):
        self.hood()
        self.fastenings()
        return np.concatenate(self.positions, axis=1), np.vstack(self.faces), np.vstack(self.tex)


def trim_sweep(sheet, driver, faces, q, triangles):
    """Sweep non-adjacent trim contacts over the decoded linear intervals.

    Hardware and folded facings are surface attachments. Test intersections
    at 1 micrometre, separately from the 1 mm margin on the moving cloth.
    """
    from collisions import Contacts
    test = Contacts()
    trim = triangles[len(sheet.f):]
    core = triangles[:len(sheet.f)]
    probes = [('lining', driver, faces), ('shell', q, core), ('self', q, trim)]
    report = dict(triangles=len(trim), intervals=len(q), marginMM=.001)
    for name, vertices, f in probes:
        failed = []
        for j in range(len(q)):
            result = test.sweep(q[j-1], q[j], trim, vertices[j-1], vertices[j], f, name == 'self')
            if result[1]:
                failed.append([j, int(result[1]), int(result[3]), int(result[4])])
        report[name] = dict(unclearedPairs=sum(r[1] for r in failed), examples=failed[:5])
    report['passed'] = all(report[name]['unclearedPairs']==0 for name, _, _ in probes)
    return report


def delivery(glb_path, packet_path):
    """Check the packed GLB plus jacket cache independently of scratch arrays."""
    import hashlib
    from pathlib import Path
    from movement import GLB, ORIGIN, basket, pelvis, pressure, squeeze, skin
    from lining import collider

    rig = Ida()
    sheet = pattern(rig)
    inner, faces, weights = collider(rig)
    glb = GLB(Path(glb_path))
    node = next(n for n in glb.data['nodes'] if n['name'] == 'Windbreaker')
    m = glb.mesh(node['mesh'])
    ctl = node['extras']
    packet = Path(packet_path).read_bytes()
    tag = int.from_bytes(hashlib.sha256(packet[4:]).digest()[:4], 'little')
    if tag != int.from_bytes(packet[:4], 'little') or tag != ctl['tag']:
        raise ValueError('Jacket packet does not match this actor')
    if ctl['hz'] != FPS or len(ctl['frames']) != FPS*SECONDS or ctl['units'] != PRECISION:
        raise ValueError('Jacket and driver clocks or units differ')
    if ctl['order'] != list(rig.controls(0)):
        raise ValueError('Missing or reordered motion controls')
    matrices = []
    for j, row in enumerate(ctl['frames']):
        keys = rig.controls(j/FPS)
        expected = np.array([keys[k] for k in ctl['order']]).ravel()
        np.testing.assert_allclose(row, expected, atol=6.e-8, rtol=0.)
        np.testing.assert_allclose(ctl['basket'][j], basket(j/FPS)-ORIGIN, atol=6.e-8, rtol=0.)
        np.testing.assert_allclose(ctl['pelvis'][j], pelvis(j/FPS), atol=6.e-8, rtol=0.)
        np.testing.assert_allclose(ctl['pressure'][j], pressure(j/FPS), atol=6.e-8, rtol=0.)
        np.testing.assert_allclose(ctl['squeeze'][j], squeeze(j/FPS), atol=6.e-8, rtol=0.)

        # Rebuild the collision surface from the seven-decimal delivered
        # channels, including the pelvis transfer under the loaded basket.
        angles = dict(zip(ctl['order'], np.asarray(row).reshape(-1, 3)))
        matrices.append(rig.shifted(angles, ctl['pelvis'][j]))
    driver = np.array([skin(inner, weights, m) for m in matrices])
    fabric.adapter['check_body'](driver[0], faces)
    delta = np.frombuffer(packet, '<i2', offset=4).reshape(len(driver), len(m['POSITION']), 3)
    q = (m['POSITION'] + delta/ctl['units']).astype('f')
    ids, tri, uv = registration(sheet)
    np.testing.assert_array_equal(q[:,ids], q[:,:len(ids)])
    np.testing.assert_array_equal(m['tri'][:len(tri)], tri)
    np.testing.assert_allclose(m['TEXCOORD_0'][:len(ids)], uv, atol=1.e-7)
    a, b, c = m['TEXCOORD_0'][m['tri']].transpose(1,0,2)
    determinants = (b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(b[:,1]-a[:,1])
    bad_uv = int(np.count_nonzero(np.abs(determinants) < 1.e-12))
    report = audit(rig, sheet, driver, faces, q[:,:len(sheet.v)], matrices)
    trim = trim_sweep(sheet, driver, faces, q, m['tri'])
    report.update(glb=glb.sha, cache=hashlib.sha256(packet).hexdigest(),
                  seamCopies=len(ids)-len(sheet.v), degenerateUV=bad_uv, trim=trim)
    report['passed'] = report['passed'] and trim['passed'] and bad_uv == 0
    return report


def export(model, rig, photo, details):
    sheet = pattern(rig)
    q, tri, uv = Trim(sheet, np.load(CACHE/'drape.npy')).output()
    first, delta = encode(q)
    material = model.material('Weathered brick nylon', (252,248,245), .66, model.tex(shell_print(photo)))
    details.update(units=PRECISION, anchor=int(sheet.grid[15][0]))
    model.mesh('Windbreaker', first, tri, rigid(len(first), 1), material, uv, extra=details)
    return delta.tobytes()


if __name__ == '__main__':
    import sys
    from movement import OUT
    if sys.argv[1:] == ['--verify']:
        receipt = delivery(OUT/'ida.glb', OUT/'jacket.bin')
        print(json.dumps(receipt, indent=2))
        if not receipt['passed']:
            raise SystemExit(1)
    elif len(sys.argv) == 1:
        print(bake(Ida()))
    else:
        raise SystemExit('Expected --verify or no arguments')
