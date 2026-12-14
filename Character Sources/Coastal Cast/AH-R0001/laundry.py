"""Washed cotton on a coated wire frame and a braked transfer trolley."""
from movement import *

A,B=.421,.226
HEIGHT_GRIP=ORIGIN[1]-.010
Z_GRIP=ORIGIN[2]-.013


class Part(Panel):
    def bar(self,a,b,r,n=10,shade=1.):
        axis=unit(np.subtract(b,a))
        u=unit(np.cross(axis,np.eye(3)[np.argmin(abs(axis))]))
        v=np.cross(axis,u)
        phi=np.arange(n)*2*np.pi/n
        ring=np.outer(np.cos(phi),u)+np.outer(np.sin(phi),v)
        for i,(p,scale) in enumerate([(a,.87),(np.array(a)+r*.17*axis,1),(np.array(b)-r*.17*axis,1),(b,.87)]):
            row=self.row(p+ring*scale*r,i/3,shade)
            if i:self.join(last,row)
            if i in (0,3):
                rim=row[::-1] if i==0 else row
                self.f.extend([[rim[0],j,k] for j,k in zip(rim[1:],rim[2:])])
            last=row

    def slab(self,base,dims,corner,shade=1.,fold=0.):
        w,h,d=np.array(dims)*.5
        bevel=min(h*.52,corner*.48)
        phi=np.arange(48)*np.pi/24+np.pi/48
        sx,cz=np.sin(phi),np.cos(phi)
        for i,(height,rad) in enumerate([(-h,corner-bevel),(-h+bevel,corner),
                                         (h-bevel,corner),(h,corner-bevel)]):
            x=(w-corner)*np.sign(sx)+rad*sx
            z=(d-corner)*np.sign(cz)+rad*cz
            y=height+fold*(np.sin(3*phi+.31*i)+.61*np.cos(8*phi-1.8*i))
            row=self.row(base+np.stack([x,y,z],1),i/3,shade)
            if i:self.join(last,row)
            if i in (0,3):
                rim=row[::-1] if i==0 else row
                self.f.extend([[rim[0],j,k] for j,k in zip(rim[1:],rim[2:])])
            last=row


def export(model,rig):
    def add(name,part,rgb,load=False,metal=0.,texture=None):
        material=model.material(name,rgb,.78-.38*metal,texture,metal)
        part.finish()
        w=rigid(len(part.v),rig.id['Basket' if load else 'Root'])
        model.mesh(name,part.v,part.f,w,material,part.uv,color=part.c)

    tray,tube,tyre,brake=Part(),Part(),Part(),Part()
    z0=ORIGIN[2]
    tray.slab([0,TABLE-.018,z0],[2*A,.036,2*B],.039)
    tray.slab([0,TABLE-.039,z0],[2*A-.018,.012,2*B-.018],.033,.62)
    for s in (-1,1):
        x=s*(A-.068)
        for k in (-1,1):
            z=z0+k*(B-.058)
            tube.bar([x,.089,z],[x,TABLE-.036,z],.019,14)
            tube.bar([x,.095,z],[x,.130,z],.025,14,.79)
            tyre.bar([x-.017,.049,z],[x+.017,.049,z],.049,20)
            tube.bar([x-.021,.049,z],[x+.021,.049,z],.030,16)
            tube.bar([x-.027,.049,z],[x+.027,.049,z],.009,10,.51)
            for sign in (-1,1):
                tube.slab([x+sign*.023,.079,z],[.007,.076,.037],.003,.87)
            if k<0:
                brake.slab([x,.093,z-.045],[.078,.014,.059],.005)
                for i in range(4):
                    brake.slab([x,.101,z-.060+i*.009],[.069,.003,.003],.001,.68)
            tube.bar([x,.15,z],[-x,.15,z],.011) if s>0 else None
        tube.bar([x,.151,z0-B+.058],[x,.151,z0+B-.058],.011)
    add('Trolley',tray,(105,133,128))
    add('Chrome',tube,(162,174,175),metal=.67)
    add('Castors',tyre,(36,41,39))
    add('Pedals',brake,(136,63,46))

    wire,bar,anchors=Part(),Part(),Part()
    # The seat is coplanar with the rubber mat. Keep the lower hoop above it.
    wire.slab([0,TABLE+.007,z0],[.502,.014,.295],.071,.81)
    phi=np.arange(36)*np.pi/18
    def ring(t):
        x,z=np.sin(phi),np.cos(phi)
        return np.stack([.314*np.sign(x)*abs(x)**.62*(.785+.215*t),
                         np.full(len(phi),TABLE+.014+.242*t),
                         z0+(DEPTH*.5-.007)*np.sign(z)*abs(z)**.62*(.77+.23*t)],1)
    for i in range(6):
        row=ring(i*.2)
        for a,b in zip(row,np.roll(row,1,axis=0)):
            wire.bar(a,b,.0066 if i==5 else .0034,7)
    for a,b in zip(ring(0),ring(1)):
        wire.bar(a,b,.0035,7,.86)
    for s,label in SIDES:
        bar.bar([s*.210,HEIGHT_GRIP,Z_GRIP],[s*.382,HEIGHT_GRIP,Z_GRIP],RADIUS+.0016,64)
        for x in [.210,.382]:
            a=[s*x,HEIGHT_GRIP,Z_GRIP]
            b=[s*x,.793,Z_GRIP]
            c=[s*.314,.756,Z_GRIP]
            anchors.bar(a,b,.009,12)
            anchors.bar(b,c,.009,12)
            anchors.bar([s*x-.005,HEIGHT_GRIP,Z_GRIP],[s*x+.005,HEIGHT_GRIP,Z_GRIP],.016,16,.64)
    add('WashBasket',wire,(89,139,132),True,.28)
    add('Stays',anchors,(55,90,89),True,.21)
    add('Grips',bar,(33,71,77),True)
    q=bar.v-[0,HEIGHT_GRIP,Z_GRIP]
    q[:,0]=0
    d=-.0016*q/(RADIUS+.0016)
    foam=model.data['meshes'][-1]
    foam.update(weights=[0],extras=dict(targetNames=['Squeeze']))
    foam['primitives'][0]['targets']=[dict(POSITION=model.attr(d))]
    for j,rgb in enumerate([(154,151,134),(119,142,144),(198,184,154)]):
        towel=Part()
        c=TABLE+.045+j*.062
        for i in range(3):
            towel.slab([(-1)**j*.015,c+(i-1)*.019,z0+.008*(-1)**i],[.407,.022,.212],
                       .028,1-.068*(2-i),.0013)
        add('Linen'+str(j),towel,rgb,True)
