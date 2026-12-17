// Real room, fixture batches, utility network and contact shapes. No GPU.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js'),read=name=>fs.readFileSync(path.join(__dirname,'..',name+'.js'),'utf8');
const source=name=>read('js/'+name),trial=source('places/hospitality-review');
for(const [hostname,search] of [['example.org','?hospitality=review'],['localhost',''],['127.0.0.1','?hospitality=1']]){
 const ctx={location:{hostname,search},URLSearchParams};
 vm.runInNewContext(trial,ctx);assert.equal(ctx.HospitalityReview,null);
}
const noop=()=>{},labels=new Set(),document={createElement:()=>({getContext:()=>new Proxy(
 {fillText:t=>labels.add(t)},{get:(m,k)=>m[k]||noop})})};
const ctx=vm.createContext({THREE,document,console,window:{},location:{hostname:'127.0.0.1',search:'?hospitality=review'},URLSearchParams,assert,noop});
const run=s=>vm.runInContext(s,ctx);
function region(file,from,to){
 const s=source(file);run(s.slice(s.indexOf(from),s.indexOf(to,s.indexOf(from)+1)));
}
run(read('lib/cannon'));run(trial);
// The optional kitchen is not required to test the full moving clearance.
// A 2 mm obstruction above the rim must survive the sphere rejection too.
{
 const {Body,Vec3,Box}=ctx.window.CANNON;
 const site={X:652.5,y:.17,Z:590,plan:{station:{x:33.5,z:25.7},sink:{z:20.6}}};
 const rev=ctx.HospitalityReview,probe=new Body({mass:.002});
 probe.addShape(new Box(new Vec3(.001,.001,.001)));
 const test=(t1,t2,touch,h,x=0)=>{
  probe.position.set(686+x,site.y+h,site.Z+rev.travel(site.plan,touch));probe.aabbNeedsUpdate=true;
  return rev.blocked(site,t1,t2,[probe]);
 };
 for(const hz of [24,30,60])for(let i=0;i<=5*hz;i++){
  const t=i/hz;
  assert(test(Math.max(0,t-.19),t,t,1.2905,.215));
  assert(!test(t,t+1/hz,t,1.2915,.215));
  assert(!test(t,t+1/hz,t,1.087,.1));
  assert(!test(t,t+.12,t,1.256,.343));
 }
 assert(test(1.4,5,3.2,1.27));assert(test(5,1.4,3.2,1.27));
 probe.collisionResponse=false;assert(!test(0,5,3.2,1.27));
 probe.collisionResponse=true;probe.isTrigger=true;assert(!test(0,5,3.2,1.27));
 console.log('Full pass and above-rim clearance, reverse sweep and grazing contacts passed.');
}
run(`
 const CANNON=window.CANNON,CV=CANNON.Vec3,PH={w:new CANNON.World(),mat:{prop:new CANNON.Material()}},PHYS_GROUP={prop:4};
 const PROPS={active:new Set()},LOWSHADOW=false,V3=THREE.Vector3,clamp=THREE.MathUtils.clamp,scene=new THREE.Scene(),QUALITY={level:0};
 const ROAD_SECTIONS={local:{parking:1}},W=1024,CELL=64,N=16,SW=4,STATIC=[],PALMS=[],TREES=[],PROPSPOTS=[],blocks=[];
 const groundY=()=>.17,traceCove=()=>1,weatherCeilings=[],STREET={materials:{}},MAT={metal:{}};
 const plainBox=noop,facadePlane=noop,addGeo=noop,detailFallback=noop,cyl=noop,placeScenery=noop,weather={hour:12};
 const player={cash:0,hp:60},time=12,toast=s=>last=s;
 const CITY_MACHINES={washers:[]},CIVIC={cisterns:[]};let last;
`);
region('world','const SIDEANG=','const PASTEL=');
region('game','function pushOut(','function indexStatic(');
region('game','function traceBox(','const los=');
region('vehicles/phys','function physRemove(','function physImpulseRadial(');
region('core','function mergeGeos(','function flushBuckets(');
for(const id of ['buildings/access','buildings/interiors','buildings/shop-architecture','buildings/retail-fixtures',
 'scenery/assemblies','scenery/street-furniture','city-works','city-services','places/palm-corner'])run(source(id));
