"""Sample only garment regions of Miro's canonical workwear photograph."""
from PIL import Image, ImageDraw
import numpy as np
import cv2

from actor import ROOT

cv2.setNumThreads(1)


def photograph():
    return np.asarray(Image.open(ROOT/'References/casting.jpg').convert('RGB'))


def tile(sample, width, height):
    h, w, _ = sample.shape
    both = np.concatenate([sample, sample[:,::-1]], axis=1)
    return np.tile(np.concatenate([both, both[::-1]]), (1+height//(h*2), 1+width//(w*2), 1))[:height,:width]


def weave(a, pitch, amount=.09):
    y, x = np.indices(a.shape[:2], dtype='f')
    noise = np.random.default_rng(46).normal(0, .038, x.shape)
    value = 1 + noise + amount*np.sin(pitch*(x-.65*y))
    return Image.fromarray(np.clip(a*value[...,None],0,255).astype('uint8'))


def denim_atlas():
    photo = photograph()
    canvas = tile(photo[390:453,397:468],1024,1024)
    # Re-map the two plackets separately so the partly open jacket does not
    # carry a second, painted sweater through its opening. Exclude the old token.
    j, i = np.indices((490,1024), dtype='f')
    y = np.clip(j+277,322,755)
    right = np.sign(i-512)
    w = abs(i-512)
    edge = np.interp(y,[300,356,399,530,580,740],[61,55,30,10,7,5])
    x = 515+right*(edge+(158-edge)*w/157)
    fabric = cv2.remap(photo, x.astype('f'), y.astype('f'), cv2.INTER_LINEAR)
    mask = (w<161)&(y>np.interp(w,[0,88,133,157],[387,336,356,378]))&~((y>572)&(y<678)&(w<21))
    canvas[:490][mask] = fabric[mask]
    # A rear yoke, top-stitched seams, hem facing and a central antique zipper.
    img = Image.fromarray(canvas)
    d = ImageDraw.Draw(img)
    def piping(a,b):
        x,y = a
        u,v = b
        dx,dy = (2,0) if x==u else (0,2)
        d.line((x,y,u,v), (42,45,53),width=5)
        d.line((x+dx,y+dy,u+dx,v+dy), (109,105,104),width=1)
        for j in range(0,max(abs(u-x),abs(v-y)),6):
            if dx: d.line((x+1,y+j,x+1,y+j+3),(156,139,108))
            else: d.line((x+j,y+1,x+j+3,y+1),(156,139,108))
    for a,b in [(0,352),(672,1023)]:
        for y in [174,181,438,443,478]: piping((a,y),(b,y))
    for x in [226,237,787,798,507,517]:
        piping((x,108 if x<500 or x>525 else 8),(x,480))
    d.rectangle([508,0,516,482],fill=(44,39,35))
    for y in range(0,482,4):
        d.line((509,y,512,y+1),fill=(176,153,123))
        d.line((512,y+2,515,y+2),fill=(151,133,108))
    # Back centre, yoke and waistband follow the matched rear outfit.
    views = np.asarray(Image.open(ROOT/'References/outfit.png').convert('RGB'))
    panel = np.array(img)
    region = (i-12+500)%1000-500
    back_y = np.interp(j,[0,72,159,430,476],[191,214,252,444,469])
    back_x = 675 + region*.505
    back = cv2.remap(views,back_x.astype('f'),back_y.astype('f'),cv2.INTER_LINEAR)
    mask = (abs(region)<178)&(j>np.interp(abs(region),[0,104,178],[15,72,113]))
    panel[:490][mask] = back[mask]
    # The photographed collar is replaced by its folded 3D counterpart.
    front = abs(i-512)
    mask = (j<np.interp(front,[0,40,110],[112,112,104]))&(front>6)&(front<119)
    panel[:490][mask] = tile(photo[390:453,397:468],1024,490)[mask]
    img = Image.fromarray(panel)
    # Isolate both sleeve panels by sampling along the photographed sleeve axis.
    canvas = np.array(img)
    t, q = np.indices((504,512), dtype='f')
    for s in (1,-1):
        sy = 406+np.clip(t/490,0,1)*383
        mid = np.interp(sy,[406,522,646,785],[665,682,695,694] if s==1 else [346,317,312,307])
        half = np.interp(sy,[406,510,660,785],[13,26,30,33])
        sx = mid+half*np.sin((q-256)*np.pi/246)
        canvas[520:,0 if s>0 else 512:512 if s>0 else 1024] = cv2.remap(
            photo, sx.astype('f'), sy.astype('f'), cv2.INTER_LINEAR)
    # The cap spans more width than the photographed sleeve at the shoulder.
    # Mix in grain sampled from uncreased denim so a narrow, dark edge cannot
    # extrude across the front panel or resemble a webbing strap.
    clean = tile(photo[405:453,395:455],1024,504)
    blend = np.clip((244-t)/184,0,1)*.82
    blend = np.tile(blend,(1,2))[...,None]
    canvas[520:] = clean*blend + canvas[520:]*(1-blend)
    return weave(canvas, 2.45, .10)


def jacket_uv(sheet):
    # The solver has one point per welded position. Split only the draw corners
    # at the centre back, sleeve inseams and armhole seams.
    uv = np.zeros((len(sheet.v),2))
    for j, ids in sheet.grid.items():
        y = np.interp(j,[2,4,10,15,20,23,26],[476,435,299,184,89,53,30])
        uv[ids] = np.stack([512+25*((np.arange(len(ids))+20)%40-20),np.full(len(ids),y)],axis=1)
    positions = list(range(len(uv)))
    tex = list(uv)
    faces = sheet.f.copy()
    seen = {}
    def corner(vertex,u,v):
        key = (vertex,u,v)
        if key not in seen:
            seen[key] = len(tex)
            positions.append(vertex)
            tex.append((u,v))
        return seen[key]
    start = sheet.hoops[0]['start']
    for i,(a,b,c) in enumerate(sheet.f):
        if max(a,b,c) >= start:
            continue
        if np.ptp(uv[[a,b,c],0]) > 500:
            for j, k in enumerate([a,b,c]):
                u,v = uv[k]
                if u<100: faces[i,j] = corner(k,u+1000,v)
    for side, hoop in enumerate(sheet.hoops):
        start, rows = hoop['start'], hoop['rows']
        # The join order is deterministic, two triangles per previous-row edge.
        ids = np.flatnonzero((sheet.f.max(1)>=start)&(sheet.f.max(1)<start+rows*32))
        for q, idx in enumerate(ids):
            row = q//64
            for j,k in enumerate(sheet.f[idx]):
                if k<start:
                    raw = q%64//2 + int(j==2 and q%2==0 or j==1 and q%2==0)
                    if q%2==1: raw = q%64//2
                    y = 524
                else:
                    raw = (k-start)%32
                    y = 524+int(490*((k-start)//32+1)/rows)
                u = 8+512*side+15*((raw-5)%32)
                if q%64//2==4 and (raw-5)%32==0: u+=480
                # Vertices belonging exclusively to this sleeve keep their source index.
                if k>=start and u<487+512*side: tex[k]=(u,y)
                else: faces[idx,j] = corner(k,u,y)
    return np.array(positions), faces, np.array(tex)/1024


def knit_atlas():
    photo = photograph()
    cloth = tile(photo[778:808,394:601],512,512)
    y,x = np.indices(cloth.shape[:2])
    tint = .97+.12*np.cos(x*2*np.pi/6)+.05*np.sin(y*2.3+x)
    return weave(np.clip(cloth*tint[...,None],0,255), 1.2)


def cargo_atlas():
    src = photograph()
    canvas = tile(src[877:974,391:471],512,640)
    for x, center in [(128,420),(384,580)]:
        y,q = np.indices((640,179),dtype='f')
        h = np.clip(1416-y*.93,830,1411)
        width = np.interp(h,[830,900,1040,1130,1270,1360,1412],[65,63,62,56,51,49,44])
        width = np.minimum(width,np.interp(h,[830,953,980],[47,47,70]))
        tx = center+(q-89)/89*width+(-1 if x==128 else 1)*np.interp(h,[830,1100,1416],[0,4,11])
        canvas[:,x-89:x+90] = cv2.remap(src, tx.astype('f'), h.astype('f'), cv2.INTER_LINEAR)
    back = tile(src[877:974,391:471],512,640)
    photo = np.asarray(Image.open(ROOT/'References/outfit.png').convert('RGB'))
    for x, center in [(128,733),(384,620)]:
        y,q = np.indices((640,175),dtype='f')
        h = np.clip(932-y*.64,530,930)
        width = np.interp(h,[530,622,746,893,930],[39,38,32,31,28])
        tx = center-(q-87)/87*width+np.where(x==128,1,-1)*np.interp(h,[530,691,923],[0,3,5])
        back[:,x-87:x+88] = cv2.remap(photo,tx.astype('f'),h.astype('f'),cv2.INTER_LINEAR)
    return weave(np.concatenate([canvas[::-1],back[::-1]]),2.7,.05)
