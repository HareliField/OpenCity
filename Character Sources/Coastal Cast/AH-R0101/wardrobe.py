"""Aubergine rib, pressed taupe twill, clipped grocery list and canvas trainers."""
from PIL import Image,ImageDraw,ImageFont
import cv2
import numpy as np

from bench import *
from material import Trim
from swatches import tile, weave
from anatomy import stance
from patterns import trousers, shoes
from cardigan import pattern, shorten

cv2.setNumThreads(1)


def rib(photo):
    # Reserve the lower strip exclusively for the hand-sewn pocket trim.
    swatch = photo[20:144,1184:1317]
    stock = tile(swatch,1024,1152).astype('f')
    y,x = np.indices(stock.shape[:2])
    # Continuous ribs run down the body and from upper arm to gathered cuff.
    strength = .97+.10*np.sin(.94*x+.16*np.sin(.12*y))+.024*np.cos(.13*y)
    strength *= 1+.09*np.cos(.067*x)*np.cos(.031*y)
    seam = abs(x-512)
    bands = (y<495)&((seam<27)|(y>440))
    strength[bands] *= .88+.096*np.cos(1.76*x[bands])
    for k in [500,524,278,746]:
        strength[:,k:k+2]*=.68
        strength[:,k+3]*=1.18
    for j in [0,512]:
        folds = cv2.resize(photo[22:232,1372:1471],(480,166),interpolation=cv2.INTER_CUBIC)
        stock[849:1015,j+8:j+488] = folds
    dyed = np.clip(stock*strength[:,:,None]*[1.13,.98,1.14],0,255)
    img = weave(dyed,1.86,.036)
    draw=ImageDraw.Draw(img)
    # Draw the tiny stitched blossom in the same position as the salon badge.
    for a in np.arange(4)*np.pi/2+.28:
        t=np.linspace(0,2*np.pi,44)
        radial=5.1*(1+np.cos(t))
        path=list(zip(595+np.cos(a)*radial-3.7*np.sin(a)*np.sin(t),
                      190+np.sin(a)*radial+3.7*np.cos(a)*np.sin(t)))
        draw.line(path,fill=(242,224,207),width=2)
    draw.rectangle((0,1024,180,1151),fill=(240,223,189))
    draw.line((7,1052,164,1052),fill=(193,155,138),width=2)
    draw.line((86,1025,86,1150),fill=(202,182,151),width=4)
    font=ImageFont.truetype('/System/Library/Fonts/Avenir.ttc',17)
    for i,label in enumerate(['coffee','oranges','soap','bread']):
        yy=1043+i*24
        draw.rectangle((14,yy+6,23,yy+15),outline=(114,96,87),width=2)
        draw.text((33,yy),label,font=font,fill=(77,74,78))
    for k,c in enumerate([(138,90,48),(229,185,113),(202,145,74),(77,49,42)]):
        draw.rectangle((203+k*26,1040,225+k*26,1110),fill=c)
    # The outer pocket bands and narrow placket ribs have darker welts.
    for x in [494,531]:
        draw.line((x,23,x,475),fill=(44,25,42),width=3)
    for row in [0,1,2]:
        draw.line((606,266+row*3,756,266+row*3),fill=(99,62,81) if row==1 else (50,27,42),width=2)
    return img


