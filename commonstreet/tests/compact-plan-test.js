// Execute the shipping plan, route finder, edge collisions and terrain art.
// The cast and cars are light substitutes here. Verify their appearance in play.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),THREE=require('../lib/three.min.js');
const source=file=>fs.readFileSync(path.join(__dirname,'..','js',file+'.js'),'utf8');
function slice(file,first,last){
 const raw=source(file),a=raw.indexOf(first),b=raw.indexOf(last,a);
 assert(a>=0&&b>a,first);
 return raw.slice(a,b);
}
function plan(hostname,search){
 const ctx=vm.createContext({location:{hostname,search},URLSearchParams});
 vm.runInContext(source('streets/compact-plan'),ctx);
 return ctx;
}
assert.equal(plan('example.com','?city=compact').CompactCity,null);
assert.equal(plan('localhost','?district=verve').CompactCity,null);
const g=plan('127.0.0.1','?city=compact');
const run=code=>vm.runInContext(code,g);
let triangles=0;
function addGeo(mat,geometry){
 assert(mat&&geometry.attributes.position);
 triangles+=(geometry.index||geometry.attributes.position).count/3;
 for(const a of Object.values(geometry.attributes))assert(a.array.every(Number.isFinite));
 geometry.dispose();
}
Object.assign(g,{THREE,addGeo,assert,qp:new URLSearchParams(),STATIC:[],N:16,HALF:8,CELL:64,W:g.CompactCity.width,
 V3:THREE.Vector3,lin:t=>new THREE.Color(t).convertSRGBToLinear(),MAT:{curb:{},stone:{},column:{},darkMetal:{},grass:{map:new THREE.Texture()},
 trim:{},roof:{},roofClay:{},metal:{},corrugated:{},fac:{brick_factory:{},stucco:{},concrete:{}}},
 startForestSpecies:rows=>{assert(rows.length>=18);assert(rows.every(p=>p[4]>0));},
 groundY:()=>0,forDoorsNear(){},nearDriveway:()=>false,trafficEntrySpeed:()=>6,collideWorld:()=>false,
 spawnCar(type,x,z,h,driver){const c={type,pos:{x,z},h,driver};g.cars.push(c);return c;},
 paintCar(){},placePed(){},updProps(){},STREET_START:{z:338},player:{pos:{x:246.12,z:338}},
 pick:a=>a[0],GRADE_ROADS:{routes:[]},clamp:(t,a,b)=>Math.min(b,Math.max(t,a)),
 cellKey:(x,z)=>Math.floor(x/64)*16+Math.floor(z/64),
 blocks:Array.from({length:256},(_,k)=>{
  const i=Math.floor(k/16),j=k%16;
  return {i,j,x0:i*64+8,x1:i*64+56,z0:j*64+8,z1:j*64+56,omitted:!g.CompactCity.block(i,j),bld:[]};
 })});
run(slice('places/harbor','const HARBOR=','function inDockYard'));
run(slice('places/lighthouse','const COVE=','function coveBeaconReview'));
run(source('streets/street-plan'));
run(source('ui/district-test'));
run(slice('world','function setAttrs','function cyl('));
run(slice('game','function indexStatic','function staticPartsBody'));
run(slice('game','function sweepFootprint','function collideWorld'));
run(slice('game','function neighbors','function physWorld'));
run(slice('game','const PAVEMENT_CENTRE','function nearBlock'));
run(slice('streets/city-traffic','const TURN_EXTENT','function pathProgress'));
const d=g.DistrictTest;
assert(d.compact&&d.coast&&d.key==='verve'&&d.lots().length===30);
assert.equal(run('STREET_NAMES.ns[7]'),'Ocean Dr');
assert.equal(run('STREET_NAMES.ew[7]'),'Bay Ave');
assert.equal(d.roadBounds.x1,456);assert.equal(d.bounds.x1,598);
for(const p of d.places())assert(d.inside(p.x,p.z,1.36),p.name);
for(const [x,z] of [[119,72],[180,455.9],[511,302],[592,193],[480,380],[531,388],[NaN,245]])assert(!d.inside(x,z,.5));
for(const [x,z] of [[125,76],[592,188.16],[475,262.8],[480,395],[541,395]])assert(d.inside(x,z,1));
let nodes=0,roads=0;
for(let i=0;i<=16;i++)for(let j=0;j<=16;j++){
 if(!d.node(i,j))continue;
 nodes++;
 const exits=g.neighbors([i,j]);
 assert(exits.length>=2);
 roads+=exits.length;
 for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
  const valid=g.hasApproach(i,j,dx,dz);
  assert.equal(valid,d.node(i-dx,j-dz));
  if(!valid){assert(!g.hasCrossing(i,j,dx,dz));continue;}
  assert(d.road(dx?'ew':'ns',dx?j:i,dx?Math.min(i,i-dx):Math.min(j,j-dz)));
  const a=[i-dx,j-dz],b=[i,j];
  for(const exit of exits)if(exit[0]!==a[0]||exit[1]!==a[1]){
   const m=g.planMovement({a,b},exit);
   for(const p of m.points)assert(d.inside(p.x,p.z,1.25));
  }
 }
}
assert.equal(nodes,42);assert.equal(roads/2,71);
assert.equal(g.junctionControl(2,1),'bend');assert.equal(g.junctionControl(4,5),'signal');
assert.equal(g.junctionControl(7,5),'stop-ew');assert(g.hasCrossing(7,5,0,1));
assert(!g.hasCrossing(2,5,0,1));assert(!g.hasCrossing(4,7,1,0));
d.delimit();g.indexStatic();
for(const p of g.STATIC)assert(p.x0<p.x1&&p.z0<p.z1&&p.y0<p.h);
for(const [startX,startZ,x,z] of [[128,190,115,190],[270,64,270,47],[260,448,260,462],[500,64,500,52]]){
 const p={x,z};
 assert(g.sweepWalk(p,.38,{startX,startZ}));
 assert(d.inside(p.x,p.z,.37));
}
assert(!g.sweepWalk({x:500,z:395},.38,{startX:456,startZ:395}));
for(const mode of ['quiet','walk','busy']){
 g.qp.set('activity',mode);g.cars=[];g.peds=[];
 const life=g.CompactCity.district();life.seed();
 assert.equal(g.cars.filter(c=>c.driver==='ai').length,life.meta.traffic);
 assert.equal(g.peds.length,life.meta.walkers);
 assert(g.cars.length<=32);
 if(mode==='walk'){
  assert.equal(life.meta.walkers,32);
  assert.equal(life.meta.traffic,13);
  assert(!g.cars.some(c=>['hatch','sedan','suv','van'].includes(c.type)));
  assert(g.cars.some(c=>c.driver==='ai'&&Math.abs(c.pos.x-230)<10&&Math.abs(c.pos.z-192)<5));
 }
 for(const c of g.cars){
  assert(d.inside(c.pos.x,c.pos.z,1));
  if(c.ai)assert(d.node(...c.ai.a)&&d.node(...c.ai.b));
 }
}
console.log('Compact city passed. 30 lots, 42 junctions, 71 streets, active seed modes, coast, wall sweeps and',triangles,'perimeter triangles.');
