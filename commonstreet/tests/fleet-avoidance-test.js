// Mixed road users on a level test road. Both drivers and the wheel solver are the shipped scripts.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const THREE=require('../lib/three.min.js');
const ctx=vm.createContext({window:{},assert,console,THREE,performance,$:()=>({})});
const run=s=>vm.runInContext(s,ctx);
for(const name of ['lib/cannon','js/environment/weather','js/environment/weather-cover','js/vehicles/phys',
 'js/vehicles/cargen','js/vehicles/fleet','js/vehicles/cycle-works','js/streets/roads','js/streets/street-plan',
 'js/streets/city-traffic','js/game']){
 if(name==='js/vehicles/phys')run(`
  const V3=THREE.Vector3,CANNON=window.CANNON,CELL=64,N=16,W=N*CELL,HALF=8;
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v)),lerp=(a,b,k)=>a+(b-a)*k;
  const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a)),pick=a=>a[Math.floor(Math.random()*a.length)],rnd=(a,b)=>a+(b-a)*Math.random();
  const weather=new CoastalWeather(70,10),weatherCover=new WeatherCoverMap(),districtOf=()=>'suburb';
  Math.random=()=>.5;
 `);
 run(fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8'));
}
run(`
 groundY=()=>0;rayWorld=()=>1;setCarLights=()=>{};
 globalThis.CycleRide={current:null};
 function reset(pace=1){
  cars.length=peds.length=PH.cars.length=0;PH.accumulator=0;physInit();
  player={pos:new V3(800,0,800),car:null};CycleRide.current=null;
  weather.trafficPace=pace;weather.snowCover=0;weather.wetness=pace<1?1:0;
  time=signalGroup(4,5)*6+4;
 }
 function vehicle(back,speed,physical=false,exit=[4,6],model='civic',a=[4,4],b=[4,5],lane=0){
  const ai={a,b,lane},m=ai.movement=planMovement(ai,exit,false),spec=CARSPEC[model];
  const pos=new V3(m.x-m.dx*back-m.dz*m.u,0,m.z-m.dz*back+m.dx*m.u);
  const c={spec,type:model,ai,h:Math.atan2(m.dx,m.dz),pos,vel:new V3(),speed,
   hp:spec.hp,max:spec.hp,driver:'ai',upY:1,driverPace:1};
  cars.push(c);if(physical)physCarOn(c);return c;
 }
 function step(dt){
  time+=dt;
  for(const c of cars)if(c.driver==='ai')aiTraffic(c,dt);
  if(PH.cars.length){
   physStep(dt);
   for(const c of PH.cars)physCarRead(c);
  }
  for(const c of cars)assert(Number.isFinite(c.speed+c.pos.x+c.pos.z+c.h));
 }
 const QUALITY={level:2},PROPS={active:new Set()};
 function obstacle(x,z,sx,sz){
  const b=new CANNON.Body({mass:2,position:new CV(x,.4,z),shape:new CANNON.Box(new CV(sx/2,.4,sz/2))});
  b.updateAABB();PROPS.active.add({body:b});propScanAt=-Infinity;
  return b;
 }
 for(const physical of [false,true]){
  // On a collector an object just inside the right wheel track leaves
  // enough room to pass toward the centre line without leaving the lane.
  reset();PROPS.active.clear();
  const c=vehicle(49,7,physical),start=c.pos.clone();
  obstacle(start.x-.79,start.z+16,.51,.51);
  let shift=0,clear=99;
  for(let i=0;i<8*30;i++){
   step(1/30);shift=Math.max(shift,c.pos.x-start.x);
   if(Math.abs(c.pos.z-start.z-16)<c.spec.L*.5+.255)
    clear=Math.min(clear,c.pos.x-start.x+.79-.255-c.spec.W*.5);
  }
  console.log({physical,shift,clear,progress:c.pos.z-start.z});
  assert(clear>.09&&clear<99&&shift<1.52);
  assert(c.pos.z>start.z+19);
  reset();PROPS.active.clear();
  const blocked=vehicle(46,7,physical),z=blocked.pos.z+15;
  obstacle(blocked.pos.x,z,3,1.2);
  for(let i=0;i<6*30;i++)step(1/30);
  assert(blocked.pos.z+blocked.spec.L*.5<z-.6&&Math.abs(blocked.speed)<.3);
  assert(!clearTrafficSpawn(blocked.pos.x,z));
 }
 reset();PROPS.active.clear();propScanAt=-Infinity;
 const a=vehicle(42,6),m=a.ai.movement,end=m.points.at(-1);
 const parked=vehicle(42,0);parked.pos.set(end.x,0,end.z+8);parked.driver=null;
 assert.notEqual(routeAroundQueue(a,m),m,'reroute an obstructed exit');
 parked.pos.y+=6;
 assert.equal(routeAroundQueue(a,m),m,'ignore an elevated obstruction');
 reset();
 assert.equal(trafficPopulation(),62);
 for(let i=0;i<trafficPopulation();i++){
  const x=1+2*(i%8),z=2*Math.floor(i/8);
  vehicle(40,7,false,[x,z+2],'civic',[x,z],[x,z+1]);
 }
 for(let i=0;i<180;i++)obstacle(660+(i%10)*6,540+Math.floor(i/10)*5,.35,.35);
 for(let i=0;i<100;i++)peds.push({pos:new V3(840,0,i*10)});
 const t0=performance.now();
 for(let i=0;i<180;i++)step(1/30);
 console.log('62 distant agents, 180 props, 100 walkers, ms/tick',(performance.now()-t0)/180);
 reset();PROPS.active.clear();propScanAt=-Infinity;
 let seed=35171;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const rint=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
 player.pos.set(249,0,342);
 const counts=[0,0,0];
 for(let i=0;i<trafficPopulation();i++){
  const spot=laneSpot(18,175,player.pos,clearTrafficSpawn);
  if(!spot)continue;
  const {a,b,lane,x,z,h}=spot;
  const model=CITY_FLEET.traffic[Math.floor(Math.random()*CITY_FLEET.traffic.length)],spec=CARSPEC[model];
  const c={spec,type:model,ai:{a,b,lane},h,pos:new V3(x,0,z),vel:new V3(),speed:0,
    hp:spec.hp,max:spec.hp,driver:'ai',upY:1,driverPace:1};
  cars.push(c);c.speed=trafficEntrySpeed(c);counts[segmentSection(a,b).rank]++;
 }
 const overlap=(a,b)=>{
  const x=b.pos.x-a.pos.x,z=b.pos.z-a.pos.z;
  if(Math.abs(x)>6||Math.abs(z)>6)return false;
  const cos=Math.abs(Math.cos(a.h-b.h)),sin=Math.abs(Math.sin(a.h-b.h));
  for(const [c,o] of [[a,b],[b,a]]){
   const fx=Math.sin(c.h),fz=Math.cos(c.h);
   if(2*Math.abs(x*fx+z*fz)>=c.spec.L+o.spec.L*cos+o.spec.W*sin||
      2*Math.abs(x*fz-z*fx)>=c.spec.W+o.spec.W*cos+o.spec.L*sin)return false;
  }
  return true;
 };
 const hits=new Set();
 let worst=0,mean=0;
 for(let j=0;j<2400;j++){
  step(1/24);
  for(let k=0;k<cars.length;k++){
   const c=cars[k];
   c.idle=c.speed<.3?(c.idle||0)+1/24:0;worst=Math.max(worst,c.idle);mean+=c.speed;
   for(let m=0;m<k;m++)if(overlap(c,cars[m]))hits.add(k+'-'+m);
  }
 }
 assert.equal(cars.length,62);
 assert.equal(hits.size,0,'vehicle rectangles overlapped');
 assert(worst<55,'stalled queue');
 console.log({counts,mean:mean/cars.length/2400,worst,hits});
`);
