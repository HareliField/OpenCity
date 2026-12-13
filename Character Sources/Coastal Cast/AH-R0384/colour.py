"""Register the matched straight-on face onto Ivy's original UV islands."""
import io

import cv2
import numpy as np
from PIL import Image

from performance import ROOT
from cast import ramp


def source_map(src,slot):
    rec = src.data['images'][src.data['textures'][slot['index']]['source']]
    return Image.open(io.BytesIO(src.view(rec['bufferView']))).convert('RGB')


def shade(model,src,p,f,uv):
    mat = src.data['materials'][0]
    photo = np.asarray(Image.open(ROOT/'References/front.png').convert('RGB'))
    original = np.array(source_map(src,mat['pbrMetallicRoughness']['baseColorTexture']))
    height,width,_ = original.shape
    # A position raster on the original atlas keeps seams, ears and flyaway hair
    # in the same UV coordinates as the shape. Broaden the edge by a texel.
    pos = np.zeros((height,width,3),'f')
    selected = (p[:,1]>1.365)&((p[:,2]>-.012)|(p[:,1]<1.477))
    pixel = uv*[width,height]-.5
    for face in f[selected[f].any(1)]:
        a,b,c = pixel[face]
        lo,hi = np.floor(np.minimum(np.minimum(a,b),c)-1),np.ceil(np.maximum(np.maximum(a,b),c)+1)
        i,j = np.maximum(lo.astype(int),0)
        stop,end = np.minimum(hi.astype(int),[width,height])
        if i>=stop or j>=end: continue
        v,w = b-a,c-a
        det = v[0]*w[1]-w[0]*v[1]
        if abs(det)<1e-7:continue
        y,x = np.ogrid[j:end,i:stop]
        alpha = ((x-a[0])*w[1]-(y-a[1])*w[0])/det
        beta = ((y-a[1])*v[0]-(x-a[0])*v[1])/det
        inside = (alpha>-.16)&(beta>-.16)&(alpha+beta<1.16)
        q,r,s = p[face]
        pos[j:end,i:stop][inside] = q + alpha[inside,None]*(r-q)+beta[inside,None]*(s-q)
    mask = pos[:,:,1]>1.36
    x,y,z = pos[mask].T
    raw = original[mask].astype('f')
    red,green,blue = raw.T
    # Match cheekbones, lip centre, nose and each eye independently.
    u = 506.0+950*x
    v = np.interp(y,[1.402,1.454,1.503,1.538,1.573,1.608,1.654],[292,245,202,175,139,106,62])
    # OpenCV remap has a 32767-pixel axis limit. Use direct bilinear lookup.
    i,j = np.floor(u).astype('i'),np.floor(v).astype('i')
    du,dv = (u-i)[:,None],(v-j)[:,None]
    registered = ((1-dv)*((1-du)*photo[j,i]+du*photo[j,i+1])
                  + dv*((1-du)*photo[j+1,i]+du*photo[j+1,i+1]))
    light = registered.mean(1,keepdims=True)
    registered = (registered*.965+np.array([6,10,8]))*(1-.08*ramp(181,222,light))
    weight = ramp(.025,.051,z)*ramp(.073,.052,abs(x))*ramp(1.446,1.474,y)*ramp(1.642,1.605,y)
    weight *= np.maximum(ramp(1.635,1.59,y),ramp(55,99,red))
    # Balance the small specular spot below the left eye against its
    # neighboring skin. The engine adds its own changing daylight.
    highlight = np.exp(-((x-.039)/.020)**2-((y-1.547)/.017)**2)
    registered += (np.array([191,139,113])-registered)*(.65*highlight[:,None])
    # Remove the dark split across the bridge and cool specular shadow baked
    # onto the casting. Keep the brow, lip lines and expression asymmetry.
    zone = ramp(.068,.041,abs(x))*ramp(1.489,1.525,y)*ramp(1.57,1.549,y)
    mirror = photo[j,np.clip(1012-i,0,photo.shape[1]-1)]
    registered += (mirror-registered)*(.34*zone[:,None])
    uniform = np.array([188,136,111])
    registered += (uniform-registered)*(.26*zone[:,None])
    fill = raw+(registered-raw)*(weight[:,None])
    # Where the texture bake sampled bare forehead for a separated curl,
    # borrow the local dark-brown value while keeping the relief.
    hairline = np.interp(abs(x),[.0,.035,.046,.054,.062,.074,.089],[1.648,1.641,1.616,1.601,1.588,1.581,1.574])
    hair = ramp(hairline-.004,hairline+.005,y)*ramp(.016,.051,z)*ramp(74,139,red)
    fill += (np.array([48,31,23])+raw*.088-fill)*hair[:,None]
    collar = ramp(1.485,1.45,y)*ramp(-22,-2,blue-red)*ramp(117,66,red)
    fill += (np.array([166,115,87])-fill)*collar[:,None]
    nape = ramp(-.072,-.086,z)*ramp(1.493,1.45,y)
    fill += (np.array([187,139,108])-fill)*(.86*nape[:,None])
    original[mask] = np.clip(fill,0,255).astype('uint8')
    material = dict(name='Ivy / matched scan',pbrMetallicRoughness=dict(
        baseColorTexture=model.tex(Image.fromarray(original)),metallicFactor=0,roughnessFactor=.77))
    material['normalTexture']=dict(**model.tex(source_map(src,mat['normalTexture']),1024),scale=.28)
    model.data['materials'].append(material)
    return len(model.data['materials'])-1
