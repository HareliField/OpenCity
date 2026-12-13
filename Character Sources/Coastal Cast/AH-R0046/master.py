"""Open a clean headless Blender session with --python master.py, then -- --check."""
from pathlib import Path
import json
import struct
import sys

import bpy
from mathutils import Matrix, Quaternion
import numpy as np

HERE = Path(__file__).resolve().parent
MASTER = HERE / 'Miro Quade.blend'
ASSET = HERE.parents[2] / 'commonstreet/assets/residents/coastal-cast/AH-R0046/miro.glb'
with ASSET.open('rb') as f:
    f.seek(12)
    length = struct.unpack('<I', f.read(4))[0]
    f.seek(20)
    gltf = json.loads(f.read(length))
joint_names = [gltf['nodes'][i]['name'] for i in gltf['skins'][0]['joints']]
track = json.loads((HERE/'.scratch/poses.json').read_text())
denim = next(m for m in gltf['meshes'] if m['name']=='Denim')
num = gltf['accessors'][denim['primitives'][0]['attributes']['POSITION']]['count']
cloth = np.memmap(HERE/'.scratch/poses.json.bin',mode='r',dtype='<f4',shape=(len(track),num,3))
axes = Matrix.Rotation(np.pi/2,4,'X')


def bake_animation(rig):
    # Convert actor-space displacements into Blender bone-local bases. The
    # importer may rotate each joint's axes to point along a child bone.
    convert = rig.matrix_world.inverted() @ axes
    back = convert.inverted()
    rig.animation_data_create()
    rig.animation_data.action = bpy.data.actions.new('Split shift | inventory and greeting')
    bones = [rig.pose.bones[n] for n in joint_names]
    for i, sample in enumerate(track):
        matrices = np.array(sample['matrices']).reshape(-1,4,4).transpose(0,2,1)
        pose = {b.name:convert @ Matrix(m) @ back @ b.bone.matrix_local for b,m in zip(bones,matrices)}
        for bone in bones:
            if bone.name not in moving: continue
            inv = dict(invert=True)
            p = bone.parent
            if p and p.name in pose:
                inv.update(parent_matrix=pose[p.name], parent_matrix_local=p.bone.matrix_local)
            basis = bone.bone.convert_local_to_pose(pose[bone.name],bone.bone.matrix_local,**inv)
            q = basis.to_quaternion()
            if i: q.make_compatible(bone.rotation_quaternion)
            bone.rotation_mode = 'QUATERNION'
            bone.rotation_quaternion = q
            bone.keyframe_insert('rotation_quaternion',frame=i+1,group=bone.name)
            if bone.name in ('Zip','Neck'):
                bone.location = basis.translation
                bone.keyframe_insert('location',frame=i+1,group=bone.name)
        for control,value in zip(bpy.data.objects['Miro'].data.shape_keys.key_blocks[1:],sample['morphs']):
            control.value = value
            control.keyframe_insert('value',frame=i+1)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(ASSET))
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.frame_start, scene.frame_end = 1,len(track)-1
    scene.render.fps = 24
    rig = next(o for o in scene.objects if o.type=='ARMATURE')
    rig.name = 'Miro Quade / AH-R0046'
    obj = bpy.data.objects['Denim']
    obj.shape_key_add(name='Initial drape')
    keys = obj.data.shape_keys
    keys.use_relative = False
    for i, v in enumerate(cloth):
        shape = obj.shape_key_add(name='Stock check %03d'%i, from_mix=False)
        shape.interpolation = 'KEY_LINEAR'
        points = np.ascontiguousarray(v[:,[0,2,1]]*[1,-1,1],dtype='f')
        shape.data.foreach_set('co',points.ravel())
    keys.driver_add('eval_time').driver.expression = 'frame*10'
    bake_animation(rig)
    rig.hide_set(True)
    for o in scene.objects: o.select_set(False)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D': continue
            panel = area.spaces.active
            panel.region_3d.view_rotation = Quaternion((1,0,0),np.pi/2)
            panel.region_3d.view_distance = 2.56
            panel.region_3d.view_location = (0,0,.88)
            panel.region_3d.view_perspective = 'ORTHO'
            panel.shading.color_type = 'TEXTURE'
    for im in bpy.data.images:
        if im.type=='IMAGE' and im.has_data and not im.packed_file: im.pack()
    scene['Miro'] = 'AH-R0046. Clothed working master. Paired scan, dressed surface and motion source in README.md.'
    scene.frame_set(1)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(MASTER),compress=True)


def check():
    bpy.ops.wm.open_mainfile(filepath=str(MASTER))
    scene = bpy.context.scene
    rig = next(o for o in scene.objects if o.type=='ARMATURE')
    assert all(name in rig.pose.bones for name in joint_names)
    assert all(im.packed_file for im in bpy.data.images if im.type=='IMAGE' and im.has_data)
    # Blender's importer also creates a hidden Icosphere for bone controls.
    assert all(scene.objects[m['name']].type=='MESH' for m in gltf['meshes'])
    for o in scene.objects:
        if o.type=='MESH' and o.name not in [m['name'] for m in gltf['meshes']]:
            assert o.hide_render or any(b.custom_shape==o for b in rig.pose.bones)
    errors = []
    for i in [0,24,63,108,163,191,215]:
        scene.frame_set(i+1)
        dep = bpy.context.evaluated_depsgraph_get()
        dep.update()
        obj = bpy.data.objects['Denim'].evaluated_get(dep)
        co = np.empty((num,3),'f')
        obj.data.vertices.foreach_get('co',co.ravel())
        errors.append(float(np.abs(co-cloth[i][:,[0,2,1]]*[1,-1,1]).max()))
        assert errors[-1]<.0001
        for name in ['HandR','Zip','Head']:
            bone = rig.pose.bones[name]
            observed = rig.matrix_world @ bone.matrix @ bone.bone.matrix_local.inverted() @ rig.matrix_world.inverted()
            expected = axes @ Matrix(np.array(track[i]['matrices']).reshape(-1,4,4)[joint_names.index(name)].T) @ axes.inverted()
            assert np.max(abs(np.asarray(observed)-np.asarray(expected)))<.0001
    print('Reopened master',len(joint_names),'joints, cloth max axis error (m)',max(errors))


moving = next(node for node in gltf['nodes'] if node['name']=='Denim')['extras']['joints']+['Zip']
check() if '--check' in sys.argv else build()
