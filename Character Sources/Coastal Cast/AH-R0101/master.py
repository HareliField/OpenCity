"""Editable salon performance, with individually poseable swatches and digits."""
from pathlib import Path
import json
import struct
import sys

import bpy
from mathutils import Matrix, Quaternion
import numpy as np

base=Path(__file__).resolve().parent
glb=base.parents[2]/'commonstreet/assets/residents/coastal-cast/AH-R0101/suki.glb'
dest=base/'Suki Mossman.blend'
with glb.open('rb') as file:
    file.seek(12)
    length=struct.unpack('<I',file.read(4))[0]
    file.seek(20)
    spec=json.loads(file.read(length))
names=[spec['nodes'][k]['name'] for k in spec['skins'][0]['joints']]
controls=next(n['extras'] for n in spec['nodes'] if n['name']=='Cardigan')
motion=json.loads((base/'.scratch/take.json').read_text())
fabric=np.fromfile(base/'.scratch/take.bin','<f4').reshape(len(motion),-1,3)
axes=Matrix.Rotation(np.pi/2,4,'X')


def transforms(rig,sample):
    local=rig.matrix_world.inverted()@axes
    inverse=local.inverted()
    pose=np.array(sample['matrices']).reshape(-1,4,4).transpose(0,2,1)
    return {name:local@Matrix(matrix)@inverse for name,matrix in zip(names,pose)}


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    sc=bpy.context.scene
    rig=next(o for o in sc.objects if o.type=='ARMATURE')
    rig.name='Suki Mossman / AH-R0101'
    rig.animation_data_create()
    rig.animation_data.action=bpy.data.actions.new('Ten fingers / Verve Nail Studio')
    for j,(name,color) in enumerate(controls['shades'],1):
        rig.pose.bones['Swatch%02d'%j]['shade']=name+'  '+color
    lids=sc.objects['Suki'].data.shape_keys.key_blocks
    lids['Glance'].slider_min=-1.
    knit=sc.objects['Cardigan']
    knit.shape_key_add(name='Initial drape')
    track=knit.data.shape_keys
    track.use_relative=False
    previous=None
    for frame,sample in enumerate(motion,1):
        d=transforms(rig,sample)
        for key in ['Root',*controls['order']]:
            bone=rig.pose.bones[key]
            rest=bone.bone.matrix_local
            parent=d[bone.parent.name] if bone.parent and bone.parent.name in d else Matrix.Identity(4)
            m=rest.inverted()@parent.inverted()@d[key]@rest
            q=m.to_quaternion()
            q.make_compatible(bone.rotation_quaternion)
            bone.rotation_mode='QUATERNION'
            bone.rotation_quaternion=q
            bone.keyframe_insert('rotation_quaternion',group=key,frame=frame)
            if key=='Fan':
                bone.location=m.translation
                bone.keyframe_insert('location',group=key,frame=frame)
        if sample['activity']!=previous:
            previous=sample['activity']
            sc.timeline_markers.new(previous.title(),frame=frame)
        for control,value in zip(lids[1:],sample['morphs']):
            control.value=value
            control.keyframe_insert('value',frame=frame)
        shape=knit.shape_key_add(name='Cardigan %03d'%frame,from_mix=False)
        shape.interpolation='KEY_LINEAR'
        shape.data.foreach_set('co',np.ascontiguousarray(fabric[frame-1][:,[0,2,1]]*[1,-1,1],'f').ravel())
    track.driver_add('eval_time').driver.expression='frame*10'
    sc.frame_start,sc.frame_end=1,len(motion)-1
    sc.render.fps=24
    sc.unit_settings.system='METRIC'
    sc['Station']='Verve Nail Studio. Floor origin, -Y toward polish wall. Counter height 0.866 m.'
    sc['Samples']='Turn each Swatch around the local pivot. The corresponding polish name is on each pose bone.'
    sc.frame_set(52)
    rig.hide_set(True)
    for ob in sc.objects:ob.select_set(False)
    for img in bpy.data.images:
        if img.type=='IMAGE' and img.has_data and not img.packed_file:img.pack()
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.region_3d.view_rotation=Quaternion((1,0,0),np.pi/2)
                view.region_3d.view_distance=2.6
                view.region_3d.view_location=(0,-.12,.849)
                view.region_3d.view_perspective='ORTHO'
                view.shading.color_type='TEXTURE'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)


def check():
    bpy.ops.wm.open_mainfile(filepath=str(dest))
    scene=bpy.context.scene
    rig=next(o for o in scene.objects if o.type=='ARMATURE')
    assert all(name in rig.pose.bones for name in names)
    assert all(mesh['name'] in scene.objects for mesh in spec['meshes'])
    assert all(img.packed_file for img in bpy.data.images if img.type=='IMAGE' and img.has_data)
    errors=[];changes=[]
    for i in [0,19,48,53,67,99,107,124,167,189,215]:
        scene.frame_set(i+1)
        dep=bpy.context.evaluated_depsgraph_get()
        dep.update()
        state=transforms(rig,motion[i])
        for name in ['Head','HandR','HandL','Fan']+['Swatch%02d'%k for k in range(1,11)]:
            bone=rig.pose.bones[name]
            delta=np.array(bone.matrix@bone.bone.matrix_local.inverted())-np.array(state[name])
            changes.append(float(abs(delta).max()))
        points=np.empty_like(fabric[i])
        scene.objects['Cardigan'].evaluated_get(dep).data.vertices.foreach_get('co',points.ravel())
        reference = fabric[i][:,[0,2,1]]*[1,-1,1]
        expected=reference@np.array(state['Root'])[:3,:3].T
        errors.append(float(abs(points-expected).max()))
    assert max(changes)<1.e-4 and max(errors)<1.e-4
    report=dict(joints=len(names),frames=len(errors),maxAxisErrorM=max(errors),maxMatrixError=max(changes))
    print(report)
    (base/'master-check.json').write_text(json.dumps(report,indent=2)+'\n')


check() if '--check' in sys.argv else build()
