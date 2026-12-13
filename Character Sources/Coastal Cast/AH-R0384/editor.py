"""Blender 5.2 background build of Ivy's counter performance, then -- --check."""
import json
from pathlib import Path
import struct
import sys

import bpy
from mathutils import Matrix, Quaternion
import numpy as np

ROOT = Path(__file__).resolve().parent
GLB = ROOT.parents[2]/'commonstreet/assets/residents/coastal-cast/AH-R0384/ivy.glb'
MASTER = ROOT/'Ivy Knight.blend'
with GLB.open('rb') as f:
    f.seek(12)
    size = struct.unpack('<I',f.read(4))[0]
    f.seek(20)
    doc = json.loads(f.read(size))
names = [doc['nodes'][j]['name'] for j in doc['skins'][0]['joints']]
ctl = next(node['extras'] for node in doc['nodes'] if node['name']=='Windbreaker')
poses = json.loads((ROOT/'.scratch/take.json').read_text())
points = np.fromfile(ROOT/'.scratch/take.bin','<f4').reshape(len(poses),-1,3)
axis = Matrix.Rotation(np.pi/2,4,'X')


def displacements(rig,frame):
    basis = rig.matrix_world.inverted()@axis
    inverse = basis.inverted()
    matrices = np.array(frame['matrices']).reshape(-1,4,4).transpose(0,2,1)
    return {key:basis@Matrix(m)@inverse for key,m in zip(names,matrices)}


def create():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(GLB))
    scene = bpy.context.scene
    rig = next(o for o in scene.objects if o.type=='ARMATURE')
    rig.name = 'Ivy Knight / AH-R0384'
    rig.animation_data_create()
    rig.animation_data.action = bpy.data.actions.new('Check the B side / Offer to shopper')
    coat = scene.objects['Windbreaker']
    coat.shape_key_add(name='Nylon')
    cache = coat.data.shape_keys
    cache.use_relative = False
    face = scene.objects['Ivy'].data.shape_keys.key_blocks
    face['Glance'].slider_min = -1.
    for i,frame in enumerate(poses,1):
        world = displacements(rig,frame)
        for name in ctl['bones']:
            bone = rig.pose.bones[name]
            # Strip parent motion before expressing the remainder along this
            # joint's imported rest axes. The Record pivot translates as well.
            rest = bone.bone.matrix_local
            local = rest.inverted() @ world[bone.parent.name].inverted() @ world[name] @ rest
            q = local.to_quaternion()
            q.make_compatible(bone.rotation_quaternion)
            bone.rotation_mode='QUATERNION'
            bone.rotation_quaternion=q
            bone.keyframe_insert('rotation_quaternion',frame=i,group=name)
            if name=='Record':
                bone.location = local.translation
                bone.keyframe_insert('location',frame=i,group=name)
        for key,value in zip(face[1:],frame['morphs']):
            key.value = value
            key.keyframe_insert('value',frame=i)
        shape = coat.shape_key_add(name='Sleeves / %03d'%i,from_mix=False)
        shape.interpolation='KEY_LINEAR'
        shape.data.foreach_set('co',np.ascontiguousarray(points[i-1][:,[0,2,1]]*[1,-1,1],'f').ravel())
    cache.driver_add('eval_time').driver.expression='10*frame'
    scene.render.fps = 24
    scene.unit_settings.system='METRIC'
    scene.frame_start,scene.frame_end = 1,len(poses)-1
    scene.frame_set(1)
    scene['Counter'] = 'Coastal Vinyl. Origin at shoes. Support at Z=0.950 m, towards -Y.'
    scene['Record'] = 'The Second Flight / Landing Light. Original two-sided sleeve.'
    scene['Wardrobe'] = 'Rebuild checked cloth before changing the shoulder or elbow performance.'
    rig.hide_set(True)
    for ob in scene.objects: ob.select_set(False)
    for image in bpy.data.images:
        if image.type=='IMAGE' and image.has_data and not image.packed_file: image.pack()
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                panel = area.spaces.active
                panel.region_3d.view_rotation = Quaternion((1,0,0),np.pi/2)
                panel.region_3d.view_location = (0,-.08,.86)
                panel.region_3d.view_distance = 2.58
                panel.region_3d.view_perspective = 'ORTHO'
                panel.shading.color_type = 'TEXTURE'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(MASTER),compress=True)


def check():
    bpy.ops.wm.open_mainfile(filepath=str(MASTER))
    scene=bpy.context.scene
    rig=next(o for o in scene.objects if o.type=='ARMATURE')
    assert all(n in rig.pose.bones for n in names)
    assert all(m['name'] in scene.objects for m in doc['meshes'])
    assert all(im.packed_file for im in bpy.data.images if im.type=='IMAGE' and im.has_data)
    errors = []
    heights = []
    for i in [0,28,46,76,95,128,142,165,208,215]:
        scene.frame_set(i+1)
        dep=bpy.context.evaluated_depsgraph_get()
        dep.update()
        world=displacements(rig,poses[i])
        for name in ['HandL','HandR','Head','Record']:
            bone=rig.pose.bones[name]
            diff=np.asarray(world[name])-np.asarray(bone.matrix@bone.bone.matrix_local.inverted())
            assert abs(diff).max()<1.e-4
        v=scene.objects['Windbreaker'].evaluated_get(dep).data.vertices
        actual=np.empty_like(points[i])
        v.foreach_get('co',actual.ravel())
        errors.append(float(np.abs(actual-points[i][:,[0,2,1]]*[1,-1,1]).max()))
        disc=scene.objects['LandingLight'].evaluated_get(dep)
        heights.append(min((disc.matrix_world@v.co).z for v in disc.data.vertices))
    assert max(errors)<.0001 and abs(min(heights)-.95)<.0001 and max(heights)>1.045
    report=dict(joints=len(names),maxClothErrorM=max(errors),minHeightM=min(heights),maxHeightM=max(heights))
    print(report)
    (ROOT/'master-check.json').write_text(json.dumps(report,indent=2)+'\n')


check() if '--check' in sys.argv else create()
