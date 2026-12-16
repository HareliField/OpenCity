// Compare the compact solve with the ordinary 90 Hz world, including every
// wheel sample and contact. Count body preparations instead of timing CI.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8');

function drive(compact,full=false){
 const location={hostname:'127.0.0.1',search:compact?'?city=compact':''};
 const context=vm.createContext({window:{},location,URLSearchParams,assert,Math,CityView:{full}});
 const run=source=>vm.runInContext(source,context);
 run(read('lib/cannon')+'\nconst CANNON=window.CANNON;');
 for(const name of ['streets/compact-plan','environment/weather','environment/weather-cover','vehicles/phys'])run(read('js/'+name));
 run(read('js/vehicles/cargen').split('const CARGEO=')[0]);
 return run(`
 const weather=new CoastalWeather(70,10),weatherCover=new WeatherCoverMap();
 weather.wetness=.45;weather.snowCover=0;
 physInit();
 const w=PH.w;
 assert.equal(w.solver.constructor===CANNON.GSSolver,!CompactCity&&!CityView.full);
 assert.equal(w.solver.iterations,10);
 // Four nearby traffic cars and six parked cars in the streamed area.
 for(const [x,z,h,speed] of [[258,358,Math.PI,9],[224,322,Math.PI/2,7],[194,295,Math.PI,8],[254,288,0,9],
      [250,339,0,0],[250,359,0,0],[262,353,Math.PI,0],[314,349,0,0],[250,285,0,0],[225,378,-Math.PI/2,0]]){
  const spec=CARSPEC.sport;
  physCarOn({spec,pos:new CV(x,0,z),vel:new CV(),h,speed,driver:speed?'ai':null,hp:spec.hp,max:spec.hp});
 }
 // A synthetic load of idle props, façades and doors across twenty blocks.
 for(let i=0;i<20;i++){
  const x=128+64*(i%4),z=192+64*(i>>2);
  for(let j=0;j<55;j++){
   const a=x+10+4*(j%11),b=z+10+8*(j/11|0);
   physBox(a,a+.25,0,2.5,b,b+4);
  }
  for(let j=0;j<8;j++){
   const a=x+j*6+9,b=z+8;
   const door=physBox(a,a+.95,0,2.14,b,b+.05);
   door.type=CANNON.Body.KINEMATIC;door.allowSleep=false;
   physDyn(new CANNON.Box(new CV(.14,.12,.11)),.5,a,.12,b-1).sleep();
  }
 }
 const crate=physDyn(new CANNON.Box(new CV(.42,.48,.42)),18,258,.48,351);
 crate.sleep();
 const pane=physBox(256,260,0,3,346,346.012);
 const loose=physDyn(new CANNON.Sphere(.05),.5,257,1,346.4);
 loose.velocity.z=-70;
 const a=physDyn(new CANNON.Sphere(.15),2,249,1,334);
 const b=physDyn(new CANNON.Sphere(.15),2,249,.5,334);
 const joint=new CANNON.DistanceConstraint(a,b,.5);
 w.addConstraint(joint);
 let preparations=0,casts=0;
 const prepare=CANNON.Body.prototype.updateSolveMassProperties,cast=StreetVehicle.prototype.castRay;
 CANNON.Body.prototype.updateSolveMassProperties=function(){preparations++;return prepare.call(this);};
 StreetVehicle.prototype.castRay=function(wheel){casts++;return cast.call(this,wheel);};
 const trace=[],state=b=>[b.id,b.sleepState,b.position,b.quaternion,b.velocity,b.angularVelocity];
 w.addEventListener('postStep',()=>{
  assert.equal(w.dt,1/90);
  trace.push(JSON.stringify([w.stepnumber,w.contacts.map(c=>[c.bi.id,c.bj.id,c.multiplier]),
   PH.cars.map(c=>[state(c.body),c.veh.wheelInfos.map(v=>[v.raycastResult.body?.id,v.suspensionLength,v.rotation])]),
   state(crate),state(loose),state(a),state(b)]));
 });
 for(const hz of [24,30,60]){
  for(let i=0;i<hz/2;i++)physStep(1/hz);
  if(hz===24){
   assert(loose.position.z>=346,'the fast sphere cannot cross the thin pane');
   w.removeConstraint(joint);physRemove(b);
   physStep(.15); // stall, same six-tick cap
  }
  if(hz===30)assert.notEqual(crate.sleepState,CANNON.Body.SLEEPING,'a struck sleeping crate wakes');
 }
 assert(PH.hits.some(hit=>hit.other===crate||hit.other===pane));
 assert.equal(trace.length,141);
 assert.equal(casts,trace.length*4*4);
 ({trace,preparations,bodies:w.bodies.length});
 `);
}
const ordinary=drive(false),compact=drive(true),full=drive(false,true);
assert.deepEqual(Array.from(full.trace),Array.from(ordinary.trace));
assert.equal(full.preparations,compact.preparations);
ordinary.trace.forEach((sample,i)=>assert.equal(compact.trace[i],sample,'fixed step '+(i+1)));
assert(compact.preparations<ordinary.preparations/10);
console.log('Compact physics, matched 141 fixed steps.',{bodies:compact.bodies,
 ordinaryPreparations:ordinary.preparations,compactPreparations:compact.preparations});

