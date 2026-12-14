// Drive the shipped suspension across a real fracture in isolation. Compare
// the actual Coastal Coupe mesh, post-step witness and rolling envelope.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const g=vm.createContext({THREE,window:{},console,scene:new THREE.Scene(),GL2:true,V3:THREE.Vector3,
 QUALITY:{physical:true,level:2},N:16,cellKey:(x,z)=>Math.floor(x/64)*16+Math.floor(z/64),
 STREETS_PHYS:{bodies:new Map()},weatherCover:{heightAt:()=>0},weather:{wetness:0,snowCover:0},
 clamp:THREE.MathUtils.clamp,lin:h=>new THREE.Color(h).convertSRGBToLinear()});
const run=(s,file)=>vm.runInContext(s,g,{filename:file});
const load=file=>run(fs.readFileSync(path.join(__dirname,'..',file+'.js'),'utf8'),file);
load('lib/cannon');
run('const CANNON=window.CANNON;');
for(const f of ['vehicles/phys','vehicles/cargen','vehicles/fleet','vehicles/vehicle-components',
 'vehicles/coastal-coupe','streets/street-surface'])load('js/'+f);
for(const f of ['works-plan','ground-field','section','fragments','scar-finish','fracture','tyre-contact'])
 load('js/streets/verve/'+f);
run('physInit();physRemove(PH.ground);Object.assign(globalThis,{PH,spec:CARSPEC.sport});');
const road=g.VerveFracture.create({asphalt:new THREE.MeshStandardMaterial()});
for(const {tile} of road.tiles)g.STREETS_PHYS.bodies.set(tile,g.terrainBody(tile));
g.groundY=road.height;
g.VerveSite={ground:{road,wheel:()=>null},sample:()=>null,grateOffset:()=>0};
const c={spec:g.spec,type:'sport',driver:'player',pos:new THREE.Vector3(257.64,0,345.62),
 vel:new THREE.Vector3(),h:0,speed:0,hp:90,max:90};
