// Measure the actual last-lot random stream and the keeper path in both
// city builds. Suppress artwork and services unrelated to the beach walk.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=name=>fs.readFileSync(path.join(__dirname,'..','js',name+'.js'),'utf8');
const source=read('scenery/planting-review');
for(const [hostname,search] of [['example.org','?planting=review'],['localhost','?planting=1'],['127.0.0.1','']]){
 const gate={location:{hostname,search},URLSearchParams};
 vm.runInNewContext(source,gate);assert.equal(gate.PlantingReview,null);
}
const ctx=vm.createContext({THREE,URLSearchParams,location:{hostname:'[::1]',search:'?planting=review'},assert,console});
const run=s=>vm.runInContext(s,ctx);
const part=(file,from,to)=>{
 const src=read(file),a=src.indexOf(from),b=src.indexOf(to,a+1);
 assert(a>=0&&b>a,file+' '+from);return src.slice(a,b);
};
run(part('core','const clamp=','const isMobile='));
run(part('world','const blocks=[]','const SIDEANG='));
run(part('world','function streetProps(','function beachAreas('));
run(part('places/harbor','const HARBOR=','};')+'};');
run(read('places/lighthouse').match(/^const COVE=.*$/m)[0]);
run(part('environment/coast','const COAST_EDGE=','function buildSandTiles('));
run(read('streets/streets'));
run(part('game','function pushOut(','function indexStatic('));
run(part('game','function sweepFootprint(','return best;')+'return best;}');
run(source);
run(`
 const noop=()=>{},scene={add:noop},lin=n=>new THREE.Color(n),MAT={},pbr=noop,makeWet=noop,frames=[],pads=[],plainBox=(...q)=>frames.push(q),topQuad=(...q)=>pads.push(q),worksBeam=noop,cyl=noop;
 const addGeo=noop,registerDeckBoards=noop,pierPileMaterial=noop,placeScenery=noop,shadeStructure=noop;
 const beachUmbrella=noop,beachTowel=noop,beachChair=noop,beachAreas=noop;
 const buildHarbor=noop,buildCoastalWater=noop,offshoreCruiser=noop;
 function lighthouse(){
  const {x,z}=COVE;
  ${read('places/lighthouse').match(/^ const path=\{x0:W\+HALF.*$/m)[0]}
  STREET.steps.push(path);
 }
 sampleBeachRelief();
 const review=PlantingReview;
 function sample(cape,enabled,seed){
  globalThis.PlantingReview=enabled?review:null;
  for(const a of [LAMPS,PROPSPOTS,PALMS,STATIC,STREET.lights,STREET.steps])a.length=0;
  const i=N-1,j=N-1;
  ${read('main').match(/SEED=4242\+i\*7381[^;]*;/)[0]}
  if(seed)SEED=seed;
  if(!cape)streetProps({i,j,x0:968,x1:1016,z0:968,z1:1016});
  buildBeachSection(cape?{bounds:{z0:12*CELL-HALF,z1:14*CELL+HALF}}:null);
  const path=STREET.steps.find(s=>s.z0<COVE.z&&s.z1>COVE.z&&s.x1>COVE.x-6);
  const rails=STATIC.filter(s=>s.x0>1037&&s.x1<1039);
  assert(rails.some(s=>s.z1===832)&&rails.some(s=>s.z0===846));
  const before=STATIC.length,prev=SEED;
  finishStreetDetails();
  assert.equal(SEED,prev);
  const trunks=STATIC.slice(before);
  assert.equal(trunks.length,PALMS.length);
  let span=path.z1-path.z0,hit=false;
  for(const [k,r] of trunks.entries()){
   const [x,z]=PALMS[k];
   assert(Math.abs((r.x0+r.x1)*.5-x)<1e-6&&Math.abs((r.z0+r.z1)*.5-z)<1e-6);
   if(r.x1<path.x0||r.x0>path.x1)continue;
   span=Math.min(span,z<COVE.z?path.z1-r.z1:r.z0-path.z0);
   for(const d of [-1,1])for(const line of [COVE.z,path.z0+.36,path.z1-.36]){
    const start=d>0?1035.4:1052,dx=d*16.6;
    if(sweepFootprint(start,line,dx,0,.36,x,z,(r.x1-r.x0)/2,(r.z1-r.z0)/2))hit=true;
   }
  }
  const nearest=PALMS.reduce((a,b)=>Math.abs(b[1]-COVE.z)<Math.abs(a[1]-COVE.z)?b:a);
  return {span,hit,nearest,row:PALMS.filter(p=>p[1]>760),seed:SEED};
 }
 const city=sample(false,false),cape=sample(true,false);
 console.log('Original clear spans (m)',city.span,cape.span);
 assert(city.hit&&city.span<2.85);
 assert(!cape.hit&&cape.span>2.959);
 const fixed=sample(false,true),test=sample(true,true);
 assert.equal(fixed.seed,city.seed);assert.equal(test.seed,cape.seed);
 assert.equal(fixed.row.length,10);
 for(const s of [fixed,test]){
  assert(!s.hit&&s.span>2.959);
  assert.deepEqual(s.row,fixed.row);
 }
 for(const seed of [1,37,301,23779,42993,301159]){
  for(const district of [true,false]){
   const q=sample(district,true,seed);
   assert.deepEqual(q.row,fixed.row);
   assert(!q.hit&&q.span>2.959);
  }
 }
 console.log('Keeper path full city and cape (m)',fixed.span,test.span,'closest palm',fixed.nearest);
`);
run(read('streets/street-plan'));
run(read('streets/street-surface'));
run(part('game','function blockOf(','function groundY('));
run(`
 const groundY=builtStreetHeight,STREET_OPENINGS=[];
 const cellKey=(x,z)=>Math.floor(x/CELL)*N+Math.floor(z/CELL),registerPavementField=noop;
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){
  const b={i,j,x0:i*CELL+HALF,x1:(i+1)*CELL-HALF,z0:j*CELL+HALF,z1:(j+1)*CELL-HALF,bld:[],dist:districtOf(i,j)};
  blocks.push(b);
 }
 const strip=blocks.filter(b=>(b.i===3||b.i===4)&&b.j===5);
 for(const b of strip)buildSidewalk(b);
 function row(active){
  globalThis.PlantingReview=active?review:null;
  for(const a of [TREES,PALMS,STATIC,frames,pads,STREET.lights])a.length=0;
  for(const b of strip){
   const {i,j}=b;
   ${read('main').match(/SEED=4242\+i\*7381[^;]*;/)[0]}
   streetProps(b);
  }
  finishStreetDetails();
  return STATIC.map(r=>({...r}));
 }
 const old=row(false);
 assert.deepEqual(row(true),old,'preserve the complete actor and vehicle footprint set');
 const selected=TREES.filter(p=>review.seats.has(p));
 assert.equal(selected.length,4);
 const fitted=pads.filter(q=>q[0]?.name?.startsWith('Sycamore'));
 assert.equal(fitted.length,4);
 for(const tree of selected){
  const [x,z]=tree,seat=review.seats.get(tree),r=seat.r+.024;
  assert(x+r<248||x-r>264);
  assert(Math.abs(seat.base-groundY(x,z)-.0016)<1e-6);
  for(const angle of [0,.53,1.32])for(let k=-10;k<=10;k++){
   const t=r*k*.1;
   assert(Math.abs(groundY(x+Math.cos(angle)*t,z+Math.sin(angle)*t)-.15)<1e-6);
  }
  const frame=frames.filter(q=>q[1]>=x-r-.001&&q[2]<=x+r+.001&&q[5]>=z-r-.001&&q[6]<=z+r+.001);
  assert.equal(frame.length,4);
  assert(frame.every(q=>Math.abs(q[4]-.156)<1e-6&&Math.abs(q[3]-.15)<1e-6));
 }
 const west=strip[0],area={x0:246,x1:247,z0:343,z1:344,h:2.8};
 function reject(z){
  const tree=[246.5,z,1],before=pads.length;
  assert(review.fit(tree,west,STREET.materials));
  assert.equal(review.seats.get(tree),null);assert.equal(pads.length,before);
 }
 west.bld.push(area);reject(343);west.bld.pop();
 STREET_OPENINGS.push(area);reject(343);STREET_OPENINGS.pop();
 DRIVEWAYS.set(drivewayKey('ns',4,5),[{center:23,half:1,side:-1}]);reject(343);DRIVEWAYS.clear();
 reject(328.4);
 console.log('Fitted Verve wells',selected.map(t=>[t[0],t[1]]));
`);
// Exercise wet, dry and wind bindings with the shared weather clock. This
// checks the injected shader sources and inputs, not GPU compilation.
run(read('environment/weather'));
run(read('environment/weather-cover'));
run(read('environment/microclimate'));
run(part('core','const WETCODE=','function makeWet('));
run(part('environment/atmosphere','const climateUniforms=','let weatherCover='));
run(read('scenery/urban-planting'));
run(read('scenery/city-vegetation'));
run(`
 const WATERT={value:0};
 function shader(m,depth=false){
  const {vertexShader,fragmentShader}=THREE.ShaderLib[depth?'depth':'standard'];
  const sh={uniforms:{},vertexShader,fragmentShader};
  m.onBeforeCompile(sh);
  assert(!/undefined|NaN/.test(sh.vertexShader+sh.fragmentShader));
  return sh;
 }
 const earth=shader(fitted[0][0]);
 assert(earth.fragmentShader.includes('uShadedSoil*.84'));
 assert(earth.fragmentShader.includes('coverHeight(soilXZ)'));
 for(const name of ['uShadedSoil','uSnowCover','uWetness','uCover'])assert.equal(earth.uniforms[name],climateUniforms[name]);
 for(const kind of ['plane','leaves','palm','fronds']){
  const map=kind==='fronds'?new THREE.Texture():null;
  const m=new THREE.MeshStandardMaterial({map}),depth=new THREE.MeshDepthMaterial({map});
  forestSurface(m,kind);forestSurface(depth,kind);
  const sh=shader(m),z=shader(depth,true);
  const motion=s=>s.vertexShader.slice(s.vertexShader.indexOf('vec3 az='),s.vertexShader.indexOf('#include <morphtarget_vertex>'));
  assert.equal(motion(sh),motion(z));
  assert(motion(sh).includes('float gust=')&&motion(z).includes('vec2 retreat='));
  assert.equal(sh.uniforms.uWind,climateUniforms.uWind);
  assert.equal(z.uniforms.treeTime,WATERT);
  if(map){
   const cuts=s=>s.fragmentShader.match(/float span=abs.+?#include <alphatest_fragment>/s)?.[0];
   assert(cuts(sh)?.includes('fwidth(blade)'));
   assert.equal(cuts(sh),cuts(z));
   assert(z.vertexShader.includes('vCoveFan=vec2('));
   const near=new THREE.MeshStandardMaterial();
   forestSurface(near,kind);
   assert(!shader(near).vertexShader.includes('vCoveFan'));
  }
  globalThis.PlantingReview=null;
  assert(!motion(shader(m)).includes('float gust='));
  globalThis.PlantingReview=review;
 }
 const w0=[];
 for(const hz of [24,30,60]){
  const u=climateUniforms,w=new CoastalWeather(172,12,'clear',()=>.5);
  const bind=()=>{${part('environment/atmosphere','u.uWind.value.set','scene.fog.density=')}};
  bind();assert.equal(earth.uniforms.uWetness.value,0);
  w.setFront('storm',true);
  for(let i=0;i<20*hz;i++){
   w.advance(1/hz);bind();
   assert(Number.isFinite(u.uWind.value.length())&&u.uWind.value.length()<=25);
  }
  w.advance(.37);bind();
  assert(earth.uniforms.uShadedSoil.value>.15&&earth.uniforms.uWetness.value>.4);
  w.setFront('clear',true);
  for(let i=0;i<30*hz;i++)w.advance(1/hz);
  bind();
  assert(earth.uniforms.uShadedSoil.value>earth.uniforms.uWetness.value);
  const state=[w.wetness,w.shadedSoilWater,w.windX,w.windZ];
  if(!w0.length)w0.push(...state);
  else state.forEach((v,i)=>assert(Math.abs(v-w0[i])<.001));
 }
 console.log('Shelter, moisture and wind bindings passed at 24, 30 and 60 Hz with a 370 ms stall.');
`);
