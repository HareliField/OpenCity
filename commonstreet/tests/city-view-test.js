// Profile actual shipped draw ranges, without creating a GPU context or building the world.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..','js',f+'.js'),'utf8');
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,16/9,.12,2600);
const renderer={shadowMap:{enabled:true,autoUpdate:true,needsUpdate:false}};
const sun=new THREE.DirectionalLight();sun.shadow.map={};
const ctx=vm.createContext({THREE,renderer,sun,scene,camera,QUALITY:{level:0}});
const core=read('core');
const merge=vm.runInContext(core.slice(core.indexOf('function mergeGeos('),core.indexOf('function flushBuckets('))+';mergeGeos',ctx);
vm.runInContext(read('city-view'),ctx);
const view=ctx.CityView;
function block(d,near=false){
 const g=new THREE.BoxGeometry(d,d,d);g.computeBoundingBox();g.userData.nearDetail=near;
 return g;
}
function batch(glass=false){
 const parts=[block(.35),block(11),block(2),block(4.5),block(12,true)];
 const b={mat:new THREE.MeshStandardMaterial({transparent:glass}),shadow:!glass,geos:parts};
 const m=view.batch(b,merge);
 scene.add(m);return m;
}
const opaque=batch(),glass=batch(true),idx=opaque.geometry.index.array.slice();
const screen=new THREE.Object3D();
screen.castShadow=true;
view.screen(screen,new THREE.Box3(new THREE.Vector3(-2,0,-2),new THREE.Vector3(2,2,2)),2);
const check=(x,level,boxes,casts)=>{
 camera.position.set(x,0,0);
 view.collect(camera.position,level);
 assert.equal(opaque.geometry.drawRange.count,boxes*36);
 assert.equal(glass.geometry.drawRange.count,boxes===0?0:180);
 assert.equal(opaque.visible,!!boxes);
 assert.equal(opaque.castShadow,casts);
 assert(!glass.castShadow);
 assert.deepEqual(opaque.geometry.index.array,idx);
};
check(0,0,5,true);
check(86,0,3,false);
check(86,2,5,true);
check(152,0,2,false);
assert(!screen.visible);
check(500,0,1,false);
check(1270,0,0,false);
check(1270,2,1,false);
check(0,0,5,true);
assert(screen.visible&&screen.castShadow);
const group=new THREE.Group(),child=new THREE.Object3D();
group.add(child);scene.add(group);group.visible=false;child.position.x=22;
assert(view.prepare(1));assert.equal(child.matrixWorld.elements[12],0);
group.visible=true;group.position.x=8;
assert(!view.prepare(1.01));
assert.equal(child.matrixWorld.elements[12],30);
assert(view.prepare(1.08));
view.beforeMain(true);assert(renderer.shadowMap.needsUpdate);
view.beforeMain(false);assert(!renderer.shadowMap.needsUpdate);
camera.position.x=15;assert(view.prepare(1.09),'jump refreshes shadows');
assert(view.prepare(1.09),'paused redrawing is supported');
console.log('Static detail ranges, transparent order, shadows, travel and re-entry passed.');
// A view contains only one side of a long avenue. The near and far ranges
// must never duplicate a surface, even when the eye turns without moving.
const second=vm.createContext({THREE,scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(60,1,.1,2000),
 QUALITY:{level:0},renderer:{shadowMap:{}},sun});
