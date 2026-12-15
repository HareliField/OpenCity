// One isolated Pier Beach route. Use the actual pier, foliage shaders,
// terrain, pressure tile and deck fittings without constructing city lots.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=read('index.html'),trial='js/environment/pier-review.js',swell='js/environment/swell-review.js';
assert(html.includes(trial)&&html.indexOf(trial)>html.indexOf(swell));
for(const [hostname,search] of [['example.org','?swell=review'],['localhost','']]){
 const obj=vm.createContext({location:{hostname,search},URLSearchParams});
 vm.runInContext(read(swell)+read(trial),obj);assert(!obj.PierReview);
}
const ctx=vm.createContext({location:{hostname:'localhost',search:'?swell=review&quay=review'},URLSearchParams,THREE,assert,console});
const run=src=>vm.runInContext(src,ctx);
run(`
 const W=1024,HALF=8,CELL=64,COVE={z:838.8},QUALITY={level:2},V3=THREE.Vector3;
 const clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp,srange=(a,b)=>(a+b)/2,spick=a=>a[0];
 const scene=new THREE.Scene(),WATERT={value:0},climateUniforms={},COVER_SHADER='';
 const STATIC=[],PROPSPOTS=[],PALMS=[],MAT={},STREET={materials:{},steps:[]};
 const REFL={uniforms:{},hide:[],waterBounds:[]},TLD={load:()=>new THREE.Texture()};
 const noop=()=>{},pbr=()=>new THREE.MeshStandardMaterial(),lin=v=>new THREE.Color(v);
 const makeWet=m=>m,plainBox=noop,worksBeam=noop,addGeo=noop,topQuad=noop,placeScenery=noop;
 const lighthouse=noop,beachAreas=noop,offshoreCruiser=noop;
 let piles;
 const cyl=(m,x,y,z,r)=>{if(r===.256)piles=m;};
`);
const core=read('js/core.js'),world=read('js/world.js');
run(core.slice(core.indexOf('const WETCODE='),core.indexOf('function makeWet(')));
for(const id of ['environment/weather','environment/weather-cover','environment/microclimate','places/harbor','places/quay-review',
 'buildings/shop-geometry','buildings/suite-interiors','environment/swell-review','environment/pier-review',
 'environment/coast','scenery/city-vegetation'])run(read('js/'+id+'.js'));
