// Run real lane plots, gate posts, doors, planting, sidewalk planning and
// body sweeps. Only meshes, mixer, character leases and ground are stand-ins.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const source=file=>fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8');
const off={};
vm.runInNewContext(source('residents/compact-neighbors'),off);assert.equal(off.CompactNeighbors,null);
const ctx=vm.createContext({THREE,console,assert,window:{},$:()=>({}),URLSearchParams,
 location:{hostname:'localhost',search:'?city=compact&arrival=lane'}});
const run=code=>vm.runInContext(code,ctx);
const noop=()=>{};
const ink={fillRect:noop,clearRect:noop,fillText:noop,save:noop,restore:noop,rotate:noop,translate:noop,
 createRadialGradient:()=>({addColorStop:noop})};
ctx.document={createElement:()=>({getContext:()=>ink})};
function take(file,from,to){
 const s=source(file),start=s.indexOf(from),end=s.indexOf(to,start);
 assert(start>=0&&end>start);run(s.slice(start,end));
}
run(fs.readFileSync(path.join(__dirname,'../lib/cannon.js'),'utf8'));
run(source('streets/compact-plan'));
take('core','const rnd=','const isMobile=');
take('world','function districtOf(','const PASTEL=');
run(`
 const qp=new URLSearchParams(location.search),CANNON=window.CANNON;
 const blocks=Array.from({length:N*N},(_,k)=>{
  const i=Math.floor(k/N),j=k%N;
  return {i,j,x0:i*CELL+HALF,x1:(i+1)*CELL-HALF,z0:j*CELL+HALF,z1:(j+1)*CELL-HALF,
   bld:[],residual:[],park:i===4&&j===4,omitted:!CompactCity.block(i,j)};
 });
 const noop=()=>{},scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,16/9,.1,500);
 const CITY_WORKS={m:{}},STREET={steps:[]},STATIC=[],INTERIORS={emitters:[]},weatherCeilings=[];
 const RoomFurniture={},RetailFixtures={},StreetFurniture={furnish:noop},worksModel=noop,worksSign=noop,worksPlacard=noop;
 const inFreightPort=()=>false,inDockYard=()=>false,freightGateAt=()=>false,dockYardGateAt=()=>false;
 const harborWalkingLimit=()=>null,collideGradeRails=()=>null,collideCove=()=>null,traceCove=()=>1;
 const makeWet=x=>x,forestSurface=noop,forestRoot=()=>({}),addGeo=noop;
 const LOWSHADOW=false,streetIncidents={current:null},departmentPeople=[],LAW={recognition:new Set()};
 const streetPedReserved=()=>false,newStreetIdentity=noop,removeChar=noop,poseStreetProps=noop;
 const STREET_START={z:338},nearDriveway=()=>false,weather={hour:17.84,day:1,trafficPace:1};
 const MAT={},topQuad=noop,worksPanel=noop,cityPowerAt=()=>true;

 let seq=0;
 function assignCivilianIdentity(p){p.personId='person-'+seq++}
 function makeChar(name){
  const root=new THREE.Group(),model=new THREE.SkinnedMesh();
  root.add(model);
  return {root,model,name,yaw:0,talk:0};
 }
 function updChar(c,speed,dt,vis){c.speed=speed;c.root.rotation.y=c.yaw}
 function givePedestrianBag(p){p.bag=new THREE.Group();p.c.root.add(p.bag)}
 Math.random=srnd;
`);
for(const name of ['vehicles/phys','vehicles/cargen','vehicles/fleet','vehicles/vehicle-components','buildings/access','buildings/building-construction',
 'scenery/props','streets/street-plan','streets/city-traffic','residents/pavement','game','buildings/shop-geometry',
 'streets/lantern-services','scenery/urban-planting','ui/district-test','places/quay-market'])run(source(name));