class Plum(Trim):
    def pocket(self,s):
        # Turn the standing rib into a patch pocket with a rolled opening.
        m = np.arange(1,7) if s>0 else np.arange(39,33,-1)
        k = np.linspace(0,1,len(m))
        rows,uv=[],[]
        for j in range(3,10):
            p = self.samples[:,self.sheet.grid[j][m]].copy()
            height = (j-3)/6
            p[:,:,0] += s*(.0004+.002*height*np.sin(k*np.pi))
            p[:,:,2] += .0004+(.0008+.0055*height)*np.sin(k*np.pi)
            p[:,:,1] -= .0095*np.sin(k*np.pi)*height
            rows.append(p)
            uv.append(np.stack([615+132*k,np.full_like(k,434-27*(j-3))],1)/1024)
        self.strip(np.stack(rows,1),uv)
        if s>0:return
        a=rows[-1][:,1]
        b=rows[-1][:,3]
        left=a+.13*(b-a)
        right=b-.17*(b-a)
        width=right-left
        points=[]
        for h in [0,.5,1.]:
            row=[]
            for t in [1.,.5,0]:
                q=left+t*width
                q[:,0]-=.007*h
                q[:,1]+=.046*h-.004*t-.006
                q[:,2]+=.0005-.010*h-.0016*abs(t-.5)
                row.append(q)
            points.append(np.stack(row,1))
        u,v=np.meshgrid([5,84,167],[1147,1088,1029])
        self.strip(np.stack(points,1),np.stack([u,v],2)/1024)
        # A bent brass clip straddles the paper fold and ribbed rim.
        anchor=.5*(left+right)+[0,-.001,.002]
        points=[];tex=[]
        for j,(x,y,z) in enumerate([(.004,-.013,.001),(.004,.016,.002),
                                     (.002,.019,.002),(-.002,.019,.002),(-.004,.016,.002),
                                     (-.004,-.017,.002),(-.001,-.019,.002),(.001,-.017,.002),(.001,.010,.002)]):
            a=np.arange(6)*np.pi/3
            ring=anchor[:,None]+[x,y,z]+np.stack([np.cos(a),.30*np.cos(a),np.sin(a)],1)*.0012
            points.append(ring)
            tex.append(np.stack([213+26*(np.arange(6)%3),np.full(6,1080)],1)/1024)
        self.strip(np.stack(points,1),tex,True)

    def collar(self):
        # A folded back neck continues naturally into the two open facings.
        edge=self.sheet.rims[1]
        u=np.linspace(-1,1,len(edge))
        rows,uv=[],[]
        for i,(height,dr) in enumerate([(0,.0005),(.001,.001),(.003,.003),(-.001,.005),(-.006,.006)]):
            p=self.samples[:,edge].copy()
            radial=p-p.mean(1,keepdims=True)
            radial[:,:,1]=0
            radial/=np.maximum(.001,np.linalg.norm(radial,axis=2,keepdims=True))
            amount=ramp(.89,.44,abs(u))+.024
            p += dr*radial*amount[None,:,None]
            p[:,:,1] += height*amount
            rows.append(p)
            uv.append(np.stack([256+220*u,np.full_like(u,102-i*4)],1)/1024)
        self.strip(np.stack(rows,1),uv)

    def cuffs(self):
        # Turn the knitted edge inward. Lining follows the actual deformed
        # cuff and the preceding ring through the elbow rotation.
        for item in self.sheet.hoops:
            last=item['start']+(item['rows']-1)*32+np.arange(32)
            outside=self.samples[:,last]
            previous=self.samples[:,last-32]
            # Follow each material point backwards along the previous ring.
            # A translated cylinder would cut through the forearm at a bend.
            rows=[];uv=[]
            for k,(amount,thickness) in enumerate([(0.,0.),(-.016,.011),(.02,.025),(.23,.031),(.65,.024)]):
                rim=outside+amount*(previous-outside)
                rows.append(rim+thickness*(rim.mean(1,keepdims=True)-rim))
                uv.append(np.stack([np.arange(32)*11+78,np.full(32,999-6*k)],1)/1024)
            self.strip(np.stack(rows,1),uv,True)

    def output(self):
        self.pocket(1)
        self.pocket(-1)
        self.collar()
        self.cuffs()
        return np.concatenate(self.samples_out,1),np.vstack(self.faces),np.vstack(self.uv)*[1,1024/1152]


