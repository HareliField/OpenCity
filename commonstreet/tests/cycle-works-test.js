// One standalone vehicle at a time. The VM intentionally omits city population,
// streaming and lighting. Site checks here cover only the nominal street plan.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const ctx=vm.createContext({THREE,window:{}});
const run=code=>vm.runInContext(code,ctx);
const load=f=>run(fs.readFileSync(path.join(__dirname,'..',f),'utf8'));
load('lib/cannon.js');
run('const CANNON=window.CANNON');
for(const name of ['vehicles/phys','scenery/assemblies','ui/workshop-impact','vehicles/cycle-works'])load('js/'+name+'.js');
const {PH,CANNON}=run('({PH,CANNON})');
const {StreetAssembly,WorkshopImpact,CycleWorks,physInit,physStep,physRemove}=ctx;
const {items,build,pose}=CycleWorks;
const point=()=>new THREE.Vector3();
const bounds=node=>new THREE.Box3().setFromObject(node);
const near=(a,b,tol=.00001)=>assert(Math.abs(a-b)<tol,a+' vs '+b);
assert.deepEqual(Object.keys(items),['bicycle','motorcycle']);
assert.throws(()=>build('toString'),/Unknown/);
for(const options of [{lod:-1},{lod:3},{variant:NaN}])assert.throws(()=>build('bicycle',options),/detail/);

