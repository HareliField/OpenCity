/* Two real six-house blocks, their doors and kitchens, street approaches,
 * service demand and common courts. No renderer, audio or network. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3,noop=()=>{};
const read=f=>fs.readFileSync(path.join(__dirname,'../js',f+'.js'),'utf8');
const labels=[],events=[],ink=new Proxy({fillText:t=>labels.push(t)},{get:(o,k)=>o[k]||noop});
const document={createElement:()=>({getContext:()=>ink})};
const file=read('places/ferry-courts'),off={};vm.runInNewContext(file,off);assert.equal(off.FerryCourts,undefined);
const ctx=vm.createContext({THREE,document,events,console,assert,noop,CompactCity:{width:448}});
const run=src=>vm.runInContext(src,ctx);
function part(file,start,end){
 const s=read(file),a=s.indexOf(start),b=s.indexOf(end,a+1);
 assert(a>=0&&b>a,file+' '+start);return s.slice(a,b);
}
run(read('buildings/shop-geometry'));
run(read('buildings/cottage-fittings'));
run(`
 const V3=THREE.Vector3,scene=new THREE.Scene(),CELL=64,SW=4,N=16,W=448,QUALITY={level:2};
 const weather={daylight:.79,rain:0,gust:3.2},player={pos:new V3(160,.15,224)};
 const lerp=THREE.MathUtils.lerp,clamp=THREE.MathUtils.clamp;
 const STREET={steps:[],materials:{glass:{},shopStone:{},mulch:{},wornSlab:{}}},MAT={grass:{},trim:{}},
  STATIC=[],TREES=[],INTERIORS={emitters:[]},ROAD_SECTIONS={local:{parking:0}};
 const makeWet=m=>m,placeScenery=noop,detailFallback=noop,toast=noop,rayWorld=()=>1,addGeo=noop,cyl=noop,
  groundY=()=>.15,StreetFurniture={furnish:noop},makeFixture=()=>new THREE.Group();
 globalThis.commonstreetAgentEvent=(name,data)=>events.push({name,...data});
`);
for(const id of ['cvs','ctex','lin'])run(read('core').match(new RegExp('^function '+id+'\\(.*$','m'))[0]);
run(part('world','function plainBox(','function cyl('));
run(part('world','const SIDEANG=','const PASTEL='));
run(part('buildings/interiors','function addRoomCollider(','function makeFixture('));
for(const name of ['buildings/room-furniture','buildings/access','city-services','city-works','scenery/civic-fittings','places/garden-cottages'])run(read(name));
run(part('game','function pushOut(','function indexStatic('));
run(file);
const {scene,blocks,player,weather,ACCESS,STREET,CITY_WORKS,GARDENS,CIVIC,serviceSector,worksAction,pushOut,doorwayPose}=run(`
 CITY_WORKS.m={channel:new THREE.MeshBasicMaterial()};
 const blocks=[];
 for(const j of [3,5]){
  const B={i:2,j,x0:136,x1:184,z0:j*64+8,z1:j*64+56,bld:[]};
  blocks.push(B);buildGardenCottages(B);
  B.before=B.bld.length;B.root=FerryCourts.build(B);
 }
 ({scene,blocks,player,weather,ACCESS,STREET,CITY_WORKS,GARDENS,CIVIC,serviceSector,worksAction,pushOut,doorwayPose})
`);
const study=ctx.FerryCourts,stops=study.places();
// Both locations have a rinse fixture. The controller resolves a place by
// its ID before looking at position, so those IDs cannot be shared.
run(read('places/pier-beach'));
const both=[...stops,...ctx.PierBeach.places()].map(p=>p.id);
assert.equal(new Set(both).size,both.length);
assert(both.includes('town-rinse')&&both.includes('town-wash-bench'));
const at=id=>{const p=stops.find(q=>q.id==='town-'+id);return new V(p.x,.15,p.z);};
const tick=(dt=1/30)=>study.tick(dt,player);
function checkPoint(x,z,r,why){
 for(const B of blocks)for(const box of B.bld.slice(B.before)){
  if(box.h<.291||box.y0>1.96)continue;
  if(pushOut(new V(x,.15,z),r,box))assert.fail(why+' '+[x,z]+' '+JSON.stringify(box));
 }
}
assert.equal(ACCESS.doors.length,12);assert.equal(GARDENS.houses.length,12);
assert.equal(CIVIC.cisterns.length,12);assert.equal(STREET.steps.length,36);
assert.equal(CITY_WORKS.panels.length,39);assert.equal(CITY_WORKS.fixtures.length,14);
for(const B of blocks){
 assert(B.root&&B.root.parent===scene);assert.equal(study.build(B),undefined);
 const mid=(B.z0+B.z1)/2;
 for(const x of [159.82,160.18])for(let i=-238;i<=238;i++)checkPoint(x,mid+i*.1,.36,'gate');
 for(let i=-220;i<=220;i++)for(const side of [-1,1]){
  checkPoint(160+side*22.3,mid+i*.1,.432,'street');
  checkPoint(160+i*.1,mid+side*22.3,.432,'street');
 }
 player.pos.set(160,.15,mid);tick();assert(B.root.visible);
 let draws=0,triangles=0;
 B.root.traverseVisible(m=>{
  if(!m.isMesh)return;
  for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite));
  draws++;triangles+=m.geometry.index.count/3*(m.count??1);
 });
 console.log(B.root.name,{draws,triangles,contacts:B.bld.length-B.before});
}
for(const [i,h] of GARDENS.houses.entries()){
 const door=ACCESS.doors[i],sign=Math.sign(h.cx-160);
 for(let k=0;k<130;k++)checkPoint(160+(h.entry.x-160)*k/129,h.entry.z,.46,'stone path');
 for(let k=0;k<=32;k++){
  const a=doorwayPose(door,k/32);
  for(let i=-4;i<=4;i++)checkPoint(a.x+i*door.w/8*Math.cos(a.yaw),a.z-i*door.w/8*Math.sin(a.yaw),.052,'open door');
 }
 for(let k=0;k<=50;k++)checkPoint(h.entry.x+sign*.041*k,h.entry.z,.36,'house');
}
for(const p of stops)checkPoint(p.x,p.z,.364,p.id);
const irrigation=()=>worksAction(at('herbs')),line=()=>worksAction(at('laundry-line')),sink=()=>worksAction(at('wash-bench'));
assert.equal(irrigation().label,'WATER HERBS');
const fixture=CITY_WORKS.fixtures.find(f=>f.stream.name.startsWith('Irrigation'));
CITY_WORKS.pressure=0;irrigation().fn();assert.equal(fixture.time,0);
CITY_WORKS.pressure=1;irrigation().fn();assert.equal(fixture.time,7);
assert.equal(irrigation().label,'CLOSE VALVE');
player.pos.copy(at('herbs'));fixture.stream.visible=true;tick(.19);
assert(fixture.stream.children[0].instanceMatrix.array.every(Number.isFinite));
irrigation().fn();assert(!fixture.time);
assert.equal(sink().label,'RUN BASIN TAP');
sink().fn();assert.equal(CITY_WORKS.fixtures.at(-1).time,3.5);
player.pos.copy(at('laundry-line'));
const trolley=blocks[1].root.getObjectByName('Carrier 0'),cloth=trolley.children.find(m=>m.name==='Towel 1');
const power=serviceSector(155.928,350.268);
for(const hz of [24,30,60]){
 tick();const z=trolley.position.z;
 assert.equal(line().label,'BRING WASH IN');line().fn();
 for(let i=0;i<hz;i++)tick(1/hz);
 const mid=trolley.position.z;assert(mid>z+.22);
 power.power=false;assert.equal(line().label,'LINE OFFLINE');tick(.31);
 assert.equal(trolley.position.z,mid);
 power.power=true;line().fn();assert.equal(line().label,'RESUME LINE');tick(.11);
 assert.equal(trolley.position.z,mid);line().fn();
 for(let i=0;i<hz*8;i++)tick(1/hz);
 assert.equal(line().label,'SEND WASH OUT');assert(trolley.position.z>z+3.25);
 const p=cloth.geometry.attributes.position,before=p.array.slice();
 weather.gust=16;weather.rain=1;tick(.23);assert.notDeepEqual(p.array,before);
 assert(p.array.every(Number.isFinite));line().fn();
 for(let i=0;i<hz*8;i++)tick(1/hz);
 assert.equal(trolley.position.z,z);
}
player.pos.set(416,0,273);tick();assert(blocks.every(B=>!B.root.visible));
console.log('Twelve thresholds, kitchen approaches, gate clearance, pressure and drying line passed.');
