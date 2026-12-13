// One terrain cell at a time, using the shipped climate, terrain and Three shaders.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const textures=[];
class Loader {
 load(url){
  assert(fs.statSync(path.join(__dirname,'..',url)).size>1000,url);
  const t=new THREE.Texture();textures.push(t);return t;
 }
}
const context=vm.createContext({THREE:{...THREE,TextureLoader:Loader},console,assert,window:{}});
const run=src=>vm.runInContext(src,context);
const script=file=>run(read('js/'+file+'.js'));
const shader=mat=>{
 const sh={...THREE.ShaderLib.standard,uniforms:{}};
 mat.onBeforeCompile(sh);
 assert(!sh.fragmentShader.includes('undefined'));
 assert(!sh.vertexShader.includes('undefined'));
 return sh;
};
script('environment/microclimate');
const G=context.CoastalGround;
let wetRoots;
for(const variant of [0,1,2]){
 const e=G.exhibit(variant);
 assert.equal(e.root.children.length,3);
 const [field,bank,detail]=e.root.children;
 const sh=shader(field.material);
 const sides=bank.geometry.index.array;
 for(let i=0;i<sides.length;i+=3)
  assert([0,1,2].some(j=>bank.geometry.attributes.position.getY(sides[i+j])<-.1),'avoid a second coplanar lid');
 assert(sh.fragmentShader.includes('pressureAt(printPoint)'));
 assert(sh.fragmentShader.includes('textureCubeUV(envMap,reflect('));
 assert.equal(sh.fragmentShader.includes('shoreLine('),variant===0);
 assert.equal(sh.uniforms.uWetness.value>0,variant===1);
 const map=sh.uniforms.trackMap.value;
 assert.equal(map.image.data.length,1024*1024);
 assert(sh.uniforms.hasTracks.value>30);
 assert(map.image.data.some((v,i)=>i%4===0&&v>65));
 assert(map.image.data.some((v,i)=>i%4===1&&v>40));
 if(variant){
  const blades=shader(detail.material);
  assert(detail.isInstancedMesh&&detail.count>90);
  const roots=detail.instanceMatrix.array.slice(0,detail.count*16);
  if(variant===1)wetRoots=roots;
  else assert.deepEqual(roots,wetRoots,'a shower must not replant the verge');
  assert.equal(blades.uniforms.trackMap.value,map);
  assert(blades.vertexShader.includes('bladeRoot'));
  const {position,bladeRoot}=detail.geometry.attributes;
  assert.equal(position.count,bladeRoot.count);
  for(let i=0;i<position.count;i+=4){
   assert.equal(position.getY(i),bladeRoot.getY(i));
   assert(position.getY(i+3)>bladeRoot.getY(i+3));
  }
 }else{
  const water=shader(detail.material);
  assert(water.vertexShader.includes('shoreLine('));
  assert(water.fragmentShader.includes('foamEdge(sampleP.xy')&&water.fragmentShader.includes('rippleSlope(sampleP.xy'));
 }
 const triangles=e.root.children.reduce((sum,m)=>sum+m.geometry.index.count/3*(m.isInstancedMesh?m.count:1),0);
 let n=sh.uniforms.hasTracks.value;
 for(let i=0;i<720;i++){
  e.update(i%100===90?.22:1/60);
  assert(sh.uniforms.hasTracks.value<=n,'no pop-in during washout');
  n=sh.uniforms.hasTracks.value;
  if(!variant&&i===460)assert(n<39&&n>=33,'incoming swash must erase a print while dry tread remains');
 }
 for(let i=0;i<(!variant?136:29);i++)e.update(.25);
 assert.equal(sh.uniforms.hasTracks.value,0,'full erosion before the next pass');
 for(let i=0;i<12;i++)e.update(.25);
 assert(sh.uniforms.hasTracks.value>0&&sh.uniforms.hasTracks.value<=6,'new walker crosses one step at a time');
 let disposed=0;
 for(const t of [map,...textures])t.addEventListener('dispose',()=>disposed++);
 e.dispose();assert.equal(disposed,textures.length+1);
 textures.length=0;
 console.log('Workshop',variant,{triangles,draws:e.root.children.length,textureBytes:map.image.data.byteLength});
}
script('environment/weather');
script('environment/weather-cover');
run(`
 const W=1024,HALF=8,CELL=64,SW=4,N=16,WATERT={value:0};
 const V3=THREE.Vector3,REFL={uniforms:{}};
 const pbr=()=>new THREE.MeshStandardMaterial({map:new THREE.Texture()});
 const weather=new CoastalWeather(172,12,'clear',()=>.35),weatherCover=new WeatherCoverMap();
 const player={pos:new THREE.Vector3(850,.15,676),yaw:0,pace:3.5,hp:100};
 const COVE={z:838.8},clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
 const blocks=Array.from({length:N*N},(_,index)=>{
  const i=Math.floor(index/N),j=index%N;
  return {i,j,park:i===13&&j===10||i===0&&j===4,x0:i*64+8,x1:i*64+56,z0:j*64+8,z1:j*64+56};
 });
`);
const game=read('js/game.js');
run(game.slice(game.indexOf('function blockOf('),game.indexOf('function groundY(')));
const core=read('js/core.js'),sky=read('js/environment/atmosphere.js');
run(core.slice(core.indexOf('const WETCODE='),core.indexOf('function makeWet(')));
run(sky.slice(sky.indexOf('const climateUniforms='),sky.indexOf('let weatherCover=')));
script('places/harbor');script('environment/coast');
script('scenery/city-vegetation');
run('sampleBeachRelief()');
const {weather:w,weatherCover:map,player,WATERT:clock}=run('({weather,weatherCover,player,WATERT})');
const near=G.nearVerge();
const placements=()=>{
 const a=near.mesh.instanceMatrix.array,roots=new Map();
 for(let i=0;i<near.mesh.count;i++){
  const m=a.slice(i*16,(i+1)*16);
  roots.set([m[12],m[14]].join(','),m);
 }
 return roots;
};
near.update(player.pos);
const current=placements();
assert(near.mesh.visible&&current.size>300&&current.size<=1600);
near.update({x:851,y:.15,z:676});
let shared=0;
for(const [key,pose] of placements())if(current.has(key)){
 assert.deepEqual(current.get(key),pose);shared++;
}
assert(shared>current.size*.65);
near.update({x:230,y:.15,z:225});assert(!near.mesh.visible);
near.update({x:32,y:.15,z:300});
for(const m of placements().values())assert(Math.abs(m[12]-32)>=1.5);
near.update(player.pos);assert.deepEqual(current,placements());
console.log('Near verge',current.size,'clumps in one draw,',shared,'unchanged after moving one metre');
G.drain(16.4,7.72);G.stampDrains(map);
assert(map.drainAt(16.4,7.72)>.99&&map.drainAt(17.3,7.72)>.5);
assert.equal(map.drainAt(21,7.72),0);
map.stamp({x0:13,x1:20,z0:4,z1:10,h:4});
assert.equal(map.heightAt(16.4,7.72),4);
assert(map.drainAt(16.4,7.72)>.99);
const air=G.air({x:16,y:0,z:8});
assert(!air.exposed&&air.wind<w.gust*.11);
w.windX=10;w.windZ=0;
assert(G.air({x:22,y:0,z:8}).wind<5);
assert.equal(G.air({x:22,y:6,z:8}).wind,10);
assert(G.air({x:80,y:0,z:8}).skinC>air.skinC);
const beach=(x,z=325)=>({x,y:run('coastalSandHeight('+x+','+z+')'),z});
const dry=beach(1063),raised=G.ground(dry);
assert(dry.y>.05&&raised.sand&&raised.pace<.8);
const edge=1084-G.shoreDistance(1084,325,0,w.gust);
const damp=G.ground(beach(edge-.86)),swash=G.ground(beach(edge+.32));
assert(damp.traction>raised.traction&&damp.resistance<raised.resistance);
assert(swash.standing>.9&&swash.traction<damp.traction);
assert.equal(G.ground({...dry,y:2}),null);
assert.equal(G.ground({x:1080,y:.25,z:970}),null);
assert.equal(G.ground({x:32,y:.15,z:300}),null); // stone park crossing
assert.equal(G.ground({x:840,y:.15,z:680}),null); // sidewalk
assert.equal(G.ground({x:865,y:5,z:680}),null); // elevated deck
assert.equal(G.ground({x:849,y:.15,z:600}),null); // non-park
const choose=(a,b)=>a.mud>b.mud?a:b;
w.setFront('storm',true);w.settleGround();
let soft={mud:-1},firm;
for(let x=846;x<860;x+=.25)for(let z=660;z<680;z+=.25){
 const p={x,y:.15,z},s=G.ground(p);
 soft=choose({...s,p},soft);if(s.mud===0)firm=s;
}
assert(soft.mud>.95&&firm.mud===0&&soft.traction<firm.traction&&soft.pace<firm.pace);
const roof={x0:850,x1:855,z0:662,z1:678,h:4};map.stamp(roof);
const protectedPatch=G.ground({x:852,y:.15,z:666});
assert.equal(protectedPatch.mud,0);assert.equal(protectedPatch.standing,0);
console.log('Sand at z=325',{raisedY:dry.y,edge,traction:[raised.traction,damp.traction,swash.traction]},'Saturated turf',soft.p);
for(const hz of [24,30,60]){
 const front=run("new CoastalWeather(172,12,'rain',()=>.35)");
 front.setFront('clear',true);
 for(let i=0;i<hz*50;i++)front.advance(1/hz);
 assert(front.wetness<front.soilWater&&front.soilWater<front.shadedSoilWater);
 assert(front.soilWater>.30&&front.soilWater<.53);
}
const field=G.fieldMaterial(new THREE.MeshStandardMaterial(),new THREE.Texture());
const uniforms=shader(field).uniforms;
const shoreShader=shader(run('beachMaterial()'));
assert.equal(shoreShader.uniforms.trackMap,uniforms.trackMap);
assert.equal(shoreShader.uniforms.uCover,uniforms.uCover);
assert.equal(shoreShader.uniforms.uGroundClock,clock);
assert(shoreShader.fragmentShader.includes('shoreLine(shoreP.y,uGroundClock)'));
assert(shoreShader.fragmentShader.includes('texture2DProj(tRefl,projected)'));
assert(shoreShader.fragmentShader.includes('float groundDrain('));
const leaf=shader(run('(()=>{const mat=new THREE.MeshStandardMaterial();forestWind(mat,true);return mat;})()'));
assert(leaf.vertexShader.includes('windAt(az+')&&leaf.fragmentShader.includes('vCanopy'));
assert.equal(leaf.uniforms.uCover,uniforms.uCover);
const count=()=>uniforms.hasTracks.value;
const pixelSum=()=>uniforms.trackMap.value.image.data.reduce((s,v)=>s+v,0);
w.setFront('clear',true);w.settleGround();
const advance=(n,dt)=>{for(let i=0;i<n;i++){clock.value+=dt;G.step(player,dt);}};
player.pos.copy(dry);advance(1,.1);assert.equal(count(),0);
for(let i=0;i<5;i++){player.pos.z+=.8;player.pos.y=beach(dry.x,player.pos.z).y;advance(1,.1);}
assert(count()>=4&&pixelSum()>0);
const pressed=pixelSum(),last=player.pos.clone();
player.pos.set(10,0,10);advance(3,.1);assert.equal(count(),0);
player.pos.copy(last);advance(4,.1);assert(count()>=4&&pixelSum()<pressed);
advance(210,.25);assert.equal(count(),0);
player.pos.copy(beach(1086));advance(1,.1);
player.pos.z+=.9;advance(1,.1);assert(count()>0);
advance(32,.25);assert.equal(count(),0,'swash erodes marks');
for(const hz of [24,30,60]){
 const wheel={suspensionForce:3500};
 player.pos.set(850,.15,670);player.car=true;
 const now=performance.now();
 for(let i=0;i<hz*5;i++){
  const p={x:850,y:.15,z:670+2*Math.cos(i/hz*12)};
  assert(G.wheel(wheel,p,false).resistance>=.15);
  advance(1,i===hz?.23:1/hz);
  assert(count()<=192);
 }
 assert(count()>30&&pixelSum()>0);
 console.log('Tyre reversal stress at',hz,'Hz',count(),'stamps',Math.round(performance.now()-now),'ms CPU for 5 s');
}
console.log('Weather, cover, drainage, raised sand, firm and soft soil, wear, washout and isolated exhibits passed.');
// Drive the shipped car over actual heightfield samples and a concrete park base.
// Use the same initial speed and throttle, varying only the starting sky.
run(read('lib/cannon.js')+'\nconst CANNON=window.CANNON;');
script('vehicles/phys');run(read('js/vehicles/cargen.js').split('const CARGEO=')[0]);
run(`
 function groundY(x,z){return x>W?coastalSandHeight(x,z):.15;}
 function drivePatch(sand,front,hz){
  PH.cars.length=PH.hits.length=PH.accumulator=0;physInit();
  weather.setFront(front,true);weather.settleGround();
  if(sand)sandTerrainBody({begin:155,end:182});
  else physBox(844,884,0,.15,652,692);
  const x=sand?1063:847,z=sand?316:660;
  const spec=CARSPEC.sedan;
  const c={spec,hp:spec.hp,max:spec.hp,pos:new THREE.Vector3(x,groundY(x,z),z),
   vel:new THREE.Vector3(),h:0,speed:4,driver:'player'};
  player.pos.copy(c.pos);physCarOn(c);
  let minGrip=Infinity,coast=0;
  for(let n=0;n<hz*2;n++){
   physCarControl(c,.67,0,false,1/hz);physStep(1/hz);physCarRead(c);
   player.pos.copy(c.pos);CoastalGround.step(player,1/hz);
   assert(Number.isFinite(c.speed)&&c.upY>.93);
   for(const wheel of c.veh.wheelInfos)if(wheel.raycastResult.body){
    assert(Number.isFinite(wheel.rollingLoss));
    minGrip=Math.min(minGrip,wheel.frictionSlip);
    coast=Math.max(coast,wheel.rollingLoss);
   }
  }
  assert(c.veh.numWheelsOnGround>=3);
  return {speed:c.speed,minGrip,coast};
 }
`);
const drive=run('drivePatch');
for(const hz of [24,30,60]){
 const loose=drive(true,'clear',hz),compact=drive(true,'rain',hz);
 const firm=drive(false,'clear',hz),wet=drive(false,'storm',hz);
 assert(compact.speed>loose.speed&&compact.minGrip>loose.minGrip);
 assert(wet.coast>firm.coast&&wet.speed<firm.speed&&wet.minGrip<firm.minGrip);
 console.log('Cannon at',hz,'Hz, m/s after 2 s (dry/damp sand, dry/wet verge)',
  [loose,compact,firm,wet].map(r=>r.speed.toFixed(2)).join(', '));
}
