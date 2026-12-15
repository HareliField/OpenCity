// Build the same sand relief, boardwalk steps, public pier, random
// parasols, palms and third-person sweep as the local compact city.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const THREE=require('../lib/three.min.js');
const read=id=>fs.readFileSync(path.join(__dirname,'../js',id+'.js'),'utf8');
const src=read('places/pier-beach'),off={};vm.runInNewContext(src,off);assert(!off.PierBeach);
const noop=()=>{},ink=new Proxy({},{get:(g,k)=>g[k]||noop});
const cx=vm.createContext({THREE,console,URLSearchParams,assert,noop,CompactCity:{width:448},
 location:{hostname:'localhost',search:'?city=compact&swell=review'},document:{createElement:()=>({getContext:()=>ink})}});
const run=source=>vm.runInContext(source,cx);
function part(id,begin,end){
 const text=read(id),i=text.indexOf(begin),j=text.indexOf(end,i+1);
 assert(i>=0&&j>i);run(text.slice(i,j));
}
run(`
 const W=448,HALF=8,CELL=64,COVE={z:262.8},QUALITY={level:2},V3=THREE.Vector3;
 const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp;
 const scene=new THREE.Scene(),WATERT={value:0},camera=new THREE.PerspectiveCamera(55,1.78,.12,2600);
 const STATIC=[],PROPSPOTS=[],PALMS=[],TREES=[],MAT={stone:new THREE.MeshStandardMaterial()},STREET={materials:{},steps:[],lights:[]};
 const REFL={uniforms:{},hide:[],waterBounds:[]},TLD={load:()=>new THREE.Texture()},pbr=()=>new THREE.MeshStandardMaterial();
 const plainBox=noop,worksBeam=noop,topQuad=noop,placeScenery=noop,addGeo=noop,lighthouse=noop,offshoreCruiser=noop,
  cyl=noop,atlasSlot=()=>({}),signQuad=noop,toast=noop;
`);
part('core','let SEED=','const cityInteger=');
for(const id of ['lin','ctex','cvs'])run(read('core').match(new RegExp('^function '+id+'\\(.*$','m'))[0]);
part('core','const WETCODE=','/* ---- post:');
for(const id of ['environment/weather','environment/weather-cover','environment/microclimate','places/harbor',
 'buildings/shop-geometry','buildings/suite-interiors','environment/swell-review','environment/pier-review',
 'environment/coast','scenery/city-vegetation'])run(read(id));