def wardrobe(model,rig,src,photo):
    tee,w=pattern(rig,False)
    w=shorten(tee,w,13)
    cotton=weave(tile(photo[255:413,216:259],512,512),2.61,.043)
    mat=model.material('Heather shell',(237,236,236),.96,model.tex(cotton))
    # The underlap sits in permanent shade under the rolled plum cuff.
    shade=np.ones_like(tee.v)
    for item in tee.hoops:
        rows=item['start']+np.arange(item['rows']*32).reshape(-1,32)
        for j,row in enumerate(rows):
            shade[row] += ramp(6,12,j)*(np.array([.286,.162,.264])-1)
    model.mesh('Shell',tee.v,tee.f,w,mat,tee.uv*[2,.041],color=shade)
    pants=trousers(src[1],rig)
    x,y,z=pants.v.T
    cuff=ramp(.29,.13,y)
    x += (x-np.sign(x)*.121)*.067*cuff
    y += cuff*(.023+.003*np.cos(23*x))
    # Side seam at the hip clears the lower edge of the open hem.
    x *= 1-.219*ramp(.584,.915,y)
    x *= 1-.126*np.exp(-((y-.756)/.063)**2)
    z += (-.032-z)*(.155*ramp(.62,.774,y)+.16*ramp(.775,.921,y))
    z += (-.029-z)*.145*np.exp(-((y-.757)/.055)**2)
    y -= .104*ramp(.76,1.023,y)
    # Press the front trouser crease into the section above each shoe.
    centre=np.sign(x)*np.interp(y,[.17,.41,.52,.8],[.123,.111,.103,.103])
    line=np.exp(-((x-centre)/.017)**2)*ramp(.74,.55,y)
    z+=.004*line*ramp(-.031,.02,z)
    plain=tile(photo[575:636,168:213],384,512)
    # Blend a long uninterrupted panel into the trouser grain so the front
    # crease reads as a single narrow line instead of repeated stripes.
    # The cross-grain dies away towards knee height. A long photo panel
    # maps once between waist and ankle, keeping horizontal seams off the knee.
    plain = .22*plain+.78*cv2.resize(photo[555:740,169:214],(384,512))
    mat=model.material('Warm graphite twill',(241,239,232),.88,model.tex(weave(plain,2.32,.043)))
    model.mesh('PressedTwill',stance(pants.v),pants.f,rigid(len(x),rig.id['Pelvis']),mat,
               np.stack([x*3+.50,1-np.clip(y,.0,.999)],1),color=pants.c*(1+.16*line[:,None]))
    leather,sole,socks,lace,metal=shoes(src[1],rig)
    cloth=weave(tile(photo[544:560,1221:1277],256,192),2.19,.083)
    canvas=model.material('Stone canvas',(222,227,238),.89,model.tex(cloth))
    rubber=model.material('Salt rubber',(221,207,182),.75)
    sock=model.material('Wine rib',(89,44,62),.94)
    braid=model.material('Ivory braid',(252,231,197),.91)
    brass=model.material('Antique eyelet',(174,141,101),.46,metal=.48)
    for name,item,mat in [('Trainers',leather,canvas),('Soles',sole,rubber),('Socks',socks,sock),
                            ('Laces',lace,braid),('Eyelets',metal,brass)]:
        j,w=rigid(len(item.v),rig.id['AnkleL'])
        j[item.v[:,0]<0]=rig.id['AnkleR']
        for s,_ in SIDES:
            mask=s*item.v[:,0]>0
            foot=item.v[mask]
            pivot=rig.legs[s][2]
            foot[:,0]+=.07*(pivot[0]-foot[:,0])
            foot[:,2]+=.035*(pivot[2]+.053-foot[:,2])
            foot[:,1]+=.009*ramp(.064,.142,foot[:,2])+.002*ramp(-.086,-.128,foot[:,2])
            foot[:,1]-=np.minimum(.003,.12*foot[:,1])
            item.v[mask]=foot
        model.mesh(name,stance(item.v),item.f,(j,w),mat,item.uv,color=item.c)
