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