// Strip render-only batches while retaining the production collision records.
run(source('streets/lantern-lane')
 .replace(/ function look\(\)\{[\s\S]*?(?= function tag\()/,
  'const look=()=>({}),watch=()=>{},kit=()=>new Proxy({},{get:()=>()=>{}});')
 .replace(/ function patchGrid\([\s\S]*?(?= function house\()/,'const patchGrid=()=>{},appliance=()=>{};'));
run(source('streets/lantern-gardens').replace(/  const broad=\[\];[\s\S]*?dressLeaves\(broad,growth,depth\);/,''));
run(`
 paintCar=noop;ROLE={m:['man'],f:['woman']};CAST={man:'m',woman:'f'};groundY=()=>.15;trafficEntrySpeed=()=>6;updProps=noop;
 spawnCar=(type,x,z,h,driver)=>{
  const c={pos:new V3(x,.15,z),spec:CARSPEC[type],h,driver,vel:new V3(),mesh:new THREE.Group(),components:{joints:new Map()}};
  cars.push(c);return c;
 };
 physInit();
 for(const i of [2,3])LanternLane.build(blocks[i*N+4]);
 const {homes,center}=LanternLane;
 assert.equal(homes.length,16);
 assert.equal(ACCESS.doors.length,16);
 QuayMarket.build(blocks[6*N+6]);
 LanternGardens.build(LanternLane,homes);
 assert(STATIC.length>40,'garden obstacles');
 for(const [x,s] of LanternServices.sites){
  const z=center(x)+s*2.36,r=.187;
  STATIC.push({x0:x-r,x1:x+r,z0:z-r,z1:z+r,radius:r,h:9});
 }
 STATIC.push({x0:283.52,x1:292.48,z0:283.52,z1:292.48,radius:4.47,h:.8});
 STATIC.push({x0:301.1,x1:307.9,z0:282.35,z1:294.3,h:3});
 // Conservative envelope around the occupied south bicycle berths.
 for(const x of [234.19,157])
  STATIC.push({x0:x-1.05,x1:x+1.05,z0:center(x)+1.79,z1:center(x)+2.43,h:1.1});
 indexStatic();
 function reset(parked='volvo240'){
  time=0;cars.length=peds.length=0;
  player={pos:new V3(238.12,.15,288.54)};
  camera.position.copy(player.pos);camera.position.y+=1.65;
  camera.lookAt(214,1.64,287);camera.updateMatrixWorld(true);
  DistrictTest.seed();
  assert.equal(peds.length,15);
  assert.equal(cars.filter(c=>c.driver==='ai').length,7);
  spawnCar(parked,213.6,center(213.6)-.99,Math.PI/2+.04,null);
  CompactNeighbors.start();
  assert.equal(peds.length,15);
  assert.equal(new Set(peds.map(p=>p.personId)).size,15);
 }
`);
const moduleCode=source('residents/compact-neighbors');
for(const [fps,stall] of [[24,false],[30,false],[60,false],[30,true]]){
 run(moduleCode);
 run(`{
  reset(${fps===24?"'golf'":"'volvo240'"});
  const a=peds.find(p=>p.pos.x===232.23),b=peds.find(p=>p.pos.x===220.43);
  const c=peds.find(p=>p.pos.x>230&&p.pos.x<232&&p.pos.z>289);
  const d=peds.find(p=>p.pos.x===172.68),e=peds.find(p=>p.pos.x===276&&p.pos.z===300);
  assert(a?.bag&&b&&c&&d&&e,'all initial placements');
  for(const p of [a,b,c]){
   assert(personInView(p.pos.x,p.pos.y,p.pos.z));
   assert(p.c.model.castShadow);assert.equal(p.c.talk,0);
  }
  assert(a.c.speed>1&&b.c.speed>1&&!c.c.speed);
  assert(!d.c.model.castShadow);
  const ids=[a,b,c,d,e].map(p=>p.personId);
  peds.splice(0,peds.length,a,b,c,d,e);
  const waits=[0,0,0,0,0];
  const parked=cars.at(-1);
  let closest=Infinity;
  for(let frame=0;time<40;frame++){
   const dt=${stall}&&frame%17===5?.10:1/${fps};
   time+=dt;
   if(${stall}&&time>5&&time<11)player.pos.set(226.2,.15,center(226.2)+1.27);
   if(time>=11)player.pos.set(238.12,.15,288.54);
   for(const door of ACCESS.doors)door.phase=.5+.5*Math.sin(time);
   const old=peds.map(p=>p.pos.clone());
   updPeds(dt);
   for(const [i,p] of peds.entries()){
    assert.equal(p.personId,ids[i]);
    assert(Number.isFinite(p.pos.x+p.pos.z+p.c.yaw));
    assert(dist2(old[i],p.pos)<=p.spd*dt+.0001,'step '+dist2(old[i],p.pos)+' at '+time);
    assert(!bodyInsideCar(parked,p.pos,p.bag?.469:.339));
    assert(dist2(p.pos,player.pos)>(p.bag?.829:.699),'player clearance at '+time);
    for(const q of peds)if(q!==p){
     const gap=dist2(p.pos,q.pos);
     closest=Math.min(closest,gap);
     assert(gap>=(p.bag||q.bag?.809:.679),'passing '+gap);
    }
    if(p.c.speed===0)waits[i]+=dt;
   }
  }
  for(const [i,dwell] of [8.5,4.25,9.8,5.8,3.35].entries())assert(waits[i]>dwell-.05,'missing stop '+i);
  assert(a.pos.x<204&&b.pos.x>244&&c.pos.x>244&&d.pos.x<140&&e.pos.x>304,'back to sidewalks');
  console.log('Walks at ${fps} Hz, stalls ${stall}, minimum separation',closest.toFixed(2));
 }`);
}
run(moduleCode);
run(`{
 reset();
 const guests=peds.filter(p=>p.pos.x>404&&p.pos.x<427&&Math.abs(p.pos.z-416)<1);
 assert.equal(guests.length,2);
 peds.splice(0,peds.length,...guests);
 player.pos.set(421,.15,414.15);
 const visits=new Set();
 for(let frame=0;frame<2700;frame++){
  time+=1/30;updPeds(1/30);
  for(const p of peds){
   assert(dist2(player.pos,p.pos)>.699);
   assert(!collideWorld(p.pos.clone(),.335),'market contact');
   if(p.c.speed===0){
    for(const item of QuayMarket.places())if(dist2(item,p.pos)<2)visits.add(item.id);
   }
  }
  assert(dist2(peds[0].pos,peds[1].pos)>.679);
 }
 assert.equal(visits.size,3,'the fish, fruit and roll positions are all reached');
 assert(peds.every(p=>p.pos.x>436||p.pos.x<396||p.pos.z<396||p.pos.z>436),'left by the public entrance');
}`);
run(moduleCode);
run(`weather.hour=4.99;reset();
 assert(!peds.some(p=>p.pos.x>404&&p.pos.x<427&&Math.abs(p.pos.z-416)<1));
 weather.hour=5;
 player.pos.set(421,.15,416);
 camera.position.set(421,1.68,416);camera.lookAt(410,1.65,416);camera.updateMatrixWorld(true);
 const visibleAisle=()=>peds.filter(p=>p.pos.x>404&&p.pos.x<427&&Math.abs(p.pos.z-416)<1.3);
 const active=new Set();
 for(let frame=0;frame<2700;frame++){
  time+=1/30;
  updPeds(1/30);CompactNeighbors.tick(1/30,player);
  for(const p of visibleAisle())active.add(p.personId);
  assert.equal(peds.length,15);
 }
 assert(active.size>=2,'ordinary arrivals after opening '+active.size);
 console.log('Quay visitors in 90s',active.size);
 player.pos.set(238.12,.15,288.54);camera.position.set(238.12,1.65,288.54);
 camera.lookAt(214,1.64,287);camera.updateMatrixWorld(true);
 let returns=0;
 for(let frame=0;frame<1800;frame++){
  time+=1/30;updPeds(1/30);CompactNeighbors.tick(1/30,player);
  if(peds.some(p=>p.pos.x>212&&p.pos.x<234&&Math.abs(p.pos.z-center(p.pos.x))<2))returns++;
 }
 assert(returns>200,'lane through traffic on return '+returns);
 console.log('Return visit with pedestrians in the lane for',Math.round(returns/30),'s');
`);

// Switch to the ordinary city; keep the live Quay Market collision
// shapes. Test the other passages against their actual parcel envelopes.
run(source('streets/compact-fronts'));run(source('streets/home-entrances'));
ctx.clothing=require('../models/cast.json');
run(`
 SEED=1337;qp.set('arrival','verve');player={pos:new V3()};
 globalThis.LanternLane=null;
 STATIC.splice(0,STATIC.length,...STATIC.filter(r=>r.x0>=260));
 for(const block of blocks){
  if(block.omitted)continue;
  const lots=CompactFronts.lots(block);
  if(!lots.length)continue;
  block.bld=lots.map(l=>({...l.rect,y0:.15,h:5}));
 }
 indexStatic();
 const street=(x,z,yaw)=>{
  player.pos.set(x,.15,z);camera.position.set(x,1.73,z);
  camera.lookAt(x+Math.sin(yaw),1.71,z+Math.cos(yaw));camera.updateMatrixWorld(true);
 };
 const stepCrowd=dt=>{time+=dt;updPeds(dt);CompactNeighbors.tick(dt,player)};
 const startCity=hour=>{
  weather.hour=hour;time=0;cars.length=peds.length=0;
  street(246.12,338,0);
  const d=CompactCity.district();d.seed();CompactNeighbors.start();return d;
 };
 const marks=[
  ['crossing',254,177.9,-1.26],['mill',352,243.87,Math.PI],
  ['quay',438,416,-Math.PI/2],['aisle',420,416.83,-1.56],
  ['cut',237,158.47,-Math.PI/2],['mercantile',225,224,Math.PI],
  ['Verve',246.12,338,0]
 ];
 function survey(){
  const result={};
  for(const [name,x,z,yaw] of marks){
   street(x,z,yaw);stepCrowd(1/30);
   const seen=peds.filter(p=>p.c.root.visible&&personInView(p.pos.x,p.pos.y,p.pos.z)&&dist2(player.pos,p.pos)<38);
   result[name]=seen.length;
  }
  console.log('time',time.toFixed(1),result,'crowd',peds.length,'cars',cars.length);
  return result;
 }
`);
run(moduleCode);
run(`

 const availableCast=CompactCity.district().cast;
 for(const n of availableCast)assert(![undefined,'beach'].includes(clothing[n])&&n!=='Female_Adult_03');
 CAST={};ROLE={};
 for(const n of availableCast){CAST[n]=clothing[n];(ROLE[CAST[n]]??=[]).push(n);}
 ROLE.beach=ROLE.m;
 const oldMake=makeChar;
 makeChar=(...args)=>{const c=oldMake(...args);scene.add(c.root);return c;};
 const day=startCity(10.15);
 assert.equal(day.meta.walkers,32);assert.equal(day.meta.traffic,13);
 assert.equal(cars.filter(c=>c.driver==='ai').length,13);
 assert(cars.slice(1).every(c=>c.spec.form),'detailed vehicle silhouettes');
 assert.equal(peds.filter(p=>p.pos.x>402&&p.pos.x<438&&Math.abs(p.pos.z-416)<7).length,4);
 const outfits=new Set(peds.filter(p=>p.pos.x>402&&p.pos.x<438&&Math.abs(p.pos.z-416)<7).map(p=>p.c.name));
 assert.equal(outfits.size,4,'different base outfits for the initial shoppers');
 const coverage=[survey()];
 for(const name of ['crossing','mill','quay','aisle','cut','mercantile','Verve'])
  assert(coverage[0][name]>0,name+' first approach');
 for(let i=0;i<3;i++){
  for(let frame=0;frame<600;frame++){
   const prev=peds.map(p=>[p.personId,p.pos.clone()]);
   stepCrowd(1/24);
   for(const [k,p] of peds.entries()){
    const [id,point]=prev[k];
    if(id===p.personId)assert(dist2(point,p.pos)<.11,'no jump for '+id);
    if(dist2(p.pos,player.pos)>90)assert(!p.c.root.visible&&!p.c.root.parent);
    if(p.c.root.visible)assert(p.c.root.parent===scene);
   }
  }
  coverage.push(survey());
 }
 for(const key of Object.keys(coverage[0]))assert(coverage.filter(t=>t[key]).length>=2,'return '+key);
 assert(coverage.every(t=>t.quay>=2&&t.aisle>=1),'continuous visits on sampled market returns');
 assert.equal(new Set(peds.map(p=>p.personId)).size,32);
`);
run(moduleCode);
run(`
 const night=startCity(2.5);
 assert.equal(night.meta.walkers,16);assert.equal(night.meta.traffic,7);
 assert.equal(peds.length,16);
 assert(!peds.some(p=>p.pos.x>402&&p.pos.x<436&&Math.abs(p.pos.z-416)<7));
`);

// Re-run the normal Verve launch with actual cart, planter, stool, counter
// and produce-stand footprints. The lookup uses the placed south face of
// each of the two compact walkups, not the coordinates of the large city.
ctx.document.createElement=()=>({getContext:()=>new Proxy(ink,{get:(o,key)=>o[key]||noop})});
for(const id of ['cvs','ctex','lin'])run(source('core').match(new RegExp('^function '+id+'\\(.*$','m'))[0]);
run(source('streets/portico'));run(source('streets/verve-commons'));run(source('places/bay-verandas'));
run(source('city-works').match(/^const worksRect=.*$/m)[0]);
take('city-works','const CITY_WALKUPS=','function buildCityWalkup(');
take('residents/chars','const _q=new THREE.Quaternion()','function dirOf(');
const layout=source('city-works').split('function buildCityWalkup(B,spec){')[1].split(' const levels=Array.from({length:spec.floors+1')[0];
run(`
 const QUALITY={level:2},TREES=[],PALMS=[];
 CITY_WORKS.walkups=[];
 function setFront(B,spec){${layout}
  CITY_WORKS.walkups.push(r);
  B.bld.push({...r,h:3.96,y0:.15});
  BayVerandas.build(B,spec);
 }
 VerveCommons.build();
 setFront(blocks[4*N+6],CITY_WALKUPS['10,9']);
 setFront(blocks[6*N+4],CITY_WALKUPS['15,9']);
 function mannequin(c){
  // A test limb checks the solver and restoration. This doesn't stand
  // in for a visual fit check on the streamed resident wardrobe.
  function joint(parent,x,y,z){
   const node=new THREE.Bone();parent.add(node);node.position.set(x,y,z);return node;
  }
  const Spine2=joint(c.root,0,1.15,0),Head=joint(Spine2,0,.41,0);
  const RightArm=joint(Spine2,-.183,.288,0),RightForeArm=joint(RightArm,0,-.317,0);
  const RightHand=joint(RightForeArm,0,-.284,0),RightKnuckle=joint(RightHand,0,-.084,0);
  c.bones={Spine2,Head,RightArm,RightForeArm,RightHand,RightKnuckle};
 }
 SEED=1337;
`);
run(moduleCode);
run(`
 startCity(10.15);
 const visitor=(x,z)=>peds.find(p=>Math.hypot(p.pos.x-x,p.pos.z-z)<.035);
 const reader=visitor(245.217,343.175),shopper=visitor(412.97,307.89),guest=visitor(286.812,436.06);
 assert(reader&&shopper&&guest,'three distinct visits');
 assert.equal(peds.length,32);
 for(const p of [reader,shopper,guest])mannequin(p.c);
 const shopIDs=[reader,shopper,guest].map(p=>p.personId);
 assert.equal(new Set(shopIDs).size,3);
`);
run(source('residents/pavement-pose'));
run(`
 street(245.553,342.12,-Math.PI/2);
 const checkout=player.pos.clone();
 let readGap=Infinity,fruitGap=Infinity,dinerWindow=0,dinerStool=0,choice=0;
 for(let frame=0;time<23;frame++){
  const dt=frame%39===8?.1:1/30;
  if(time>8.23)street(417.8,310,Math.PI);
  const actors=[reader,shopper,guest],last=actors.map(p=>p.pos.clone());
  stepCrowd(dt);
  for(const [k,p] of actors.entries()){
   assert.equal(p.personId,shopIDs[k]);
   assert(dist2(last[k],p.pos)<=p.spd*dt+.001);
   assert(!collideWorld(p.pos.clone(),.331),'shop contact');
   assert(!p.c.talk);
   if(p.c.speed>.05)continue;
   if(p===guest&&Math.hypot(p.pos.x-286.812,p.pos.z-436.06)<.21)dinerStool+=dt;
   if(p===guest&&Math.hypot(p.pos.x-293.44,p.pos.z-435.22)<.21)dinerWindow+=dt;
   if(p===shopper&&Math.hypot(p.pos.x-416.96,p.pos.z-307.74)<.21)choice+=dt;
   if(!p.c.root.visible||dist2(p.pos,player.pos)>20)continue;
   PavementPose.apply(p);
   const hand=p.c.bones.RightHand.getWorldPosition(new V3());
   assert(Number.isFinite(hand.x+hand.y+hand.z));
   if(p===reader)readGap=Math.min(readGap,hand.distanceTo(new V3(244.901,1.093,342.745)));
   if(p===shopper)fruitGap=Math.min(fruitGap,hand.distanceTo(new V3(417.188,1.273,307.172)));
   PavementPose.restore();
   for(const b of Object.values(p.c.bones))assert(b.quaternion.angleTo(new THREE.Quaternion())<1e-6);
  }
  if(time<8)assert(dist2(reader.pos,checkout)>.9,'reader leaves customer room');
  assert.equal(peds.length,32);
 }
 console.log('Inspection wrist gaps',readGap,fruitGap,'fruit',choice,'diner',dinerStool,dinerWindow);
 assert(readGap<.16&&fruitGap<.16);
 assert(choice>6&&dinerStool>4&&dinerWindow>6);
 assert(reader.pos.z>347&&shopper.pos.x>420&&guest.pos.x>295);
`);
// Simulate an empty cart and compare the initial curb population. A
// customer can still approach the purchase point and see SOLD OUT.
run(moduleCode);
run(`
 delete globalThis.PavementPose;
 VerveCommons.booksLeft=()=>0;
 SEED=1337;
 startCity(10.15);
 assert(!visitor(245.217,343.175),'no searching an empty cart');
 assert(!collideWorld(new V3(245.553,.15,342.12),.36));
 assert.equal(peds.length,32);
`);
