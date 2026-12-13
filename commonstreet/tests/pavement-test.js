/* One Verve Street block. Exercise the shipped walker, shoulder and world
 * sweeps, with no art, renderer, networking or full-city bootstrap. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const context=vm.createContext({window:{},THREE,assert,console,$:()=>({})});
const run=source=>vm.runInContext(source,context);
run(read('lib/cannon.js'));
const core=read('js/core.js');
run(core.slice(core.indexOf('const rnd='),core.indexOf('const isMobile=')));
run(`
 const CANNON=window.CANNON,departmentPeople=[],districtOf=()=> 'oldtown';
 const blocks=Array.from({length:N*N},(_,k)=>{
  const i=Math.floor(k/N),j=k%N;
  return {i,j,x0:i*CELL+HALF,x1:(i+1)*CELL-HALF,z0:j*CELL+HALF,z1:(j+1)*CELL-HALF,bld:[],residual:[]};
 });
 const inFreightPort=()=>false,inDockYard=()=>false,freightGateAt=()=>false,dockYardGateAt=()=>false;
 const harborWalkingLimit=()=>null,collideGradeRails=()=>null,collideCove=()=>null;
 const traceCove=()=>1,ResidentCast={bones:()=>null},poseStreetProps=()=>{},updChar=()=>{};
 const streetIncidents={current:null};
`);
for(const f of ['vehicles/phys','vehicles/cargen','vehicles/vehicle-components','buildings/access','buildings/building-construction','scenery/props','streets/street-plan',
 'streets/city-traffic','residents/resident-contact','residents/pavement','game'])run(read('js/'+f+'.js'));
run(`
 const block=blocks[3*N+5],R=perim(block);
 groundY=(x,z)=>blockOf(x,z)?sidewalkHeight(blockOf(x,z),x,z):0;
 function actor(x,z){
  return {pos:new V3(x,groundY(x,z),z),c:{root:new THREE.Group(),resident:{performance:{gait:1,attention:1}},yaw:0,talk:0}};
 }
 function reset(){
  player=actor(235,338);peds.length=0;cars.length=0;time=0;block.bld.length=0;ACCESS.grid.clear();
  globalThis.CycleRide=null;streetIncidents.current=null;
 }
 function coupe(h,speed){
  const c={pos:new V3(249.9,0,340.75),spec:CARSPEC.sport,h,speed,vel:new V3(),mesh:new THREE.Group(),components:{joints:new Map()}};
  cars.push(c);player.car=c;player.c.root.visible=false;
  return c;
 }
 function driveCoupe(c,dt,turn){
  rememberCarPose(c);
  c.h+=turn*dt;
  c.vel.set(Math.sin(c.h)*c.speed,0,Math.cos(c.h)*c.speed);
  c.pos.addScaledVector(c.vel,dt);c.mesh.position.copy(c.pos);player.pos.copy(c.pos);
 }
 function gap(c,pos){
  const x=pos.x-c.pos.x,z=pos.z-c.pos.z;
  const u=x*Math.cos(c.h)-z*Math.sin(c.h),v=x*Math.sin(c.h)+z*Math.cos(c.h);
  return Math.hypot(Math.max(0,Math.abs(u)-c.spec.W/2),Math.max(0,Math.abs(v)-c.spec.L/2));
 }
 function person(x,z,dir=1,speed=1.35){
  const p=Object.assign(actor(x,z),{R,t:perimT(R,x,z),dir,spd:speed,cross:null,crossAfter:Infinity,mode:'walk'});
  peds.push(p);return p;
 }
 function simulate(seconds,before=()=>{},after=()=>{}){
  for(let i=0;i<Math.round(seconds*fps);i++){
   const dt=stall&&i%17===8?.10:1/fps;
   time+=dt;before(dt);
   const from=peds.map(p=>p.pos.clone());
   updPeds(dt);
   for(const [k,p] of peds.entries()){
    assert(Number.isFinite(p.pos.x+p.pos.y+p.pos.z+p.c.yaw));
    assert(dist2(from[k],p.pos)<=p.spd*dt+.0001,'step '+dist2(from[k],p.pos)+' at '+time);
    assert(Math.abs(p.pavementLook)<=.32001);assert.equal(p.c.talk,0);
    for(const q of peds)if(q!==p)assert(dist2(p.pos,q.pos)>=.6799,'shoulders '+time);
   }
   after(dt);
  }
 }
 physInit();
 let fps,stall;
 for([fps,stall] of [[24,false],[30,false],[60,false],[30,true]]){
  reset();player=actor(246.12,338);
  const a=person(246.3,335.2),b=person(246.3,340.8,-1);
  b.bag={};Pavement.seed(a);Pavement.seed(b);
  assert(b.pos.x-a.pos.x>.9);
  let look=0,minGap=Infinity;
  simulate(6,undefined,()=>{
   look=Math.max(look,Math.abs(a.pavementLook),Math.abs(b.pavementLook));
   minGap=Math.min(minGap,dist2(a.pos,b.pos));
   assert(dist2(player.pos,a.pos)>.699&&dist2(player.pos,b.pos)>.829);
   assert(a.pos.x<247.67&&b.pos.x<247.54);
  });
  assert(look>.12);assert(minGap>.84,'holdall clearance '+minGap);
  assert(a.pos.z>341&&b.pos.z<335,'start '+a.pos.z+' '+b.pos.z);

  reset();
  const c=person(246.3,334),d=person(246.3,342,-1);
  simulate(6);assert(c.pos.z>341&&d.pos.z<335,'head on '+c.pos.z+' '+d.pos.z);

  reset();
  const walker=person(245.77,334);
  const tree={x0:245.61,x1:245.93,z0:337.84,z1:338.16,radius:.16,h:4};
  block.bld.push(tree);
  simulate(7,undefined,()=>assert(Math.hypot(walker.pos.x-245.77,walker.pos.z-338)>.4999));
  assert(walker.pos.z>342,'tree '+walker.pos.z);assert.equal(walker.dir,1);

  reset();
  const slower=person(245.77,336,1,1),faster=person(245.77,334,1,1.63);
  simulate(11);assert(faster.pos.z>slower.pos.z,'overtaking '+faster.pos.z+' '+slower.pos.z);

  reset();
  const prop=physDyn(new CANNON.Box(new CV(.36,.6,.48)),80,245.77,.7,338);
  PROPS.active.add({body:prop});
  const past=person(245.77,334);
  simulate(7);assert(past.pos.z>342,'fixture '+past.pos.z);assert.equal(prop.velocity.lengthSquared(),0);
  PROPS.active.clear();physRemove(prop);

  reset();
  const door={kind:'glass',x:244.5,z:338,ox:245.4,oz:338,yaw:0,base:0,w:1.8,h:2.2,thickness:.058,phase:0,target:0};
  ACCESS.grid.set(cellKey(245,338),[door]);
  const guest=person(245.77,334);
  simulate(8);assert(guest.pos.z>342,'door '+guest.pos.z);

  reset();
  const bike=actor(245.77,338);
  player=bike;
  CycleRide={current:{pos:bike.pos,yaw:0,probes:[[.74,.19],[.39,.35],[0,.34],[-.39,.30],[-.74,.21]]}};
  const by=person(245.77,334);
  simulate(8,undefined,()=>{for(const [z,r] of CycleRide.current.probes)
   assert(Math.hypot(by.pos.x-bike.pos.x,by.pos.z-bike.pos.z-z)>.3399+r);});
  assert(by.pos.z>342,'bicycle '+by.pos.z);

  reset();
  const fixed=person(246.3,338);fixed.mode='encounter';
  player=actor(246.3,334);
  const through=()=>{const startZ=player.pos.z;player.pos.z+=8;collideWorld(player.pos,.36,{startX:246.3,startZ});};
  through();assert(player.pos.z<=337.301);
  player.pos.z=334;fixed.c.resident=null;through();assert(player.pos.z<=337.301);
  player.pos.z=334;player.pos.y=4;through();assert(player.pos.z>340);
  const passer=person(246.3,334);
  simulate(7);assert.equal(fixed.pos.z,338);assert(passer.pos.z>341,'encounter');

  reset();player=actor(246.8,339.2);
  const waiting=person(245.77,338);waiting.mode='stand';waiting.standT=10;
  simulate(1);assert.equal(waiting.pos.z,338);
  assert(waiting.pavementAttention.last===player);
  simulate(3);assert(Math.abs(waiting.pavementLook)<.001,'no repeated staring');
  waiting.mode='encounter';waiting.c.yaw=-.51;
  simulate(1);assert.equal(waiting.c.yaw,-.51);assert.equal(waiting.pavementLook,0);

  // Sweep initial offsets and move the player first as in the live loop.
  for(const offset of [-.37,0,.37]){
   reset();player=actor(245.77+offset,341);
   const approaching=person(245.77,334);
   simulate(7,dt=>{
    const {x:startX,z:startZ}=player.pos;
    player.pos.z-=5.7*dt;
    collideWorld(player.pos,.36,{startX,startZ});
   },()=>assert(dist2(player.pos,approaching.pos)>=.6999));
   assert(approaching.pos.z>341&&player.pos.z<333,'moving player clears');
  }

  // One deliberate turn for a closed pavement. A temporary obstruction
  // clears before a turn is needed. Never reverse for the red signal below.
  for(const closed of [true,false]){
   reset();
   const front={x0:240,x1:248,z0:338,z1:338.012,h:2};
   block.bld.push(front,{x0:238,x1:244,z0:330,z1:355,h:10});
   const trapped=person(245.77,334);
   let turns=0,dir=1;
   simulate(9,()=>{
    if(!closed&&time>2.9&&block.bld[0]===front)block.bld.shift();
   },()=>{
    if(trapped.dir!==dir){turns++;dir=trapped.dir;assert(time>3);}
    if(closed)assert(trapped.pos.z<337.661);
   });
   assert.equal(turns,Number(closed));
   assert(closed?trapped.pos.z<333:trapped.pos.z>343,'blocked route');
  }

  const east=()=>crossingRoute(4,5,0,1,1,0,perim(blocks[4*N+5]));
  for(const obstruction of ['queue','wait','landing']){
   reset();
   const first=person(245.77,332.55);
   first.cross=east();
   const route=first.cross;
   if(obstruction==='queue'){
    person(244.77,332.55).cross=east();
    person(266.23,332.55,-1).cross=crossingRoute(4,5,0,1,-1,0,R);
   }else player=obstruction==='wait'?actor(route.waitX,route.waitZ):actor(route.x,route.z);
   simulate(21,undefined,()=>{
    for(const p of peds){
     if(time<6){
      assert(p.cross?.waiting);
      assert((p.pos.x-p.cross.waitX)*p.cross.dx<.001,'red signal');
     }
     if(!p.cross)p.crossAfter=Infinity;
     assert(dist2(p.pos,player.pos)>=.6999);
    }
   });
   assert(peds.every(p=>!p.cross),'clear landing '+obstruction);
   assert(first.pos.x>264,'reached far pavement');assert.equal(first.dir,1);
  }

  // The six initial slots, with a fixture in the path of the outside lane.
  reset();player=actor(246.12,338);
  for(const [x,z] of [[246.86,344],[246.94,349],[246.66,358]]){
   block.bld.push({x0:x-.2,x1:x+.2,z0:z-.2,z1:z+.2,radius:.2,h:6});
  }
  for(let i=0;i<6;i++){
   const t=perimT(R,player.pos.x,player.pos.z)-14+i*5.6+.12,[x,z]=perimPos(R,t);
   const q=person(x,z,i%2?-1:1,1.14+i*.08);
   if(i===3)q.bag={};
   Pavement.seed(q);
  }
  const still=()=>collideWorld(player.pos,.36,{dx:0,dz:0,startX:player.pos.x,startZ:player.pos.z});
  simulate(14,still,()=>{
   assert.equal(player.pos.x,246.12);assert.equal(player.pos.z,338);
   for(const p of peds){
    assert(blockOf(p.pos.x,p.pos.z)===block,'stays on sidewalk');
    for(const r of block.bld)assert(Math.hypot(p.pos.x-r.x0-.2,p.pos.z-r.z0-.2)>.5399,'tree contact');
   }
  });
  assert(peds[2].pos.z>341&&peds[3].pos.z<335,'six-person start');

  // An animated forearm swings near the inactive player's chest. The
  // walking collision path runs even while the controls report zero pace.
  reset();player=actor(246.12,338);
  const arm=person(245.41,338);
  arm.c.bones={LeftArm:new THREE.Group(),LeftForeArm:new THREE.Group(),LeftHand:new THREE.Group()};
  for(const bone of Object.values(arm.c.bones))bone.position.set(246.06,.9,338);
  still();assert.equal(player.pos.x,246.12);assert.equal(player.pos.z,338);
  reset();player=actor(246.12,338);
  const sprint=person(246.12,334);
  Object.assign(sprint,{mode:'flee',fv:new V3(0,0,1),fleeT:4,fem:false,spd:5.4});
  simulate(1.5,still,()=>{
   assert.equal(player.pos.x,246.12);assert.equal(player.pos.z,338);
   assert(dist2(sprint.pos,player.pos)>=.6999);
  });
  assert(Math.abs(sprint.pos.x-player.pos.x)>2,'moving person steps around player');

  // Crossing the occupied coupe broadside at a run used to pass right
  // through its cabin at low speed. Repeat on both sides and through turns.
  for(const h of [0,.79,-1.41])for(const speed of [0,2,3.4])for(const side of [-1,1]){
   reset();const car=coupe(h,speed);
   const right=new V3(Math.cos(h),0,-Math.sin(h)),forward=new V3(Math.sin(h),0,Math.cos(h));
   const start=car.pos.clone().addScaledVector(right,-4*side).addScaledVector(forward,speed*.85);
   const runner=person(start.x,start.z);
   Object.assign(runner,{mode:'flee',fv:right.multiplyScalar(side),fleeT:8,fem:true,spd:4.6});
   simulate(2,dt=>driveCoupe(car,dt,h===0?0:time<.7?-.33:.34),()=>{
    assert(gap(car,runner.pos)>=.2999,'runner entered coupe');
    assert(gap(car,runner.c.root.position)>=.2999,'rendered root entered coupe');
   });
   assert(dist2(start,runner.pos)>5,'runner must continue around the car');
  }
  // Exercise physical contact independently from steering and damage.
  // A slow car can reach a waiting person before they have taken a step.
  for(const h of [0,1.1,3.13]){
   reset();const car=coupe(h,3.4);
   const waiter=person(car.pos.x+3*Math.sin(h),car.pos.z+3*Math.cos(h));
   waiter.mode='stand';waiter.standT=9;waiter.spd=4.5;
   simulate(1,dt=>driveCoupe(car,dt,.29),()=>{
    assert(gap(car,waiter.pos)>=.2999,'turning bumper');
    assert.equal(waiter.mode,'stand');
   });
  }
  reset();
  const fast=coupe(Math.PI/2,65),crossed=person(fast.pos.x+3,fast.pos.z);
  const old=crossed.pos.clone();
  driveCoupe(fast,.1,0);
  assert.equal(carHitsBody(crossed.pos,.3),fast,'existing impact query');
  Pavement.carContact(crossed,old.x,old.z);
  assert(crossed.pos.x>=fast.pos.x+fast.spec.L/2+.2999,'stays on first contact side');
  crossed.pos.copy(old);crossed.pos.y=4;
  Pavement.carContact(crossed,old.x,old.z);
  assert.equal(crossed.pos.x,old.x,'independent floor');
  time+=1/fps;crossed.pos.copy(old);
  Pavement.carContact(crossed,old.x,old.z);
  assert.equal(crossed.pos.x,old.x,'stale pose cannot replay last contact');
  fast.mesh.visible=false;fast.components=null;
  crossed.pos.copy(fast.pos);crossed.pos.z-=.65;
  Pavement.carContact(crossed,crossed.pos.x,crossed.pos.z);
  assert(gap(fast,crossed.pos)>=.2999&&crossed.pos.z<fast.pos.z,'initial overlap, dormant panels');
  // A standing person and a moving car can both be still in world
  // translation when the rotating front corner first reaches the person.
  reset();
  const pivot=coupe(0,0),edge=person(pivot.pos.x+1.37,pivot.pos.z+2.05);
  rememberCarPose(pivot);pivot.h=.14;
  assert(gap(pivot,edge.pos)<.3);
  Pavement.carContact(edge,edge.pos.x,edge.pos.z);
  assert(gap(pivot,edge.pos)>=.2999,'corner swept under rotation');
 }
`);
console.log('Verve Street walkers, passing, props, idle player, cycle and occupied coupe clearances passed.');
