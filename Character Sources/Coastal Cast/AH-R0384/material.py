"""Fabric swatches and sewing details for Ivy's fitted shop clothes."""
import cv2
import numpy as np
from PIL import Image, ImageDraw

from performance import ROOT, SIDES, FPS, SECONDS, Ivy
from cast import Panel, rigid, normals, ramp
from swatches import tile, weave, jacket_uv
from cutting import encode, PRECISION

cv2.setNumThreads(1)


def remap(image,u,v):
    return cv2.remap(image,np.asarray(u,'f'),np.asarray(v,'f'),cv2.INTER_LINEAR)


def nylon(photo):
    # Use broad cloth panels rather than reflecting a narrow column into
    # a repeating band down the side seams.
    base = tile(photo[260:430,641:786],1024,1024)
    side_stock = cv2.resize(photo[265:431,638:786],(212,496),interpolation=cv2.INTER_CUBIC)
    base[:496,151:363] = side_stock
    base[:496,661:873] = side_stock[:,::-1]
    j,i = np.indices((496,1024))
    front = abs(i-512)
    back = (i-12+500)%1000-500
    # Separate cuts on the front so no flesh, T-shirt or silhouette backdrop
    # can cross the opening. The placket has its own brass teeth and snaps.
    h = np.interp(j,[0,39,80,190,299,435,476],[194,202,218,275,347,449,472])
    lo = np.interp(h,[194,225,285,392,472],[219,214,220,219,208])
    hi = np.interp(h,[194,225,285,392,472],[312,315,287,281,281])
    limit = np.interp(h,[194,225,285,392,472],[184,173,172,155,164])
    a = front/160
    x = np.where(i>512,hi+(522-limit-hi)*a,lo+(limit-lo)*a)
    patch = remap(photo,x,h)
    use = front<157
    base[:496][use] = patch[use]
    y = np.interp(j,[0,38,100,275,438,476],[219,244,281,353,441,461])
    rear = remap(photo,714-back*.446,y)
    side = abs(back)<182
    base[:496][side] = rear[side]
    # The rear hood and shoulder yoke have an individual island.
    # Keep the folded hood in a separate strip below the two sleeves.
    hood = cv2.resize(photo[175:253,629:789],(224,118),interpolation=cv2.INTER_CUBIC)
    for s in [0,1]:
        h,u = np.indices((504,512))
        y = np.interp(h,[0,82,230,412,468,500],[229,252,333,403,444,462])
        centre = np.interp(y,[229,273,363,405,462],
            [374,382,404,420,428] if s==0 else [162,149,124,109,94])
        width = np.interp(y,[229,274,359,408,449,462],[6,10,15,16,13,10])
        x = centre+width*np.cos(np.pi*u/238.)
        arm = remap(photo,x,y)
        # Lighter broken threads at the canvas grain on the elbow and cuff.
        clean = tile(photo[274:426,638:785],512,504)
        blend = (.235+.43*ramp(222,28,h))[:,:,None]
        base[520:,s*512:(s+1)*512] = arm*(1-blend)+clean*blend
    # Exclude grey studio background from the arm silhouette.
    clean = tile(photo[290:330,182:208],1024,1024)
    r,g,b = base.astype('i').transpose(2,0,1)
    grey = (r<g*1.4)|(r<b*1.36)
    base[grey] = clean[grey]
    lower = np.full((128,1024,3),[155,54,41],dtype='uint8')
    lower[4:122,4:228] = hood
    out = weave(np.vstack([base,lower]),2.91,.052)
    d = ImageDraw.Draw(out)
    for seam in [249,775]:
        d.line((seam,164,seam,438),fill=(115,41,38),width=3)
        for y in range(165,438,5):
            d.line((seam+3,y,seam+3,y+2),fill=(183,71,51))
    for x in [505,519]:
        d.line((x,19,x,480),fill=(106,51,41),width=2)
        for y in range(18,483,5):
            d.line((x,y,x+(3 if x>512 else -3),y+1),fill=(207,156,112),width=2)
    # Spare material strip for the rolled brass fastener rims.
    for i,colour in enumerate([(92,58,37),(167,104,65),(225,173,119),(133,83,52),(178,120,77)]):
        d.rectangle((300+i*32,1040,331+i*32,1080),fill=colour)
    d.rectangle((199,498,225,518),fill=(25,53,87))
    return out