vm.runInContext(read('city-view'),second);
const view2=second.CityView,cam=second.camera,street=second.scene;
const paint=new THREE.MeshStandardMaterial();
const stations=[-180,-8,4,180];
for(const z of stations){
 const slab=new THREE.BoxGeometry(6,3,2).translate(0,0,z);
 slab.computeBoundingBox();
 const m=view2.batch({mat:paint,shadow:true,geos:[slab]},merge);
 street.add(m);
}
view2.indexCity(merge);
assert.equal(street.children.length,2);
const points=()=>{
 const out=[];
 for(const m of street.children)if(m.visible){
  const {index,attributes,drawRange}=m.geometry;
  for(let i=drawRange.start;i<drawRange.start+drawRange.count;i+=36)
   out.push(Math.round(attributes.position.getZ(index.getX(i))));
 }
 return out;
};
view2.prepare(0);
assert.deepEqual(points(),[-7,5,-179]);
assert.equal(street.children[0].geometry.index,street.children[1].geometry.index);
assert.equal(street.children[0].geometry.attributes.position,street.children[1].geometry.attributes.position);
assert.equal(street.children[0].geometry.drawRange.count,72);
cam.rotation.y=Math.PI;view2.prepare(.1);
assert.deepEqual(points(),[-7,5,181]);
cam.position.z=180;cam.rotation.y=0;view2.prepare(.2);
assert.deepEqual(points(),[181,-7,5]);
second.QUALITY.level=2;view2.prepare(.3);
assert.deepEqual(points(),[181,-179,-7,5]);
const version=street.children[0].geometry.index.version;
view2.prepare(.4);assert.equal(street.children[0].geometry.index.version,version);
console.log('Static batches keep one copy per surface during a 180° pan, a jump and a quality change.');
const actors=Array.from({length:4},()=>({pos:new THREE.Vector3(),c:{root:new THREE.Group()}}));
const [seen,back,edge,hidden]=actors;
cam.position.set(0,1,0);
cam.rotation.set(0,0,0);seen.pos.z=-32;back.pos.z=24;edge.pos.z=4;hidden.pos.z=-5;
hidden.c.root.visible=false;
Object.assign(second,{peds:actors,cops:[],guards:[],gang:[],departmentPeople:[],cars:[]});
second.QUALITY.level=0;
view2.prepare(2);
assert(seen.c.root.visible&&edge.c.root.visible&&!back.c.root.visible&&!hidden.c.root.visible);
view2.restore();
assert(back.c.root.visible&&!hidden.c.root.visible);
cam.rotation.y=Math.PI;
view2.prepare(3);assert(back.c.root.visible&&!seen.c.root.visible);view2.restore();
second.QUALITY.level=2;
view2.prepare(4);assert(back.c.root.visible&&seen.c.root.visible);
view2.restore();assert(!hidden.c.root.visible);
console.log('Offscreen actor suppression restores original visibility, with all actors available to High mirrors.');
// Compact fixed strips while retaining the index of a moving sash and colour.
const row=(z,i)=>({role:'frame',mat:paint,x0:0,x1:1,z0:z,z1:z+.1,y0:1,h:2,i});
const rows=Array.from({length:144},(_,i)=>row(i%2?42:-42,i));
rows.push({...row(34,144),sash:true},{...row(50,145),role:'wall'});
const plan=view2.orderParts(rows);
assert.equal(plan.prefix,2);
const instance=new THREE.InstancedMesh(new THREE.BoxGeometry(),paint,rows.length);
rows.forEach((r,i)=>{
 instance.setMatrixAt(i,new THREE.Matrix4().makeTranslation(r.i,1,r.z0));
 instance.setColorAt(i,new THREE.Color(r.i,0,0));
});
view2.parts(instance,plan);
second.QUALITY.level=0;
instance.setMatrixAt(0,new THREE.Matrix4().makeTranslation(222,0,0));
const verify=(angle,count,sign)=>{
 cam.rotation.y=angle;view2.prepare(5);view2.restore();
 assert.equal(instance.count,count);
 assert.equal(instance.instanceMatrix.array[12],222);
 for(let k=2;k<instance.count;k++){
  const id=instance.instanceMatrix.array[16*k+12];
  assert.equal(instance.instanceColor.array[k*3],id);
  if(sign)assert.equal(Math.sign(instance.instanceMatrix.array[16*k+14]),sign);
 }
};
verify(0,74,-1);verify(Math.PI,74,1);
second.QUALITY.level=2;verify(0,146,0);
instance.dispose();second.QUALITY.level=0;
verify(Math.PI,146,0);
console.log('Window batching preserved a moving sash, material tints and disposal across all views.');
