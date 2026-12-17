// Focused geometry and shader composition. A fresh street view still needs
// to check the appearance of the wire silhouette and the wet reflection.
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const THREE=require('../lib/three.min.js');
const CANNON=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../lib/cannon.js'),'utf8')+'\nwindow.CANNON',{window:{}});
const source=file=>fs.readFileSync(path.join(__dirname,'..','js',file+'.js'),'utf8');
const service=source('streets/lantern-services');
const ordinary=vm.createContext({});
vm.runInContext(service,ordinary);
assert.equal(ordinary.LanternServices,null);

const lane={ground:.15,center:x=>288+.9*Math.sin((x-140)*.11),lots:[{x0:140,x1:180,i:2},{x0:204,x1:244,i:3}]};
const mounts=lane.lots.flatMap(({x0})=>[2,10,17,25,37].flatMap(dx=>
 [-1,1].map(s=>[x0+dx,4.95+s*.18,lane.center(x0+dx)+s*5.7])));
const scene=new THREE.Scene();
const ctx=vm.createContext({THREE,CANNON,scene,location:{hostname:'localhost',search:'?city=compact'},
 URLSearchParams,qp:new URLSearchParams('?hour=12'),matchMedia:()=>({matches:false}),
 STATIC:[],W:448,N:16,CELL:64,HALF:8,V3:THREE.Vector3,PROPS:{glow:null},REFL:{uniforms:{}},
 blocks:Array.from({length:256},(_,i)=>({i:Math.floor(i/16),j:i%16,bld:[]})),
 PH:{mat:{concrete:new CANNON.Material()},w:new CANNON.World()},PHYS_GROUP:{world:1},CV:CANNON.Vec3,
 cellKey:(x,z)=>Math.floor(x/64)*16+Math.floor(z/64),groundY:()=>lane.ground,forDoorsNear(){},
 glowTex:()=>new THREE.Texture()});
const run=code=>vm.runInContext(code,ctx);
function part(file,from,to){
 const script=source(file),a=script.indexOf(from),b=to?script.indexOf(to,a):script.length;
 assert(a>=0&&b>a,from);
 run(script.slice(a,b));
}
for(const file of ['streets/compact-plan','environment/weather','environment/weather-cover','city-services','city-view'])run(source(file));
part('environment/atmosphere','const todaysDate','let weatherCover=');
part('core','function lin(','/* ---- renderer');
part('core','const WETCODE','const PP=');
part('core','const buckets=');
part('game','function indexStatic','function collideWorld');
run(service);
const {LanternServices:s,STATIC}=ctx;
s.build(lane,mounts);
s.build(lane,mounts);
assert.equal(STATIC.length,6);
assert.equal(s.lamps.length,6);
ctx.indexStatic();
for(const pole of STATIC){
 const x=(pole.x0+pole.x1)/2,z=(pole.z0+pole.z1)/2;
 assert(Math.abs(z-lane.center(x))-pole.radius>2.05);
 assert(pole.y0===lane.ground&&pole.h>9&&pole.h<10);
 assert(x<184||x>200);
 const foot={x:x+1,z};
 assert(ctx.sweepWalk(foot,.38,{startX:x-1,startZ:z}));
 assert(Math.abs(foot.x-(x-.38-pole.radius))<1e-6);
 for(const sign of [-1,1]){
  const edge=lane.center(x)+sign*1.67;
  assert(!ctx.sweepWalk({x:x+1,z:edge},.38,{startX:x-1,startZ:edge}));
 }
 const body=ctx.staticPartsBody(pole.compound);
 const shape=body.shapes[pole.compound.staticParts.indexOf(pole)];
 assert(shape instanceof CANNON.Cylinder);
 assert(Math.abs(shape.radiusTop-pole.radius)<1e-6);
}