g.physCarOn(c);
const tyres=g.VerveTyreContact;
const mesh=g.CoastalCoupe.layouts.coupe.build().getObjectByName('Directional tyre');
const attr=mesh.geometry.attributes.position;
const point=new THREE.Vector3(),turn=new THREE.Quaternion(),yaw=new THREE.Quaternion();
const yAxis=new THREE.Vector3(0,1,0);
let impulses=0,samples=0,worst=0,offAxis=0,plates=0,chipDepth=0,grainDepth=0,perturbed=false;
const inverse=new THREE.Quaternion();
const rings=new Map();
for(let j=0;j<attr.count;j++){
 const x=attr.getX(j);
 rings.set(x,Math.max(rings.get(x)||0,Math.hypot(attr.getY(j),attr.getZ(j))));
}
const section=[...rings].sort((a,b)=>a[0]-b[0]);
function intrusion(mesh,hub){
 const points=mesh.geometry.attributes.position;
 let max=0;
 for(let j=0;j<points.count;j++){
  point.fromBufferAttribute(points,j).applyQuaternion(mesh.quaternion).add(mesh.position).sub(hub);
  if(Math.abs(point.x)>.4||Math.abs(point.z)>.4)continue;
  point.applyQuaternion(inverse);
  const x=point.x;
  if(x<section[0][0]||x>section.at(-1)[0])continue;
  let k=1;while(section[k][0]<x)k++;
  const [a,r]=section[k-1],[b,s]=section[k];
  max=Math.max(max,r+(s-r)*(x-a)/(b-a)-Math.hypot(point.y,point.z));
 }
 return max;
}
function check(i,w,t){
 const hub=w.worldTransform.position;
 const m=tyres.measure(w);
 assert(Math.abs(m.gap-t.gap)<1e-7);
 assert(m.penetration<.0001,'suspension bottomed '+m.penetration);
 assert(point.copy(hub).distanceTo(t.hub)<1e-7);
 assert.equal(t.touching,!!w.raycastResult.body);
 if(t.touching){
  assert(Math.abs(t.gap)<1e-6);
  if(!perturbed){
   hub.y-=.02;assert(tyres.measure(w).penetration>.019);hub.y+=.02;perturbed=true;
  }
  if(t.kind==='road'){
   assert(Math.abs(road.height(t.x,t.z)-t.y)<.0001);
   if(Math.hypot(hub.x-t.x,hub.z-t.z)>.12)offAxis++;
  }else{
   plates++;assert.equal(w.raycastResult.body,road.fragments.pieces[t.piece].b);
  }
 }else assert(t.gap>0);
 // Reproduce heroWheel's rim axis and look at all the original tyre
 // vertices independently of the support calculation, including spin.
 turn.copy(w.worldTransform.quaternion).multiply(yaw.setFromAxisAngle(yAxis,i%2?Math.PI/2:-Math.PI/2));
 inverse.copy(turn).invert();
 if(t.fragmentGap!==null&&t.fragmentGap<.05)for(const {mesh} of road.fragments.pieces)
  chipDepth=Math.max(chipDepth,intrusion(mesh,hub));
 if(Math.abs(hub.z-355.52)<1&&Math.abs(hub.x-258.45)<1)
  grainDepth=Math.max(grainDepth,intrusion(road.root.getObjectByName('Graded subbase and torn asphalt crumbs'),hub));
 for(let j=0;j<attr.count;j++){
  point.fromBufferAttribute(attr,j).applyQuaternion(turn).add(hub);
  if(point.y>.18)continue;
  const depth=road.height(point.x,point.z)-point.y;
  worst=Math.max(worst,depth);samples++;
  assert(depth<.0002,'tread through asphalt by '+depth);
 }
}
const routes={
 rapid:[[1.82,1],[1.6,0],[1.25,-1]],
 wheel:[[1.5,.75],[1.65,0],[.83,-1]],
 reverse:[[3.6,-1],[1.25,1]]
};
console.log('Hz, route, offset, exit Z, front/rear (mm per tick, per 3 ticks, compression, gap), floor samples, plates [index,ticks,travel mm]');
function ride(hz,mode,shift=0){
 const reverse=mode==='reverse',rapid=mode==='rapid';
 g.physCarControl(c,0,0,false);
 g.physCarSet(c,257.64+shift,reverse?359.6:rapid?345.62:351.5,0,0);
 const step=dt=>{road.step(dt);g.physStep(dt);g.physCarRead(c);road.sync();};
 step(1/hz);
 assert(c.veh.wheelInfos.every(w=>!tyres.report(w)));
 assert(road.impact(258.45,road.height(258.45,355.52),355.52));
 for(let i=0;i<hz*2;i++)step(1/hz);
 assert(road.report().last.deepest>.15);
 tyres.reset();
 for(const {b} of road.fragments.pieces){
  const apply=b.applyImpulse;
  b.applyImpulse=function(impulse,offset){
   if(impulse.y<-.01)impulses++;
   return apply.call(this,impulse,offset);
  };
 }
 let air=0,floor=0,stalled=false;
 const seen=new Set();
 for(const [duration,u] of routes[mode]){
  g.physCarControl(c,u,0,false);
  for(let n=0;n<Math.round(duration*hz);n++){
   const stall=!stalled&&Math.abs(c.pos.z-(reverse?357.6:353.6))<.25;
   step(stall?.12:1/hz);stalled||=stall;
   assert(c.upY>.96&&Math.abs(c.speed)<10);
   for(const [i,w] of c.veh.wheelInfos.entries()){
    const t=tyres.report(w);if(!t)continue;
    c.veh.updateWheelTransform(i);check(i,w,t);
    if(!t.touching)air=Math.max(air,t.gap);
    if(t.touching&&t.y<0)floor++;
    if(Math.abs(t.hub.z-355.52)<.25)seen.add(i);
   }
  }
 }
 const e=tyres.evidence();
 const bearing=e.plates.filter(p=>p.ticks);
 const metrics=[0,2].map(i=>{
  const w=e.wheels[i];
  return [w.peakLift,w.peakLift3,w.compression,w.maxGap].map(x=>Math.round(1000*x)).join('/');
 });
 console.log(hz,mode,shift,c.pos.z.toFixed(2),...metrics,floor,bearing.map(p=>[p.piece,p.ticks,Math.round(p.peakTravel*1000)]));
 assert(stalled&&seen.has(0)&&seen.has(2),'front and rear cross the damage');
 assert(air>.025&&air<.22,'air travel '+air);
 assert(reverse?c.pos.z<353:c.pos.z>357.8,'clear exit');
 for(const i of [0,2]){
  const w=e.wheels[i];
  assert(w.ticks===w.road+w.air+w.fragment&&w.peakImpact>0&&w.penetration<.0001);
  assert(w.peakLift<(rapid?.055:reverse?.045:.04)&&w.peakDrop<.05&&w.compression<.06);
  if(rapid)assert(w.sweeps>0);
  if(reverse)assert(w.reverse>10);
 }
 for(const p of e.plates){
  if(p.ticks)assert(p.peakSpeed<4&&p.peakTravel<.4&&p.peakSpin<80&&p.first);
  else assert.equal(p.impulse,0);
 }
 if(shift){
  for(const id of [3,4]){
   const p=e.plates[id];
   assert(p.ticks>=8&&p.wheels===5&&p.peakSlip>0&&p.impulse>0&&p.peakTravel>.001);
  }
 }else if(!reverse)assert.equal(bearing.length,0,'foreground plate outside tread');
 road.reset();
}
for(const hz of [24,30,60]){
 for(const mode of ['rapid','wheel','reverse'])ride(hz,mode);
 ride(hz,'wheel',.25);
}
// Rest inside the cut. The footprint remains supported after sleep.
g.physCarControl(c,0,0,true);g.physCarSet(c,257.64,354.12,0,0);
assert(road.impact(258.45,road.height(258.45,355.52),355.52));
for(let i=0;i<90;i++){
 road.step(1/30);g.physStep(1/30);
 if(i>=60){
  const r=tyres.report(c.veh.wheelInfos[0]);
  assert(r.touching&&r.kind==='road'&&r.y<0&&r.force>0&&r.penetration<.0001);
 }
}
assert.equal(c.body.sleepState,g.window.CANNON.Body.SLEEPING);
tyres.reset();assert.equal(tyres.evidence().ticks,0);
assert(offAxis>40&&plates>0&&samples>50000&&perturbed);
assert(chipDepth<.002,'penetration into a loose plate');
assert(grainDepth<.01,'more than 1 cm into bonded grain relief');
assert(impulses>0,'loose plates never received a tyre impulse');
console.log('Verve tyre support at 24/30/60 Hz and stalled frames',
 {samples,worst,offAxis,plates,impulses,chipDepth,grainDepth});
