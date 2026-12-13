"""Match the jersey to the actual full body before gravity is applied."""
from pathlib import Path
import bpy,numpy as np,sys
from mathutils.bvhtree import BVHTree
here=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(here.parents[1]/'commonstreet/assets/residents/coastal-player/player.glb'))
def mesh(key):
    obj=bpy.data.objects[key].data
    obj.calc_loop_triangles()
    p=np.empty((len(obj.vertices),3),'f')
    f=np.empty((len(obj.loop_triangles),3),'i')
    obj.vertices.foreach_get('co',p.ravel())
    obj.loop_triangles.foreach_get('vertices',f.ravel())
    return p.astype('d'),f
body,g=mesh('Body')
v,f=mesh('Crew')
skin=BVHTree.FromPolygons(body,g,all_triangles=True)
for step in range(10):
    for i,p in enumerate(v):
        q,n,_,d=skin.find_nearest(p.tolist())
        delta=(p-np.array(q))@np.array(n)
        if d<.035 and delta<.006:
            v[i]+=(.006-delta)*np.array(n)
    shirt=BVHTree.FromPolygons(v,f,all_triangles=True)
    hits=shirt.overlap(skin)
    selfhits=[(i,j) for i,j in shirt.overlap(shirt) if not set(f[i]).intersection(f[j])]
    print(step,len(hits),len(selfhits),flush=True)
    if not hits and not selfhits:break
    for i in np.unique(f[[i for i,j in hits]]):
        q,n,_,_=skin.find_nearest(v[i].tolist())
        v[i]+=.002*np.array(n)
np.save(Path(sys.argv[-1])/'jersey.npy',v[:,[0,2,1]]*[1,1,-1])