run('const weather=new CoastalWeather(172,12,"clear",()=>.5),weatherCover=new WeatherCoverMap();');
run(world.slice(world.indexOf('function beach(){'),world.indexOf('function beachAreas(')));
const game=read('js/game.js');
run(game.slice(0,game.indexOf('function traceBox(')));
run(`
 const cityTerrainReady=true,builtStreetHeight=()=>.15,N=16,blocks=Array.from({length:N*N},()=>({bld:[],residual:[]}));
 const cellKey=(x,z)=>Math.min(N-1,Math.floor(x/CELL))*N+Math.min(N-1,Math.floor(z/CELL));
 const inFreightPort=()=>false,freightGateAt=()=>false,forDoorsNear=noop,collideCove=noop;
 const collideProps=noop,walkVehicleParts=noop,collideGradeRails=noop,collideDoors=noop,sampleGrade=noop;
 const coveFloorAt=(x,z,y,h)=>h,storeyGroundAt=(b,x,z,y,h)=>h,truckFloorAt=(x,z,y,h)=>h,worksFloorAt=(x,z,y,h)=>h;
 const gardenRoofHeight=(x,z,y,h)=>h,mosaicFloorAt=(x,z,h)=>h;
 const pz=W*.42;
 const oceanBuilder=buildCoastalWater;
 buildCoastalWater=()=>sampleBeachRelief();
 buildHarbor=noop;beach();
 const route=STREET.steps.filter(q=>q.z0<pz&&q.z1>pz).sort((a,b)=>a.x0-b.x0);
 const close=(a,b,eps=.00001)=>assert(Math.abs(a-b)<eps,a+' vs '+b);
 for(let i=1;i<route.length;i++){
  assert(Math.abs(route[i-1].x1-route[i].x0)<.002);
  assert(Math.abs(route[i-1].y-route[i].y)<.19);
 }
 assert.equal(route.length,16);close(route.at(-1).x1,W+150);
 assert.equal(CoastalGround.ground({x:1044,z:pz,y:.054}),null);
 assert(PROPSPOTS.some(p=>p.type==='bin'&&Math.abs(p.z-pz)>3));
 assert(PALMS.every(p=>Math.abs(p[1]-pz)>=2.199&&p[2]>=.79&&p[2]<=1.31));
 const fittings=[...BUILDING_FITTINGS.outdoor.values()].flat();
 const boards=fittings.filter(f=>f.id==='pier-board'&&f.x>W+40);
 const support=STATIC.filter(q=>q.y0>=1.33&&q.y0<=1.37);
 assert.equal(boards.length,4*Math.ceil(110/.158));
 for(const b of boards){
  close(b.y+b.dims[1],1.6);
  for(const side of [-1,1]){
   const screw=b.z+side*b.dims[0]*1.25/2.7;
   assert(support.some(q=>screw>=q.z0&&screw<=q.z1),'screw over joist');
  }
 }
 const legs=fittings.filter(f=>f.id==='canvas-deckchair'&&Math.abs(f.z-pz)<4);
 assert.equal(legs.length,2);
 for(const chair of legs){
  assert(chair.farModel);
  for(const x of [-.296,.296])for(const z of [-.39,.4])
   close(chair.y,coastalSandHeight(chair.x+x,chair.z+z),.003);
 }
 const knees=STATIC.filter(s=>s.obb&&s.h===1.38),posts=STATIC.filter(s=>s.radius===.284);
 assert.equal(knees.length,74);assert.equal(posts.length,38);
 for(const p of posts)assert(p.y0<coastalSandHeight(p.x0+.284,p.z0+.284)-.35);
 const routeSolids=STATIC.filter(r=>r.h>.23&&r.z0<pz+1.1&&r.z1>pz-1.1);
 for(let x=1037;x<1173.45;x+=.06){
  const floor=route.find(r=>r.x0<=x&&r.x1>=x);
  assert(floor);
  for(const s of routeSolids)if(!s.walkIgnore&&s.h>floor.y+(s.walkRise??.15))
   assert(x+.36<s.x0||x-.36>s.x1,'route blocked at '+x+' '+JSON.stringify(s));
 }
 indexStatic();
 const at=new V3(1037,.25,pz);
 for(const direction of [1,-1])for(let i=0;i<1700;i++){
  const motion={startX:at.x,startZ:at.z,continuous:true};
  at.x+=direction*.08;
  const hit=collideWorld(at,.36,motion);
  at.y=groundY(at.x,at.z,at.y);
  assert(!hit,'physical walk obstructed at '+at.x+' '+at.y);
 }
 close(at.x,1037);close(at.y,.25);
 for(const side of [-1,1]){
  at.set(1148,1.6,pz+side*3.84);
  assert(collideWorld(at,.36,{startX:1148,startZ:pz+side*3.22,continuous:true}));
  assert(Math.abs(at.z-pz)<3.6&&at.x>1147);
 }
 const cloth=scene.children.filter(m=>m.name==='Pier bathing towel');
 assert.equal(cloth.length,2);assert(cloth.every(m=>m.visible));
 PierReview.tide(.1,{...weather,hour:22},2,{x:1043,z:pz});assert(cloth.every(m=>m.visible));
 PierReview.tide(.1,{...weather,hour:22},2,{x:823,z:pz});assert(cloth.every(m=>!m.visible));
 function shader(m){
  const sh={...THREE.ShaderLib.standard,uniforms:{}};
  m.onBeforeCompile(sh);assert(!sh.fragmentShader.includes('undefined'));return sh;
 }
 const pileShader=shader(piles);
 assert(pileShader.fragmentShader.includes('pileTide')&&/^#define STANDARD/m.test(pileShader.fragmentShader));
 const tree=new THREE.MeshStandardMaterial(),depth=new THREE.MeshDepthMaterial();
 for(const m of [tree,depth]){forestSurface(m,'fronds');assert(shader(m).vertexShader.includes(PierReview.growth));}
 buildSandTiles=noop;globalThis.northBeachSpit=noop;
 const water=shader(oceanBuilder().material);
 assert(water.fragmentShader.includes('quayFrame[4]'));
 for(const key of ['pileShade','pierCover','uMoonLight','fwidth(rayToSky)','inFrame'])assert(water.fragmentShader.includes(key));
 const marks=CoastalGround.newImpressions();
 const observer={x:1084,z:325},shore=(x,z)=>CoastalGround.shoreDistance(x,z,WATERT.value,3);
 const edge=1084-shore(1084,325);
 for(const x of [edge-8,edge-1.9,edge-.21])marks.add(x,325,.5,-1,.93,true);
 for(let i=0;i<350;i++){
  WATERT.value=i/60;
  marks.update(i>60?{x:810,z:420}:observer,1/60,0,shore,16);
 }
 assert.equal(marks.marks.length,2);assert(marks.marks[0].depth<marks.marks[1].depth);
 marks.update({x:edge-8,z:325},.1,0,shore,16);
 assert.equal(marks.uniforms.hasTracks.value,1);assert(marks.data.some(x=>x>10));
 marks.dispose();
 let triangles=0,draws=0;
 scene.traverse(m=>{if(m.isMesh){draws++;triangles+=m.geometry.index?m.geometry.index.count/3:m.geometry.attributes.position.count/3;}});
 console.log('Pier route, guards, supports, chairs, turnover, shadow, wave wash and substrate passed',
  {boards:boards.length,knees:knees.length,posts:posts.length,triangles,draws});
`);
