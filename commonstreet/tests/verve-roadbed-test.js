// Exercise the actual phased geometry, cut and terrain bodies. No renderer,
// DOM, vehicle spawners or city-level boot required for this contact audit.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const scene=new THREE.Scene(),issues=[];
const context=vm.createContext({
 window:{},THREE,scene,Math,GL2:true,console:{warn:(...v)=>issues.push(v),error:(...v)=>issues.push(v),log(){}},
 N:16,CELL:64,W:1024,HALF:8,V3:THREE.Vector3,cellKey:(x,z)=>Math.floor(x/64)*16+Math.floor(z/64),
 lin:v=>new THREE.Color(v).convertSRGBToLinear(),makeWet:m=>m
});
const run=source=>vm.runInContext(source,context);
const load=name=>run(fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8'));
load('lib/cannon');run('const CANNON=window.CANNON');
for(const name of ['vehicles/phys','streets/street-surface','streets/verve/works-plan',
 'streets/verve/paving','streets/verve/section','streets/verve/roadbed','streets/verve/ironwork'])load('js/'+name);
const {VerveRoadbed:road,VerveWorksPlan:p,VerveIronwork:iron}=context;
const {physInit,terrainBody,builtStreetHeight:walk}=context;
const C=context.window.CANNON,PH=run('PH');
const close=(a,b,msg,epsilon=.001)=>assert(Math.abs(a-b)<=epsilon,msg+' ('+a+' vs '+b+')');
assert.throws(()=>road.build('bad'),/Unknown/);
assert.throws(()=>road.build('markings',{cutZ:356}),/station/);
let samples=0,peak=0;
function install(stage,cut=false,withIron=false){
 scene.clear();run('STREET_TERRAIN.clear();GROUND_FACES.clear()');
 const opts=cut?{cutZ:road.cutStation}:{};
 const result=road.build(stage,opts);
 if(withIron)scene.add(iron.build(stage,{...opts,support:!cut}));
 scene.updateMatrixWorld(true);
 const {parts,group,stats}=result;
 peak=Math.max(peak,stats.triangles);
 assert(stats.triangles<50000&&stats.renderBatches<=24);
 assert.equal(parts.length,new Set(parts.map(item=>item.id)).size);
 for(const part of parts){
  assert(part.kg>0&&Number.isFinite(part.kg),part.id);
  close(part.kg,p.massKg(part.material,part.volume),'mass '+part.id,1e-5);
 }
 for(const mesh of group.children){
  const {attributes:{position:v},index}=mesh.geometry;
  assert(mesh.material&&v.count&&index.count%3===0);
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  for(let i=0;i<index.count;i+=3){
   a.fromBufferAttribute(v,index.getX(i));b.fromBufferAttribute(v,index.getX(i+1));c.fromBufferAttribute(v,index.getX(i+2));
   assert(b.sub(a).cross(c.sub(a)).lengthSq()>1e-18,mesh.name+' degenerate face');
  }
 }
 return result;
}
function activate(){
 physInit();PH.w.removeBody(PH.ground);
 const tiles=new Set(run('[...STREET_TERRAIN.values()].flat()'));
 for(const tile of tiles){
  for(const face of tile.faces)for(const [,y] of face)assert(y>tile.bottom);
  terrainBody(tile);
 }
 assert.equal(issues.length,0,JSON.stringify(issues[0]));
}
function contact(x,z,expected,visible=true){
 const hit=new C.RaycastResult();
 PH.w.raycastClosest(new C.Vec3(x,1,z),new C.Vec3(x,-8,z),{skipBackfaces:true},hit);
 const at=x+', '+z;
 assert(hit.hasHit,'missing support at '+at);
 close(hit.hitPointWorld.y,expected,'wheel at '+at);
 close(walk(x,z),expected,'walk at '+at);
 if(visible){
  const ray=new THREE.Raycaster(new THREE.Vector3(x,1,z),new THREE.Vector3(0,-1,0));
  const top=ray.intersectObjects(scene.children,true).find(h=>h.object.visible);
  assert(top,'no visible surface at '+at);
  close(top.point.y,expected,'surface at '+at);
 }
 samples++;
}
function bore(run){
 const origin=new THREE.Vector3(...run.a),axis=new THREE.Vector3(...run.b).sub(origin);
 const cap=run.to.endsWith('-cap')?run.wall:0;
 const ray=new THREE.Raycaster(origin,axis.clone().normalize(),.001,axis.length()-cap-.001);
 const hit=ray.intersectObjects(scene.children,true).find(h=>h.object.visible);
 assert(!hit,run.id+' blocked by '+hit?.object.name+' at '+hit?.point.toArray());
 if(cap){
  ray.far=axis.length()+.001;
  const stop=ray.intersectObjects(scene.children,true).find(h=>h.object.visible);
  assert(stop,run.id+' missing terminal cap');
  close(stop.distance,axis.length()-cap,run.id+' cap thickness');
 }
}
function drop(x,z){
 for(const fps of [24,30,60]){
  const h=walk(x,z);
  PH.accumulator=0;
  const b=context.physDyn(new C.Sphere(.085),2.4,x,h+.5,z);
  for(let i=0;i<fps;i++){
   context.physStep(i===6?.135:1/fps);
   assert(Number.isFinite(b.position.y)&&b.position.y>h-.003&&b.position.y<h+.55);
  }
  close(b.position.y,walk(b.position.x,b.position.z)+.085,'resting sphere at '+fps,.004);
  context.physRemove(b);
 }
}
const stages=p.stages.map(s=>s.id);
for(const stage of stages){
 const site=install(stage);
 const [x,z]=[250.1,352.15];
 close(walk(x,z),p.height(x,z,stage),stage);
 if(stage==='formation'||stage==='trench'||stage==='bedding'||stage==='utilities'){
  activate();
  contact(x,z,p.height(x,z,stage));
  for(const run of p.utilities.mains){
   const station=348.23,X=run.a[0];
   const y=p.height(X,station,stage)+(stage==='utilities'?run.radius*2:0);
   contact(X,station,y);
  }
  if(stage==='utilities'){
   assert(site.parts.some(row=>row.count===10));
   // The chamber touches both straight walls of the excavation at a
   // single point. On either side of that point a sliver used to reveal
   // sky at the trench-above camera. Sample the earth, without any pipe
   // or riser that could hide an open side of the excavation.
   const {x:cx,z:cz,chamber:{outerRadius:R}}=p.cover;
   for(const side of [-1,1])for(const dz of [-.572,-.51,-.37,-.08,.07,.34,.54,.573]){
    for(const y of [-.61,-1.2,-3.4,-5.35,-6.45]){
     const ray=new THREE.Raycaster(new THREE.Vector3(cx,y,cz+dz),new THREE.Vector3(side,0,0),.02,R+.01);
     const earth=ray.intersectObjects(site.group.children).find(h=>h.object.visible&&h.object.userData.verveMaterial==='soil');
     assert(earth,'unlined shaft tangent '+[side,dz,y]);
     close(earth.distance,R,'shaft wall position',.00002);
    }
   }
   contact(258.9,349.09,-5.53+.218);
   assert.equal(site.ports.filter(p=>p.owner==='CITY_SERVICES').length,3);
   for(const run of [...p.utilities.mains,...p.utilities.branches])bore(run);
   // Include the precise tee centre, curved saddle, lateral crossing,
   // raised sleeve, branch feed and the opposite side of the storm line.
   for(const [x,z] of [[258.9,350],[261.3,354],[253.1,346],[256,340.6],[256,367.6],[261.35,354.03],
    [258.88,349.97],[258.97,350.09],[253.12,346.02],[253.1,344.01],[261.3,369],[261.3,350],[253.1,350]])
    contact(x,z,walk(x,z));
  }
 }
 if(stage==='markings'){
  assert(site.stats.renderBatches<=4);
  activate();
  for(const [x,z] of [[p.cover.x,p.cover.z],...p.drains.map(d=>[d.x,d.z])]){
   const hit=new C.RaycastResult();
   PH.w.raycastClosest(new C.Vec3(x,1,z),new C.Vec3(x,-8,z),{},hit);
   assert(!hit.hasHit,'duplicated filler at '+x+','+z);
  }
 }
}
const section=install('markings',true);activate();
contact(258.9,346.8,p.sectionFloor);
drop(258.9,346.8);
contact(249.2,351.251,p.surface(249.2,351.251));
assert(section.parts.some(p=>p.id==='inspection-floor'));
const complete=install('markings',false,true);activate();
for(const x of [248.21,249.3,253.5,256.1,258.5,263.81]){
 const z=339.7,ray=new THREE.Raycaster(new THREE.Vector3(x,1,z),new THREE.Vector3(0,-1,0));
 for(const row of p.column(x,z)){
  if(row.id==='native')continue;
  const boundary=complete.bearings[row.id];
  assert(boundary&&!boundary.visible,row.id+' needs one hidden interface');
  close(ray.intersectObject(boundary)[0].point.y,row.bottom,row.id+' bearing');
 }
}
// Both approach slabs are 9 mm lower. At a shallow view any uncovered
// strip looks straight through the city. Test front faces across both ends,
// including the two concrete gutters. Nothing should extend into the sky.
for(const [z,dz] of [[p.bounds.z0,1],[p.bounds.z1,-1]]){
 for(let i=0;i<160;i++){
  const x=p.bounds.x0+(i+.347)/10;
  const ray=new THREE.Raycaster(new THREE.Vector3(x,0,z-.08*dz),new THREE.Vector3(0,0,dz),0,.12);
  for(const y of [-.0001,-.0045,-.00899,.0001]){
   ray.ray.origin.y=y;
   const hits=ray.intersectObjects(complete.group.children,false).filter(h=>h.object.visible);
   assert.equal(hits.length,y<0?1:0,'approach seam '+[x,y,z]);
   if(y<0){
    close(hits[0].point.z,z,'join station',.00001);
    assert.equal(hits[0].object.userData.verveMaterial,x<248.45||x>263.55?'gutter':'asphalt');
   }
  }
 }
}
drop(253.5,361.4);
drop(248.22,359);
for(const z of [328.002,332.05,336.17,340.66,342.88,350.3,356.24,363.99,367.48,375.998]){
 for(const x of [248.002,248.449,248.451,249.42,253.5,255.99,256.01,258.5,262.6,263.549,263.551,263.998]){
  if(!p.opening(x,z))contact(x,z,p.surface(x,z));
 }
}
for(const z of [332.4,336,340.5,342,350.6,362,368,370.2])for(const x of [248.45,249.15,256,262.85,263.5,263.55])
 if(!p.opening(x,z))contact(x,z,p.surface(x,z));
for(const d of [p.cover,...p.drains]){
 const radius=d===p.cover?d.collar.outerRadius:d.frame.width/2;
 for(const side of [-1,1])for(const delta of [-.003,.003]){
  const x=d.x+side*(radius+delta);
  contact(x,d.z,p.surface(x,d.z),delta>0);
 }
}
console.log('Verve earthworks:',stages.length,'stages,',samples,'contact samples,',peak,
 'peak triangles. Finished:',complete.stats.renderBatches,'road batches,',complete.stats.faces,'support faces.');
