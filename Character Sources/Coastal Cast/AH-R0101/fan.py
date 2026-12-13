"""A brass-bound ten-colour selection. One vertex group per moving sample."""
import numpy as np

from bench import Panel, PIVOT, SHADES, RADIUS, rigid


class Part(Panel):
    def __init__(self,point):
        super().__init__()
        self.centre=point
        self.rgb=[]
        self.bones=[]
        self.tint=np.ones(3)

    def ring(self,coords,shade=1):
        row=self.row(coords+self.centre,0)
        self.rgb.extend(np.broadcast_to(self.tint*shade,(len(row),3)))
        self.bones.extend([self.bone]*len(row))
        return row

    def output(self,model,name,material):
        model.mesh(name,np.array(self.v),np.array(self.f),
                   (np.repeat(np.array(self.bones)[:,None],4,1),np.tile([1.,0,0,0],(len(self.v),1))),
                   material,np.array(self.uv),color=np.clip(self.rgb,0,1))


def flat_shape(part,x,y,z,profiles,axis=2):
    last=None
    for i,(thickness,radius,tone) in enumerate(profiles):
        p=np.stack([radius*x,radius*y+z,np.full(len(x),thickness)],axis=1)
        if axis==1: p=p[:,[0,2,1]]*[1,1,-1]
        ring=part.ring(p,tone)
        if last: part.join(last,ring)
        last=ring
        if i==0:part.f.extend([[ring[0],ring[k+1],ring[k]] for k in range(1,len(ring)-1)])
    part.f.extend([[ring[0],ring[k],ring[k+1]] for k in range(1,len(ring)-1)])


def build(model,rig):
    blade=Part(PIVOT)
    tip=Part(PIVOT)
    hardware=Part(PIVOT)
    a=np.arange(16)*np.pi/8
    c,s=np.cos(a),np.sin(a)
    for j,(name,colour) in enumerate(SHADES):
        key=rig.id['Swatch%02d'%(j+1)]
        blade.bone=tip.bone=key
        layer=.0021*(4.5-j)
        blade.centre=tip.centre=PIVOT+[0,0,layer]
        # Elongated round-ended sticks, in separate axial layers at the pivot.
        b=np.linspace(0,np.pi,7)
        x=.0046*np.r_[np.cos(b),-np.cos(b)]
        y=np.r_[.059+.0046*np.sin(b),-.059-.0046*np.sin(b)]
        flat_shape(blade,x,y,.059,[(-.00082,.994,.84),(-.00058,1,1),(.00074,1,.94),(.00085,.995,1)])
        # A curved gel cap with a raised crown. Add a soft highlight to the outer bevel.
        tip.tint=(np.array(list(bytes.fromhex(colour[1:])))/255.)**2.18
        oval=.00625*c*(1-.061*s)
        length=.0135*np.sign(s)*abs(s)**.76
        flat_shape(tip,oval,length,RADIUS,[(-.00064,.83,.69),(.00066,.99,.85),(.0014,1,.94),
                                            (.0023,.85,1.05),(.00345,.46,1.02),(.00375,.14,1.16)])
    # Wrapped oak tail centred below the swivel. The fingers drive this rigid grip.
    blade.bone=hardware.bone=rig.id['Fan']
    blade.centre=PIVOT
    blade.tint=np.array([.84,.75,.57])
    flat_shape(blade,.010*c,.010*s,0,[(-.069,.73,.80),(-.067,.96,1),(-.062,1,1),
                                      (-.021,1.06,.98),(-.017,.87,.8),(-.012,.95,1),(-.006,.83,.82)],axis=1)
    for h in [-.063,-.058,-.053,-.048,-.043,-.038,-.033,-.028,-.023]:
        blade.tint=np.array([.40,.25,.105])
        flat_shape(blade,.0118*c,.0118*s,0,[(h-.001,1,.87),(h,1.03,1),(h+.00085,1,.95)],axis=1)
    flat_shape(hardware,.0067*c,.0067*s,0,[(-.012,.56,.72),(-.0105,.99,1.15),(-.010,.42,.73),
                                            (.010,.42,.79),(.011,1,.87),(.012,1,1.17),(.013,.76,1.10),(.0134,.22,1.3)])
    blade.output(model,'Samples',model.material('Ivory sticks',(246,226,189),.54))
    tip.output(model,'Lacquer',model.material('Gel colours',(255,255,255),.225,metal=.042))
    hardware.output(model,'Eyelet',model.material('Brass pivot',(212,153,66),.34,metal=.53))
