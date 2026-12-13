// Shipped Ferry Street placement, including both doorway hands and all 24 lots.
// Stub unrelated outdoor art and the furniture streamer, retaining their footprints.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const THREE=require('../lib/three.min.js');
const ctx=vm.createContext({THREE,assert,console}),run=src=>vm.runInContext(src,ctx);
const read=f=>fs.readFileSync(path.join(__dirname,'../js',f+'.js'),'utf8');
const world=read('world'),interiors=read('buildings/interiors');
run(read('buildings/cottage-fittings'));
run(`
 const sample=CottageFittings.exhibit();
 assert.equal(sample.userData.plan.front,'W');assert(sample.children.length>=5);
 const V3=THREE.Vector3;
 sample.updateMatrixWorld(true);
 const ray=(origin,dir)=>new THREE.Raycaster(new V3(...origin),new V3(...dir)).intersectObjects(sample.children,true)[0];
 for(const x of [-3,3])assert.equal(ray([x,6,.83],[0,-1,0]).object.name,'Clay courses');
 for(const s of [-1,1]){
  assert.equal(ray([9*s,1.37,s===1?-2.67:-3.37],[-s,0,0]).object.name,'Glass');
  assert.equal(ray([1.38,1.37,8*s],[0,0,-s]).object.name,'Glass');
 }
 assert(Math.abs(ray([0,1.7,0],[0,-1,0]).point.y-.262)<.0001);
 assert(Math.abs(ray([0,1.7,0],[0,1,0]).point.y-2.944)<.0001);
 const scene=new THREE.Scene(),CELL=64,SW=4,N=16,W=1024;
 const lerp=(a,b,t)=>a+(b-a)*t,clamp=(a,b,c)=>Math.min(c,Math.max(a,b));
 const STREET={steps:[],materials:{glass:{},shopStone:{},mulch:{},wornSlab:{}}},MAT={grass:{},trim:{}},
  STATIC=[],TREES=[],INTERIORS={emitters:[]},ROAD_SECTIONS={local:{parking:0}};
 const makeWet=m=>m,lin=c=>new THREE.Color(c),placeScenery=()=>{},detailFallback=()=>{},toast=()=>{};
 const fixtures=[],StreetFurniture={furnish(lib,id,x,y,z,yaw,opt){
  const [w,h,d]=lib.items[id].size;
  fixtures.push({x0:x-d/2,x1:x+d/2,z0:z-w/2,z1:z+w/2,h:h+y,y0:y,id,x,z,yaw});
 }};
 function makeFixture(){return new THREE.Group();}
 let triangles=0,far=0;
 function addGeo(m,g){
  assert(m);const n=g.index.count/3;
  triangles+=n;if(!g.userData.nearDetail)far+=n;
  for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite));
  for(const i of g.index.array)assert(i<g.attributes.position.count);
  if(m===STREET.materials.glass)assert.equal(n,16);
 }
`);
run(world.slice(world.indexOf('function plainBox('),world.indexOf('function cyl(')));
run(world.slice(world.indexOf('const SIDEANG='),world.indexOf('const PASTEL=')));
run(interiors.slice(interiors.indexOf('function addRoomCollider('),interiors.indexOf('function makeFixture(')));
for(const f of ['buildings/room-furniture','buildings/access','city-services','city-works','scenery/civic-fittings','places/garden-cottages'])run(read(f));
run(`
 CITY_WORKS.m={channel:new THREE.MeshBasicMaterial()};
 function installBusShelter(){}
 const gap=(x,z,c)=>Math.hypot(x-clamp(x,c.x0,c.x1),z-clamp(z,c.z0,c.z1));
 const blocks=[];
 for(const i of [11,12])for(const j of [2,3]){
  const B={i,j,x0:i*64+8,x1:i*64+56,z0:j*64+8,z1:j*64+56,bld:[]};
  blocks.push(B);buildGardenCottages(B);
 }
 assert.equal(GARDENS.houses.length,24);assert.equal(ACCESS.doors.length,24);
 assert.equal(CITY_WORKS.fixtures.length,24);assert.equal(CIVIC.cisterns.length,24);
 assert.equal(fixtures.length,48);assert.equal(INTERIORS.emitters.length,48);
 assert.equal(STREET.steps.length,72);assert.equal(CITY_WORKS.panels.length,72);
 assert(triangles<24*16000);assert(far<24*5100);
 const all=[...blocks.flatMap(b=>b.bld),...fixtures,...STATIC];
 assert.equal(all.filter(c=>c.glass).length,192);
 const seen=new Set();
 for(const [i,r] of GARDENS.houses.entries()){
  const {cx,cz}=r,door=ACCESS.doors[i],s=r.entry.x<cx?1:-1,w=(r.x1-r.x0)/2,d=(r.z1-r.z0)/2;
  seen.add(s+':'+w.toFixed(3));
  const local=all.filter(c=>c.h>.27&&c.y0<2.06&&gap(cx,cz,c)<7.5);
  const tap=CITY_WORKS.fixtures[i],wc=CIVIC.cisterns[i],seat=fixtures[2*i],table=fixtures[2*i+1];
  assert(Math.abs(tap.x-cx-s*1.11+.137)<1e-6);
  assert(Math.abs(wc.x-cx+s*2.71)<1e-6);
  assert(Math.abs(seat.x-cx-s*(w-.69))<1e-6&&seat.yaw===-s*Math.PI/2);
  assert(Math.abs(table.x-cx-s*(w-1.87))<1e-6&&table.z===cz-1.68);
  assert(Math.abs(door.oz-cz+s*1.39)<1e-6);
  assert.equal(gardenRoofHeight(cx,cz,5,0),r.eave+r.rise);
  assert.equal(gardenRoofHeight(cx,cz,.262,.262),.262);
  for(let phase=0;phase<=32;phase++){
   const a=doorwayPose(door,phase/32);
   for(let n=-15;n<=16;n++){
    const x=a.x+Math.cos(a.yaw)*door.w*n/32,z=a.z-Math.sin(a.yaw)*door.w*n/32;
    for(const c of local)if(gap(x,z,c)<=door.thickness/2)assert.fail('swing '+[i,phase,n,JSON.stringify(c)]);
   }
  }
  const open=doorwayPose(door,1);
  function walk(points){
   for(let j=1;j<points.length;j++)for(let step=0;step<=64;step++){
    const x=cx+lerp(points[j-1][0],points[j][0],step/64),z=cz+lerp(points[j-1][1],points[j][1],step/64);
    const a=(x-open.x)*Math.cos(open.yaw)-(z-open.z)*Math.sin(open.yaw);
    const along=clamp(a,-door.w/2,door.w/2);
    assert(Math.hypot(x-open.x-along*Math.cos(open.yaw),z-open.z+along*Math.sin(open.yaw))>.389);
    for(const c of local)if(gap(x,z,c)<.36)assert.fail('route '+[i,x-cx,z-cz,JSON.stringify(c)]);
   }
  }
  const middle=[0,-.33];
  walk([[-s*(w+2),-s*1.39],[-s*1.54,-s*1.39],[-s*1.54,-.33],middle,[s*1.69,-.33],[s*1.69,d-2.12]]);
  walk([middle,[0,-d+1.32],[-s*2.11,-d+1.32],[-s*2.11,-d+1.758],[wc.x-cx,-d+1.758]]);
  for(const p of CITY_WORKS.panels.slice(3*i,3*i+2))walk([middle,[0,p.z-cz],[p.x-cx,p.z-cz]]);
 }
 assert.equal(seen.size,8);
 const [tap,hob]=CITY_WORKS.panels,fixture=CITY_WORKS.fixtures[0],feed=serviceSector(hob.x,hob.z);
 CITY_WORKS.pressure=0;tap.use();assert.equal(fixture.time,0);
 CITY_WORKS.pressure=1;tap.use();assert.equal(fixture.time,3.5);
 for(const hz of [24,30,60]){
  feed.power=false;hob.use();assert.equal(hob.label(),'HEAT KETTLE');
  feed.power=true;hob.use();assert.equal(hob.label(),'TURN HOB OFF');
  feed.power=false;CottageFittings.updateHobs(.13);feed.power=true;
  assert.equal(hob.label(),'HEAT KETTLE');
  hob.use();for(let k=0;k<=30*hz;k++)CottageFittings.updateHobs(1/hz);
  assert.equal(hob.label(),'HEAT KETTLE');
 }
 console.log('24 cottages, both hands, 192 openings, swing and 72 cm routes, pressure and power. Static triangles:',triangles,'without near detail:',far);
`);
