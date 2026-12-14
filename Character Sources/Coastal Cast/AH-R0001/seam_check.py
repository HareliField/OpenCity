"""Audit UV split corners at the original 24 Hz review frame indices."""
import json
from PIL import Image
from study_ida import Study
from movement import *


def measure(show):
    hands,arms=[show.mesh[k] for k in ['Ida','Forearms']]
    ids={tuple(p):i for i,p in enumerate(arms['POSITION'])}
    pairs=[(i,ids[tuple(p)]) for i,p in enumerate(hands['POSITION']) if p[1]<1.24 and tuple(p) in ids]
    i,j=np.array(pairs).T
    unique,one=np.unique(j,return_index=True)
    assert len(unique)==88
    result=dict(glb=show.g.sha,rimPairs=len(unique),withDuplicates=len(j),anglesDegrees={})
    for frame in (35,65):
        m=show.matrices(frame/FPS)
        def directions(a,k):
            q=skin(a['NORMAL'][k],(a['JOINTS_0'][k]+1,a['WEIGHTS_0'][k]),m,direction=True)
            return q/np.linalg.norm(q,axis=1,keepdims=True)
        d=np.sum(directions(hands,i)*directions(arms,j),axis=1)
        angle=np.degrees(np.arccos(np.clip(d,-1,1)))
        result['anglesDegrees'][frame]=dict(medianP90Max=np.percentile(angle[one],[50,90,100]).tolist(),
                                           peakIncludingDuplicates=float(angle.max()))
    return result


def review():
    show=Study()
    result=measure(show)
    assert all(row['peakIncludingDuplicates']<.00001 for row in result['anglesDegrees'].values())
    camera=show.studio()
    board=Image.new('RGB',(1280,720))
    for i,frame in enumerate((218,232,244,400)):
        t=(frame-168)/48
        pose=show.sample(t,['Ida','Forearms','Windbreaker','Grips','Stays'],True)
        R=rotation(.09,-1.96)
        light=rotation(0,(i-1.5)*.52)
        c=wrist(t,1)
        p={name:((v-c)@R.T+c,n@R.T@light.T) for name,(v,n) in pose.items()}
        board.paste(camera.render(p,0,640,360,c,.213,aa=1),(640*(i%2),360*(i//2)))
    board.save(ROOT/'wrist-light.jpg',quality=96)
    result['filmFrames']=[218,232,244,400]
    (ROOT/'seam-check.json').write_text(json.dumps(result,indent=2)+'\n')
    print(result)


if __name__=='__main__':review()