const buckets=run('Array.from(buckets.values())');
assert.equal(buckets.length,1);
const {geos,mat}=buckets[0];
const spans=geos.filter(g=>g.parameters?.path?.isQuadraticBezierCurve3);
assert.equal(spans.length,40+mounts.length);
for(const mount of mounts)assert(spans.some(g=>g.parameters.path.v2.equals(new THREE.Vector3(...mount))));
for(const g of spans){
 const path=g.parameters.path;
 assert(path.getPoint(.5).y<(path.v0.y+path.v2.y)/2-.05);
 assert(g.boundingBox.min.y>4.25);
 assert(g.boundingBox.max.x<184||g.boundingBox.min.x>200);
}
ctx.flushBuckets();
const haze=scene.children.find(m=>m.isPoints),solid=scene.children.find(m=>m.isMesh);
assert.equal(scene.children.length,2);
const mesh=solid.geometry,triangles=mesh.index.count/3;
assert(triangles<26000);
for(const attr of Object.values(mesh.attributes))assert(attr.array.every(Number.isFinite));
assert.equal(mesh.attributes.laneFinish.count,mesh.attributes.position.count);
for(const [i,p] of s.lamps.entries()){
 const center=new THREE.Vector3(p.x,p.y,p.z);
 for(const q of s.lamps.slice(i+1))assert(Math.hypot(p.x-q.x,p.z-q.z)>p.radius+q.radius);
 assert.equal(p.strength,0);
 assert(center.distanceTo(new THREE.Vector3().fromBufferAttribute(haze.geometry.attributes.position,i))<.025);
 const glass=new THREE.Box3(),f=mesh.attributes.laneFinish;
 for(let k=0;k<f.count;k++)if(f.getZ(k)===i&&f.getW(k)>2)
  glass.expandByPoint(new THREE.Vector3().fromBufferAttribute(mesh.attributes.position,k));
 assert(glass.containsPoint(center));
}

const road=ctx.makeWet(new THREE.MeshStandardMaterial(),{road:true,wet:1});
const original=road.customProgramCacheKey();
assert.equal(s.illuminate(road),road);
assert.notEqual(road.customProgramCacheKey(),original);
const once=road.onBeforeCompile;
assert.equal(s.illuminate(road).onBeforeCompile,once);
const shader=()=>({...THREE.ShaderLib.standard,uniforms:{}});
const bells=shader(),wet=shader();
mat.onBeforeCompile(bells);road.onBeforeCompile(wet);
assert.equal(bells.uniforms.uLaneLamps,wet.uniforms.uLaneLamps);
assert.match(bells.vertexShader,/uLaneLamps\[int\(laneFinish.z\)\]/);
assert.match(wet.fragmentShader,/totalEmissiveRadiance\+=source.w/);
assert.match(wet.fragmentShader,/texture2DProj\(tRefl,ru\)/);
assert.match(wet.fragmentShader,/groundDrain\(vWP.xz\)/);
assert(!haze.visible);
run("weather.hour=startingHour('sunset',weather.day);weather.setFront('rain',true)");
s.tick();
assert(haze.visible&&s.lamps.every(p=>p.strength>0&&p.strength<1));
run("weather.hour=23;weather.updateLight();setFeederPower(serviceSector(235,288),false)");
s.tick();
for(const [i,p] of s.lamps.entries()){
 const value=p.x<224?1:0;
 assert.equal(p.strength,value);
 assert.equal(haze.geometry.attributes.color.getX(i),value);
 assert.equal(wet.uniforms.uLaneLamps.value[i].w,value);
}
run('setFeederPower(serviceSector(235,288),true)');
s.tick();
assert(s.lamps.every(p=>p.strength===1));
run('weather.hour=12;weather.updateLight()');
s.tick();
assert(!haze.visible&&s.lamps.every(p=>!p.strength));
console.log('Lantern services passed.',triangles,'triangles,',spans.length,'sagging spans and drops, 6 colliders, wet dusk and split feeder recovery.');
