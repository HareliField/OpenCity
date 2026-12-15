// Stand at the same window in the street, turn around, then use a separate
// mirror camera. Verify the exact submitted index order for each view.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),T=require('../lib/three.min.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..','js',file+'.js'),'utf8');
function test(angle){
 const camera=new T.PerspectiveCamera(68,1.6,.12,2600),scene=new T.Scene();
 const root=new T.Group(),shell=new T.Group(),wall=new T.Mesh(new T.BoxGeometry(3.2,3,.2),new T.MeshStandardMaterial());
 const point=(x,z)=>new T.Vector3(x,0,z).applyAxisAngle(new T.Vector3(0,1,0),angle);
 camera.rotation.y=angle;camera.updateMatrixWorld();
 const reverse=camera.clone();reverse.rotation.y+=Math.PI;reverse.updateMatrixWorld();
 const clip=camera.clone();clip.near=5;clip.updateProjectionMatrix();clip.updateMatrixWorld();
 wall.geometry.translate(0,0,-4);
 shell.add(wall);root.add(shell);root.rotation.y=angle;scene.add(root);
 const ctx=vm.createContext({THREE:T,QUALITY:{level:2},scene,camera,SHOP_ROOMS:[{verve:root}],
  CompactCity:{},VerveSite:{},qp:new URLSearchParams()});
 const core=read('core');
 const merge=vm.runInContext(core.slice(core.indexOf('function geometryWithBounds('),core.indexOf('function flushBuckets('))+';mergeGeos',ctx);
 wall.geometry=merge([wall.geometry]);
 vm.runInContext(read('city-view'),ctx);
 vm.runInContext(read('streets/verve/occlusion'),ctx);
 const {CityView:view,VerveOcclusion:eye}=ctx;
 const actor=new T.Group(),bone=new T.Bone(),body=new T.BoxGeometry(.4,1,.4);
 const weights=new Float32Array(body.attributes.position.count*4);
 for(let i=0;i<weights.length;i+=4)weights[i]=1;
 body.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(weights.length),4));
 body.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
 body.morphTargetsRelative=true;
 const smile=new T.BufferAttribute(new Float32Array(body.attributes.position.count*3).fill(.01),3);
 body.morphAttributes.position=[smile];
 const performer=new T.SkinnedMesh(body,new T.MeshStandardMaterial({skinning:true,morphTargets:true}));
 performer.morphTargetInfluences[0]=.35;
 const sleeve=new T.Mesh(new T.BoxGeometry(.26,.4,.24),new T.MeshStandardMaterial());
 sleeve.geometry.attributes.position.setUsage(T.DynamicDrawUsage);
 actor.add(performer,bone,sleeve);
 performer.bind(new T.Skeleton([bone]));
 actor.position.copy(point(0,-7));actor.rotation.y=angle;scene.add(actor);
 if(angle===0)ctx.departmentPeople=[{c:{root:actor}}];
 else if(angle===Math.PI)actor.userData.personId='AH-R0001';
 else ctx.ShopShifts={records:[{live:{actor:{root:actor}}}]};
 const stone=new T.MeshStandardMaterial(),glass=new T.MeshStandardMaterial({transparent:true});
 // 22 boxes fill one visibility page. Pipes in the central run project
 // entirely behind the wall, side rows project clear on either side.
 function row(mat,sections){
  const geos=sections.flatMap(([x,z])=>Array.from({length:22},(_,i)=>{
   const p=point(x,z),g=new T.BoxGeometry(.24,.12,.4);
   g.translate(p.x,(i-11)*.09,p.z);g.computeBoundingBox();
   return g;
  }));
  scene.add(view.batch({geos,mat,shadow:mat!==glass},merge));
 }
 row(stone,[[-12,-20],[0,-21],[0,-22],[0,-23],[0,-24],[0,-25],[12,-20]]);
 row(stone,[[0,11]]);
 row(stone,[[0,14]]);
 row(glass,[[0,-29]]);
 scene.updateMatrixWorld(true);view.indexCity(merge);
 view.collect(camera.position,2);
 const active=scene.children.filter(m=>m.isMesh&&m.visible);
 const original=active.map(m=>({mesh:m,geo:m.geometry,range:{...m.geometry.drawRange},indices:m.geometry.index.array.slice()}));
 const readIndices=m=>m.visible?m.geometry.index.array.slice(m.geometry.drawRange.start,m.geometry.drawRange.start+m.geometry.drawRange.count):new Uint16Array();
 const solid=active.find(m=>m.material===stone),pane=active.find(m=>m.material===glass);
 const source=readIndices(solid),length=22*36;
 assert.equal(source.length,9*length);
 const side=new source.constructor([...source.slice(0,length),...source.slice(6*length,7*length)]);
 function check(c,expected,paneVisible,shadow=false,lean=false){
  try{
   eye.select(scene,c,shadow);
   assert.equal(readIndices(solid).length,expected.length);
   assert.deepEqual(readIndices(solid),expected);
   assert.equal(pane.visible,paneVisible);
   assert.equal(performer.visible,paneVisible||shadow||lean);
   assert.equal(sleeve.visible,paneVisible||shadow||lean);
   assert(actor.visible&&bone.visible);
   if(expected===side)assert.equal(solid.geometry.attributes.position,original.find(s=>s.mesh===solid).geo.attributes.position);
  }finally{eye.restore();}
  assert(performer.visible&&sleeve.visible);
  for(const {mesh,geo,range,indices} of original){
   assert.equal(mesh.geometry,geo);assert(mesh.visible);assert.deepEqual(geo.drawRange,range);
   assert.deepEqual(geo.index.array,indices);
  }
 }
 check(camera,side,false);
 check(reverse,source.slice(7*length),false);
 check(camera,side,false);
 check(camera,source,false,true); // standard sun must keep all casting geometry
 const visible=source.slice(0,7*length);
 check(clip,visible,true);
 wall.material.transparent=true;check(camera,visible,true);
 wall.material.transparent=false;wall.material.alphaTest=.3;check(camera,visible,true);
 wall.material.alphaTest=0;wall.visible=false;check(camera,visible,true);
 wall.visible=true;wall.geometry.setDrawRange(0,6);check(camera,visible,true);
 wall.geometry.setDrawRange(0,Infinity);check(camera,side,false);
 bone.position.x=4;actor.updateMatrixWorld(true);sleeve.geometry.translate(4,0,0);
 check(camera,side,false,false,true);
 bone.position.x=0;actor.updateMatrixWorld(true);sleeve.geometry.translate(-4,0,0);
 check(camera,side,false);
 // Move the main eye so the shadow owner changes. Old packed indices
 // must not survive the new active prefix, even if the camera turns back.
 camera.position.copy(point(0,288));camera.updateMatrixWorld();
 view.collect(camera.position,2);
 assert(!solid.visible);
 camera.position.set(0,0,0);camera.updateMatrixWorld();
 view.collect(camera.position,2);
 check(camera,side,false);
}
for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])test(angle);
console.log('Compact visibility passed. Opaque wall, glass, cutout, near clip, sparse order, four facings, shadow fallback, mirror and return.');
