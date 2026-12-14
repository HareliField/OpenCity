"""Cross-check the cut and joint positions against the untouched fitting scan."""
from PIL import Image,ImageDraw
import json
from study_ida import Study
from neutral import stations,positions
from movement import *


def inspect():
    g,v,n,uv,f=source()
    view=Study('--inner' in sys.argv)
    rig=view.rig
    joints=rig.points
    actor=view.mesh['Ida']
    body=actor['POSITION']
    low,high=body.min(0),body.max(0)
    x,y,z=v.T
    report=dict(scan=g.sha,glb=view.g.sha,sourceTriangles=len(f),usedTriangles=len(actor['tri']),
                heightWithSolesM=float(high[1]),sides={})
    for s,label in SIDES:
        leg=rig.legs[s]
        slices={}
        for name,point in zip(['Hip','Knee','Ankle','Toe'],leg):
            mask=(s*x>.004)&(s*x<.24)&(abs(y-point[1])<.009)
            if name=='Toe':mask&=z>.036
            section=center(v[mask])
            slices[name]=dict(pivotMM=(1000*point).round(1).tolist(),
                              scanSectionMidpointMM=(1000*section).round(1).tolist(),
                              distanceMM=round(1000*np.linalg.norm(point-section),2))
        for name in ['Knee','Ankle']:assert slices[name]['distanceMM']<5
        sh,el,wr,_=rig.arms[s]
        st=stations(v,s)
        scan_el,scan_wr=st['elbow'],st['wrist']
        arm={'socketMM':(sh*1000).round(2).tolist(),
             'sourceElbowEstimateMM':(scan_el*1000).round(2).tolist(),
             'sourceWristEstimateMM':(scan_wr*1000).round(2).tolist(),
             'sourceLengthsMM':[round(1000*np.linalg.norm(k),2) for k in (scan_el-sh,scan_wr-scan_el)],
             'rigLengthsMM':[round(1000*np.linalg.norm(k),2) for k in (el-sh,wr-el)]}
        arm['scanSectionsMM']={k:(v*1000).round(3).tolist() for k,v in st.items()}
        arm['differenceMM']=float(sum(arm['rigLengthsMM'])-sum(arm['sourceLengthsMM']))
        assert abs(arm['differenceMM'])<10
        straight,hang=positions(s)
        arm['straightMM']=(1000*straight).round(3).tolist()
        arm['hangMM']=(1000*hang).round(3).tolist()
        glove=body[(body[:,1]<1.24)&(s*body[:,0]>0)]
        fingers={}
        for name in DIGITS:
            ids=[rig.id[name+label+str(i)] for i in (1,2,3)]
            dist=[min(np.linalg.norm(glove-k,axis=1))*1000 for k in joints[ids]]
            count=[int(((actor['WEIGHTS_0']>0)&(actor['JOINTS_0']==key-1)).sum()) for key in ids]
            assert min(count)>0
            fingers[name]=dict(nearestSurfaceVertexMM=np.round(dist,2).tolist(),weightedVertices=count)
        deviations=[]
        lengths=[]
        reach=[]
        support=[]
        knees=[]
        for i in range(FPS*SECONDS):
            t=i/FPS
            m=view.matrices(t)
            line=[apply_transform(joints[rig.id[k+label]],m[rig.id[k+label]]) for k in ['Arm','Elbow','Hand']]
            reach.append(np.linalg.norm(line[-1]-line[0]))
            support.append(abs(m[rig.id['Ankle'+label]]-np.eye(4)).max())
            knees.append(apply_transform(leg[1],m[rig.id['Knee'+label]]))
            deviations.append(np.linalg.norm(line[2]-wrist(t,s)))
            lengths.append(np.linalg.norm(np.diff(line,axis=0),axis=1))
        arm['longestReachMM']=round(float(1000*max(reach)),3)
        arm['maxReachFrame']=int(np.argmax(reach))
        arm['reserveMM']=round(1000*(UPPER+FORE-max(reach)),3)
        assert arm['reserveMM']>0
        slices['Knee']['excursionMM']=(np.ptp(knees,0)*1000).round(2).tolist()
        slices['Ankle']['maxMatrixDrift']=float(max(support))
        assert max(support)<1.e-6
        arm['maxWristTargetErrorMM']=max(deviations)*1000
        arm['maxBoneLengthDriftMM']=float(1000*np.ptp(lengths,axis=0).max())
        assert arm['maxWristTargetErrorMM']<.001 and arm['maxBoneLengthDriftMM']<.001
        report['sides'][label]=dict(leg=slices,arm=arm,digits=fingers)
    for name in ('Ida','Shirt','Forearms','Windbreaker'):
        if name not in view.mesh:continue
        part=view.mesh[name]
        tri=part['POSITION'][part['tri']]
        edge=np.linalg.norm(np.roll(tri,1,axis=1)-tri,axis=2)
        report[name]=dict(maxEdgeMM=float(np.max(edge)*1000),over80MM=int((edge.max(1)>.080).sum()))
        assert not report[name]['over80MM']
    ((CACHE if '--inner' in sys.argv else ROOT)/'landmarks.json').write_text(json.dumps(report,indent=2)+'\n')
    print(report)


if __name__=='__main__':inspect()