run(`
 const R=HospitalityReview;
 for(const lod of [0,1,2])for(const [variant,mass] of [[R.used,38.65],[R.wiped,38],[1012,40],[0,42]]){
  const t=RetailFixtures.build('diner-table',{variant,lod}),parts=StreetAssembly.describe(t);
  assert.equal(parts.reduce((sum,v)=>sum+v.mass,0),mass);
  assert.equal(!!t.getObjectByName('Used plate'),variant===R.used);
  assert.equal(parts.filter(p=>p.name.startsWith('Breakfast')).length,variant===0?2:variant===1012?1:0);
 }
`);
// A baseline checkout without the separate Palm room cannot exercise that fit-out.
if(!fs.existsSync(path.join(__dirname,'../js/places/palm-hospitality.js'))){
 console.log('Local gate and table fixtures passed. Palm fit-out absent, room review skipped.');
}else{
 run(source('places/palm-hospitality'));
 run(`
 PALM_CORNER.materials={walls:[]};cornerPanel=noop;worksBeam=noop;CITY_WORKS.m={};
 for(let i=0;i<N;i++)for(let j=0;j<N;j++)blocks.push({i,j,bld:[],residual:STATIC});
 buildServiceGraph();updateServiceGraph(1);
 const P=PalmHospitality;
 const close=(a,b)=>Math.abs(a-b)<1e-6;
 for(const kind of ['diner','arcade']){
  const diner=kind==='diner',B=blocks[(diner?10:9)*N+9],spec=CITY_WALKUPS[B.i+',9'];
  const X=diner?652.5:594.7,Z=590,y=.17,r=worksRect(X,diner?690.75:626.75,Z,diner?626:624.1);
  const world=(x,z)=>new V3(X+x,y,Z+z),face=lotFace(r,'S');
  const lit=shopLightingRoom(face.matrix,-face.width/2,face.width/2,16,y,3.92);
  for(const side of ['S','N','W','E'])cornerWall(B,r,side,y,4.09,0,spec);
  furnishCornerShop(B,r,y,spec,lit);
  const site=P.sites.find(p=>p.kind===kind),{plan,s}=site,{bar,station,point,sink}=plan;
  const c=world(point.x,point.z),lot=supplyAt(c.x,c.z),amount=diner?8:4,move=(dt=0,pos=c)=>P.update(dt,pos);
  const action=()=>worksAction(c),stock=()=>site.root.userData.magazine.children[0].count;
  const at=diner?world(bar.x-.73,bar.z-1.04):world(bar.x+.54,bar.z+1.04);
  const supply=()=>worksAction(at);
  assert(supply().label.includes(diner?'TRAYS':'RETURN'));
  for(const q of [c,at])assert(!B.bld.some(b=>b.y0<1.9&&b.h>.4&&pushOut(q.clone(),.42,b)));
  move();assert.equal(stock(),6);
  let triangles=0,draws=0;
  site.root.traverseVisible(o=>{
   if(!o.isMesh)return;
   draws++;triangles+=o.geometry.index.count/3*(o.count||1);
   for(const a of [o.instanceMatrix,...Object.values(o.geometry.attributes)])if(a)assert(a.array.every(Number.isFinite));
  });
  console.log(kind,{draws,triangles});assert(draws<42&&triangles<108000);
  if(diner){
   const row=site.bus,here=new V3(row.x-1.02,y,row.z);
   const clear=()=>worksAction(here);
   StreetFurniture.tick(.3,here.x,here.z,y);
   const old=row.body;
   assert(old&&old.shapes.some(q=>q.assemblyPart.name==='Used plate'));
   old.wakeUp();clear().fn();assert.equal(row.body,old);
   old.sleep();clear().fn();clear().fn();assert(!old.world);
   assert.equal(row.body.mass,38);assert(!row.body.shapes.some(q=>q.assemblyPart.name==='Used plate'));
   for(const dx of [1,6,15,100,1]){
    StreetFurniture.tick(.4,row.x+dx,row.z,y);
    if(dx===100)assert(!row.body);
    else assert(row.visible.meshes.every(m=>m.count<=m.instanceMatrix.count));
   }
   assert.equal(row.body.mass,38);assert.equal(row.variant,R.wiped);
   const obstacle=new CANNON.Body({mass:1,shape:new CANNON.Box(new CV(.03,.1,.0001))});
   obstacle.position.set(X+station.x,y+1.18,Z+sink.z+.14);PH.w.addBody(obstacle);obstacle.aabbNeedsUpdate=true;
   player.cash=40;action().fn();assert.equal(player.cash,40);assert.equal(last,'Clear the pass');
   obstacle.position.z+=1.4;obstacle.aabbNeedsUpdate=true;
   action().fn();move(5);assert(site.blocked);assert.equal(s.elapsed,0);assert.equal(stock(),5);
   obstacle.position.x+=.5;obstacle.aabbNeedsUpdate=true;move(.6);
   assert(close(s.elapsed,.6));assert.equal(site.root.userData.plateHeat.material.emissiveIntensity,1.8);
   PH.w.removeBody(obstacle);move(5);action().fn();move(.5);supply().fn();move();assert.equal(stock(),6);
   for(const hz of [24,30,60]){
    let last=0;
    for(let t=0;t<5.1;t+=t>.5&&t<.6?.24:1/hz){
     const z=R.travel(plan,t);
     assert(z>=last&&z+.253<station.z+.49);last=z;
     assert(B.bld.some(b=>b.x0<X+station.x&&b.x1>X+station.x&&b.z0<=Z+z&&b.z1>=Z+z&&b.h>=y+1.089));
    }
   }
  }
  lot.sector.power=false;player.cash=30;move();action().fn();assert.equal(player.cash,30);
  lot.sector.power=true;player.cash=0;action().fn();assert.equal(last,'Insufficient cash');
  player.cash=160;player.hp=55;lot.pressure=330;
  for(let i=0;i<6;i++){
   action().fn();action().fn();move(.35);assert.equal(stock(),5-i);
   const paid=player.cash;assert.equal(paid,160-(i+1)*amount);
   const root=site.root;lot.sector.power=false;move(.3);assert.equal(root.userData.lamp.emissiveIntensity,0);
   move(4,new V3(10,0,10));assert(!root.parent&&site.root===null);assert.equal(s.elapsed,.35);
   QUALITY.level=i%2?2:0;lot.sector.power=true;move();
   if(!diner){
    lot.pressure=0;move(2);assert.equal(s.elapsed,.35);assert(!site.root.userData.flow.visible);
    lot.pressure=330;
   }
   move(6);assert(s.ready&&site.root.userData.tray.visible);assert.equal(stock(),5-i);
   if(diner)assert(close(site.root.userData.tray.position.z,station.z+.205));
   action().fn();action().fn();move(.5);assert.equal(player.cash,paid);assert(!s.paid);
   assert.equal(player.hp,Math.min(100,55+(i+1)*(diner?15:5)));
  }
  const paid=player.cash;action().fn();assert.equal(player.cash,paid);
  supply().fn();move();assert.equal(stock(),diner?6:1);
  if(!diner){for(let i=0;i<8;i++)supply().fn();assert.equal(site.stock,6);assert.equal(site.returns,0);}
 }
 `);
 assert(labels.has('CUP RETURN'));
 console.log('Local gate, table contacts, blocked pass, payment, stock, recovery and pressure passed.');
}
