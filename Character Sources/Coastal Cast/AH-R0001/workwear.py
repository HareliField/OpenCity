"""Independently removable work layers, fitted to the standing scan."""
from movement import *
from lining import tee
from patterns import trousers, shoes
from swatches import tile,weave


def dress(model,rig,src,photo,subject):
    def fabric(name,rgb,rectangle,rough):
        l,t,r,b=rectangle
        h,w=photo.shape[:2]
        sample=photo[round(t*h/349):round(b*h/349),round(l*w/620):round(r*w/620)]
        grain=tile(sample,256,256).astype(float)
        grain/=np.maximum(1,grain.mean((0,1)))
        tex=weave(np.clip(205*grain,0,255),2.63,.072)
        return model.material(name,rgb,rough,model.tex(tex))
    top,w=tee(rig)
    grey=fabric('Heather grey',(148,145,149),(143,99,152,137),.91)
    top.c=top.c.astype(float)
    top.c[top.grid[25]]*=.76
    top.c[top.grid[26]]*=.91
    # Lower the heather crew neckline. Its last turn is sewn to the neck
    # binding, behind the flat front. Keep this within the collision form.
    phi=np.arange(40)*np.pi/20
    for j in [21,22]:
        top.v[top.grid[j],1]-=.008*(j-20)*np.maximum(np.cos(phi),0)**2
    for j,width,depth,height in [(23,.097,.073,1.400),(24,.074,.064,1.405),
                                (25,.061,.058,1.409),(26,.055,.054,1.407)]:
        row=top.grid[j]
        top.v[row,0]=width*np.sin(phi)
        top.v[row,1]=height-.022*np.cos(phi)
        top.v[row,2]=-.045+depth*np.cos(phi)
    # The shirt ends on ring six. Its cuff seam is also the top of the
    # exposed arm. Taper both wrists before the hand insertion.
    arm=np.zeros(len(top.v),bool)
    for hoop in top.hoops:
        rows=hoop['start']+np.arange(672).reshape(21,32)
        arm[rows[6:]]=True
        top.c[rows[6]]*=.89
        for k,row in enumerate(rows):
            base=top.v[row].mean(0)
            top.v[row]=base+(top.v[row]-base)*(1-.092*ramp(6,8,k)*ramp(18,15,k))
    visible=arm[top.f].all(1)
    ids,back=np.unique(top.f[~visible],return_inverse=True)
    model.mesh('Shirt',top.v[ids],back.reshape(-1,3),tuple(x[ids] for x in w),
               grey,top.uv[ids]*[3,.083],color=top.c[ids])
    from wrists import join,weld_normals
    join(model,rig,top,w,arm,subject,src[0])
    weld_normals(model)
    jeans=trousers(src[1],rig)
    x,y,z=jeans.v.T
    # Waistband tucks beneath the crew. Use a continuous high rise and
    # retain the source heel, knee and ankle directions separately.
    high=ramp(.813,1.022,y)
    y-=.064*high
    x*=1-.074*ramp(.766,.964,y)
    z+=(-.020-z)*.16*ramp(.766,.964,y)
    fit=ramp(.770,.896,y)
    radius=np.hypot(x/.178,(z+.020)/.099)
    scale=fit*np.maximum(0,1-1/np.maximum(.01,radius))
    x-=x*scale
    z-=(z+.020)*scale
    hem=ramp(.19,.12,y)
    y-=.009*hem
    y+=.014*hem*ramp(-.045,.007,z)
    y-=.011*hem*ramp(.004,-.087,z)
    y+=.004*hem*np.cos(94*x+.7)
    for s,label in SIDES:
        ankle=rig.legs[s][2]
        chosen=(s*x>0)
        x[chosen]+=.035*hem[chosen]*(x[chosen]-ankle[0])
        z[chosen]+=.06*hem[chosen]*(z[chosen]-ankle[2])
    # Set the inseam tension at the knee and ankle. Leave the waistband on
    # the pelvis when a separately authored ankle pose is inspected.
    mass=np.zeros((len(x),len(rig.nodes)))
    top_hold=ramp(.646,.786,y)
    mass[:,rig.id['Pelvis']]=top_hold
    for s,label in SIDES:
        active=(x*s>0 if s==1 else x<=0)
        seam=(1-top_hold)*active
        hip=ramp(.415,.614,y)
        mass[:,rig.id['Hip'+label]]=hip*seam
        foot=ramp(.275,.154,y)
        mass[:,rig.id['Knee'+label]]=(1-hip)*(1-foot)*seam
        mass[:,rig.id['Ankle'+label]]=foot*seam
    dark=fabric('Faded indigo',(59,64,80),(156,198,167,211),.94)
    model.mesh('Jeans',jeans.v,jeans.f,compact(mass),dark,
               np.stack([.5+2*x,1-y],1),color=jeans.c)
    upper,sole,sock,lace,metal=shoes(src[1],rig)
    suede=fabric('Charcoal suede',(79,76,73),(478,301,498,317),.86)
    rubber=model.material('Sidewall',(43,42,40),.8)
    cotton=fabric('Ribbed cotton',(67,65,67),(477,264,504,270),.92)
    braid=model.material('Flat waxed braid',(49,46,47),.75)
    rings=model.material('Tarnished nickel',(116,110,103),.44,metal=.56)
    for name,part,material in [('Shoes',upper,suede),('Soles',sole,rubber),('Socks',sock,cotton),
                               ('Laces',lace,braid),('Eyelets',metal,rings)]:
        # Lock the braced soles to the stationary root between IK samples.
        # The lower legs meet the same joint position at each authored frame.
        j,a=rigid(len(part.v),rig.id['Root'])
        if name=='Socks':
            for s,label in SIDES:
                ids=np.where(part.v[:,0]*s>0)[0]
                edge=rig.legs[s][2]
                part.v[ids,0]+=.152*(edge[0]-part.v[ids,0])
                part.v[ids,2]+=.157*(edge[2]-.006-part.v[ids,2])
        model.mesh(name,part.v,part.f,(j,a),material,part.uv,color=part.c)