function meshBudget(root){
 let triangles=0,draws=0,bytes=0;
 root.traverse(node=>{
  if(!node.isMesh)return;
  const {geometry:g,material:m}=node;
  const {position:p,normal:n,uv,color}=g.attributes;
  assert(m.isMeshStandardMaterial&&m.map&&m.bumpMap&&m.roughnessMap&&m.metalnessMap);
  assert.equal(m.map.encoding,THREE.sRGBEncoding);
  draws++;triangles+=g.index.count/3;
  bytes+=g.index.array.byteLength;
  for(const attr of [p,n,uv,color]){assert.equal(attr.count,p.count);bytes+=attr.array.byteLength;}
  const a=point(),b=point(),c=point();
  for(let i=0;i<p.count;i++){
   assert(Number.isFinite(a.fromBufferAttribute(p,i).length()));
   near(a.fromBufferAttribute(n,i).length(),1,.001);
   assert(uv.getX(i)>=0&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1);
  }
  for(let i=0;i<g.index.count;i+=3){
   const x=g.index.getX(i),y=g.index.getX(i+1),z=g.index.getX(i+2);
   assert(Math.max(x,y,z)<p.count);
   a.fromBufferAttribute(p,x);b.fromBufferAttribute(p,y);c.fromBufferAttribute(p,z);
   assert(b.sub(a).cross(c.sub(a)).lengthSq()>1e-20,node.name+' collapsed triangle '+i/3);
  }
 });
 return {triangles,draws,bytes};
}
// Sample vertices against the two analytical tyre tori. This catches a cable
// through a rotating wheel or pads scraping rubber, not every face crossing.
function tyreClearance(root,item){
 const motor=root.userData.id==='motorcycle',r=motor?.047:.023;
 for(const name of ['Rear wheel','Front wheel']){
  const wheel=root.getObjectByName(name),inv=wheel.matrixWorld.clone().invert();
  const half=motor?(name==='Front wheel'?.042:.05):.021;
  const q=point();
  root.traverse(mesh=>{
   if(!mesh.isMesh||mesh.parent===wheel)return;
   const p=mesh.geometry.attributes.position,m=inv.clone().multiply(mesh.matrixWorld);
   for(let i=0;i<p.count;i++){
    q.fromBufferAttribute(p,i).applyMatrix4(m);
    const radial=Math.hypot(q.y,q.z)-(item.radius-r);
    assert((q.x/half)**2+(radial/r)**2>=.99,mesh.name+' enters '+name);
   }
  });
 }
}
for(const [id,item] of Object.entries(items)){
 let contract;
 const colours=new Set();
 for(const variant of [0,1,2])for(const lod of [0,1,2]){
  const root=build(id,{lod,variant}),parts=StreetAssembly.describe(root);
  assert.equal(parts.reduce((sum,p)=>sum+p.mass,0),item.mass);
  assert(parts.every(p=>Number.isFinite(p.strength)&&p.strength>0));
  const record=JSON.stringify(parts.map(p=>[p.name,p.mass,p.strength,p.boxes]));
  contract??=record;assert.equal(record,contract);
  const size=bounds(root).getSize(point()).toArray();
  size.forEach((v,i)=>near(v,item.size[i],.009));
  for(const name of ['Centre stand','Front wheel','Rear wheel'])near(bounds(root.getObjectByName(name)).min.y,0);
  const twin=build(id,{lod,variant:variant-3});
  const first=root.children[0];
  assert.notEqual(first.userData.physics,twin.children[0].userData.physics);
  assert.equal(first.children[0].geometry,twin.children[0].children[0].geometry);
  if(lod===0)colours.add(first.children[0].geometry.attributes.color.array.slice(0,3).join(','));
  const {triangles,draws,bytes}=meshBudget(root);
  if(!variant)console.log(id,'LOD',lod,triangles,'triangles',draws,'draws',Math.round(bytes/1024),'KiB');
  assert(triangles<[31000,9000,4700][lod]&&draws<=10&&bytes<2600000);
  const get=name=>root.getObjectByName(name);
  const rearHit=(node,x,y)=>new THREE.Raycaster(
   new THREE.Vector3(x,y,-2),new THREE.Vector3(0,0,1)).intersectObject(node,true)[0]?.point.z;
  if(id==='bicycle'){
   // The pressing is broad and flat at the midpoint, with room for the stay.
   for(const y of [.267,.292,.365,.398]){
    const side=new THREE.Raycaster(new THREE.Vector3(1,y,-.31),new THREE.Vector3(-1,0,0));
    near(side.intersectObject(first,true)[0].point.x,.067,.001);
   }
   if(lod<2){
    assert(rearHit(get('Produce crate'),.057,.913)<-.832,'missing wave on rear slat');
    assert(bounds(get('Steering')).max.y>1.135);
   }
  }else{
   const exhaust=get('Exhaust and silencer');
   assert(bounds(exhaust).max.x<0&&exhaust.userData.physics.boxes[0].center[0]<0,'right-side exhaust');
   const material=first.children[0].material;
   assert(material.clearcoat>.7&&material.clearcoatMap);
   if(lod<2){
    near(rearHit(first,.026,.633),-1.043,.0002);
    near(rearHit(first,.026,.611),-1.042,.0002);
   }
   if(lod===1){
    const uv=first.children[0].geometry.attributes.uv;
    assert(Array.from(uv.array).some((v,i)=>i%2===1&&v>.92),'shock band texture');
   }
   // Witness the rear carrier stays in the actual mesh, including the
   // gap that used to separate the tail lamp stem and rack.
   for(const y of [.764,.788,.815,.836]){
    const ray=new THREE.Raycaster(new THREE.Vector3(1,y,-1.004),new THREE.Vector3(-1,0,0));
    const hits=ray.intersectObject(first,true);
    assert(hits.some(h=>h.point.x>0)&&hits.some(h=>h.point.x<0),'tail lamp support at '+y);
   }
  }
  const original=get('Front wheel').position.clone(),forkLength=original.distanceTo(get('Steering').position);
  for(const steer of [-2,-.3,0,.3,2]){
   pose(root,{distance:item.radius*Math.PI/2,steer,crank:1.2,fold:1});
   root.updateMatrixWorld(true);
   near(get('Rear wheel').rotation.x,Math.PI/2);
   near(get('Front wheel').position.distanceTo(get('Steering').position),forkLength);
   const wheel=get('Front wheel').children[0],p=wheel.geometry.attributes.position,v=point();
   let bottom=Infinity;
   for(let i=0;i<p.count;i++)bottom=Math.min(bottom,v.fromBufferAttribute(p,i).applyMatrix4(wheel.matrixWorld).y);
   near(bottom,0,[.002,.006,.01][lod]);
   if(!variant)tyreClearance(root,item);
   assert(bounds(get('Centre stand')).min.y>.12);
   assert(get('Steering').quaternion.angleTo(new THREE.Quaternion())<=.641);
   if(id==='bicycle')near(get('Left pedal').getWorldQuaternion(new THREE.Quaternion()).angleTo(new THREE.Quaternion()),0);
  }
  pose(root,{});near(get('Front wheel').position.distanceTo(original),0);
  assert.throws(()=>pose(root,{steer:NaN}),/pose/);
 }
 assert.equal(colours.size,3);
}
for(const [id,item] of Object.entries(items)){
 const damage=[];
 for(const fps of [24,30,60])for(const speed of [0,1,6,22]){
  physInit();PH.accumulator=0;
  const scene=new THREE.Scene(),root=build(id,{lod:[24,30,60].indexOf(fps)});
  scene.add(root);
  const rig=StreetAssembly.create(root);
  assert.equal(rig.main.body.mass,item.mass);
  for(let i=0;i<fps*2;i++){physStep(i===3?.12:1/fps);rig.update();}
  assert.equal(rig.broken.length,0);
  assert.equal(rig.main.body.sleepState,CANNON.Body.SLEEPING);
  for(const name of ['Centre stand','Front wheel','Rear wheel'])near(bounds(root.getObjectByName(name)).min.y,0,.002);
  const at=root.position.clone();
  assert(rig.suspend()&&PH.w.bodies.length===1);rig.resume();rig.update();
  near(root.position.distanceTo(at),0);
  if(speed){
   const cart=WorkshopImpact.launch(point().fromArray(item.size),speed,rig);
   for(let i=0;i<fps*1.5;i++){
    physStep(i===8?.1:1/fps);rig.update();
    assert.equal(rig.chunks.reduce((n,c)=>n+c.body.mass,0),item.mass);
    for(const {body} of rig.chunks){
     assert(body.position.y>-.04&&body.velocity.length()<70);
     assert([body.quaternion.x,body.quaternion.y,body.quaternion.z,body.quaternion.w].every(Number.isFinite));
    }
   }
   assert(cart.contacts>0&&cart.firstSpeed>.9*speed);
   assert(root.position.distanceTo(at)>.005);
   if(speed===1)assert.equal(rig.broken.length,0);
   if(speed===22)assert(rig.broken.length>0);
   assert.equal(new Set(rig.broken).size,rig.broken.length);
   damage.push(rig.broken.length);physRemove(cart.body);
  }
  rig.dispose();assert.equal(scene.children.length,0);assert.equal(PH.w.bodies.length,1);
 }
 console.log(id,'released parts at 1, 6 and 22 m/s, 24/30/60 fps:',damage.join(', '));
}
// Nominal and alternate parking positions on Breakwater Way. The furniture
// installer owns obstacle checks and picks the first free one in the city.
const core=fs.readFileSync(path.join(__dirname,'../js/core.js'),'utf8');
run(core.slice(0,core.indexOf('const isMobile=')));
load('js/streets/street-plan.js');
const {CELL,HALF,SW,STREET_DESIGN}=run('({CELL,HALF,SW,STREET_DESIGN})');
const road=15*CELL,section=ctx.streetSection('ns',15,10);
const block={i:15,j:9,x0:road+HALF,x1:16*CELL-HALF,z0:9*CELL+HALF,z1:10*CELL-HALF};
for(const id of Object.keys(items)){
 const motor=id==='motorcycle';
 const x=motor?road+ctx.parkingCenter(section,-1):block.x0+.8;
 const sample=motor?ctx.pavementHeight:(x,z)=>ctx.sidewalkHeight(block,x,z);
 const model=build(id);
 model.rotation.y=motor?Math.PI:0;
 for(const z of motor?[672,665,679]:[609,607,605,610]){
  model.position.set(x,sample(x,z),z);
  const b=bounds(model);
  assert(b.min.z%CELL>STREET_DESIGN.crossing+STREET_DESIGN.crossWidth/2);
  assert(b.max.z%CELL<CELL-STREET_DESIGN.crossing-STREET_DESIGN.crossWidth/2);
  if(motor){
   assert(b.min.x>road+ctx.approachWidth(section,-1)[1]);
   assert(b.max.x<road+3.83,'parking buffer');
  }else{
   assert(b.min.x>block.x0+.35,'clear of cycle track and curb');
   assert(block.x0+SW-b.max.x>2.7,'through sidewalk');
  }
  for(const side of [-1,1]){
   near(sample(x,z+side*items[id].wheelbase/2),b.min.y,.001);
   near(sample(x+side*.162,z-.25),b.min.y,.004);
  }
 }
}
console.log('Nominal parking footprints clear the track, crossings and through sidewalk.');
