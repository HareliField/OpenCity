"""Run in Blender background mode to fit and test the single-sheet outer garment."""
from pathlib import Path
import bpy, bmesh, sys, json, runpy, tempfile, contextlib, io
import numpy as np
from mathutils.bvhtree import BVHTree

HERE=Path(__file__).resolve().parent
LAB=HERE.parent/'Character Build Test'/'Field Jacket'
sys.path[:0]=[str(HERE),str(LAB/'Lab')]
import adapter
solver=runpy.run_path(str(LAB/'solver/rebake.py'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(HERE.parents[1]/'commonstreet/assets/residents/coastal-player/player.glb'))
def arrays(mesh):
    mesh.calc_loop_triangles()
    v=np.empty((len(mesh.vertices),3),'f')
    f=np.empty((len(mesh.loop_triangles),3),'i')
    mesh.vertices.foreach_get('co',v.ravel())
    mesh.loop_triangles.foreach_get('vertices',f.ravel())
    return v.astype('d'),f

def proxy():
    """Weld UV splits and simplify the collision body. Retain the full render mesh."""
    body=bpy.data.objects['Body']
    mesh=body.data
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.000002)
    bm.to_mesh(mesh)
    bm.free()
    for mod in list(body.modifiers):body.modifiers.remove(mod)
    mod=body.modifiers.new('Collision surface','DECIMATE')
    mod.ratio=.043
    mod.use_collapse_triangulate=True
    dep=bpy.context.evaluated_depsgraph_get()
    dep.update()
    v,f=arrays(body.evaluated_get(dep).data)
    adapter.check_body(v,f)
    return v,f

def overlap(a,fa,b,fb):
    treeA=BVHTree.FromPolygons(a,fa,all_triangles=True)
    treeB=BVHTree.FromPolygons(b,fb,all_triangles=True)
    pairs=treeA.overlap(treeB)
    return len(pairs),np.unique([i for i,j in pairs])

v,t=proxy()
j=bpy.data.objects['Field']
rest,f=arrays(j.data)
tee,tf=arrays(bpy.data.objects['Crew'].data)
print('BVH',v.shape,t.shape,rest.shape,flush=True)
print('Intersections before body, shirt, self',overlap(rest,f,v,t)[0],overlap(rest,f,tee,tf)[0],overlap(rest,f,rest,f)[0],flush=True)
profile=json.loads((LAB/'Lab/profiles/garment.json').read_text())
profile['hoops']=[dict(start=len(rest)-1920+i*960,count=40,rows=24) for i in range(2)]
adapter.build(rest,f,profile)
if '--fit' in sys.argv:
    tree=BVHTree.FromPolygons(v,t,all_triangles=True)
    # Push the cut outside the welded proxy before gravity is applied.
    for k in range(12):
        for i,p in enumerate(rest):
            q,n,_,distance=tree.find_nearest(p.tolist())
            d=(p-np.array(q))@np.array(n)
            if d<.007 and distance<.035:rest[i]+=(.007-d)*np.array(n)
        count,bad=overlap(rest,f,v,t)
        if count==0:break
        for index in np.unique(f[bad]):
            q,n,_,distance=tree.find_nearest(rest[index].tolist())
            rest[index]+=.003*np.array(n)
    print('Initial fit body, self',overlap(rest,f,v,t)[0],overlap(rest,f,rest,f)[0],flush=True)
    frames=37
    bodies=np.repeat(v[None],frames,axis=0)
    # Controlled sidestep and rise. The cloth is free. The body follows a smooth acceleration.
    time=np.arange(frames)/30
    bodies[:,:,0]+=.13*np.sin(np.pi*time[:,None]/1.2)**2
    bodies[:,:,2]+=.042*np.sin(2*np.pi*time[:,None]/1.2)**2
    fps=30
    label='drape'
    if '--walk' in sys.argv:
        label='walking-drape'
        fps=24
        import struct
        from mathutils.kdtree import KDTree
        glb=(HERE.parents[1]/'commonstreet/assets/residents/coastal-player/player.glb').read_bytes()
        size=struct.unpack_from('<I',glb,12)[0]
        doc=json.loads(glb[20:20+size])
        attrs=doc['meshes'][0]['primitives'][0]['attributes']
        def data(key,dtype,width):
            a=doc['accessors'][attrs[key]]
            offset=28+size+doc['bufferViews'][a['bufferView']]['byteOffset']
            return np.frombuffer(glb,dtype,count=a['count']*width,offset=offset).reshape(-1,width)
        points=data('POSITION','f',3)
        tree=KDTree(len(points))
        for i,point in enumerate(points):tree.insert(point,i)
        tree.balance()
        orig=v[:,[0,2,1]]*[1,1,-1]
        ids=np.array([tree.find(q)[1] for q in orig])
        joints=data('JOINTS_0','B',4)[ids]
        weights=data('WEIGHTS_0','f',4)[ids]
        seq=json.loads((HERE/'clips.json').read_text())['walk']['frames']
        posed=[]
        for frame in seq:
            b=np.array(frame).reshape(-1,4,4).transpose(0,2,1)
            mat=sum(b[joints[:,i],:3]*weights[:,i,None,None] for i in range(4))
            q=np.einsum('ijk,ik->ij',mat[:,:,:3],orig)+mat[:,:,3]
            posed.append(q[:,[0,2,1]]*[1,-1,1])
        t0=.5-.5*np.cos(np.arange(24)*np.pi/24)
        prep=v[None]+t0[:,None,None]*(posed[0]-v)[None]
        bodies=np.concatenate([prep,np.stack(posed)])
        profile['transport']=True
        if '--dense' in sys.argv:
            label='walking-dense'; fps*=4
            alpha=np.arange(4)/4
            sub=bodies[:-1,None]+alpha[None,:,None,None]*(bodies[1:,None]-bodies[:-1,None])
            bodies=np.concatenate([sub.reshape(-1,len(v),3),bodies[-1:]])
    # Center vertically, as in the Lab.
    bodies[:,:,2]-=.91;rest[:,2]-=.91
    with tempfile.TemporaryDirectory() as tmp:
        cloth=solver['simulate'](tmp,rest,f,bodies,t,fps,profile)
        report=io.StringIO()
        try:
            with contextlib.redirect_stdout(report):
                solver['verify'](tmp,rest,f,bodies,t,cloth,generic=True)
            passed=True
        except RuntimeError:
            passed=False
        print('Fabric Lab checks',passed,report.getvalue(),flush=True)
        checks=json.loads(report.getvalue())
        checks.update(passed=passed,bodyTriangles=len(t),test='24-frame ease into shipped walk + one cycle' if fps>=48 or fps==24 else 'Free jacket over a translated, standing proxy',fps=fps)
        np.savez_compressed(HERE/(label+'.npz'),cut=rest,cloth=cloth.astype('f'),faces=f,offset=bodies[:,0]-bodies[0,0])
        (HERE/(label+'.json')).write_text(json.dumps(checks,indent=2)+'\n')