// Keep query order, contacts, previous positions, wakeups and force clearing
// identical when the fixed-step work list no longer contains sleeping walls.
function idleStreet(full){
 const ctx=vm.createContext({window:{},assert,CityView:{full}});
 const run=s=>vm.runInContext(s,ctx);
 run(read('lib/cannon')+'\nconst CANNON=window.CANNON;');
 run(read('js/vehicles/phys'));
 return run(`
  physInit();
  const w=PH.w,trace=[],walls=[];
  for(let i=0;i<200;i++)walls.push(physBox(i+30,i+30.9,0,3,0,1));
  const door=physBox(-2.45,-2.35,.01,2,-1,1);
  door.type=CANNON.Body.KINEMATIC;door.allowSleep=false;
  const crate=physDyn(new CANNON.Box(new CV(.3,.3,.3)),6,0,.32,0);
  const floor=walls[5],box=new CANNON.AABB({lowerBound:new CV(-2,-1,-2),upperBound:new CV(3,3,3)});
  let doorBounds=0,integrations=0,sleeping=0;
  const frame=door.updateAABB.bind(door);
  door.updateAABB=function(){doorBounds++;return frame();};
  const previous=CANNON.Body.prototype.integrate;
  CANNON.Body.prototype.integrate=function(...args){integrations++;return previous.apply(this,args);};
  const pose=b=>[b.id,b.position,b.previousPosition,b.quaternion,b.previousQuaternion,b.velocity,b.angularVelocity,b.sleepState];
  for(let i=0;i<310;i++){
   if(i===125){
    sleeping=walls.filter(b=>b.sleepState===CANNON.Body.SLEEPING).length;
    floor.force.set(1,2,3);floor.torque.set(.1,.3,.4);
    door.velocity.x=3;
   }
   if(i===190){door.velocity.setZero();door.angularVelocity.y=.19;}
   if(i===213){door.angularVelocity.setZero();door.quaternion.setFromEuler(0,.31,0);door.aabbNeedsUpdate=true;}
   if(i===234){floor.position.set(2.45,1.5,.55);floor.aabbNeedsUpdate=true;}
   if(i===244){floor.wakeUp();}
   if(i===263)physRemove(walls[9]);
   if(i===268)w.addBody(walls[9]);
   physStep(PHYS_DT);
   const nearby=w.broadphase.aabbQuery(w,box).map(b=>b.id);
   trace.push(JSON.stringify([pose(door),pose(floor),pose(crate),w.bodies.length,nearby,
    w.contacts.map(c=>[c.bi.id,c.bj.id,c.multiplier]),floor.force,floor.torque,w.hasActiveBodies]));
  }
  ({trace,integrations,doorBounds,sleeping});
 `);
}
const unfiltered=idleStreet(false),filtered=idleStreet(true);
assert.equal(filtered.sleeping,200);
assert.equal(filtered.trace.length,310);
filtered.trace.forEach((frame,i)=>assert.equal(frame,unfiltered.trace[i],'idle street tick '+i));
assert(filtered.integrations<unfiltered.integrations/2);
assert(filtered.doorBounds<unfiltered.doorBounds/2);
console.log('Idle street matched for 310 ticks.',{all:unfiltered.integrations,active:filtered.integrations,
 doorBounds:[unfiltered.doorBounds,filtered.doorBounds]});

