"""Blender collision proxy. Always write intermediates to an explicit cache folder."""
import sys
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from drape import v,t
import numpy as np,struct,json
from mathutils.kdtree import KDTree
buf=(here.parents[1]/'commonstreet/assets/residents/coastal-player/player.glb').read_bytes()
size=struct.unpack_from('<I',buf,12)[0]
doc=json.loads(buf[20:20+size])
attrs=doc['meshes'][0]['primitives'][0]['attributes']
def data(key,dtype,width):
    a=doc['accessors'][attrs[key]]
    offset=28+size+doc['bufferViews'][a['bufferView']]['byteOffset']
    return np.frombuffer(buf,dtype,count=a['count']*width,offset=offset).reshape(-1,width)
points=data('POSITION','f',3)
tree=KDTree(len(points))
for i,point in enumerate(points):tree.insert(point,i)
tree.balance()
orig=v[:,[0,2,1]]*[1,1,-1]
ids=np.array([tree.find(q)[1] for q in orig])
joints=data('JOINTS_0','B',4)[ids]
weights=data('WEIGHTS_0','f',4)[ids]
np.savez_compressed(Path(sys.argv[-1])/'body-proxy.npz',v=orig,f=t,j=joints,w=weights)
