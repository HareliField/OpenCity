"""Fitted grey jersey, with a closed driver for the windbreaker."""
from movement import *
from cutting import bind
from denim import closed
from fabric import adapter

# Neck base, jaw, temples and low bun. The following profile conservatively
# encloses the matched face. All dimensions are in millimetres.
NECK=np.array([
    [1450,63,-105,21],[1459,65,-103,59],[1470,69,-108,89],
    [1486,77,-148,99],[1516,94,-168,114],[1559,103,-169,117]
])*.001

# Closed envelope over the trouser yoke.
HIPS=np.array([
    [881,204,-161,112],[851,209,-158,106],[818,212,-151,105],
    [787,213,-144,105],[753,213,-139,103],[710,209,-133,99]
])*.001


def tee(rig):
    sheet,w=bind(rig,False)
    for j,ids in sheet.grid.items():
        q=sheet.v[ids]
        x,y,z=q.T
        span=np.interp(j,[0,2,5,8,12,16,20],[.199,.190,.171,.152,.138,.130,.167])
        x*=1+(span/max(abs(x))-1)*ramp(12,9,j)
        ease=ramp(21,15,j)
        z+=ease*(.008+.096*(z+.025))*np.maximum(ramp(12,9,j),ramp(.117,.055,abs(x)))
        sheet.v[ids]=q
    return sheet,w


def collider(rig):
    sheet,w=tee(rig)
    faces=closed(sheet)
    p=sheet.v
    segments=len(sheet.rims[1])
    angle=np.arange(segments)*2*np.pi/segments
    def ellipse(spec):
        h,x,lo,hi=spec
        return np.stack([x*np.sin(angle),np.full(segments,h),.5*(hi+lo)+.5*(hi-lo)*np.cos(angle)],1)
    q=np.array([ellipse(spec) for spec in NECK])
    # The collar is lower in front. Slope the initial rise into the neck.
    q[0]=.62*q[0]+.38*p[sheet.rims[1]]
    hips=np.array([ellipse(spec) for spec in HIPS])
    sleeve=[p[row].mean(0) for row in sheet.rims[2:]]
    v=np.vstack([p,hips[-1].mean(0),q[-1].mean(0),*sleeve,*q,*hips])
    lower=Panel()
    last=sheet.rims[0]
    for i in range(len(hips)):
        row=len(p)+4+(len(q)+i)*segments+np.arange(segments)
        lower.join(row,last)
        last=row
    lower.f.extend([[a,b,len(p)] for a,b in zip(np.roll(last,-1),last)])
    f=np.vstack([faces[~(faces==len(p)).any(1)],np.array(lower.f,'i')])
    j,a=w
    weights=np.zeros((len(v),len(rig.nodes)))
    np.add.at(weights,(np.arange(len(p))[:,None],j),a)
    weights[len(p),rig.id['Pelvis']]=1
    weights[len(p)+1,rig.id['Head']]=1
    for k,row in enumerate(sheet.rims[2:]):
        weights[len(p)+2+k]=weights[row].mean(0)
    start=len(p)+4
    end=start+len(q)*segments
    neck=v[start:end]
    head=ramp(1.445,1.479,neck[:,1]+.038*ramp(.022,.065,neck[:,2]))
    weights[start:end,rig.id['Head']]=head
    weights[start:end,rig.id['Neck']]=1-head
    weights[end:,rig.id['Pelvis']]=1
    return v,f,compact(weights)


def bodies(rig):
    v,f,w=collider(rig)
    return np.array([skin(v,w,rig.sample(i/FPS)) for i in range(FPS*SECONDS)]),f


if __name__=='__main__':
    from collisions import Contacts
    rig=Ida()
    v,f=bodies(rig)
    adapter['check_body'](v[0],f)
    test=Contacts()
    for i,p in enumerate(v):
        hits=test.pairs(p,f,p,f,True)
        if hits.any():
            q=p[f[hits>0]].mean(1)
            print(i,hits.sum(),q.min(0).round(4),q.max(0).round(4))
