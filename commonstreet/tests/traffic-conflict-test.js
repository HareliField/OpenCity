// Conflicts that unfold over time. Use the same driver on both sides of the physics boundary.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const THREE=require('../lib/three.min.js'),test=require('node:test');
const ctx=vm.createContext({window:{},assert,test,console,THREE,$:()=>({})});
const run=s=>vm.runInContext(s,ctx);
const load=name=>run(fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8'));
for(const name of ['lib/cannon','js/environment/weather','js/environment/weather-cover'])load(name);
run(`
 const V3=THREE.Vector3,CANNON=window.CANNON,CELL=64,N=16,W=N*CELL,HALF=8;
 const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v)),lerp=(a,b,k)=>a+(b-a)*k;
 const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a)),pick=a=>a[0],rnd=(a,b)=>(a+b)*.5;
 const weather=new CoastalWeather(70,10),weatherCover=new WeatherCoverMap(),districtOf=()=>'suburb';
 Math.random=()=>.5;
`);
for(const name of ['vehicles/phys','vehicles/cargen','vehicles/fleet','vehicles/cycle-works',
 'streets/roads','streets/street-plan','streets/city-traffic','game'])load('js/'+name);
run(`
 groundY=()=>0;rayWorld=()=>1;setCarLights=()=>{};
 globalThis.CycleRide={current:null};
 const dt=1/30,blocks=[];
 function reset(i,j){
  cars.length=peds.length=PH.cars.length=0;PH.accumulator=0;physInit();
  player={pos:new V3(800,0,800),car:null};CycleRide.current=null;
  weather.trafficPace=1;weather.snowCover=weather.wetness=0;
  time=signalGroup(i,j)*6+4;
 }
 function vehicle(a,b,exit,back,speed,physical,lane=0){
  const ai={a,b,lane},m=ai.movement=planMovement(ai,exit,false),spec=CARSPEC.civic;
  const pos=new V3(m.x-m.dx*back-m.dz*m.u,0,m.z-m.dz*back+m.dx*m.u);
  const c={spec,type:'civic',ai,h:Math.atan2(m.dx,m.dz),pos,vel:new V3(),speed,
   hp:spec.hp,max:spec.hp,driver:'ai',upY:1,driverPace:1};
  cars.push(c);if(physical)physCarOn(c);return c;
 }
 function step(){
  time+=dt;
  for(const c of cars)if(c.driver==='ai')aiTraffic(c,dt);
  if(PH.cars.length){
   physStep(dt);
   for(const c of PH.cars)physCarRead(c);
  }
 }
 for(const physical of [false,true]){
  const tier=physical?'physical':'distant';
  test('Verve / Studio, blocked through lane leaves a usable left turn, '+tier,()=>{
   reset(4,5);
   const left=vehicle([4,4],[4,5],[5,5],19,0,physical);
   const through=vehicle([4,6],[4,5],[4,4],19,0,physical);
   const blocker=vehicle([4,6],[4,5],[4,4],-17,0,false);
   blocker.driver=null;
   const m=left.ai.movement,n=through.ai.movement;
   assert(exitIsBlocked(through,n,blocker)&&!exitIsBlocked(left,m,blocker));
   for(let i=0;i<18*30;i++){
    step();
    assert(approachGap(through,n)>0,'blocked through driver must stay behind the bar');
   }
   assert(left.ai.movement!==m,'unobstructed left turn should clear during green');
  });
  test('Breakwater / Studio, right turn across the northbound cycle track, '+tier,()=>{
   reset(15,5);
   const car=vehicle([15,6],[15,5],[16,5],19,4,physical),m=car.ai.movement;
   // Track centre follows stripeSegment. Move the bicycle at a steady 9 m/s,
   // testing for conflict before the rider would have to take evasive action.
   const ride=CycleRide.current={item:CycleWorks.items.bicycle,
    pos:new V3(m.x+5.58,0,m.z+40),yaw:Math.PI,speed:9};
   player.pos=ride.pos;
   for(let i=0;i<18*30&&car.ai.movement===m;i++){
    ride.pos.z-=ride.speed*dt;step();
    assert(!bodyInsideCar(car,ride.pos,.34),'car crossed the rider at '+(i*dt).toFixed(2)+' s');
   }
   assert(car.ai.movement!==m,'right turn should finish once clear');
  });
  for(const back of [20,40])test('Bay / Juniper, walker reaches ramp with car '+back+' m out, '+tier,()=>{
   reset(2,7);
   const car=vehicle([1,7],[2,7],[3,7],back,11,physical,1),m=car.ai.movement;
   const far=blocks[N+6]={x0:CELL+HALF,x1:2*CELL-HALF,z0:6*CELL+HALF,z1:7*CELL-HALF};
   const route=crossingRoute(2,7,-1,0,0,-1,perim(far));
   const p={pos:new V3(route.waitX,0,route.waitZ),cross:route,mode:'walk',spd:1.25};
   peds.push(p);
   for(let i=0;i<30*30&&(p.cross||car.ai.movement===m);i++){
    step();if(p.cross)advanceCrossing(p,dt);
    assert(!bodyInsideCar(car,p.pos,.32),'car entered the walker footprint');
   }
   assert(!p.cross&&car.ai.movement!==m,'car and walker must both clear the crossing');
  });
 }
`);
