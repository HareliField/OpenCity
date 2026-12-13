"""Conservative interior-edge collapse for dense, UV-split Scan regions."""
import numpy as np


def trim(points, faces, uv, eligible, max_length, rounds=8):
    """Retain original corners. Protect boundaries, UV cuts and negative flips.

    Each pass considers only edges isolated from the other accepted one-rings.
    The deleted endpoint is replaced by its neighbor without reprojecting UVs.
    """
    for _ in range(rounds):
        edges = faces[:,[0,1,1,2,2,0]].reshape(-1,2)
        edges,count = np.unique(np.sort(edges,1),axis=0,return_counts=True)
        keep = eligible.copy()
        keep[edges[count!=2]] = False
        edges = edges[keep[edges].all(1)]
        a,b = edges.T
        d = np.linalg.norm(points[a]-points[b],axis=1)
        order = np.argsort(d)
        small = order[(d[order]<max_length)&(np.linalg.norm(uv[a[order]]-uv[b[order]],axis=1)<.014)]
        if not len(small): break
        neighbors = [[] for _ in points]
        for i,face in enumerate(faces.tolist()):
            for j in face:
                neighbors[j].append(i)
        seen = np.zeros(len(points),bool)
        pairs = []
        for a,b in edges[small]:
            if seen[a] or seen[b]: continue
            ring = faces[neighbors[a]+neighbors[b]].ravel()
            if seen[ring].any(): continue
            left = set(faces[neighbors[a]].ravel())
            right = set(faces[neighbors[b]].ravel())
            if len(left.intersection(right))!=4: continue
            seen[ring] = True
            pairs.append((a,b))
        if not pairs: break
        remap = np.arange(len(points))
        a,b = np.array(pairs).T
        remap[a] = b
        other = remap[faces]
        def vector(q):
            u,v,w = q.transpose(1,0,2)
            return np.cross(v-u,w-u)
        n = vector(points[faces])
        m = vector(points[other])
        removed = (np.diff(np.sort(other),axis=1)==0).any(1)
        flips = (np.sum(n*m,1)<.42*np.linalg.norm(n,axis=1)*np.linalg.norm(m,axis=1))&~removed
        rejected = np.unique(faces[flips])
        remap[rejected] = rejected
        faces = remap[faces]
        faces = faces[(np.diff(np.sort(faces),axis=1)!=0).all(1)]
    return faces
