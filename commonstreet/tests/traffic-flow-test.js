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
  const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a)),pick=a=>a[0],rnd=(a,b)=>(a+b)*.5;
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
 // A repeatable work bound independent of CPU frequency or VM warm-up.
 reset();
 const active=[];
 for(let i=0;i<22;i++){
  const x=1+2*(i%6),z=1+2*Math.floor(i/6);
  const lane=[[x,z+2],'civic',[x,z],[x,z+1]];
  active.push(vehicle(41,9,false,...lane));
  vehicle(20,0,false,...lane);
 }
 for(let i=0;i<80;i++)vehicle(38,0).pos.set(800,0,i*10);
 for(let i=0;i<100;i++)peds.push({pos:new V3(810,0,i*10)});
 let rotations=0;
 const sin=Math.sin,cos=Math.cos;
 Math.sin=x=>{rotations++;return sin(x);};Math.cos=x=>{rotations++;return cos(x);};
 for(const c of active)assert(obstacleSpeed(c,10,c.ai.movement)<10,'detect stopped leader');
 Math.sin=sin;Math.cos=cos;
 const start=performance.now();
 for(let i=0;i<100;i++)for(const c of active)obstacleSpeed(c,10,c.ai.movement);
 console.log('Traffic scan, 22 drivers / 124 cars / 100 walkers',{rotations,msPerTick:(performance.now()-start)/100});
 assert(rotations<=22*8,'distant vehicles must not need per-pair trigonometry');
`);
run(`
 // Red queue at Verve / Studio. One long tick on the approach and a van
 // behind two compacts exercise both controllers without teleporting a car.
 const rates=[24,30,60],summary=[];
 for(const physical of [false,true])for(const hz of rates)for(const pace of [1,.75]){
  reset(pace);time+=29;
  const front=vehicle(35,8,physical),middle=vehicle(46,8,physical),rear=vehicle(57,8,physical,[4,6],'van');
  const m=front.ai.movement;
  const separation=(a,b)=>a.pos.z-b.pos.z-(a.spec.L+b.spec.L)*.5;
  let tightest=Infinity;
  for(let i=0;i<10*hz;i++){
   step(i===hz?.1:1/hz);
   tightest=Math.min(tightest,separation(front,middle),separation(middle,rear));
   assert(approachGap(front,m)>0,'front bumper holds before red');
  }
  assert(tightest>.6 && tightest<3);
  assert(cars.every(c=>Math.abs(c.speed)<.18),'complete stop before green');
  assert(approachGap(front,m)<1.25,'lead driver reaches bar');
  time=signalGroup(4,5)*6+63;
  const released=new Map();
  for(let i=0;i<18*hz;i++){
   step(1/hz);
   for(const c of cars)if(c.speed>.7&&!released.has(c))released.set(c,i/hz);
   tightest=Math.min(tightest,separation(front,middle),separation(middle,rear));
   if(rear.pos.z>m.z+13)break;
  }
  assert(tightest>.6,'queue remains separated');
  assert(released.get(front)<released.get(middle)&&released.get(middle)<released.get(rear),'queue starts in order');
  assert(rear.pos.z>m.z+13,'queue clears on green');
  summary.push(tightest);
 }
 console.log('Traffic queues passed',{rates,cases:summary.length,minGap:Math.min(...summary)});