class Trim:
    """All decorative vertices follow material coordinates on the baked coat."""
    def __init__(self,sheet,samples):
        self.sheet,self.samples = sheet,samples
        indices,faces,tex = jacket_uv(sheet)
        self.samples_out = [samples[:,indices]]
        self.uv = [tex]
        self.faces = [faces]
        self.next = len(indices)

    def strip(self,samples,uv,close=False):
        nt,n,m,_ = samples.shape
        grid = np.arange(n*m).reshape(n,m)+self.next
        p = Panel()
        for first,second in zip(grid[:-1],grid[1:]):
            p.join(first,second,close)
        self.faces.append(np.array(p.f))
        self.samples_out.append(samples.reshape(nt,-1,3))
        self.uv.append(np.asarray(uv).reshape(-1,2))
        self.next += n*m

    def hood(self):
        # A folded hood hangs from the rear yoke. The lower fold turns in
        # toward the jacket rather than sticking out as a rigid shelf.
        layers, tex = [],[]
        for j,row in enumerate([25,24,23,22,21,20,19,18,17,16]):
            edge = self.sheet.grid[row][14:27]
            q = self.samples[:,edge].copy()
            u = np.linspace(-1,1,len(edge))
            size = np.sin(np.pi*j/9)
            q[:,:,0] += u*.049*size
            q[:,:,2] -= .002+.026*size*(1-.59*u*u)+.004*size*np.cos(17*u+.42*j)
            q[:,:,1] += .003+.057*(j/9)**2*u*u+.006*size*np.sin(13*u+.71*j)
            layers.append(q)
            tex.append(np.stack([116+103*u,np.full(len(u),1034+11.3*j)],1)/1024)
        self.strip(np.stack(layers,1),tex)
        # Fold each facing down the shoulder. Turn back to zero width at
        # both ends so the outer tips sit flush against the neckline.
        for s in [1,-1]:
            edge = [self.sheet.grid[j][0 if s>0 else -1] for j in range(17,27)]
            u = np.linspace(0,1,len(edge))
            rows,tex = [],[]
            span = .039*np.sin(np.pi*u)**.72+.002
            for k,d in enumerate([0,.12,.42,.81,1.]):
                q = self.samples[:,edge].copy()
                q[:,:,0] += s*d*span
                q[:,:,2] += .002 + (.18*span+.005)*d + .008*np.sin(np.pi*d)
                q[:,:,1] -= d*.51*span
                rows.append(q)
                tex.append(np.stack([np.full(len(u),512+s*(7+29*d)),144-86*u],1)/1024)
            self.strip(np.stack(rows,1),tex)

    def stitches(self):
        # Three blue crosses in the diagonal pocket repair. Interpolate the
        # local tangent frame on the same panel at every time sample.
        def point(x,y):
            i,j = int(x),int(y)
            a,b = x-i,y-j
            u = self.samples[:,self.sheet.grid[j][i:i+2]]
            v = self.samples[:,self.sheet.grid[j+1][i:i+2]]
            q = u+(v-u)*b
            return q[:,0]*(1-a)+q[:,1]*a
        # Press studs crimped into the front band, following the same cloth
        # triangle frame throughout the lift, turn and return to the counter.
        theta = np.arange(12)*np.pi/6
        for x,y in [(.83,2.63),(.83,5.3),(.83,8.16),(39.17,2.63),(39.17,10.15)]:
            anchor = point(x,y)
            a = point(x+.19,y)-point(x-.19,y)
            b = point(x,y+.24)-point(x,y-.24)
            a /= np.linalg.norm(a,axis=1)[:,None]
            normal = np.cross(a,b)
            normal /= np.linalg.norm(normal,axis=1)[:,None]
            b = np.cross(normal,a)
            circle = np.cos(theta)[None,:,None]*a[:,None]+np.sin(theta)[None,:,None]*b[:,None]
            stud,tex = [],[]
            for i,(radius,height) in enumerate([(.006,-.0003),(.0065,.001),(.0059,.0022),(.004,.0018),(.0002,.0016)]):
                stud.append(anchor[:,None]+radius*circle+height*normal[:,None])
                tex.append(np.tile([(316+32*i)/1024,1060/1024],(12,1)))
            self.strip(np.stack(stud,1),tex,True)
        for x,y in [(3.35,8.4),(3.91,7.98),(4.47,7.58)]:
            for sign in [1,-1]:
                l = point(x-.19,y-.16*sign)
                r = point(x+.19,y+.16*sign)
                tangent = r-l
                tangent /= np.linalg.norm(tangent,axis=1)[:,None]
                normal = np.cross(point(x+.36,y)-point(x-.36,y),point(x,y+.3)-point(x,y-.3))
                normal /= np.linalg.norm(normal,axis=1)[:,None]
                v = np.cross(tangent,normal)
                a = np.arange(6)*np.pi/3
                ring = normal[:,None]*np.cos(a)[None,:,None]+v[:,None]*np.sin(a)[None,:,None]
                lines = []
                for t in np.linspace(0,1,5):
                    q = l+t*(r-l)+normal*(.0009+(.0014+.00055*sign)*np.sin(np.pi*t))
                    lines.append(q[:,None]+ring*.00148)
                self.strip(np.stack(lines,1),np.tile([.206,.496],(5,6,1)),True)

    def output(self):
        self.hood()
        self.stitches()
        return np.concatenate(self.samples_out,1),np.vstack(self.faces),np.vstack(self.uv)*[1,1024/1152]
