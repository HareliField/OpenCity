"""Run after reopening the master. Check evaluated body and footwear across the sampled actions."""
from pathlib import Path
import bpy,json,struct
import numpy as np
HERE=Path(__file__).resolve().parent
rig=bpy.data.objects['RootNode']
scene=bpy.context.scene
actions=json.loads((HERE/'clips.json').read_text())
assert len(rig.pose.bones)==81
assert set(actions)==set(bpy.data.actions.keys())
deps=bpy.context.evaluated_depsgraph_get()
with (HERE.parents[1]/'commonstreet/assets/residents/coastal-player/fabric.bin').open('rb') as stream:
    meta=json.loads(stream.read(struct.unpack('<I',stream.read(4))[0]))
    cache=np.frombuffer(stream.read(),'<i2')
report={}
for name,take in actions.items():
    rig.animation_data.action=bpy.data.actions[name]
    samples=sorted(set([0,len(take['frames'])//2,len(take['frames'])-1,int(np.argmax(take['eyes']))]+([4,12] if name=='run' else [])))
    body=bpy.data.objects["Body"]
    shoe=bpy.data.objects['Sole']
    visits=[]
    for i in samples:
        scene.frame_set(i+1)
        deps.update()
        data=body.evaluated_get(deps).data
        coords=np.empty((len(data.vertices),3),'f')
        data.vertices.foreach_get('co',coords.ravel())
        foot=shoe.evaluated_get(deps).data
        sole=np.empty((len(foot.vertices),3),'f')
        foot.vertices.foreach_get('co',sole.ravel())
        assert np.isfinite(coords).all() and np.isfinite(sole).all()
        assert len(data.polygons)<240000 and coords[:,2].max()>1.21
        assert -.003 < sole[:,2].min() < .071
        if name not in ('run','walk-to-run','run-to-agree'):assert sole[:,2].min()<.012
        closure=float(body.data.shape_keys.key_blocks["Eyelids"].value)
        assert abs(closure-take["eyes"][i])<.00001
        actual=[]
        for key in ['Field','Collar']:
            sheet=bpy.data.objects[key].evaluated_get(deps).data
            pos,n=meta['parts'][key]
            sample=meta['clips'][name][0]+i
            expected=cache[pos+3*n*sample:pos+3*n*(sample+1)].reshape(-1,3)[:,[0,2,1]]*[1,-1,1]/meta['units']
            q=np.empty((n,3),'f')
            sheet.vertices.foreach_get('co',q.ravel())
            error=float(abs(q-expected).max())
            assert error<.0001,(name,i,key,error)
            actual.append(error)
        visits.append(dict(frame=i+1,maximumFabricCoordinateError=max(actual),eyelidClosure=closure,visibleBodyFaces=len(data.polygons),minSoleHeight=float(sole[:,2].min()),crown=float(coords[:,2].max())))
    report[name]=visits
rig['undercoat']=0.
rig.update_tag()
scene.frame_set(1)
deps.update()
count=len(body.evaluated_get(deps).data.polygons)
assert count==115093,count
rig['undercoat']=1.
print(json.dumps(report))
(HERE/'master-check.json').write_text(json.dumps(report,indent=2)+'\n')
