"""Audit the actual dressed surface, including sweeps inside and between clips."""
from collisions import Contacts
from review import Review,GLB,ASSET,HERE
import json,sys
import numpy as np

pairs=[('Field','Field'),('Field','Crew'),('Field','Body'),('Field','Twill'),
       ('Crew','Crew'),('Crew','Body'),('Crew','Twill'),('Twill','Twill'),('Twill','Body'),
       ('Socks','Twill'),('Socks','Leather'),('Twill','Leather'),
       ('Collar','Body'),('Collar','Crew'),('Collar','Field'),('Collar','Collar'),
       ('Socks','Body'),('Leather','Body'),('Sole','Body'),('Laces','Twill'),('Eyelets','Twill')]

def batch(check,r,prior,p,selection):
    out={}
    for a,b in selection:
        v,w=prior[a][0],p[a][0]
        u,q=prior[b][0],p[b][0]
        f,g=r.parts[a]['f'],r.parts[b]['f']
        if b=='Body':
            # Conservative broad phase. All triangle boxes span both endpoints.
            lo=np.minimum(v.min(0),w.min(0))-.00001
            hi=np.maximum(v.max(0),w.max(0))+.00001
            keep=np.ones(len(g),bool)
            for axis in range(3):
                left=np.minimum(u[:,axis],q[:,axis])<=hi[axis]
                right=np.maximum(u[:,axis],q[:,axis])>=lo[axis]
                keep&=left[g].any(1)&right[g].any(1)
            g=g[keep]
        z=check.sweep(v,w,f,u,q,g,a==b)
        out[a+' / '+b]=[int(z[0]),int(z[1]),round(float(z[2]),4)]
    return out

def audit():
    shirt='--shirt' in sys.argv
    r=Review(29 if shirt else 31);check=Contacts();report={};previous=None
    selected=[(a,b) for a,b in pairs if a in r.parts and b in r.parts]
    for clip,motion in r.motions.items():
        checks={};floor=[]
        for i in range(len(motion['frames'])):
            p=r.pose(clip,i)
            floor.append(round(float(p['Sole'][0][:,1].min()*1000),4))
            for name,values in batch(check,r,previous or p,p,selected).items():
                checks.setdefault(name,[]).append(values)
            previous=p
        result={}
        for k,values in checks.items():
            counts=np.array(values)
            result[k]=dict(samples=len(values),affected=int((counts[:,0]>0).sum()),peak=int(counts[:,0].max()),
                intervalsFlagged=int((counts[:,1]>0).sum()),peakSegmentMM=float(counts[:,2].max()),
                flaggedIndices=np.nonzero(counts[:,1])[0].tolist())
        print(clip,{k:(v['affected'],v['intervalsFlagged'],v['peakSegmentMM']) for k,v in result.items() if v['intervalsFlagged']},flush=True)
        report[clip]=dict(visibleTrianglePairs=result,minSoleHeightMM=[min(floor),max(floor)])
    out=dict(playerSHA256=GLB(ASSET/'player.glb').sha,
        method='Displayed 24 fps GLB surfaces. Endpoint pairs include crossings and 0.001 mm contacts. Swept counts are conservative unresolved pairs for linearly interpolated vertices since the preceding displayed frame, with 8 recursive subdivisions. Peak segment is the longest individual endpoint triangle intersection chord, not depth. Self checks omit shared vertices.',
        samples=sum(len(v['frames']) for v in r.motions.values()),clips=report)
    (HERE/('shirt-motion-check.json' if shirt else 'motion-check.json')).write_text(json.dumps(out,indent=2)+'\n')
if __name__=='__main__':audit()
