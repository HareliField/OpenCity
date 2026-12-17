// Real coast, weather interface, terrain, moving bodies, ordinary and swept contacts.
// No city startup, renderer or sound.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
class Loader {
 load(url){
  assert(fs.statSync(path.join(__dirname,'..',url)).size>1000,url);
  return new THREE.Texture();
 }
}
const ctx=vm.createContext({window:{},THREE:{...THREE,TextureLoader:Loader},assert,console});
const run=code=>vm.runInContext(code,ctx);
run(read('lib/cannon.js'));
run(`
 const CANNON=window.CANNON,clamp=THREE.MathUtils.clamp;
 const W=1024,HALF=8,CELL=64,COVE={z:838.8},QUALITY={level:2},ROAD_SECTIONS={local:{parking:0}};
 const player={pos:new THREE.Vector3()},PROPS={active:new Set()},weather={windX:0,windZ:0,gust:0};
 const events=[],commonstreetAgentEvent=(name,data)=>events.push({name,...data});
 globalThis.commonstreetAgentEvent=commonstreetAgentEvent;
 let time=0;
`);
for(const file of ['vehicles/phys','places/harbor','city-works','environment/microclimate','environment/coast','environment/flotation'])
 run(read('js/'+file+'.js'));
const game=read('js/game.js');
run(game.slice(game.indexOf('function physWorld()'),game.indexOf('function refreshPhysicalWorld(')));
run(`
 const STREET={steps:[]},FREIGHT={x0:85,x1:200,z0:1032,z1:1178},southWallSpans=()=>[];
 sampleBeachRelief();
 function setup(x=W+82,z=325,wx=2,wz=.5){
  PROPS.active.clear();events.length=0;time=0;PH.accumulator=0;
  player.pos.set(x,0,z);
  Object.assign(weather,{windX:wx,windZ:wz,gust:Math.hypot(wx,wz)});
  physInit();installWorksPhysics();physWorld();
  const mid=Math.floor((z+HALF)/2);sandTerrainBody({begin:mid-12,end:mid+12});
 }
 function object(t='receiving-carton',x=player.pos.x,z=player.pos.z,y=1){
  const [shape,mass]={
   'receiving-carton':[new CANNON.Box(new CV(.233,.1575,.169)),4.5],
   'sealed-bottle':[new CANNON.Box(new CV(.0335,.105,.0335)),.196],
   'Cup':[new CANNON.Box(new CV(.0375,.053,.038)),.006],
   'Receipt':[new CANNON.Box(new CV(.034,.001,.056)),.001],
   barrel:[new CANNON.Cylinder(.3,.3,.9,10),35],
   ballast:[new CANNON.Box(new CV(.08,.08,.08)),9]
  }[t];
  const body=physDyn(shape,mass,x,y,z),row={t,body};
  body.prop=row;PROPS.active.add(row);return row;
 }
 function tick(dt){time+=dt;physStep(dt);}
 function measure(row,hz=60,seconds=8,stall=false){
  const b=row.body,p=b.position;
  let min=Infinity,max=-Infinity,maxSpin=0,maxSpeed=0,peakTilt=0,minDepth=Infinity,maxDepth=-Infinity;
  for(let i=0;i<hz*seconds;i++){
   tick(stall&&i===Math.floor(hz*.45)?.37:1/hz);
   const sea=CoastalSea.sample(p.x,p.z,time,weather);
   assert(Number.isFinite(p.length()+b.velocity.length()+b.angularVelocity.length()+b.quaternion.w),'finite motion');
   maxSpeed=Math.max(maxSpeed,b.velocity.length());maxSpin=Math.max(maxSpin,b.angularVelocity.length());
   if(time>2){
    peakTilt=Math.max(peakTilt,Math.hypot(b.quaternion.x,b.quaternion.z));
    min=Math.min(min,p.y);max=Math.max(max,p.y);
    minDepth=Math.min(minDepth,p.y-sea.y);maxDepth=Math.max(maxDepth,p.y-sea.y);
   }
  }
  return {x:p.x,y:p.y,z:p.z,min,max,minDepth,maxDepth,maxSpeed,maxSpin,peakTilt,splashes:events.length};
 }
`);
const {setup,object,tick,measure,PH,PROPS,player,weather,events,physBox,physRemove,CANNON}=run(
 '({setup,object,tick,measure,PH,PROPS,player,weather,events,physBox,physRemove,CANNON})');
