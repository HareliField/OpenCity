"""A quasi-static balance check, using authored mass and segment estimates."""
import json
from movement import *
from study_ida import Study


def outline(points):
    order=sorted(set(map(tuple,points)))
    def side(rows):
        path=[]
        for k in rows:
            while len(path)>=2:
                a,b=path[-2:]
                area=(b[0]-a[0])*(k[1]-a[1])-(k[0]-a[0])*(b[1]-a[1])
                if area>0:break
                path.pop()
            path.append(k)
        return path
    return np.array(side(order)[:-1]+side(order[::-1])[:-1])


def measure():
    show=Study('--inner' in sys.argv)
    rig=show.rig
    feet=show.mesh['Soles']['POSITION']
    floor=feet[feet[:,1]<.0001][:,[0,2]]
    hull=outline(floor)
    edge=np.roll(hull,-1,axis=0)-hull
    inside=np.stack([-edge[:,1],edge[:,0]],1)
    inside/=np.linalg.norm(inside,axis=1,keepdims=True)
    # Artistic estimates for comparison only. No measured subject mass.
    kg=dict(pelvis=12.,torso=23.,head=5.,arm=3.,thigh=7.,shin=3.5,shoe=1.5,load=3.)
    restWeight=kg['pelvis']+kg['torso']+kg['head']+2*sum(kg[k] for k in ('arm','thigh','shin','shoe'))
    margins=[]
    travel=[]
    ranges=[]
    maxDrift=0.
    for i in range(SECONDS*60):
        t=i/60
        m=show.matrices(t)
        def at(name):
            index=rig.id[name]
            return apply_transform(rig.points[index],m[index])
        total=kg['pelvis']*at('Pelvis')+kg['torso']*at('Chest')+kg['head']*at('Head')
        for s,key in SIDES:
            sh,el,wr=[at(k+key) for k in ('Arm','Elbow','Hand')]
            hip,knee,ankle,toe=[at(k+key) for k in ('Hip','Knee','Ankle','Toe')]
            maxDrift=max(maxDrift,np.linalg.norm(ankle-rig.legs[s][2]))
            total+=kg['arm']*(sh+2*el+wr)/4
            total+=kg['thigh']*(hip+knee)/2+kg['shin']*(knee+ankle)/2+kg['shoe']*(ankle+toe)/2
        grip=show.amount(t,'pressure')
        centre=apply_transform(ORIGIN-[0,.245,0],m[rig.id['Basket']])
        q=(total+kg['load']*grip*centre)/(restWeight+grip*kg['load'])
        margins.append(float(np.sum((q[[0,2]]-hull)*inside,axis=1).min()))
        travel.append(q)
        ranges.append(at('Pelvis'))
    result=dict(glb=show.g.sha,estimatedMassKG=kg,bodyKG=restWeight,samples=len(margins),
                maxAnkleDriftMM=float(maxDrift)*1000,minSupportMarginMM=min(margins)*1000,
                COMExcursionMM=(1000*np.ptp(travel,axis=0)).round(3).tolist(),
                pelvisExcursionMM=(1000*np.ptp(ranges,axis=0)).round(3).tolist(),
                passed=bool(min(margins)>0 and maxDrift<.0002))
    print(result)
    ((CACHE if '--inner' in sys.argv else ROOT)/'support.json').write_text(json.dumps(result,indent=2)+'\n')
    assert result['passed']


if __name__=='__main__':measure()