// Build a streamed facade twice. Deferred children have the same IDs
// and owner, and publish complete bounds before any add-body observer.
function facade(deferred){
 const ctx=vm.createContext({window:{},deferred,assert,console});
 vm.runInContext(read('lib/cannon'),ctx);
 return vm.runInContext(`
  const C=window.CANNON,V=C.Vec3;
  const w=new C.World({broadphase:new C.SAPBroadphase()});
  const wall=new C.Body({mass:0}),marks=[],events=[];
  w.addEventListener('addBody',e=>{
   const b=e.body;
   events.push([b.id,b.aabb.lowerBound.toString(),b.aabb.upperBound.toString(),b.boundingRadius]);
  });
  wall.deferShapeBounds=deferred;
  wall.position.set(81,1,33);
  const mass=wall.updateMassProperties;let rebuilds=0;
  wall.updateMassProperties=function(){rebuilds++;return mass.call(this);};
  for(let i=0;i<96;i++){
   const q=new C.Quaternion();q.setFromEuler(0,(i%7)*.075,0);
   const s=new C.Box(new V(.42,1,.085),deferred);
   wall.addShape(s,new V(i%12,0,(i/12|0)*2),q);assert.equal(s.body,wall);
  }
  w.addBody(wall);
  assert(!wall.deferShapeBounds);
  assert.equal(rebuilds,deferred?1:96);
  assert.equal(wall.shapes.filter(b=>b._hull).length,deferred?0:96);
  const sample=()=>{
   for(const i of [73,0,17,76,58,33,3,42,95]){
    const r=new C.RaycastResult(),x=81+i%12,z=33+(i/12|0)*2;
    w.raycastClosest(new V(x,3,z),new V(x,-1,z),{},r);
    assert(r.hasHit);marks.push([r.body.id,r.shape.id,r.distance,r.hitNormalWorld.toString()]);
   }
  };
  sample();
  const partial=wall.shapes.filter(b=>b._hull).length;
  if(deferred)assert(partial>0&&partial<96);
  const before=C.Shape.idCounter;
  for(const j of [73,0,95,43,24]){
   const b=wall.shapes[j],h=b.convexPolyhedronRepresentation;
   assert.equal(b.convexPolyhedronRepresentation,h);
   marks.push([b.id,h.id,h.vertices.map(v=>v.toString()),h.faceNormals.map(v=>v.toString())]);
  }
  assert.equal(C.Shape.idCounter,before);
  const piece=new C.Body({mass:1,shape:new C.Box(new V(.1,.2,.11))});
  piece.position.set(81,2.14,33);piece.velocity.set(0,-1.7,0);w.addBody(piece);
  for(let i=0;i<18;i++){
   w.step(1/90);
   marks.push([piece.position.toString(),piece.velocity.toString(),w.contacts.map(c=>[c.si.id,c.sj.id,c.multiplier])]);
  }
  const original=wall.shapes[5];
  original.halfExtents.y=.6;original.updateConvexPolyhedronRepresentation();wall.aabbNeedsUpdate=true;
  marks.push([original.convexPolyhedronRepresentation.id,C.Shape.idCounter]);
  w.removeBody(wall);assert.equal(piece.index,0);
  w.addBody(wall);assert.equal(wall.index,1);
  const extra=new C.Box(new V(.1,.2,.3),deferred);
  wall.addShape(extra,new V(14,0,0));assert(wall.boundingRadius>=14);
  marks.push([wall.boundingRadius,w.bodies.map(b=>[b.id,b.index])]);
  JSON.stringify({marks,events})
 `,ctx);
}
assert.equal(facade(true),facade(false));
console.log('Deferred hulls preserve ordered IDs, bounds, raycasts, contact impulses and resizing.');
