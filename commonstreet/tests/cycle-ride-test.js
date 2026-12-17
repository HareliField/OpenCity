/* One standard player, two actual parked assemblies and a small street harness.
 * Keep the production collision, animation, skids, streaming, rider and solver.
 * No renderer, background city population, downloaded textures or live audio. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3;
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const context=vm.createContext({THREE,window:{},TextDecoder,self:{URL},navigator:{userAgent:'node'},console});
const run=source=>vm.runInContext(source,context);
const load=file=>run(read(file));
const section=(f,start,end)=>{
 const text=read(f),i=text.indexOf(start),j=text.indexOf(end,i+1);
 assert(i>=0&&j>i,f+' section '+start);run(text.slice(i,j));
};
for(const file of ['cannon','GLTFLoader','SkeletonUtils'])load('lib/'+file+'.js');
run(`
 const CANNON=window.CANNON,scene=new THREE.Scene(),QUALITY={level:2},LOWSHADOW=false;
 const STREET_START={x:247.57,z:338},STATIC=[],TREES=[],PALMS=[],LAMPS=[],PROPSPOTS=[];
 const groundY=(x,z)=>terrain(x,z),nearDriveway=()=>false,obstructsStreet=()=>false;
 let terrain=()=>0;
 const blocks=Array.from({length:256},()=>({bld:[],residual:[]}));
 const traceCove=()=>1,walkVehicleParts=()=>null,collideCove=()=>null,collideGradeRails=()=>null,
  collideDoors=()=>null,forDoorsNear=()=>{},inFreightPort=()=>false,inDockYard=()=>false,
  harborWalkingLimit=()=>null,dockYardGateAt=()=>false,freightGateAt=()=>false;
 const cars=[],peds=[],events=[],notes=[],toast=m=>notes.push(m),weather={wetness:0,snowCover:0};
 const damagePlayer=n=>player.hp-=n;
 globalThis.commonstreetAgentEvent=(k,d)=>events.push({k,d});
`);
section('js/core.js','const rnd=','const isMobile=');
section('js/core.js','function mergeGeos(','function flushBuckets(');
section('js/buildings/access.js','const ACCESS=','function lotFace(');
for(const f of ['vehicles/phys','residents/chars','vehicles/cargen','vehicles/fleet','scenery/assemblies',
 'scenery/props','scenery/esplanade','vehicles/cycle-works','scenery/street-furniture','vehicles/cycle-ride'])load('js/'+f+'.js');
section('js/game.js','const MINX=','function blockOf(');
section('js/game.js','function pushOut(','const los=');
section('js/game.js','const SKID=','/* ---- audio');
section('js/game.js','function bodyInsideCar(','function updPeds(');
const {CycleRide:ride,StreetFurniture:svc,CycleWorks:models}=context;
const {cars,peds,weather,events,notes,PROPS,PH,SKID}=run('({cars,peds,weather,events,notes,PROPS,PH,SKID})');
const close=(a,b,eps=.0001)=>assert(Math.abs(a-b)<eps,a+' vs '+b);
const world=o=>o.getWorldPosition(new V());
async function asset(name){
 const data=JSON.parse(read('models/'+name+'.json'));
 if(data.materials)data.materials=data.materials.map(({name})=>({name}));
 return new Promise((resolve,reject)=>new THREE.GLTFLoader().parse(JSON.stringify(data),'',resolve,reject));
}
function wall(x,z,w,d,y0=0,h=3){
 run('STATIC').push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0,h});
 run('indexStatic()');
}
function clear(){run('STATIC.length=0;indexStatic();terrain=()=>0');cars.length=peds.length=0;}
const tick=(dt=1/60,x=0,y=0,boost=false)=>ride.step(dt,context.player,true,x,y,boost);
function advance(seconds,fps,turn=0,forward=1,boost=false){
 for(let i=0;i<Math.round(seconds*fps);i++)assert(tick(1/fps,turn,forward,boost));
}
function approach(p){
 const actor=context.player;
 actor.pos.copy(p.renderPosition);actor.pos.x+=.82;
 actor.c.root.position.copy(actor.pos);
 svc.tick(.4,actor.pos.x,actor.pos.z,actor.pos.y);
}
function mount(p){
 approach(p);
 const actor=context.player,button=ride.interaction(actor);
 assert(button&&button.label.startsWith('RIDE'),p.site+' missing action');
 const old=p.rig;
 button.fn();
 assert(ride.current,p.site+' mount rejected '+notes.at(-1));
 assert.equal(p.record.keeper,actor.personId);
 assert.equal(ride.current.root,old.root);
 assert(p.riding&&!p.body&&!p.visible&&!PROPS.active.has(p)&&!svc.active.has(p));
 assert.equal(actor.car,null);
 svc.tick(.4,p.x,p.z,p.y);
 assert(p.riding&&!p.body&&!p.visible&&old.root.visible);
 return ride.current;
}
// The r128 CPU skinning routine reads floats, unlike WebGL's normalized
// integer attributes. Convert those on this isolated model before sampling.
function shoeGap(actor,root,point){
 const at=root.worldToLocal(point.clone()),q=new V();
 let min=Infinity;
 actor.c.root.updateMatrixWorld(true);
 actor.c.root.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  for(const key of ['position','skinWeight']){
   const a=mesh.geometry.attributes[key];
   if(!a.normalized)continue;
   const max={Int16Array:32767,Uint16Array:65535,Uint8Array:255}[a.array.constructor.name];
   assert(max);
   const values=new Float32Array(a.count*a.itemSize);
   for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)
    values[i*a.itemSize+j]=Math.max(-1,a[['getX','getY','getZ','getW'][j]](i)/max);
   mesh.geometry.setAttribute(key,new THREE.BufferAttribute(values,a.itemSize));
  }
  for(let i=0;i<mesh.geometry.attributes.position.count;i++){
   mesh.boneTransform(i,q).applyMatrix4(mesh.matrixWorld);
   root.worldToLocal(q).sub(at);
   if(Math.abs(q.x)<.05&&Math.abs(q.z)<.035)min=Math.min(min,q.y);
  }
 });
 return min;
}
function reset(p){
 const actor=context.player;
 if(ride.current)ride.leave(actor);
 clear();actor.down=0;actor.hp=100;weather.wetness=weather.snowCover=0;
 approach(p);
 assert(svc.claim(p));
 p.rig.root.position.set(p.t==='bicycle'?968.8:962.65,0,p.t==='bicycle'?607:672);
 p.rig.root.rotation.set(0,p.t==='bicycle'?0:Math.PI,0);
 assert(svc.release(p));
 return mount(p);
}
function brake(p,wet){
 const s=reset(p);s.speed=6;s.fold=1;
 weather.wetness=wet;
 const start=s.pos.clone(),before=SKID.n;
 for(let i=0;i<180&&s.speed>0;i++)tick(1/60,0,-1);
 close(s.speed,0);return {distance:s.pos.distanceTo(start),marks:SKID.n-before};
}
function tyreHeightError(s,terrain){
 let error=0;
 s.root.updateMatrixWorld(true);
 for(const wheel of [s.front,s.rear]){
  const mesh=wheel.children[0],positions=mesh.geometry.attributes.position,q=new V();
  let low=Infinity;
  for(let i=0;i<positions.count;i++){
   q.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);
   low=Math.min(low,q.y-terrain(q.x,q.z));
  }
  error=Math.max(error,Math.abs(low));
 }
 return error;
}
// Fit in a handle-relative basis. The middle knuckle rests just above
// the rubber and the distal joints and thumb wrap beneath the cylinder.
function gripError(actor,s,at,side){
 const {axis,grip}=at[side],sign=side==='Left'?1:-1;
 const forward=axis.clone().cross(new V(0,1,0).applyQuaternion(s.root.quaternion)).normalize().multiplyScalar(sign);
 const up=forward.clone().cross(axis).multiplyScalar(sign);
 const target=grip.clone().addScaledVector(forward,.016).addScaledVector(up,.024);
 const bones=s.rig.bones,base='Bip01_'+side[0]+'_Finger';
 for(let i=0;i<=4;i++){
  const digit=world(bones[base+i+'2']).sub(grip);
  assert(digit.dot(up)<-.009&&digit.dot(up)>-.035,side+' digit misses underside');
  assert(i===0?digit.dot(forward)<-.010:digit.dot(forward)>0,side+' thumb opposition');
 }
 const eye='Bip01_'+side[0]+'Eye';
 const lid=world(bones[eye+'BlinkTop']).lerp(world(bones[eye+'BlinkBottom']),.5);
 const gaze=lid.sub(world(bones[eye])).normalize();
 assert(gaze.y<.03&&gaze.y>-.18,'unlevel gaze');
 return world(actor.c.bones[side+'Knuckle']).distanceTo(target);
}
// The bicycle mudguard is a wider crown than the tyre. Bound both using
// the complete outer circles, which also cover gaps between spoke heads.
function toeClearance(actor,s){
 const fit=ride.fitRider(actor.c);
 const v=new V();
 let tire=Infinity,guard=Infinity;
 for(let i=0;i<36;i++){
  const crank=i*Math.PI/18;
  models.pose(s.root,{crank,seatDrop:.052,fold:1});
  fit(s.root);actor.c.root.updateMatrixWorld(true);
  const shoe=[];
  actor.c.root.traverse(m=>{
   if(!m.isSkinnedMesh)return;
   for(let j=0;j<m.geometry.attributes.position.count;j++){
    m.boneTransform(j,v).applyMatrix4(m.matrixWorld);
    s.root.worldToLocal(v);
    if(v.z>.08&&v.y<.6)shoe.push(v.clone());
   }
  });
  for(let k=-12;k<=12;k++){
   models.pose(s.root,{crank,steer:.64*k/12,seatDrop:.052,fold:1});
   const inv=s.front.quaternion.clone().invert();
   for(const pt of shoe){
    const a=v.copy(pt).sub(s.front.position).applyQuaternion(inv),radius=Math.hypot(a.y,a.z);
    tire=Math.min(tire,Math.hypot(a.x,radius-.327)-.023);
    guard=Math.min(guard,Math.hypot(Math.max(0,Math.abs(a.x)-.036),Math.max(0,radius-.38)));
   }
  }
 }
 assert(tire>.045&&guard>.016);
 console.log('900 crank and steering samples, toe clearance in mm, tire and guard',tire*1000,guard*1000);
 tick();
}
async function main(){
 context.anim=await asset('anim_x');context.avatar=await asset('Male_Adult_07');
 run(`
  addAnimSource('x',anim,0,null);
  addTemplate('Male_Adult_07',avatar,'player','x',{idle:'idle',walk:'walk',run:'run'});
  physInit();initSkids();
  globalThis.player={pos:new V3(),c:makeChar('Male_Adult_07',{shadow:true}),hp:100,down:0,car:null,personId:'rider'};
  StreetFurniture.install([{type:'lamp',x:968.8,z:609}]);
 `);
 const actor=context.player;
 for(const p of svc.sites){
  assert.equal(p.z,p.t==='bicycle'?607:672);
  const saved=['Bip01_L_UpperArm','Bip01_Head','Bip01_R_Finger02','Bip01_L_Finger11']
   .map(name=>actor.c.model.getObjectByName(name)).map(node=>[node,node.quaternion.clone()]);
  const s=mount(p);
  let hand=0,foot=0;
  for(let i=0;i<48;i++){
   s.crank=i*Math.PI/12;s.steer=.54*Math.sin(i*.47);
   tick();
   const at=models.contacts(s.root);
   for(const side of ['Left','Right']){
    hand=Math.max(hand,gripError(actor,s,at,side));
    if(i<24&&i%3===0)foot=Math.max(foot,Math.abs(shoeGap(actor,s.root,at[side].support)));
   }
  }
  console.log(p.t,'max hand and sole error, mm',hand*1000,foot*1000);
  assert(hand<.003&&foot<.005);
  if(!s.motor)toeClearance(actor,s);
  ride.leave(actor);
  for(const [node,q] of saved)assert(q.equals(node.quaternion),node.name+' pose not restored');
  assert(!ride.current&&!p.record.keeper&&p.body&&p.rig.root===s.root);
  const distances=[];
  for(const fps of [24,30,60]){
   const r=reset(p);
   const start=r.pos.clone(),initial=r.distance;
   // A held direction must not drive the machine out from under a
   // mounting player. The original acceleration test follows release.
   context.PlayerStudy={entering:mode=>mode==='ride'};
   advance(.5,fps,.65,1,true);
   assert.equal(r.speed,0);assert.equal(r.fold,0);assert.equal(r.steer,0);
   assert.equal(r.distance,initial);assert.equal(r.pos.distanceTo(start),0);
   delete context.PlayerStudy;
   advance(2,fps);
   assert(r.speed>2.5&&r.fold===1);
   const travelled=r.pos.distanceTo(start);distances.push(travelled);
   close(r.root.getObjectByName('Rear wheel').rotation.x*r.item.radius-initial,travelled,.001);
   assert(r.motor||r.crank>1);
   tick(.24,-.35,1);assert(r.yaw>(r.motor?Math.PI:0)&&r.lean>0&&r.steer>0);
   assert(r.pos.distanceTo(start)-travelled<3.1);
   ride.interaction(actor).fn();assert(r.stopping);
   ride.interaction(actor).fn();assert(!r.stopping);
   ride.interaction(actor).fn();
   for(let i=0;i<fps*3&&ride.current;i++)tick(1/fps);
   assert(!ride.current&&p.body&&p.record.keeper===null);
   close(p.x,r.pos.x);close(p.z,r.pos.z);
   assert(!p.visible&&p.rig===s.vehicle.rig&&PROPS.active.has(p));
   svc.tick(.4,300,300,0);
   assert(!p.body&&!p.rig.root.visible);
   svc.tick(.4,p.x,p.z,0);
   assert(p.body&&p.rig.root.visible&&!p.visible);
  }
  assert(Math.max(...distances)-Math.min(...distances)<.05);
  for(const fps of [24,30,60]){
   const r=reset(p),dir=r.motor?-1:1;
   wall(p.x,p.z+dir*1.85,4,.004);
   r.speed=3;r.fold=1;
   for(let i=0;i<fps;i++)tick(i===3?.19:1/fps);
   assert(r.speed===0&&Math.abs(r.pos.z-p.z)<1);
   assert(ride.current===r&&!p.broken);
   ride.leave(actor);clear();
  }
  const dry=brake(p,0),wet=brake(p,1);
  console.log(p.t,'distance at 24, 30, 60 Hz',distances,'stopping dry/wet',dry,wet);
  assert(wet.distance>dry.distance&&wet.marks>0&&dry.marks===0);
  context.weatherCover={heightAt:()=>3};
  const covered=brake(p,1);close(covered.distance,dry.distance);assert(!covered.marks);
  delete context.weatherCover;
  let r=reset(p);
  const before=r.distance;advance(1,30,0,-1,true);assert(r.speed<0&&r.distance<before);
  ride.leave(actor);assert(!ride.current);
  for(const cancel of ['stun','teleport','map','health']){
   r=reset(p);
   if(cancel==='stun')actor.down=1;
   if(cancel==='teleport')actor.pos.x+=12;
   if(cancel==='health')actor.hp=0;
   assert(!ride.step(.033,actor,cancel!=='map',0,1));
   assert(!ride.current&&!p.riding&&p.body&&!p.record.keeper);
   if(cancel==='teleport')close(actor.pos.x,p.x+12);
  }
  // Compound grade and crossfall, actual transformed wheel vertices.
  r=reset(p);
  const grade=(x,z)=>(x-p.x)*.018+(z-p.z)*.046;
  context.grade=grade;run('terrain=grade');
  r.fold=1;r.speed=6;
  let gap=0;
  for(let i=0;i<35;i++){
   tick(1/30,.84,.4);
   gap=Math.max(gap,tyreHeightError(r,grade));
  }
  assert(gap<.006,'tyre leaves grade '+gap);
  console.log(p.t,'maximum sampled tyre height error, mm',gap*1000);
  r=reset(p);
  run('terrain=(x,z)=>.12*(x-'+p.x+')');
  ride.interaction(actor).fn();assert(ride.current&&notes.at(-1).includes('level'));
  clear();ride.leave(actor);
  approach(p);wall(p.x+.47,p.z,.02,1);
  assert.equal(ride.interaction(actor),null,'no mount through wall');
  clear();wall(p.x,p.z,.22,.22,1.72,1.95);
  ride.interaction(actor).fn();assert(!ride.current&&p.body,'headroom');
  clear();
  r=reset(p);
  const contacts=[];
  context.CoastalGround={wheel:(wheel,at)=>{
   assert(wheel.suspensionForce>0);contacts.push(at.z);
   return {traction:.37,resistance:.4};
  }};
  r.speed=6;r.fold=1;tick(.045,0,-1);
  assert(r.skid&&contacts.length>=2);close(Math.abs(contacts[0]-contacts[1]),r.item.wheelbase);
  delete context.CoastalGround;
  ride.leave(actor);
  r=reset(p);
  for(const side of [-1,1])wall(p.x+side*.88,p.z,.06,2);
  ride.interaction(actor).fn();assert(ride.current&&notes.at(-1).includes('room'));
  clear();ride.interaction(actor).fn();assert(!ride.current);
  r=reset(p);
  const previous=r.distance;
  peds.push({pos:r.pos.clone().add(new V(0,0,r.motor?-1.5:1.5))});
  advance(1.6,30);assert(r.speed<.3&&Math.abs(r.distance-previous)<.5);
  clear();
  advance(.5,30);assert(r.speed>.3);
  if(p.t==='bicycle'){
   const car={pos:new V(p.x-4,0,p.z),spec:{W:1.8,L:4.4,r:1.4},vel:new V(14,0,0),h:Math.PI/2};
   cars.push(car);tick();car.pos.x+=8;tick();
   assert(!ride.current&&actor.hp<100);
  }else{
   r=reset(p);
   const line=p.z-12;
   wall(p.x,line,6,.004);
   for(let i=0;i<120&&ride.current;i++)tick(i===34?.15:1/24,0,1);
   assert(!ride.current&&actor.hp<100);
   assert(p.renderPosition.z>line+1);
  }
  clear();svc.tick(.033,p.x,p.z,p.y);
  assert(p.broken&&p.rig.chunks.length===2);
  assert.equal(p.rig.chunks.reduce((total,c)=>total+c.body.mass,0),models.items[p.t].mass);
  for(const c of p.rig.chunks)c.body.sleep();
  svc.tick(.4,200,200);approach(p);
  assert.equal(ride.interaction(actor).label,'DAMAGED');
  ride.interaction(actor).fn();assert(!ride.current&&p.broken);
  assert.equal(events.filter(e=>e.k==='fixture-break'&&e.d.site===p.site).length,1);
 }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
