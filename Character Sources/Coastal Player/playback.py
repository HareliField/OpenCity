"""Pack pose transforms with the solved fabric. Audit and correct the cyclic joins."""
from pathlib import Path
import json,struct,hashlib
import numpy as np
from package import ASSET,GLB,HERE
from cloth_fit import edges
from collisions import Contacts
from relax import envelope
from record import decode

def closing(q,g,key,part,contact):
    mid=(q[-1]+q[0])/2
    delta=np.zeros_like(mid)
    # Unfold only the local material around a detected self contact. Keep
    # the recorded endpoints and both sleeve opening loops intact.
    if (key,part) in [('walk','Crew'),('run','Field')]:
        mesh=g.mesh(1 if part=='Crew' else 2)
        f=mesh['tri']
        n=contact.pairs(mid,f,mid,f,True)
        mask=np.zeros((1,len(mid)))
        mask[0,f[n>0]]=1
        region=envelope(mask,f)[0]
        e=edges(f);a,b=np.vstack([e,e[:,::-1]]).T
        count=np.bincount(a)[:,None]
        v=mid.copy()
        for _ in range(2):
            mean=np.stack([np.bincount(a,weights=v[b,i]) for i in range(3)],1)/count
            v+=.43*region[:,None]*(mean-v)
        if part=='Field':
            # The sleeve starts on the forward stroke and ends on the back
            # stroke. Retain the section area around the moving wrist while
            # the cuff rotates between those two directions.
            for j in range(18,24):
                ring=v[1357+j*40:1357+(j+1)*40]
                ring+=(ring-ring.mean(0))*.119*min(1,(j-17)/5)
        delta=v-mid
    return delta

def pack(path=ASSET/'fabric.bin',output=None):
    meta,cloth=decode(path)
    motions=json.loads((HERE/'clips.json').read_text())
    g=GLB(ASSET/'player.glb')
    assert meta['sha256']==g.sha
    assert sum(len(t['frames']) for t in motions.values())==sum(m[1] for m in meta['clips'].values())
    if meta.get('version')!=1:raise ValueError('Use the unjoined native bake as input')
    cloth={key:value.copy() for key,value in cloth.items()}
    # A monitor can skip the exact midpoint of a wrap. Carry the opening
    # correction through both neighbouring keys so even the straight chord
    # between the two endpoint surfaces retains material separation.
    corrective={}
    c=Contacts()
    for name,part,strength in [('walk','Crew',.29),('run','Field',.94)]:
        lo,count=meta['clips'][name]
        q=cloth[part].astype('d')/meta['units']
        delta=closing(q[lo:lo+count],g,name,part,c)
        for mark in (lo,lo+count-1):
            for j in range(-2,3):
                q[mark+j]+=strength*delta*[1,.56,.18][abs(j)]
        cloth[part]=np.rint(q*meta['units']).astype('<i2')
        corrective[name]=(part,delta*(1-strength)*.35)
    blocks=[np.ascontiguousarray(x,'<i2').tobytes() for x in cloth.values()]
    def append(b):
        pos=sum(map(len,blocks))
        blocks.append(b)
        return pos
    samples=np.array([frame for m in motions.values() for frame in m['frames']],'<f4').reshape(-1,81,16)
    eyes=np.array([eye for m in motions.values() for eye in m['eyes']],'<f4')
    # Use every triangle vertex of the outsole to retain flight height.
    mesh=g.mesh(6)
    assert g.data['meshes'][6]['name']=='Sole'
    def height(m):
        joints,weights=mesh['JOINTS_0'],mesh['WEIGHTS_0']
        mat=sum(m[joints[:,j],:3]*weights[:,j,None,None] for j in range(4))
        return (np.einsum('ij,ij->i',mat[:,1,:3],mesh['POSITION'])+mat[:,1,3]).min()
    ground=np.array([height(m) for m in samples.reshape(-1,81,4,4).transpose(0,1,3,2)],'<f4')
    meta['ground']=append(ground.tobytes())
    meta['version']=2
    meta['matrices']=append(samples.tobytes())
    meta['eyelids']=append(eyes.tobytes())
    meta['duration']={k:float(t['duration']) for k,t in motions.items()}
    # A nominal duplicate key in agree has a sub-microsecond remainder.
    # Give the return interval one normal display period.
    for k,t in motions.items():
        if not k.endswith('_pose') and t['duration']*24-len(t['frames'])+1<.01:
            meta['duration'][k]=len(t['frames'])/24
    meta['wrap']={}
    for name,(part,delta) in corrective.items():
        block=np.rint(delta*meta['units']).astype('<i2')
        meta['wrap'][name]={part:append(block.tobytes())//2}
    meta['dataBytes']=sum(map(len,blocks))
    assert meta['matrices']%4==0 and meta['eyelids']%4==0
    header=json.dumps(meta,separators=(',',':')).encode();header+=b' '*(-len(header)%4)
    with (output or path).open('wb') as out:
        out.write(struct.pack('<I',len(header)));out.write(header)
        for block in blocks:out.write(block)

if __name__=='__main__':pack()
