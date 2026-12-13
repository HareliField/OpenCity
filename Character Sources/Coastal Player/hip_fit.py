"""Give the thumbs and forearms clearance at the two hip seams."""
from package import ASSET,GLB
from record import decode,encode,local_limit
from rig import ramp
from relax import folded
from collisions import Contacts
from pathlib import Path
import numpy as np
import sys

def adjust(src,dst):
    meta,raw=decode(src)
    asset=GLB(ASSET/'player.glb')
    assert meta['sha256']==asset.sha
    data={k:v.astype('d')/meta['units'] for k,v in raw.items()}
    m=asset.mesh(2)
    X,Y,Z=m['POSITION'].T
    q=data['Field']
    seam=ramp(1.075,.957,Y)*ramp(.145,.218,abs(X))*ramp(.165,.086,abs(Z))
    seam[1357:]=0
    q[:,:,0]-=.0075*seam*np.sign(X)
    folded(Contacts(),q,m['tri'])
    data['Field']=local_limit(q,m['POSITION'],m['tri'],1.197,14)
    encode(data,dst,asset)
if __name__=='__main__':adjust(Path(sys.argv[1]),Path(sys.argv[2]))
