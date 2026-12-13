"""An original twelve-inch album, printed edge, worn board and two faces."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from performance import WIDTH, THICKNESS, OFFER
from cast import rigid

TITLE = 'Landing Light'
FONT = '/System/Library/Fonts/Avenir Next.ttc'
BOLD = '/System/Library/Fonts/Avenir Next Condensed.ttc'


def print_sheet():
    # 768 px per side. Ivory stock, two spot colours and a warm orange disc.
    cream = (246,226,185)
    cyan = (58,157,151)
    blue = (27,61,72)
    red = (225,81,44)
    stock = Image.new('RGB',(1536,768),cream)
    d = ImageDraw.Draw(stock)
    def type_at(x,y,text,size,tint=blue,bold=False):
        f = ImageFont.truetype(BOLD if bold else FONT,size,index=6 if bold else 0)
        d.text((x,y),text,fill=tint,font=f,anchor='lt')
    d.rectangle((18,18,749,749),fill=blue)
    d.ellipse((206,111,710,615),fill=red)
    # The illuminated landing doubles as a piano keyboard.
    for k in range(18):
        x = 38+40*k
        y = 680-18*k
        d.polygon([(x,y),(x+35,y-16),(x+35,735),(x,735)],fill=cyan)
        d.polygon([(x,y),(x+35,y-16),(x-42,y-44),(x-77,y-27)],fill=cream)
        if k%7 not in [1,4]:
            d.polygon([(x+24,y-12),(x+39,y-19),(x-8,y-36),(x-23,y-30)],fill=blue)
    for i in range(15):
        d.arc((488-i*4,288-i*4,687+i*4,487+i*4),238,303,fill=cream,width=2)
    type_at(47,42,'THE SECOND FLIGHT',31,cream)
    type_at(51,102,'LANDING',140,cream,True)
    type_at(50,223,'LIGHT',152,cream,True)
    type_at(561,45,'CS 384 / LP',20,cream)
    type_at(613,700,'STEREO',18,blue)
    # The owner reads the reverse. The panel has its own orientation and spine.
    d.rectangle((787,18,1517,750),outline=blue,width=4)
    d.rectangle((807,39,1495,261),fill=cyan)
    d.ellipse((1220,58,1404,242),fill=red)
    for i in range(11):
        d.rectangle((823+31*i,229-i*14,847+31*i,245),fill=blue)
    type_at(825,58,'THE SECOND FLIGHT',24,cream)
    type_at(823,104,'LANDING LIGHT',47,cream,True)
    for x,label,tracks in [
            (826,'SIDE A',['Landing Light','The First Flight','In the Hall','Open Window']),
            (1157,'SIDE B',['Small Hours','Into the Foam','Listen Again','Night Landing'])]:
        type_at(x,302,label,39,red,True)
        for i,name in enumerate(tracks):
            type_at(x,370+i*45,'%02d   %s'%(i+1,name),22)
    d.line((826,579,1471,579),fill=blue,width=3)
    type_at(826,605,'PIANO   /   UPRIGHT BASS   /   BRUSHES',19)
    type_at(826,645,'COMMONSTREET    •    LIVE AT THE LANDING',18)
    type_at(826,689,'COASTAL VINYL     /     12 INCH     /     CS 384',16)
    # Worn print, off-register flecks and handling at the corners.
    rng = np.random.default_rng(384)
    for _ in range(1800):
        x,y = rng.integers(0,768,2)
        if min(x,767-x,y,767-y)>58: continue
        for start in [0,768]:d.line((x+start,y,x+start+5,y),fill=cream)
    rgb = np.array(stock,dtype='f')
    rgb += rng.normal(0,5.0,rgb.shape[:2]).astype('f')[:,:,None]
    return Image.fromarray(np.clip(rgb,0,255).astype('uint8'))


def build(model,rig):
    sheet = print_sheet()
    paper = model.material('Worn lithograph',(255,255,255),.74,model.tex(sheet))
    q = WIDTH/2
    t = THICKNESS/2
    points,tri,uv = [],[],[]
    def panel(corners,coords):
        k=len(points)
        points.extend(corners)
        tri.extend([[k,k+1,k+2],[k,k+2,k+3]])
        uv.extend(coords)
    frame = [(-q,-q),(q,-q),(q,q),(-q,q)]
    for s in [1,-1]:
        u = 0 if s>0 else .5
        panel([(s*x,y,s*t) for x,y in frame],[(u+.002,.996),(u+.498,.996),(u+.498,.004),(u+.002,.004)])
    for (x,y),(u,v) in zip(frame,frame[1:]+frame[:1]):
        panel([(x,y,-t),(u,v,-t),(u,v,t),(x,y,t)],[(.003,.97),(.003,.03),(.008,.03),(.008,.97)])
    model.mesh('LandingLight',np.array(points)+OFFER,np.array(tri),rigid(len(points),rig.id['Record']),
               paper,np.array(uv),extra=dict(title=TITLE,artist='The Second Flight',side=WIDTH,thickness=THICKNESS))
