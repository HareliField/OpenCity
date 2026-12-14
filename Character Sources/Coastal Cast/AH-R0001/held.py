"""Complete the self sweep through the lift and test fixed material points."""
import json
from movement import *
from study_ida import Study
from collisions import Contacts
from contact import grip_frame,radial


def verify():
    show=Study('--inner' in sys.argv)
    test=Contacts()
    src=show.mesh['Ida']
    ids=np.flatnonzero(src['POSITION'][:,1]<1.24)
    _,index,back=np.unique(src['POSITION'][ids],axis=0,return_index=True,return_inverse=True)
    selected=ids[index]
    mapping=np.full(len(src['POSITION']),-1,'i')
    mapping[ids]=back.ravel()
    faces=mapping[src['tri']]
    faces=faces[(faces>=0).all(1)]
    weights=src['JOINTS_0'][selected]+1,src['WEIGHTS_0'][selected]
    rest=src['POSITION'][selected]
    unresolved=0
    count=0
    snapshots=[]
    idx,delta=show.morph[4]
    correction=np.zeros_like(src['POSITION'])
    correction[idx]=delta
    correction=correction[selected]
    previous=None
    for i in range(71,253):
        t=i/48
        m=show.matrices(t)
        p=skin(rest+show.amount(t,'pressure')*correction,weights,m)
        if 1.55<t<5.25:
            measured=test.sweep(previous,p,faces,previous,p,faces,True)
            count+=1
            unresolved+=int(measured[1])
        previous=p
        if i>71:snapshots.append(grip_frame(show.rig,m,p))
    result={}
    for s,key in SIDES:
        q=np.asarray(snapshots)
        active=np.flatnonzero((q[0,:,0]*s>.216)&(q[0,:,0]*s<.377))
        gap=np.linalg.norm(q[:,active,1:],axis=2)-RADIUS
        # Select once at settled lift. Track this same vertex until the
        # basket has been set down, independent of the current closest point.
        index=gap[8].argmin()
        trace=q[:,active[index]]
        maximum=float(np.linalg.norm(trace-trace[8],axis=1).max())
        result[key]=dict(vertex=int(selected[active[index]]),maxTravelMM=maximum*1000,
                         minimumGapMM=float(1000*gap[:,index].min()),maximumGapMM=float(1000*gap[:,index].max()))
    # Compare the entire triangle projection of each pad with the ideal
    # cylinder. The separate audit tests the actual polygonal foam by sweep.
    digits=np.array([show.rig.nodes[j]['name'][:-2] for j in weights[0][:,0]])
    label=np.array([show.rig.nodes[j]['name'][-2] for j in weights[0][:,0]])
    nearest={}
    for s,key in SIDES:
        pads=[]
        for name in DIGITS:
            group=faces[((digits[faces]==name)&(label[faces]==key)).any(1)]
            gap=np.array([radial(frame,group).min()-RADIUS for frame in snapshots])*1000
            pads.append([float(gap.min()),float(gap.max())])
        nearest[key]=dict(zip(DIGITS,pads))
    ok=unresolved==0 and count==177 and all(x['maxTravelMM']<.25 and 0<x['minimumGapMM']<=x['maximumGapMM']<.20 for x in result.values())
    ok=ok and all(a>0 and b<.20 for row in nearest.values() for a,b in row.values())
    report=dict(glb=show.g.sha,nearestTriangleGapMM=nearest,intervals=count,unresolved=unresolved,grips=result,passed=ok)
    print(report)
    ((CACHE if '--inner' in sys.argv else ROOT)/'held.json').write_text(json.dumps(report,indent=2)+'\n')
    assert ok


if __name__=='__main__':verify()
