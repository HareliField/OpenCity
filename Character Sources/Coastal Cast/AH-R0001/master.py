"""Assemble a packed Blender master with editable channels and per-frame cloth.

First run with the production Python for the decoded pose samples. Then run
through Blender, and again with --check to compare the saved scene.
"""
from pathlib import Path
import sys
import json
import numpy as np

ROOT=Path(__file__).resolve().parent
MASTER=ROOT/'Ida Mercer.blend'
TEMP=ROOT/'.scratch/native.npz'
GLB_PATH=ROOT/'study/ida.glb'


def prepare():
    from study_ida import Study
    from movement import FPS, SECONDS
    show=Study()
    times=np.arange(SECONDS*FPS+1)/FPS
    indices={'Ida':np.unique(np.r_[show.morph[4][0], show.morph[0][0]]).astype(int),
             'Grips':np.arange(len(show.mesh['Grips']['POSITION']))}
    samples={k:[] for k in indices}
    for t in times:
        posed=show.sample(t,list(indices))
        for name,ids in indices.items():samples[name].append(posed[name][ids].astype('f'))
    np.savez(TEMP,IdaRows=indices['Ida'],GripsRows=indices['Grips'],
             Ida=np.array(samples['Ida']),Grips=np.array(samples['Grips']),bones=list(show.rig.id)[1:],fps=FPS,order=show.order,
             foam=np.array([show.amount(t,'squeeze') for t in times]),
             transforms=np.array([show.matrices(t)[1:] for t in times]),
             face=np.array([show.keys(t) for t in times]),
             surface=np.array([show.sample(t,['Windbreaker'])['Windbreaker'] for t in times]))


def native():
    import bpy
    from mathutils import Matrix,Quaternion
    data=np.load(TEMP)
    bones=data['bones'].tolist()
    order=data['order'].tolist()
    points=data['surface'][:,:,[0,2,1]]*[1,-1,1]
    frames=data['transforms']
    basis=Matrix.Rotation(np.pi/2,4,'X')
    checking='--check' in sys.argv
    if checking:
        bpy.ops.wm.open_mainfile(filepath=str(MASTER))
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(GLB_PATH))
    scene=bpy.context.scene
    rig=next(o for o in scene.objects if o.type=='ARMATURE')
    a=rig.matrix_world.inverted()@basis
    b=a.inverted()
    def pose(i):return {name:a@Matrix(m)@b for name,m in zip(bones,frames[i])}
    jacket=scene.objects['Windbreaker']
    if checking:
        differences=[]
        detail={key:[] for key in ('Ida','Grips')}
        errors=[]
        assert all(image.packed_file for image in bpy.data.images if image.type=='IMAGE' and image.has_data)
        indices=[0,7,23,26,31,35,40,57,70,81,99,112,119,128,133,138,149,163,168]
        for i in indices:
            scene.frame_set(i+1)
            dep=bpy.context.evaluated_depsgraph_get()
            dep.update()
            target=pose(i)
            for name in bones:
                bone=rig.pose.bones[name]
                differences.append(float(abs(np.array(target[name])-np.array(bone.matrix@bone.bone.matrix_local.inverted())).max()))
            for key in detail:
                obj=scene.objects[key].evaluated_get(dep)
                actual=np.empty((len(obj.data.vertices),3),dtype='f')
                obj.data.vertices.foreach_get('co',actual.ravel())
                shown=actual[data[key+'Rows']]
                expected=data[key][i][:,[0,2,1]]*[1,-1,1]
                detail[key].append(float(abs(shown-expected).max()))
            actual=np.empty(points[i].shape,dtype='f')
            jacket.evaluated_get(dep).data.vertices.foreach_get('co',actual.ravel())
            errors.append(float(abs(actual-points[i]).max()))
        report=dict(checkedFrames=indices,joints=len(bones),maxMatrixError=max(differences),
                    maxCoatAxisErrorM=max(errors),maxDetailAxisErrorM={k:max(d) for k,d in detail.items()})
        print(report)
        assert max(errors)<1.e-4 and max(differences)<1.e-4 and max(map(max,detail.values()))<1.e-4
        (ROOT/'master-check.json').write_text(json.dumps(report,indent=2)+'\n')
        return
    rig.name='Ida Mercer / AH-R0001'
    rig.animation_data_create()
    rig.animation_data.action=bpy.data.actions.new('Returning the folded laundry')
    jacket.shape_key_add(name='Rest')
    track=jacket.data.shape_keys
    track.use_relative=False
    for i,v in enumerate(points):
        shape=jacket.shape_key_add(name='Windbreaker %03d'%i,from_mix=False)
        shape.interpolation='KEY_LINEAR'
        shape.data.foreach_set('co',np.ascontiguousarray(v,'f').ravel())
    track.driver_add('eval_time').driver.expression='10*frame'
    face=scene.objects['Ida'].data.shape_keys.key_blocks
    face['Glance'].slider_min=-1
    for i,expression in enumerate(data['face']):
        transforms=pose(i)
        for name in order:
            bone=rig.pose.bones[name]
            rest=bone.bone.matrix_local
            parent=transforms[bone.parent.name] if bone.parent else Matrix.Identity(4)
            local=rest.inverted()@parent.inverted()@transforms[name]@rest
            q=local.to_quaternion()
            q.make_compatible(bone.rotation_quaternion)
            bone.rotation_mode='QUATERNION'
            bone.rotation_quaternion=q
            bone.keyframe_insert('rotation_quaternion',frame=i+1,group=name)
            if name in ('Basket','Pelvis'):
                bone.location=local.translation
                bone.keyframe_insert('location',frame=i+1,group=name)
        foam=scene.objects['Grips'].data.shape_keys.key_blocks['Squeeze']
        foam.value=data['foam'][i]
        foam.keyframe_insert('value',frame=i+1)
        for shape,value in zip(face[1:],expression):
            shape.value=value
            shape.keyframe_insert('value',frame=i+1)
    rig.hide_set(True)
    for obj in scene.objects:obj.select_set(False)
    for image in bpy.data.images:
        if image.type=='IMAGE' and image.has_data and not image.packed_file:image.pack()
    scene['Location']='Wash House. Trolley brakes engaged. Studio fitting only.'
    scene.unit_settings.system='METRIC'
    scene.render.fps=int(data['fps'])
    for name,t in [('Reach',0),('Grip',1.4),('Lift',1.48),('Present',2.51),('Lower',4.12),('Release',5.32)]:
        scene.timeline_markers.new(name,frame=1+round(scene.render.fps*t))
    scene.frame_start,scene.frame_end=1,len(frames)-1
    scene.frame_set(72)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D':continue
            panel=area.spaces.active
            panel.region_3d.view_rotation=Quaternion((1,0,0),1.28)
            panel.region_3d.view_distance=2.65
            panel.region_3d.view_location=(0,-.16,.86)
            panel.region_3d.view_perspective='ORTHO'
            panel.shading.color_type='TEXTURE'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(MASTER),compress=True)


if __name__=='__main__':
    if 'bpy' in sys.modules:native()
    else:prepare()