`);
run(`
 // A driver waiting for a gap at Alder / Ash keeps the original arrival
 // timestamp while another approach discharges.
 reset();
 const queued=vehicle(18,0,false,[1,9],'van',[1,7],[1,8]);
 const other=vehicle(18,0,false,[2,8],'civic',[0,8],[1,8]);
 const blocker=vehicle(18,0);
 const m=queued.ai.movement,n=other.ai.movement,end=m.points.at(-1);
 blocker.driver=null;blocker.pos.set(end.x,0,end.z+4);
 m.arrived=1;n.arrived=2;m.dwell=n.dwell=1;
 assert(conflictingPaths(m,n));
 assert(!canEnter(queued,m,.25,.04));
 assert(canEnter(other,n,.25,.04),'unblocked approach can use the box');
 blocker.pos.y=5;
 assert(!canEnter(queued,m,.25,.04),'wait for car now in the junction');
 cars.splice(cars.indexOf(other),1);
 assert(canEnter(queued,m,.25,.04) && m.arrived===1,'first driver resumes once clear');

 // A walker at the ramp on Bay receives a gap before stepping out, while
 // one waiting on a parallel red at Studio does not hold a green forever.
 reset();
 const main=vehicle(31,10,false,[3,7],'civic',[1,7],[2,7]),bay=main.ai.movement;
 const route=crossingRoute(2,7,-1,0,0,1,{z0:7*CELL+10});
 const walker={pos:new V3(route.waitX,0,route.waitZ),cross:route,mode:'walk',spd:1.2};
 peds.push(walker);
 assert(!mustStop(bay.rule,bay.axis));
 assert(!pedestrianCanStart(walker,route));
 assert(!canEnter(main,bay,approachGap(main,bay),1/30),'through driver offers gap');
 for(let i=0;i<180;i++){
  step(1/30);
  if(!route.waiting)break;
  advanceCrossing(walker,1/30);
 }
 assert(!route.waiting && !bay.committed,'walker able to start');
 assert(!canEnter(main,bay,.3,.04),'no entry during crossing');
 peds.length=0;
 assert(canEnter(main,bay,.3,.04),'release after walking clear');
 reset();
 const across=crossingRoute(4,5,0,-1,1,0,{x0:4*CELL+10});
 peds.push({cross:across,mode:'walk',pos:new V3(across.waitX,0,across.waitZ)});
 const through=vehicle(18,0);
 assert(canEnter(through,through.ai.movement,.3,.04),'green remains usable');

 // Moving riders occupy the length and width of the actual shop assembly.
 for(const item of [CycleWorks.items.bicycle,CycleWorks.items.motorcycle]){
  reset();
  const car=vehicle(18,0),m=car.ai.movement;
  const ride=CycleRide.current={item,pos:new V3(m.x-10,0,m.z),yaw:Math.PI/2,speed:6};
  player.pos=ride.pos;
  assert(!canEnter(car,m,.3,.04),'crossing rider on approach');
  ride.pos.y=6;
  assert(canEnter(car,m,.6,.04),'different deck');
  ride.pos.y=0;ride.yaw=-Math.PI/2;
  assert(canEnter(car,m,.6,.04),'departing rider');
  ride.pos.copy(car.pos).z+=8;ride.yaw=0;ride.speed=0;
  assert(obstacleSpeed(car,10)<2.4,'give cycle tail clearance');
  ride.speed=4;
  assert(obstacleSpeed(car,10)>2,'follow moving rider');
  ride.pos.x-=4;
  assert.equal(obstacleSpeed(car,10),10,'independent cycle track');
  cars.length=0;
  ride.pos.set(route.waitX-10,0,7*CELL);ride.yaw=Math.PI/2;ride.speed=6;
  assert(!pedestrianCanStart(walker,route),'walker waits for approaching cycle');
  ride.yaw=-Math.PI/2;
  assert(pedestrianCanStart(walker,route),'walker crosses behind departing cycle');
 }
 console.log('Blocked exit, pedestrian priority and rider conflicts passed.');
`);
run(`
 for(const physical of [false,true])for(const hz of [24,30,60]){
  reset();
  const c=vehicle(45,10,physical,[5,5]),m=c.ai.movement,dt=1/hz;
  const pos=pathTarget(m,m.points.at(-1).s-3);
  pos.y=0;
  let seen=false,held=0,peakDecel=0,peakYaw=0;
  for(let i=0;i<18*hz && c.ai.movement===m;i++){
   const speed=c.speed,h=c.h;
   step(dt);
   peakYaw=Math.max(peakYaw,Math.abs(wrapA(c.h-h))/dt);
   if(!seen)peakDecel=Math.max(peakDecel,(speed-c.speed)/dt);
   if(!seen&&m.committed){
    peds.push({pos,mode:'walk'});seen=true;
   }
   if(peds.length){
    assert(!bodyInsideCar(c,pos,.45),'clear of pedestrian beyond the bend');
    if(c.speed<.12)held+=dt;
    if(held>.8)peds.length=0;
   }
  }
  assert(peakDecel<3.5 && peakYaw<.6,'smooth approach and turning rate');
  assert(held>.8 && c.ai.movement!==m,'hold and then finish turn');
  assert(Math.abs(c.pos.z-m.z-ROAD_SECTIONS.avenue.inner)<1.25,'retain inner receiving lane');
 }
