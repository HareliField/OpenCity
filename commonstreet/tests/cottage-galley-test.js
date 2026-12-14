// West middle cottage. Test the shipped appliance handles, door bodies,
// plumbing points, emitted heat and first reachable shelf in the real plan.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const THREE=require('../lib/three.min.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const load=id=>read('js/'+id+'.js');
const location={hostname:'localhost',search:'?home=review'};
const ctx=vm.createContext({THREE,assert,console,performance,window:{},location,URLSearchParams});
const run=(code,filename)=>vm.runInContext(code,ctx,{filename});
function section(id,a,b){const src=load(id);run(src.slice(src.indexOf(a),src.indexOf(b)),id);}
run(read('lib/cannon.js'));run('const CANNON=window.CANNON');
section('core','const clamp=','const isMobile=');
section('core','function mergeGeos(','function flushBuckets(');
section('world','const SIDEANG=','const PASTEL=');
section('game','function traceBox(','const los=');
section('game','function pushOut(','function indexStatic(');
section('game','function blockOf(','function groundY(');
for(const id of ['vehicles/phys','scenery/assemblies','scenery/street-furniture','scenery/props','scenery/handling',
 'buildings/access','streets/street-plan','city-works','city-services','buildings/interiors','buildings/room-furniture',
 'buildings/cottage-fittings','buildings/fitted-homes','environment/weather-cover','environment/microclimate','buildings/suite-interiors','places/garden-cottages'])run(load(id),id);