const {CoastalSea:sea,CoastalFloat:float}=ctx;
function close(actual,expected,tolerance,label){
 assert(Math.abs(actual-expected)<tolerance,label+' '+actual+' vs '+expected);
}
// Low graphics draws wider triangles. Use the matching mesh spacing even
// when no high-detail city is ever built.
const low=vm.createContext({THREE});
vm.runInContext('const W=1024,HALF=8,CELL=64,QUALITY={level:0},clamp=THREE.MathUtils.clamp;',low);
for(const file of ['places/harbor','environment/microclimate','environment/coast'])
 vm.runInContext(read('js/'+file+'.js'),low);
setup();
assert.equal(low.CoastalSea.grid().xs[1],.14);
assert.equal(sea.grid().xs[1],.14);
assert.equal(low.CoastalSea.grid().xs[2],1.75);
assert.equal(sea.grid().xs[2],.95);
for(const field of [low.CoastalSea,sea]){
 const x=1096,z=325,t=3.2;
 const sample=field.sample(x,z,t,weather);
 for(const d of [-.001,.001]){
  close(field.sample(x+d,z,t,weather).y,sample.y+sample.slopeX*d,.000001,'across crest');
  close(field.sample(x,z+d,t,weather).y,sample.y+sample.slopeZ*d,.000001,'along crest');
 }
}
// Check a sheltered, fixed harbor row against the independent analytic swell.
// Check z interpolation against the diagonal joining actual displaced vertices.
const {harbor,xs,zs}=sea.grid();
assert(zs.includes(880)&&zs.includes(879.985)&&xs.length===harbor.length);
for(const t of [0,2.5,40]){
 const z=960,x=harbor[18],a=weather.windX+.001,b=weather.windZ+.001;
 const rise=(.43+.084*weather.gust)*(
  Math.sin(x*.76+t*1.63+Math.sin(z*.082+x*.033)*.86)*.13+
  Math.sin(x*.38+z*.14+t*1.14)*.094+Math.sin(x*.24-z*.17+t*.83)*.063+
  Math.sin((a*x+b*z)*.34/Math.hypot(a,b)-t*1.03)*.046);
 close(sea.sample(x,z,t,weather).y,-.34+.30*rise,1e-9,'protected harbor vertex');
 const vertex=(z,i)=>{
  const edge=1085.4-ctx.CoastalGround.shoreDistance(1085.4,z,t,weather.gust);
  const x=1085.4+xs[i]+(edge-1085.4)*Math.exp(-.16*xs[i]);
  return {x,y:sea.sample(x,z,t,weather).y};
 };
 const tip=vertex(324,0);
 close(tip.y,.0215,.0001,'the leading edge follows the wet sand');
 const A=vertex(324,5),C=vertex(328,6);
 close(sea.sample((A.x+C.x)/2,326,t,weather).y,(A.y+C.y)/2,1e-8,'displaced mesh diagonal');
 for(const x of [1044,1087.8,1090,1099,1128,1201]){
  for(const z of [325,879.983,879.992,880,880.001,968.5]){
   const v=sea.sample(x,z,t,weather);
   assert(Object.values(v).every(Number.isFinite)&&v.depth>=0,'shore and harbor bands');
  }
 }
}
// Cannon's zero-width ray can miss a shared heightfield edge exactly on its
// grid line. Probe both sides and drop actual solids directly over the seam.
for(const shift of [-.001,.001])for(let x=1086+shift;x<=1103;x+=.25){
 const ray=new CANNON.RaycastResult();
 PH.w.raycastClosest(new CANNON.Vec3(x,.9,325),new CANNON.Vec3(x,-3,325),
  {skipBackfaces:true},ray);
 assert(ray.hasHit,'no gap in the sand or submerged foundation');
 close(ray.hitPointWorld.y,sea.sample(x,325,0,weather).bed,.001,'wet sand support');
}
close(sea.sample(1088,325,0,weather).bed,.02,.0001,'walkable lip retained');
close(sea.sample(1102,325,0,weather).bed,-2.42,.0001,'end of sloping bottom');
for(const x of [1090,1092,1094]){
 setup(x,325);
 const load=object('ballast');
 measure(load,24,6);
 const p=load.body.position;
 close(p.y,sea.sample(p.x,p.z,6,weather).bed+.08,.012,'footprint supported on cell seam');
}
let reference;
for(const hz of [24,30,60]){
 setup();const carton=object();
 const result=measure(carton,hz);
 assert.equal(result.splashes,1);
 assert(result.max-result.min>.18&&result.peakTilt>.015&&result.peakTilt<.3,'bob and pitch');
 assert(result.minDepth>.09&&result.maxDepth<.15,'partly submerged dry carton');
 if(reference)for(const k of ['x','y','z'])close(result[k],reference[k],1e-6,'fixed tick at '+hz+' Hz');
 reference=result;
 setup(1106,325,15,5);
 const drop=object();drop.body.velocity.set(6,-23,3);
 const gust=measure(drop,hz,8,true);
 assert.equal(gust.splashes,1);
 assert(gust.minDepth>-.2&&gust.maxDepth<.25&&gust.maxSpin<6&&gust.maxSpeed<26,'stalled frame in a storm');
 console.log(hz+' Hz, carton centre above water (m)',result.minDepth.toFixed(3),result.maxDepth.toFixed(3),
  'storm max spin (rad/s)',gust.maxSpin.toFixed(2));
}
for(const t of ['sealed-bottle','barrel','Cup','Receipt','ballast']){
 setup();const row=object(t);
 const result=measure(row,30,10);
 assert.equal(result.splashes,1);
 if(t==='ballast'){
  close(row.body.position.y,-2.34,.005,'dense body rests on submerged slab');
  assert.equal(row.body.sleepState,CANNON.Body.SLEEPING);
 }else if(t==='Receipt')assert(result.y<-1,'waterlogged paper sinks');
 else{
  assert(result.minDepth>0&&result.minDepth<row.body.boundingRadius,'floating '+t);
  assert(result.maxSpin<9,'bounded spin '+t);
 }
}
for(const speed of [26,70,120]){
 setup(1090,325);
 const row=object('sealed-bottle');row.body.velocity.y=-speed;
 for(let i=0;i<180;i++){
  tick(1/90);
  const p=row.body.position;
  assert(p.y>sea.sample(p.x,p.z,i/90,weather).bed-.006,'no tunnelling through wet sand');
 }
 assert.equal(events.length,1,'one high-speed entry splash');
}
for(const direction of [-1,1]){
 setup(1106,325,0,direction*15);
 const drift=measure(object(),30,8);
 assert(direction*(drift.z-325)>1,'drifts downwind');
}
setup(1085,325,-12,.1);
const stranded=object('receiving-carton',1085,325,.1775);
stranded.body.sleep();
let wet=0;
for(let i=0;i<480;i++){tick(1/60);if(stranded.inWater)wet++;}
assert(wet>10&&wet<450&&stranded.body.position.x<1085,'run-up refloats and beaches a resting package');
close(stranded.body.position.y,.1775,.006,'sand receives the load as water recedes');
assert.equal(events.length,0);
setup(1100,960);
const sunken=object('sealed-bottle',1100,960,-1.8);
sunken.body.sleep();measure(sunken,30,10);
assert(sunken.body.position.y>-.5&&sunken.inWater,'sleeping bottle returns to the surface');
const city=sea.cityContact().uniforms;
assert.equal(city.contactState.value.x,1);
assert.equal(city.contactState.value.y,1,'tapered bottle emits a localized wake');
close(city.bodyCenter.value.x,sunken.body.position.x,.01,'wake follows moving object');
assert.equal(events.length,0,'submerged start is not a drop');
const other=object('receiving-carton',1101,960,.25+.1575);
physBox(1100.5,1101.5,.03,.25,959,961);other.body.sleep();
tick(.05);assert(!other.inWater&&other.body.sleepState===CANNON.Body.SLEEPING,'dry deck top');
player.pos.x-=100;
tick(.05);
assert(!sunken.inWater&&sunken.body.sleepState===CANNON.Body.SLEEPING,'freeze outside streamed region');
assert.equal(city.contactState.value.x,0,'no stale wake when player walks away');
player.pos.x+=100;
tick(.05);
assert(sunken.inWater&&sunken.body.sleepState!==CANNON.Body.SLEEPING,'resume with live water');
for(const clock of [5000,.1,803.5]){
 run('time='+clock);
 Object.assign(weather,{windX:0,windZ:18,gust:18});
 tick(.06);
 assert(sunken.body.velocity.length()<2&&sunken.body.angularVelocity.length()<10,'clock or tide discontinuity');
}
for(const key of ['held','anchored']){
 sunken[key]=true;
 assert(!float.passBarrier(sunken.body));
 float.apply(sunken,1/90,5,weather);
 assert(!sunken.inWater&&sunken.body.force.isZero(),'held or anchored');
 sunken[key]=false;
}
setup(1078,325,19,0);
const dry=object('sealed-bottle',1078,325,.19);
float.apply(dry,1/90,2,weather);assert(!dry.inWater&&dry.body.force.isZero());
float.apply(Object.freeze({t:'other',body:dry.body}),1/90,2,weather);
float.apply(Object.freeze({t:'sealed-bottle',body:dry.body}),1/90,2,undefined);
for(const kind of ['free','solid','fixed']){
 setup(1086,325);const row=object();row.body.velocity.x=14;
 if(kind==='solid')physBox(1087.1,1087.115,0,2,324,326);
 if(kind==='fixed')row.anchored=true;
 for(let i=0;i<15;i++)tick(1/60);
 assert(kind==='free'?row.body.position.x>1089:row.body.position.x<1088,'swept boundary '+kind);
}
// Inspect the isolated Workshop patch using the shipped standard shader chunks.
setup(1095,325);run('physInit();physRemove(PH.ground);');
const floor=sea.floor(1095,325);
const specimen=sea.patch(1095,325,6,5,.25),geo=specimen.water.geometry;
const sh={...THREE.ShaderLib.standard,uniforms:{}};
specimen.water.material.onBeforeCompile(sh);
assert(sh.fragmentShader.includes(sea.swellGLSL)&&!sh.fragmentShader.includes('undefined'));
assert(sh.fragmentShader.includes(sea.contactGLSL)&&specimen.water.material.depthWrite);
const benchRow=object('sealed-bottle',1095.4,324.8,.08);
benchRow.inWater=true;benchRow.sea={fraction:.32,lastSplash:.4};
specimen.update(.5,weather,benchRow);
close(sh.uniforms.bodyCenter.value.x,.4,.0001,'cutaway wake in local coordinates');
close(sh.uniforms.bodyCenter.value.z,-.2,.0001,'cutaway wake z');
assert(sh.uniforms.contactState.value.w>.8,'entry pulse');
assert.equal(city.contactState.value.x,0,'no leaked city wake from the isolated sample');
for(const t of [0,1.2,3000]){
 specimen.update(t,weather);
 assert.equal(sh.uniforms.contactState.value.x,0,'reset clears cutaway wake');
 assert.equal(sh.uniforms.uTime.value,t);
 const points=geo.attributes.position;
 const i=(points.count-1)/2;
 close(points.getY(i),sea.sample(1095,325,t,weather).y,.001,'Workshop contact surface');
 assert(geo.attributes.normal.array.every(Number.isFinite));
}
specimen.dispose();physRemove(floor);
assert(!floor.world);
console.log('Coastal shelf, harbor, fixed-step flotation, high-speed entry, drift, grounding, streaming and Workshop passed.');
