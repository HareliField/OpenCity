"""Editable Blender master with the seven game motion clips and reversible coverage."""
from pathlib import Path
import bpy,json,struct
import numpy as np
from mathutils import Matrix
HERE=Path(__file__).resolve().parent
asset=HERE.parents[1]/'commonstreet/assets/residents/coastal-player/player.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(asset))
scene=bpy.context.scene
scene.render.fps=24
scene.unit_settings.system='METRIC'
rig=next(o for o in scene.objects if o.type=='ARMATURE')
print('Armature',rig.name,rig.matrix_world,len(rig.pose.bones),flush=True)
with asset.open('rb') as f:
    f.seek(12);size=struct.unpack('<I',f.read(4))[0];f.seek(20);doc=json.loads(f.read(size))
rig['undercoat']=1.
for n in doc['nodes']:
    zones=n.get('extras',{}).get('zones')
    if not zones:continue
    o=bpy.data.objects[n['name']]
    covered=np.zeros(len(o.data.polygons),bool)
    for bits,start,count in zones:
        if bits:covered[start//3:(start+count)//3]=True
    attr=o.data.attributes.new('Covered','BOOLEAN','FACE')
    attr.data.foreach_set('value',covered)
    tree=bpy.data.node_groups.new('Wardrobe coverage '+o.name,'GeometryNodeTree')
    tree.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
    tree.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    start=tree.nodes.new('NodeGroupInput');start.location=(-420,120)
    attr=tree.nodes.new('GeometryNodeInputNamedAttribute')
    attr.data_type='BOOLEAN';attr.inputs['Name'].default_value='Covered';attr.location=(-420,-100)
    remove=tree.nodes.new('GeometryNodeDeleteGeometry');remove.domain='FACE'
    end=tree.nodes.new('NodeGroupOutput');end.location=(240,40)
    tree.links.new(start.outputs[0],remove.inputs['Geometry'])
    if o.name=='Body':
        # Match the runtime's clothing-dependent skin exposure. Blender's
        # local Z is the GLB up direction.
        pts=np.empty((len(o.data.vertices),3),'f')
        o.data.vertices.foreach_get('co',pts.ravel())
        faces=np.empty((len(o.data.polygons),3),'i')
        o.data.loops.foreach_get('vertex_index',faces.ravel())
        center=pts[faces].astype('d').mean(1)
        jersey=covered.copy()
        for bits,offset,count in zones:
            if bits and not bits&29:
                jersey[offset//3:(offset+count)//3]=False
        jersey=jersey&~((center[:,2]>1.45)&(np.abs(center[:,0])<.145))
        alternate=o.data.attributes.new('CoveredJersey','BOOLEAN','FACE')
        alternate.data.foreach_set('value',jersey)
        wider=tree.nodes.new('GeometryNodeInputNamedAttribute')
        wider.data_type='BOOLEAN';wider.inputs['Name'].default_value='CoveredJersey';wider.location=(-420,-300)
        choose=tree.nodes.new('GeometryNodeSwitch')
        choose.input_type='BOOLEAN';choose.location=(-180,-110)
        tree.links.new(wider.outputs[0],choose.inputs[1])
        tree.links.new(attr.outputs[0],choose.inputs[2])
        tree.links.new(choose.outputs[0],remove.inputs['Selection'])
        driver=choose.inputs[0].driver_add('default_value').driver
        driver.type='SUM'
        control=driver.variables.new()
        control.name='undercoat';control.type='SINGLE_PROP'
        control.targets[0].id=rig
        control.targets[0].data_path='["undercoat"]'
    else:
        tree.links.new(attr.outputs[0],remove.inputs['Selection'])
    tree.links.new(remove.outputs['Geometry'],end.inputs[0])
    mod=o.modifiers.new('Hide covered faces','NODES')
    mod.node_group=tree
# The eyelid deformation is driven by a scalar on the active rig action.
skin=bpy.data.objects['Body']
skin.shape_key_add(name='Neutral')
lids=skin.shape_key_add(name='Eyelids')
coord=np.empty((len(lids.data),3),'f')
lids.data.foreach_get('co',coord.ravel())
def ease(a,b,x):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)
x=np.abs(coord[:,0])-.0315
y=coord[:,2]
amount=ease(.022,.012,np.abs(x))*ease(.018,.008,np.abs(y-1.697))*(coord[:,1]<-.048)
coord[:,2]+=(1.695+.0017*(x/.018)**2-y)*amount
coord[:,1]-=.0008*amount
lids.data.foreach_set('co',coord.ravel())
rig['eyelids']=0.
driver=lids.driver_add('value').driver
driver.type='SUM'
v=driver.variables.new()
v.name='closure'
v.type='SINGLE_PROP'
v.targets[0].id=rig
v.targets[0].data_path='["eyelids"]'
motions=json.loads((HERE/'clips.json').read_text())
# Native solved sheets are samples in the actor's coordinate system.
# Preserve the original mesh, bind weights and armature modifiers for editing.
with asset.with_name('fabric.bin').open('rb') as stream:
    size=struct.unpack('<I',stream.read(4))[0]
    meta=json.loads(stream.read(size))
    cache=np.frombuffer(stream.read(),'<i2')
rig['drape']=0.
rig['undercoat']=1.
total=sum(item[1] for item in meta['clips'].values())
for key in ['Field','Crew','Collar']:
    obj=bpy.data.objects[key]
    for modifier in obj.modifiers:
        if modifier.type=='ARMATURE':modifier.show_viewport=modifier.show_render=False
    obj.shape_key_add(name='Cut')
    shapes=obj.data.shape_keys
    shapes.use_relative=False
    names=['Crew','Lining'] if key=='Crew' else [key]
    for name in names:
        pos,n=meta['parts'][name]
        assert n==len(obj.data.vertices)
        for j in range(total):
            q=cache[pos+3*n*j:pos+3*n*(j+1)].reshape(-1,3)[:,[0,2,1]]/meta['units']
            q[:,1]*=-1
            sample=obj.shape_key_add(name=name+' '+str(j).zfill(3),from_mix=False)
            sample.interpolation='KEY_LINEAR'
            sample.data.foreach_set('co',q.astype('f').ravel())
    curve=shapes.driver_add('eval_time').driver
    curve.type='SCRIPTED'
    for channel in ['drape','undercoat']:
        entry=curve.variables.new()
        entry.name=channel
        entry.type='SINGLE_PROP'
        entry.targets[0].id=rig
        entry.targets[0].data_path='["'+channel+'"]'
    curve.expression='10*(1+drape'+('+'+str(total)+'*undercoat' if key=='Crew' else '')+')'
    print(key,'samples',len(shapes.key_blocks)-1,flush=True)
ids={doc['nodes'][idx]['name']:i for i,idx in enumerate(doc['skins'][0]['joints'])}
bones=[bone for bone in rig.pose.bones if bone.name in ids]
assert len(bones)==81
convert=rig.matrix_world.inverted()@Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
back=convert.inverted()
rig.animation_data_create()
for name,take in motions.items():
    action=bpy.data.actions.new(name)
    action.use_fake_user=True
    rig.animation_data.action=action
    for frame,raw in enumerate(take['frames'],1):
        rig['drape']=float(meta['clips'][name][0]+frame-1)
        rig.keyframe_insert(data_path='["drape"]',frame=frame,group='Drape')
        rig['eyelids']=float(take['eyes'][frame-1])
        rig.keyframe_insert(data_path='["eyelids"]',frame=frame,group='Face')
        transforms=np.array(raw).reshape(-1,4,4).transpose(0,2,1)
        pose={}
        for b in bones:
            pose[b.name]=convert@Matrix(transforms[ids[b.name]])@back@b.bone.matrix_local
        for b in bones:
            parent=b.parent
            opts={}
            if parent and parent.name in pose:
                opts=dict(parent_matrix=pose[parent.name],parent_matrix_local=parent.bone.matrix_local)
            basis=b.bone.convert_local_to_pose(pose[b.name],b.bone.matrix_local,invert=True,**opts)
            q=basis.to_quaternion()
            if frame>1:q.make_compatible(b.rotation_quaternion)
            b.rotation_mode='QUATERNION'
            b.rotation_quaternion=q
            b.keyframe_insert('rotation_quaternion',frame=frame,group=b.name)
            if b.name=='Bip01':
                b.location=basis.translation
                b.keyframe_insert('location',frame=frame,group=b.name)
    print(name,len(take['frames']),flush=True)
rig.animation_data.action=bpy.data.actions['walk']
scene.frame_start=1;scene.frame_end=24;scene.frame_set(6)
rig.hide_set(True)
for o in scene.objects:o.select_set(False)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type!='VIEW_3D':continue
        from mathutils import Quaternion
        rv=area.spaces.active.region_3d
        rv.view_perspective='ORTHO';rv.view_distance=2.8;rv.view_location=(0,0,.91);rv.view_rotation=Quaternion((1,0,0),1.570796)
        area.spaces.active.shading.color_type='TEXTURE'
        area.spaces.active.overlay.show_floor=False
scene['Wardrobe']='Disable Hide covered faces on Body, Crew and Twill to reveal concealed polygons. Rig.drape selects the native solver sample. Set undercoat=0 and disable coverage on Crew when removing the jacket. The original garment armature modifiers remain available, disabled during solved playback.'
for im in bpy.data.images:
    if im.type=='IMAGE' and im.has_data and not im.packed_file:im.pack()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'Coastal Player.blend'),compress=True)