part('environment/atmosphere','const climateUniforms=','let weatherCover=');
part('world','function beach(){','function skyline(');
part('streets/streets','function finishStreetDetails(','function updateStreetLighting(');
run(read('game').split('const los=')[0]);
part('city-works','function worksPanel(','function buildLift(');
part('city-works','function worksAction(','function liftDoorOccupied(');
run(src);
run(`
 const weather=new CoastalWeather(172,12,'clear',()=>.5),weatherCover=new WeatherCoverMap();
 const cityTerrainReady=true,builtStreetHeight=()=>.15,N=16,blocks=Array.from({length:N*N},()=>({bld:[],residual:[]}));
 const cellKey=(x,z)=>Math.min(N-1,Math.floor(x/CELL))*N+Math.min(N-1,Math.floor(z/CELL));
 const inFreightPort=()=>false,freightGateAt=()=>false,forDoorsNear=noop,collideCove=noop;
 const collideProps=noop,walkVehicleParts=noop,collideGradeRails=noop,collideDoors=noop,sampleGrade=noop;
 const coveFloorAt=(x,z,y,h)=>h,storeyGroundAt=(b,x,z,y,h)=>h,truckFloorAt=(x,z,y,h)=>h,worksFloorAt=(x,z,y,h)=>h;
 const gardenRoofHeight=(x,z,y,h)=>h,mosaicFloorAt=(x,z,h)=>h;
 const traceCove=()=>1,ACCESS={grid:new Map()},player={pos:new V3()},CITY_WORKS={panels:[],lifts:[],fixtures:[]};let pressure=1;
 const cityPowerAt=()=>true,pressureAtFixture=()=>pressure;
 const pz=W*.42;
 buildCoastalWater=()=>sampleBeachRelief();
 const section={bounds:{z0:56,z1:227}},i=15,j=15;
 SEED=4242+i*7381+j*7793+i*j*127;
 buildBeachSection(section);
 const old=STATIC.length,boardwalk=STREET.steps.length,root=PierBeach.build();
 assert(root&&root===PierBeach.build());
 const added=STATIC.slice(old);
 finishStreetDetails();indexStatic();
 const near=(actual,expected)=>assert(Math.abs(actual-expected)<.0001,actual+' vs '+expected);
 function land(x,z){
  player.pos.set(x,groundY(x,z),z);
  const result=collideWorld(player.pos,.36);assert(!result,'landing '+[x,z]);
 }
 function walk(x,z,dt=1/30,pace=2.43){
  const start=player.pos.clone(),count=Math.ceil(Math.hypot(x-start.x,z-start.z)/(pace*dt));
  let step=0;
  for(let i=1;i<=count;i++){
   const p=player.pos,old=p.clone();
   p.x=lerp(start.x,x,i/count);p.z=lerp(start.z,z,i/count);
   const hit=collideWorld(p,.36,{dx:p.x-old.x,dz:p.z-old.z,dt,startX:old.x,startZ:old.z});
   assert(!hit,'obstructed '+[p.x,p.y,p.z]);
   p.y=groundY(p.x,p.z,old.y);step=Math.max(step,Math.abs(p.y-old.y));
  }
  assert(step<.319,'riser '+step);
 }
 for(const target of PierBeach.places())land(target.x,target.z);
 land(459.34,85.42);walk(467.28,85.42);
 land(459.34,pz);walk(489.12,pz);near(player.pos.y,1.6);walk(459.34,pz);
 land(459.34,151.58);walk(476.11,151.58);walk(476.11,166.1);walk(485.327,166.1);
 near(player.pos.y,2.284);walk(485.327,163.722);walk(489.719,163.722);
 walk(489.719,168.488);walk(485.327,168.488);walk(485.327,166.1);walk(476.11,166.1);
 near(player.pos.y,.278);
 for(const hz of [24,30,60])for(const speed of [1.42,3.9,6.9]){
  walk(485.327,166.1,1/hz,speed);near(player.pos.y,2.284);
  walk(476.11,166.1,1/hz,speed);near(player.pos.y,.278);
 }
 for(const s of [-1,1]){
  const sock=root.getObjectByName('Pier Beach · striped windsock');
  weather.windX=0;weather.windZ=s*6;weather.gust=6;
  for(let i=0;i<90;i++)PierBeach.tick(1/30,player);
  assert(-Math.sin(sock.rotation.y)*s>.99);
 }

 const f=CITY_WORKS.fixtures[0];land(471.78,157.79);
 const action=()=>worksAction(player.pos);
 assert.equal(action().label,'RINSE FEET');pressure=0;action().fn();assert.equal(f.time,0);
 pressure=1;action().fn();assert.equal(f.time,5);f.stream.visible=true;
 camera.position.copy(player.pos);PierBeach.tick(.13,player);
 assert(f.stream.children[0].instanceMatrix.array.every(Number.isFinite));
 action().fn();assert.equal(f.time,0);
 const storm=new CoastalWeather(172,14,'storm',()=>.37);
 let east=0,edge=Infinity;
 for(const r of added){
  assert(r.x0>=462&&r.x1<=501&&r.z0>=65&&r.z1<=214,'outside '+[r.x0,r.x1,r.z0,r.z1]);
  east=Math.max(east,r.x1);
 }
 for(let s=0;s<=180;s++)for(let v=65;v<=214;v+=2){
  const shore=CoastalGround.shoreDistance(east,v,s,storm.gust);
  assert(shore<0);edge=Math.min(edge,east-shore);
  // An optional water mesh sampler, if loaded, must agree on dry land.
  if(globalThis.CoastalSea){
   const sea=CoastalSea.sample(east,v,s,storm);
   edge=Math.min(edge,sea.edge);assert.equal(sea.depth,0);
  }
 }
 let draws=0,triangles=0;
 root.traverseVisible(m=>{
  if(!m.isMesh)return;
  draws++;triangles+=m.geometry.index.count/3;
  for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite));
 });
 console.log('Three gates, pier, tower round trip, pressure and storm coast passed.',
  {draws,triangles,contacts:added.length,deckPieces:STREET.steps.length-boardwalk,east,edge});
`);
