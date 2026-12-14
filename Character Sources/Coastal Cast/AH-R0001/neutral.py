"""Anatomical registration on the untouched A-stance scan before arm IK."""
from PIL import Image, ImageDraw, ImageFont
from movement import *
from studio import Studio


def stations(v,s):
    """Find principal sections near the elbow crease and wrist on the scan.

    The humeral head is inset from the acromion. Start the search from a
    manually placed socket and stop before the thumb starts to widen.
    """
    shoulder=SOCKET*[s,1,1]
    direction=unit(np.array([s*.380,.900,-.012])-shoulder)
    x,y,z=v.T
    cap=v[(s*x>.154)&(s*x<.178)&(abs(z+.036)<.048)]
    acromion=cap[np.argmax(cap[:,1])]
    distance=(v-shoulder)@direction
    def find(lo,hi):
        rows=[]
        for d in np.arange(lo,hi,.002):
            p=v[(abs(distance-d)<.006)&(s*x>.135+.32*d)]
            rows.append((np.ptp(p[:,2]),p))
        width,points=min(rows,key=lambda pair:pair[0])
        return center(points),points
    hinge,elbow=find(.235,.283)
    wrist,hand=find(.446,.482)
    return dict(acromion=acromion,socket=shoulder,elbow=hinge,
                crease=elbow[np.argmax(elbow[:,2])],olecranon=elbow[np.argmin(elbow[:,2])],
                wrist=wrist,wristFront=hand[np.argmax(hand[:,2])],wristRear=hand[np.argmin(hand[:,2])])


def positions(s):
    shoulder=SOCKET*[s,1,1]
    # A straight raise to the side and a relaxed arm following the hip.
    full=unit(np.array([s*.48,-.878,.047]))
    down=unit(np.array([s*.237,-.968,-.041]))
    fore=unit(np.array([s*.097,-.980,.173]))
    straight=np.array([shoulder,shoulder+full*UPPER,shoulder+full*(UPPER+FORE)])
    hang=np.array([shoulder,shoulder+down*UPPER,shoulder+down*UPPER+fore*FORE])
    return straight,hang


def compare(v,n,station,index):
    # Diagnostic of the unclothed arm lengths in the modest fitting layer.
    # Retarget the measured scan to straight and hanging arm chains without
    # disturbing the chest, head or hips. The palm turns inwards on descent.
    q=v.copy()
    normals=n.copy()
    for s,key in SIDES:
        hand=station[s]
        new=positions(s)[index]
        a,b,c=hand['socket'],hand['elbow'],hand['wrist']
        upper=align(b-a,new[1]-new[0])
        fore=align(c-b,new[2]-new[1])
        x,y,z=v.T
        outer=ramp(.123+.078*ramp(1.27,1.095,y),.208+.022*ramp(1.26,1.115,y),s*x)
        upper_arm=outer*ramp(1.397,1.331,y)*ramp(.585,.686,y)
        bend=ramp(-.045,.045,(v-b)@unit(c-a))
        twist=ramp(-.111,.003,(v-c)@unit(c-b))
        rot=rotation(y=-s*1.19*index)
        for target,source in [(q,v),(normals,n)]:
            point=source is v
            upper_p=(source-a)@upper.T+new[0] if point else source@upper.T
            lower=(source-b)@fore.T+new[1] if point else source@fore.T
            radial=(lower-new[2])@rot.T+new[2] if point else lower@rot.T
            lower+=twist[:,None]*(radial-lower)
            posed=upper_p+bend[:,None]*(lower-upper_p)
            target+=upper_arm[:,None]*(posed-source)
    return q,normals/np.maximum(1.e-9,np.linalg.norm(normals,axis=1)[:,None])


def draw():
    g,v,n,uv,f=source()
    station={s:stations(v,s) for s,key in SIDES}
    camera=Studio()
    camera.add(g,'Scan',0,g.mesh())
    pose={'Scan':(v,n)}
    w,h=438,672
    span=1.755
    focus=np.array([0,.856,0])
    board=Image.new('RGB',(4*w,2*h+112),(28,38,41))
    bold=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf',20)
    small=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',17)
    pen=ImageDraw.Draw(board)
    for j,(angle,title,kind) in enumerate([(0,'Front fitting','front'),(0,'Front scan','scan'),
                      (180,'Rear scan','scan'),(180,'Rear fitting','back'),(90,'Side scan','scan'),
                      (-90,'Opposite side','scan'),(0,'Straight reach','reach'),(0,'Arms beside hips','hang')]):
        ref=kind in ('front','back')
        if ref:
            shot=Image.open(ROOT/'References'/(kind+'.png')).convert('RGB').resize((w,h),Image.Resampling.LANCZOS)
        else:
            sample=pose if kind=='scan' else {'Scan':compare(v,n,station,int(kind=='hang'))}
            shot=camera.render(sample,angle,w,h,focus,span)
        d=ImageDraw.Draw(shot)
        def xy(p):
            q=(np.array(p)-focus)@rotation(y=np.radians(angle))
            return (w/2+h*q[0]/span,h/2-h*q[1]/span)
        def point(p,colour,size=5):
            x,y=xy(p)
            d.ellipse((x-size,y-size,x+size,y+size),fill=colour,outline='#243339',width=1)
        for s,key in SIDES:
            if ref or (angle==-90*s):continue
            pts=station[s]
            if kind=='scan':
                chain=[pts[k] for k in ('socket','elbow','wrist')]
                for a,b in [('acromion','socket'),('crease','olecranon'),('wristFront','wristRear')]:
                    d.line([xy(pts[a]),xy(pts[b])],fill='#56331b',width=2)
                    point(pts[a],'#ffbc53',4)
                    point(pts[b],'#ffbc53',4)
            else:chain=positions(s)[int(kind=='hang')]
            d.line([xy(p) for p in chain],fill='#165458',width=5)
            d.line([xy(p) for p in chain],fill='#9efde3',width=2)
            for p in chain:point(p,'#9efde3')
        x0,y0=(j%4)*w,(j//4)*(h+38)
        board.paste(shot,(x0,y0+38))
        pen.text((x0+12,y0+8),title,font=bold,fill='white')
    pen.text((12,2*h+80),'Gold marks surface estimates. Mint marks pivots. The last two panels reposition the source fitting to check reach and arm length before dressing.',font=small,fill='#d5ece4')
    board.save(ROOT/'neutral.jpg',quality=95)


if __name__=='__main__':draw()