`);
run(`
 // Eastbound Studio driver correcting ten degrees to the right. A stopped
 // outer lane queue must not mask the slower leader in the inner lane.
 reset();
 const inner=vehicle(44,10,false,[5,5],'civic',[3,5],[4,5]);
 const outer=vehicle(24,0,false,[5,5],'civic',[3,5],[4,5],1);
 inner.h-=.175;
 const limit=()=>obstacleSpeed(inner,12,inner.ai.movement);
 assert.equal(limit(),12,'ignore adjacent queued lane beyond steering correction');
 outer.pos.z=inner.pos.z;outer.speed=8;
 const dry=limit();
 assert(dry>8&&dry<10,'follow at timed headway');
 weather.trafficPace=.75;
 assert(limit()<dry,'longer wet weather gap');
 outer.pos.y=5;
 assert.equal(limit(),12,'ignore separated levels');
 console.log('Lane discipline, weather headway and obstructed turns passed.');
`);
run(`
 // Sweep arrivals on both sides of the braking and cycle-track conflicts.
 // Vary the update rate and put a 100 ms frame at the approach or in the bend.
 const blocks=[],far=blocks[N+6]={x0:CELL+HALF,x1:2*CELL-HALF,z0:6*CELL+HALF,z1:7*CELL-HALF};
 let crossings=0,rides=0,blocked=0;
 for(const physical of [false,true])for(const hz of [24,30,60]){
  for(const [back,speed] of [[17,4],[20,7],[24,9],[26,7],[32,11],[35,11],[41,12],[48,12]]){
   reset();
   const car=vehicle(back,speed,physical,[3,7],'civic',[1,7],[2,7],1),m=car.ai.movement;
   const cross=crossingRoute(2,7,-1,0,0,-1,perim(far));
   const p={pos:new V3(cross.waitX,0,cross.waitZ),cross,mode:'walk',spd:1.25};
   peds.push(p);
   for(let i=0;i<28*hz && (p.cross || car.ai.movement===m);i++){
    const dt=i===4?.1:1/hz;
    step(dt);if(p.cross)advanceCrossing(p,dt);
    assert(!bodyInsideCar(car,p.pos,.32),'walker clearance '+[physical,hz,back,speed]);
   }
   assert(!p.cross && car.ai.movement!==m,'walk and drive completion '+[physical,hz,back,speed]);
   crossings++;
  }
  for(const [back,speed] of [[18.5,0],[19,4],[30,7]])for(const [offset,v] of [[17,6],[30,8],[42,9],[52,10],[71,11],[87,9]]){
   reset();time=signalGroup(15,5)*6+4;
   const car=vehicle(back,speed,physical,[16,5],'civic',[15,6],[15,5]),m=car.ai.movement;
   const ride=CycleRide.current={item:CycleWorks.items.bicycle,pos:new V3(m.x+5.58,0,m.z+offset),yaw:Math.PI,speed:v};
   player.pos=ride.pos;
   for(let i=0;i<19*hz && car.ai.movement===m;i++){
    const dt=i===hz*3?.1:1/hz;
    ride.pos.z-=v*dt;step(dt);
    for(const d of [-.65,0,.65]){
     const pos={x:ride.pos.x,y:0,z:ride.pos.z+d};
     assert(!bodyInsideCar(car,pos,.32),'cycle clearance '+[physical,hz,back,speed,offset,v,i]);
    }
   }
   assert(car.ai.movement!==m,'turn discharge '+[physical,hz,back,speed,offset,v]);
   rides++;
  }
  for(const [leftBack,throughBack] of [[19,25],[25,19],[30,30]]){
   reset();
   const left=vehicle(leftBack,0,physical,[5,5]),m=left.ai.movement;
   const through=vehicle(throughBack,0,physical,[4,4],'civic',[4,6],[4,5]),n=through.ai.movement;
   const block=vehicle(-18,0,false,[4,4],'van',[4,6],[4,5]);
   block.driver=null;
   for(let i=0;i<17*hz && left.ai.movement===m;i++){
    step(i===hz?.1:1/hz);
    assert(approachGap(through,n)>0,'no creeping through blocked bar');
   }
   assert(left.ai.movement!==m,'available turn completes before green ends');
   blocked++;
  }
 }
 console.log('Arrival sweep passed',{crossings,rides,blocked});
`);
