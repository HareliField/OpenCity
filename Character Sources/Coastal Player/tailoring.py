"""Map cloth detail from the original wardrobe reference into the pattern's panel space."""
from package import HERE
import numpy as np
from PIL import Image
from patterns import Panel

def fabric(cut,layer):
    # The source rows used here only contain textile. Trim falls on the outer
    # plackets and the pockets remain aligned when the sleeve moves independently.
    art=np.array(Image.open(HERE/'References/outfit.png').convert('RGB'),'f')
    y,x=np.indices((1024,1024))/1023
    col=48*x
    front=np.minimum(col,48-col)
    if layer=='Field':
        h=.895+y*.674
        sy=np.interp(h,[.895,1.225,1.405,1.501,1.569],[448,296,218,198,176])
        sx=np.interp(front,[0,1,6,8,12],[227,218,172,177,187])
        sx=np.where(x<.5,496-sx,sx)
        sy=np.maximum(sy,185+10*np.minimum(1,front/7))
        back=(front>=12)
        sx=np.where(back,np.interp(col,[12,24,36],[617,672,732]),sx)
        sy=np.where(back,np.interp(h,[.895,1.225,1.405,1.501,1.569],[443,296,214,176,162]),sy)
        for i in range(cut.hoops[0]['start']):
            cut.uv[i]=[cut.uv[i,0]*49/192,(cut.uv[i,1]/3-.895)/.674]
    elif layer=='Crew':
        # The original shirt occupies too few reference pixels for a usable
        # cylindrical unwrap. A sand-coloured jersey, shaped by actual folds,
        # keeps the neckline clean and avoids a painted crease at centre front.
        rng=np.random.default_rng(82)
        fleck=rng.normal(0,4.5,x.shape)
        jersey=np.sin(2*np.pi*192*x+np.sin(2*np.pi*126*y))*.84
        tone=jersey+fleck+2*np.cos(2*np.pi*(41*x+4*y))
        cut.uv[:,0]=(cut.uv[:,0]/4+.5)%1.0
        cut.uv[:,1]=(cut.uv[:,1]/3-.913)/.656
        return Image.fromarray(np.clip(np.array([218,209,194])+tone[:,:,None],0,255).astype('uint8'))
    elif layer=='Twill':
        h=.121+y*.901
        sx=186+np.sin(2*np.pi*x)*19
        sy=np.interp(h,[.121,.51,.81,1.022],[795,626,511,458])
        cut.uv[:,0]/=2
        cut.uv[:,1]=(cut.uv[:,1]/3-.121)/.901
        cut.uv[2*34*32-11:,0]*=.5
    data=art[np.clip(sy.astype('i'),0,886),np.clip(sx.astype('i'),0,1773)]
    if layer=='Field':
        data[data.mean(2)>123]=[53,67,72]
    if layer=='Twill':
        data[data.mean(2)>103]=[62,60,64]
    if layer=='Field':
        # Allocate a separate strip for both sleeves and decorate it with
        # fine warp and weft, a lengthwise double seam and cuff binding.
        cut.uv[:,1]=.53+.46*cut.uv[:,1]
        atlas=np.empty_like(data)
        atlas[535:]=data[np.clip(((np.arange(535,1024)/1023-.53)/.46*1023).astype('i'),0,1023)]
        u=x[:535];v=y[:535]*2
        wave=3*np.sin(14*u+np.sin(5*v))+2*np.sin(57*u+2*np.cos(13*v))
        binding=11*np.exp(-((v-.902)/.006)**2)+8*np.exp(-((v-.96)/.007)**2)
        seams=sum(9*np.exp(-((u-q)/.005)**2) for q in [.405,.419,.853,.863])
        thread=((np.cos(v*2*np.pi*66)>.14)*12*np.exp(-((u-.412)/.004)**2))
        atlas[:535]=np.array([54,72,77])+(wave-binding-seams+thread)[:,:,None]
        data=atlas
        for r in cut.hoops:
            i=r['start']
            for j in range(r['rows']):
                a=np.arange(r['count'])*2*np.pi/r['count']
                # A folded UV avoids crossing the whole atlas at the back seam.
                cut.uv[i:i+r['count']]=np.stack([.5-.48*np.cos(a-.39),np.full_like(a,.016+.47*j/(r['rows']-1))],1)
                i+=r['count']
    shade=np.random.default_rng(27).normal(0,3,x.shape)+1.85*np.sin(np.pi/2*(x+y)*1024)
    return Image.fromarray(np.clip(data*1.14+shade[:,:,None],0,255).astype('uint8'))

def attachment():
    # Material coordinates in the yoke grid. Follow one actual triangle
    # beneath each sample, including through the folded collar points.
    grid=np.full((31,49),-1,int)
    i=0
    for row in range(31):
        for col in range(49):
            if 14<row<24 and (7<col<17 or 31<col<41):continue
            grid[row,col]=i;i+=1
    assert i==1357
    x=np.arange(97)*.5
    side=np.minimum(x,48-x)
    result=[]
    for t in np.linspace(0,1,19):
        u=np.interp(side,[0,1,2,3,4,6,8,12,24],[.55,1.5,3.34,3.8,4.32,5.8,8,12,24])
        v=np.interp(side,[0,1,2,3,4,6,8,12,24],[23.35,22.75,21.5,22.65,23.6,24.2,24.8,25.3,25])
        rows=30+(v-30)*t
        cols=x+(np.where(x<24,u,48-u)-x)*t
        for ix,(r,c) in enumerate(zip(rows,cols)):
            a=min(int(r),29);b=min(int(c),47)
            i,j=r-a,c-b
            if i>j:
                tri=[grid[a,b],grid[a+1,b+1],grid[a+1,b]]
                weights=[1-i,j,i-j]
            else:
                tri=[grid[a,b],grid[a,b+1],grid[a+1,b+1]]
                weights=[1-j,j-i,i]
            assert min(tri)>=0
            clearance=.0035+.004*np.sin(np.pi*t)+.0022*t
            result.append((tri,weights,clearance))
    return tuple(np.array(x) for x in zip(*result))

def attached_positions(v,f,basis=None):
    from package import normals
    tri,w,d=attachment() if basis is None else basis
    normal=np.einsum('ij,ijk->ik',w,normals(v,f)[tri])
    normal/=np.maximum(1.e-8,np.linalg.norm(normal,axis=1,keepdims=True))
    return np.einsum('ij,ijk->ik',w,v[tri])+normal*d[:,None]

def collar(cut):
    part=Panel()
    last=None
    lines=attached_positions(cut.v,cut.f).reshape(19,97,3)
    for j,line in enumerate(lines):
        shade=np.ones(97)*(.60 if j in (1,17) else 1)
        shade[[0,96]]*=.74
        row=part.row(line,j/18,shade)
        if last:part.join(last,row,False,True)
        last=row
    return part.finish()
