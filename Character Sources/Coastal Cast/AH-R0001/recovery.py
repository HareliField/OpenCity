"""Re-seat Ida's nylon jacket from the original, decoded indoor take."""
from study_ida import Study
from movement import *
from windbreaker import pattern, fabric, SERIAL, Trim, PRECISION, audit, trim_sweep
from lining import collider
import ctypes as C
import hashlib
import json
import struct
import tempfile

# 24 Hz, wrapping from the unloaded recovery into the next approach.
# Never change the two-handed transfer or the braked trolley.
SELECTION=np.r_[151:168,0:23]


def source_data():
    s=Study()
    sheet=pattern(s.rig)
    inner,faces,weights=collider(s.rig)
    frames=np.array([s.matrices(i/FPS) for i in range(FPS*SECONDS)])
    driver=np.array([skin(inner,weights,m) for m in frames])
    p=s.mesh['Windbreaker']['POSITION']
    base=p+s.track['Windbreaker']/PRECISION
    return s,sheet,faces,frames,driver,base


def refit(s,sheet,faces,frames,driver,base,selection):
    # Frame 154 shows the open front seating against the throat after release.
    # Align by chest rotation before guiding either side toward its drape.
    raw=base[selection,:len(sheet.v)].copy()
    m=frames[:,s.rig.id['Chest']]
    g=154
    target=(base[g,:len(sheet.v)]-m[g,:3,3])@m[g,:3,:3]
    target=np.array([target@r[:3,:3].T+r[:3,3] for r in m[selection]])
    w=np.zeros(len(sheet.v))
    for row,ids in sheet.grid.items():
        n=7 if 12<row<20 else 10
        for v in [ids[:n],ids[::-1][:n]]:
            w[v]=ramp(11,1,np.arange(n))*(.35+.65*ramp(4,19,row))
    weight=np.maximum(ramp(151,161,selection),ramp(23,12,selection))[:,None,None]
    bias=weight*w[None,:,None]
    # Use the Lab's serial projector on these poses only.
    native=fabric.native
    spec=fabric.profile('Ida / weathered nylon',sheet,sheet.hoops,density=.205,nativeBend=.014,skinFriction=.415)
    flags=[*native['material_flags'](spec),'-DFABRIC_DROP=1','-DFABRIC_AIR=1','-DFABRIC_FLOOR=0','-include',str(SERIAL)]
    ptr=native['ptr']
    tri=sheet.f
    cut=fabric.z_up(sheet.v)
    edges=native['links'](tri)[0]
    start=[len(cut),ptr(cut),len(tri),ptr(tri)]
    poses=fabric.z_up(driver[selection])
    q=fabric.z_up(raw)
    goal=fabric.z_up(target)
    with tempfile.TemporaryDirectory() as tmp:
        project=native['compile_lib'](tmp,'project',flags)
        damp=C.CDLL(str(Path(tmp)/'project.dylib')).damp
        damp.restype=C.c_double
        def constrain(n):
            project(*start,len(poses[0]),ptr(poses),len(faces),ptr(faces),len(edges),ptr(edges),len(q),ptr(q),C.c_double(1.053),n)
        # Bound each step to 5 mm. Restore contact and both material
        # directions after each displacement, including rate limiting.
        for _ in range(28):
            d=goal-q
            q+=bias*d*np.minimum(.27,.005/np.maximum(1.e-10,np.linalg.norm(d,axis=-1,keepdims=True)))
            constrain(3)
        constrain(35)
        a=list(selection).index(0)
        for _ in range(5):
            damp(*start,len(q),ptr(q),C.c_double(.146),8)
            q[a-1:a+1]=q[a-1:a+1].mean(0)
            constrain(15)
    return fabric.y_up(q)


def resting_hands(study):
    """Ease the free fingers and drop the left knuckles first, between tasks."""
    turns=np.zeros_like(study.frames[SELECTION])
    for index,frame in enumerate(SELECTION):
        t=frame/FPS
        for side,label in SIDES:
            if side>0:
                fraction=ramp(6.28,6.89,t)+ramp(.55,.04,t)
            else:
                fraction=ramp(6.44,6.96,t)+ramp(.45,.03,t)
            hand=study.order.index('Hand'+label)
            turns[index,hand]=fraction*np.array([.177,.113,-.162] if side>0 else [-.055,.066,-.048])
            for digit,name in enumerate(DIGITS):
                for j in range(3):
                    i=study.order.index(name+label+str(j+1))
                    if digit==0:
                        turns[index,i]=fraction*np.array([.075,side*.053,0])*(j>0)
                    else:
                        turns[index,i,0]=fraction*(1.46 if side>0 else .62)*(.02+.022*digit)*[1,1.7,.45][j]
    return np.rint(turns*50000)


def encode(study,delta):
    angles=resting_hands(study)
    n=len(SELECTION)
    records=np.column_stack([delta.reshape(n,-1),angles.reshape(n,-1)])
    assert np.max(np.abs(records))<32768
    cloth=study.track['Windbreaker'][SELECTION].astype('i')+delta
    assert np.max(np.abs(cloth))<32768
    payload=records.astype('<i2').tobytes()
    checksum=2166136261
    for byte in payload:
        checksum=((checksum^byte)*16777619)&0xffffffff
    return struct.pack('<4I',0x31414449,study.meta['tag'],records.shape[1],checksum)+payload


def check(study,sheet,faces,frames,driver,base,data):
    """Reconstruct runtime coordinates from the actual quantized packet."""
    delta=np.frombuffer(data,'<i2',offset=16).reshape(len(SELECTION),-1)
    n=base.shape[1]*3
    full=base.copy()
    full[SELECTION]+=delta[:,:n].reshape(len(SELECTION),-1,3)/PRECISION
    full=full.astype('f')
    # Neither the collision driver nor loaded poses can follow a hand key.
    assert not np.any((SELECTION>=23)&(SELECTION<151))
    study.frames[SELECTION]+=delta[:,n:].reshape(len(SELECTION),-1,3)/50000
    v,_,weights=collider(study.rig)
    for i in SELECTION:
        np.testing.assert_array_equal(skin(v,weights,study.matrices(i/FPS)),driver[i])
    report=audit(study.rig,sheet,driver,faces,full[:,:len(sheet.v)],frames)
    report['trim']=trim_sweep(sheet,driver,faces,full,study.mesh['Windbreaker']['tri'])
    report['passed']=report['passed'] and report['trim']['passed']
    report.update(glb=study.g.sha,jacket=hashlib.sha256((OUT/'jacket.bin').read_bytes()).hexdigest(),
                  correction=hashlib.sha256(data).hexdigest(),bytes=len(data),framesChanged=SELECTION.tolist())
    return report


def build():
    study,sheet,faces,frames,driver,base=source_data()
    posed=refit(study,sheet,faces,frames,driver,base,SELECTION)
    drawn,tri,_=Trim(sheet,posed).output()
    np.testing.assert_array_equal(tri,study.mesh['Windbreaker']['tri'])
    data=encode(study,np.rint((drawn-base[SELECTION])*PRECISION))
    report=check(study,sheet,faces,frames,driver,base,data)
    print(report)
    if not report['passed']:
        raise ValueError('Recovery failed the jacket gates')
    (OUT/'recovery.bin').write_bytes(data)
    (ROOT/'recovery.json').write_text(json.dumps(report,indent=2)+'\n')


if __name__=='__main__':
    build()
