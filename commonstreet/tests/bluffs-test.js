// Run with node tests/bluffs-test.js. Exercise the shipped ground index
// and compare it to vertical rays against the streamed Cannon shapes.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const THREE=require('../lib/three.min.js'),ctx=vm.createContext({THREE,console,assert,window:{}});
const run=s=>vm.runInContext(s,ctx);
const fragment=(p,a,b)=>{const s=read(p);run(s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a))));};
run(read('lib/cannon.js')+'\nconst CANNON=window.CANNON;');
for(const f of ['environment/weather','environment/weather-cover','vehicles/phys'])run(read('js/'+f+'.js'));
run(read('js/vehicles/cargen.js').split('const CARGEO=')[0]);
run(`
const weather=new CoastalWeather(70,10),weatherCover=new WeatherCoverMap();physInit();
const CELL=64,N=16,HALF=8,GRADE_PROFILES=[],PARKED=[],STATIC=[],PALMS=[],TREES=[],PROPSPOTS=[],objects=[];
globalThis.CityObjects={place:o=>objects.push(o)};
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
const MAT=new Proxy({}, {get:(target,k)=>target[k]??(target[k]={})});
const pbr=(name,m,o)=>new THREE.MeshStandardMaterial({color:o.color}),lin=h=>new THREE.Color(h);
let tris=0;
function addGeo(m,g){
 assert(m);g.computeBoundingBox();
 for(const v of [...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray()])assert(Number.isFinite(v));
 tris+=(g.index?.count??g.attributes.position.count)/3;
}
`);
fragment('js/core.js','function mergeGeos(','function flushBuckets(');
fragment('js/buildings/access.js','function cellKey(','function lotFace(');
fragment('js/world.js','function plainBox(','/* ---- sign atlas');
fragment('js/streets/street-surface.js','const STREET_TERRAIN','function initPaving(');
fragment('js/streets/street-surface.js','function newTerrain(','function paintedPalmCurb(');
for(const f of ['peninsula','bluffs'])run(read('js/streets/'+f+'.js'));
run(`
for(const k of ['cover','repair','panel','gutter','redCurb'])PAVING[k]={};
assert(Bluffs.reserve({i:13,j:2}));assert(!Bluffs.reserve({i:12,j:2}));assert(!Bluffs.reserve({i:15,j:4}));
assert(Peninsula.blocked(14,2,14,3));assert(!Peninsula.blocked(13,2,13,3));
Bluffs.build();
assert.equal(PARKED.length,11);
const tiles=new Set([...STREET_TERRAIN.values()].flat());
for(const t of tiles)terrainBody(t);
let peakGrade=0;
for(let k=0;k<2;k++){
 for(let x=838.25;x<1018;x+=.5){
  for(const off of [-4.7,-1.8,0,1.8,4.7]){
   const [,y,z]=Bluffs.point(k,x,off);
   assert(Math.abs(y-builtStreetHeight(x,z))<1e-5,'road gap '+[x,y,z]);
   assert(!STATIC.some(b=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1),'blocked road');
   peakGrade=Math.max(peakGrade,Math.abs(y-Bluffs.point(k,x+.1)[1])*10);
   if((x-.25)%6===0&&Math.abs(off)===1.8){
    const hit=new CANNON.RaycastResult();
    PH.w.raycastClosest(new CV(x,22,z),new CV(x,-1,z),{},hit);
    assert(hit.hasHit&&Math.abs(hit.hitPointWorld.y-y)<.001,'wrong tyre height '+[x,y,z]);
   }
  }
 }
 for(const s of [-1,1])for(let n=0;n<10;n++){
  const x=857+n*15.6+s*.55,[,base,z]=Bluffs.point(k,x,s*7.86,.144);
  let last=base;
  for(let i=0;i<80;i++){
   const y=builtStreetHeight(x,z+s*(i+.5)*.05);
   assert(y-last<.19&&y>=last-.001,'bad stair '+[x,z,i,y,last]);last=y;
  }
  assert(last>base+1.3);
 }
}
assert(peakGrade<.25);
for(const k of [0,1]){
 for(const x of [840,904,968])physBox(x,x+48,0,.15,136+k*64,184+k*64);
 for(const hz of [60,30]){
 weather.wetness=hz===30?1:0;weather.snowCover=0;
 const spec=CARSPEC.sport,dir=hz===30?1:-1;
 const start=dir>0?834:1022;
 const car={spec,type:'sport',driver:'player',h:dir*Math.PI/2,hp:spec.hp,max:spec.hp,
  vel:new THREE.Vector3(),pos:new THREE.Vector3(start,0,160+k*64+dir*1.68),speed:3};
 physCarOn(car);
 let peak=0;
 for(let i=0;i<35*hz&&dir*(car.pos.x-start)<186;i++){
  const target=Bluffs.point(k,clamp(car.pos.x+dir*6.5,838,1018),dir*1.68);
  const angle=Math.atan2(dir*6.5,target[2]-car.pos.z)-car.h;
  const steering=clamp(angle*2.05,-1,1);
  physCarControl(car,car.speed<8.6?1:0,steering,false);physStep(1/hz);physCarRead(car);
  peak=Math.max(peak,car.pos.y);
  const offset=Bluffs.point(k,clamp(car.pos.x,838,1018),dir*1.68)[2]-car.pos.z;
  assert(car.upY>.89&&Math.abs(offset)<.82,'car left lane '+[k,dir,car.pos.x,offset]);
 }
 assert(dir*(car.pos.x-start)>=186&&peak>(k?9.5:12));
 physCarOff(car);
 }
}
assert(PROPSPOTS.some(p=>p.type==='bin'));
console.log({tris,peakGrade,tiles:tiles.size,trees:PALMS.length+TREES.length});
`);