const works=load('city-works');
run('function supply(dt){const w=CITY_WORKS;let discharge=0;'+works.slice(works.indexOf(' for(const fixture of w.fixtures){'),works.indexOf(' updateCivicServices(dt)'))+'return discharge;}');
run(`
 const weatherCover=new WeatherCoverMap(),climateUniforms={},WATERT={value:0},COVER_SHADER='',WETCODE='',REFL={};
 const weather={rain:0,snowCover:0,direct:0,sun:new V3(0,1,0),windX:1,windZ:0,temperature:17,wetness:0,soilWater:0,shadedSoilWater:0};
 const scene=new THREE.Scene(),blocks=[],traceCove=()=>1,toast=()=>{},groundY=()=>.262;
 const lin=c=>new THREE.Color(c),STATIC=[],QUALITY={level:2},LOWSHADOW=false,STREET={steps:[],materials:{}},makeWet=m=>m;
 const addGeo=(m,g)=>g.dispose(),worksLog=[];
 worksFurniture=(...args)=>worksLog.push(args);worksModel=()=>{};
 function installCistern(){}
 const B=blocks[11*N+2]={i:11,j:2,x0:712,x1:760,z0:136,z1:184,bld:[],residual:[]};
 const p=CottageFittings.plan(2,'E');p.address=2;p.study=true;
 const cx=725.03,cz=160,x=cx+p.hob,z=cz+p.serviceZ;
 const player={pos:new V3(cx,.262,cz),yaw:Math.PI,c:{root:{visible:true},bones:{RightKnuckle:{},LeftKnuckle:{}}}};
 const near=(a,b,e=.0001)=>assert(Math.abs(a-b)<e,a+' vs '+b);
 physInit();CITY_WORKS.m={channel:new THREE.MeshBasicMaterial()};
 furnishCottage(B,{cx,cz,eave:p.eave,x0:cx-p.w,x1:cx+p.w,z0:cz-p.d,z1:cz+p.d},p);
 const kitchen=CottageFittings.studies[0],{tap,hob,stock,doors}=kitchen;
 const [fridge,cupboard]=doors,feed=serviceSector(x,z);
 const [water,heat]=CITY_WORKS.panels;
 assert.equal(PROPS.list.length,1);
 const milk=PROPS.list[0];streamProp(milk);
 const touch=(x,z)=>new V3(x,.262,z);
 const fridgeAt=touch(fridge.d.ox+.33,z+1.046),pantryAt=touch(cupboard.d.ox+.244,z+.959);
 assert.equal(doorInteraction(fridgeAt,1.83),null);
 assert.equal(worksAction(fridgeAt),null);
 assert.equal(worksAction(pantryAt),null);
 assert.equal(worksAction(touch(hob.x,z+.73)).label,'HEAT KETTLE');
 const fixture=FittedHomes.homes[0],desk=fixture.items[0];
 const reach=touch(desk.target.x+.72,desk.target.z);
 assert.match(suiteFixtureAction(reach).label,/DESK LAMP/);
 for(const q of B.bld){
  if(!q.glass)physBox(q.x0,q.x1,q.y0,q.h,q.z0,q.z1);
  if(q.h>.409&&q.y0<1.917)for(const v of [fridgeAt,pantryAt,reach])
   assert(Math.hypot(v.x-clamp(v.x,q.x0,q.x1),v.z-clamp(v.z,q.z0,q.z1))>=.36,JSON.stringify([v,q]));
 }
 syncDoorRegion(cx,cz);
 const use=(where,label)=>{
  player.pos.copy(where);const a=suiteFixtureAction(player.pos);
  assert.equal(a?.label,label,JSON.stringify(where));a.fn();
 };
 const tick=dt=>{CottageFittings.updateHobs(dt);supply(dt);physStep(dt);updateDoorMeshes();};
 const next=hz=>{for(let k=0;k<hz;k++)tick(k===4?.092:1/hz);};
 for(const hz of [24,30,60]){
  // Doors arrive in a different order at 30 Hz.
  const actions=[[fridgeAt,'OPEN FRIDGE'],[pantryAt,'OPEN CUPBOARD']];
  if(hz===30)actions.reverse();
  player.pos.copy(touch(stock.position.x,z+.782));assert(!Handling.interaction(player));
  for(const args of actions){use(...args);next(hz);}
  for(const {d} of doors){
   near(d.phase,1);const pose=doorwayPose(d,1);near(d.body.position.x,pose.x);near(d.model.position.z,pose.z);
   near(d.model.position.y,d.base);
   for(let k=0;k<=48;k++){
    const t=doorwayPose(d,k/48);
    for(const q of B.bld)if(q.h>d.base&&q.y0<d.base+d.h)for(const a of [-1,1])for(const side of [-1,1]){
     const u=a*d.w/2,v=side*d.thickness/2,xx=t.x+u*Math.cos(t.yaw)+v*Math.sin(t.yaw),zz=t.z-u*Math.sin(t.yaw)+v*Math.cos(t.yaw);
     assert(!(xx>q.x0&&xx<q.x1&&zz>q.z0&&zz<q.z1),JSON.stringify([k,q,xx,zz]));
    }
   }
  }
  player.pos.copy(touch(stock.position.x,z+.782));assert.equal(Handling.interaction(player)?.label,'PICK UP BOTTLE');
  near(milk.body.position.y,.262+.777+.115,.002);
  use(touch(fridge.d.ox+.088,z+.97),'CLOSE FRIDGE');
  player.pos.copy(touch(fridge.d.ox+.129,z+.747));next(hz);
  assert(fridge.d.target===1,'blocked close reverses');
  player.pos.copy(fridgeAt);next(hz);
  use(touch(fridge.d.ox+.126,z+1.233),'CLOSE FRIDGE');next(hz);
  use(touch(cupboard.d.ox+.204,z+1.16),'CLOSE CUPBOARD');next(hz);
  for(const {d} of doors)near(d.phase,0);
  CITY_WORKS.pressure=0;water.use();near(tap.time,0);
  CITY_WORKS.pressure=1;water.use();tick(.04);assert(tap.stream.visible&&kitchen.lever.rotation.x>0);
  near(tap.stream.position.y+.279/2,.262+.95+.166,.001);
  near(tap.stream.position.y-.279/2,.262+.95-.114,.002);
  CITY_WORKS.pressure=0;tick(.04);assert(!tap.stream.visible);
  CITY_WORKS.pressure=.72;tick(.04);assert(tap.stream.visible);
  water.use();tick(.04);assert(!tap.stream.visible);near(kitchen.lever.rotation.x,0);
  heat.use();next(hz);assert(hob.heat.visible);feed.power=false;tick(.04);assert(!hob.heat.visible);
  feed.power=true;tick(.04);near(hob.seconds,0);heat.use();
  for(let i=0;i<hz*23;i++)CottageFittings.updateHobs(1/hz);
  assert(kitchen.mist.visible);near(kitchen.temperature,100);
  for(let i=0;i<hz*15;i++)CottageFittings.updateHobs(1/hz);
  assert(!kitchen.mist.visible&&!hob.heat.visible);
 }
 const house={entry:{z:161.39},x0:cx-p.w,x1:cx+p.w,z0:cz-p.d,z1:cz+p.d};
 fitGardenPath(house,p,736);
 const plot=GARDENS.paths[0];assert.equal(plot.address,2);
 for(const q of weatherCeilings)weatherCover.stamp(q);
 assert(weatherCover.heightAt(house.x1+.47,plot.at)>2.5);
 assert(!weatherCover.heightAt(house.x1+1.79,plot.at));
 const blades=plot.turf.geometry;
 assert.equal(blades.attributes.position.count,blades.attributes.bladeRoot.count);
 assert(blades.index.count/3<3000);
 for(const a of Object.values(blades.attributes))assert(a.array.every(Number.isFinite));
 function step(x,z){player.pos.set(x,x>house.x1?.17:.262,z);player.yaw=-Math.PI/2;updateCottageGround(.37);}
 function crossing(){
  for(const x of [732.56,731.9,731.24,730.58])step(x,160.68);
  for(const x of [730.37,729.71,729.05,728.39,727.73,727.07])step(x,161.39);
 }
 crossing();assert(!plot.marks);
 weather.soilWater=weather.shadedSoilWater=weather.wetness=.97;
 crossing();assert(plot.marks.length>=4);assert(plot.marks.at(-1).size<plot.marks[0].size);
 assert(plot.marks.some(m=>m.y>.26&&m.x<house.x1));
 const count=plot.marks.length;
 step(900,900);assert(!plot.prints.visible&&!plot.turf.visible);
 step(728.1,161.39);assert(plot.turf.visible);assert.equal(plot.prints.count,count);
 updateCottageGround(45);assert(!plot.prints.visible);
 console.log('Court verge',blades.index.count/3,'triangles, dry/wet test',count,'transfers, threshold and aging');
 console.log('Galley doors, obstructed close, stock reach, metered tap, kettle and power passed at 24/30/60 Hz');
`);
