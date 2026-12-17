// The desk and the shift share one frame. Exercise the supplied shop
// helpers and room shading without loading any residents or city assets.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js'),V3=THREE.Vector3,noop=()=>{},labels=[];
const document={createElement:()=>({getContext:()=>({
 fillRect:noop,clearRect:noop,stroke:noop,beginPath:noop,lineTo:noop,fillText:s=>labels.push(s)
})})};
const scene=new THREE.Scene(),ctx=vm.createContext({console,THREE,V3,document,scene,SW:4,window:{}});
function load(file,begin,end){
 const src=fs.readFileSync(path.join(__dirname,'../js/'+file+'.js'),'utf8');
 vm.runInContext(begin?src.slice(src.indexOf(begin),src.indexOf(end)):src,ctx);
}
load('world','const SIDEANG=','const PASTEL=');
load('game','function pushOut(','function indexStatic(');
load('city-view');
for(const name of ['interiors','shop-architecture','shop-geometry','atlas-desk'])load('buildings/'+name);
const {AtlasDesk:desk,CityView}=ctx,near=(a,b)=>Math.abs(a-b)<1e-5;
const block={i:3,j:5,x0:200,x1:248,z0:328,z1:376,bld:[]};
const M=ctx.sideFrame(block,'E'),lighting=ctx.shopLightingRoom(M,2.95,11.1,8.89);
const root=desk.place(block,M,2.95,11.1,6.65,lighting),d=root.userData;
const station={x:240.61,y:.174,z:347.405,yaw:Math.PI/2};
const model=desk.inspectStation(station);
model.updateMatrixWorld(true);
const local=(x,y,z)=>new V3(x,y,z).applyMatrix4(root.matrixWorld);
assert.equal(lighting.atlasDesk,root);
assert(root.position.distanceTo(new V3(station.x,station.y,station.z))<1e-6);
assert(near(root.rotation.y,station.yaw));
assert(model.position.length()<1e-6&&near(model.rotation.y,0));
assert(labels.includes('$4')&&labels.includes('Rivers'));
assert.equal(new Set(labels.filter(s=>s.startsWith('Old stock'))).size,4);
const top=block.bld.find(b=>near(b.h,.174+.915));
assert(near(top.x0,240.91)&&near(top.x1,241.74));
assert(near(top.z0,346.445)&&near(top.z1,348.365));
assert(block.bld.every(b=>b.z0>344.975+.36&&b.x1<244-.724&&b.x0>244-6.65+.76));
const ray=new THREE.Raycaster(new V3(),new V3(0,-1,0));
for(const x of [-.486,-.226,0,.226,.486])for(const z of [.348,.5,.652,1.095]){
 ray.ray.origin.set(x,1.45,z);
 const first=ray.intersectObject(model,true)[0];
 assert(near(first.point.y,.915),'uninterrupted support at '+[x,z]);
 ray.ray.origin.copy(local(x,1.45,z));
 assert(near(ray.intersectObject(root,true)[0].point.y,.174+.915));
}
for(const power of [true,false,true]){
 desk.setPower(root,power);
 assert.equal(d.feed.value,+power);
 assert.equal(d.shade.emissiveIntensity>0,power);
 assert.equal(d.bulb.emissiveIntensity>0,power);
}
const study=desk.layout.build();
study.updateMatrixWorld(true);
for(const [name,from,to] of desk.layout.views){
 const v=new V3(...from),dir=new V3(...to).sub(v).normalize();
 const hit=new THREE.Raycaster(v,dir).intersectObject(study,true)[0];
 assert(hit&&hit.distance>.18,name+' view');
 if(name==='Lamp')assert.equal(hit.object.name,'Cased green glass');
}
// The entire drawer translation stays in a clear slot. Check the swept
// volume, including its projecting pull, against every fixed triangle.
const tray=study.userData.tray;
desk.setDoor(study,-1);
const sweep=new THREE.Box3().setFromObject(tray);
desk.setDoor(study,2);
const open=new THREE.Box3().setFromObject(tray);
assert(near(open.min.x-sweep.min.x,.135)&&near(open.min.x,-.766)&&open.max.x<-.487);
sweep.union(open);
const triangle=new THREE.Triangle(),position=new V3();
study.traverse(m=>{
 if(!m.isMesh||m.parent===tray)return;
 const g=m.geometry,p=g.attributes.position,idx=g.index.array;
 for(let i=0;i<idx.length;i+=3){
  triangle.a.fromBufferAttribute(p,idx[i]);triangle.b.fromBufferAttribute(p,idx[i+1]);triangle.c.fromBufferAttribute(p,idx[i+2]);
  assert(!sweep.intersectsTriangle(triangle),'index rail interference with '+m.name);
 }
});
assert.equal(desk.interaction(local(-.38,0,0)),null);
assert.equal(desk.interaction(local(-.38,3,1.55)),null);
assert.equal(desk.interaction(local(-1.7,0,1.55)),null);
assert.equal(desk.interaction(local(2.43,0,1.55)),null);
const visitor=local(-.38,0,1.55);
ctx.clamp=THREE.MathUtils.clamp;
assert(!block.bld.some(b=>ctx.pushOut(visitor.clone(),.36,b)));
assert(block.bld.some(b=>ctx.pushOut(local(-.38,0,1.48),.36,b)));
// A narrow object in front of the index stops even a stalled step that
// would carry the front completely past it. The drawer remains retractable.
vm.runInContext(fs.readFileSync(path.join(__dirname,'../lib/cannon.js'),'utf8'),ctx);
const C=ctx.window.CANNON,body=new C.Body({mass:.4});
body.addShape(new C.Box(new C.Vec3(.02,.129,.002)));
body.position.copy(local(-.593,1.044,.988));
ctx.PROPS={active:new Set([{body}])};
desk.interaction(visitor).fn();desk.update(.13);assert(d.phase>0);
desk.update(.6);assert.equal(d.target,0);
desk.update(.6);assert.equal(d.phase,0);
body.position.copy(local(-.593,1.044,.834));body.aabbNeedsUpdate=true;
for(const hz of [24,30,60]){
 desk.setPower(root,hz!==30);
 for(const target of [1,0]){
  const action=desk.interaction(visitor);
  assert.equal(action.label,target?'OPEN INDEX DRAWER':'CLOSE INDEX DRAWER');
  action.fn();
  for(let i=0;i<hz;i++){
   const old=d.phase,dt=i===4?.14:1/hz;
   desk.update(dt);
   assert(d.phase>=0&&d.phase<=1&&Math.abs(d.phase-old)<=dt*1.9+1e-6);
   assert(near(d.tray.position.x,d.phase*.135));
  }
  assert.equal(d.phase,target);
 }
}
function budget(distance){
 CityView.collect(local(0,1.6,distance),0);
 let draws=0,faces=0;
 root.traverseVisible(m=>{
  if(!m.isMesh)return;
  const g=m.geometry,p=g.attributes.position;
  for(const a of Object.values(g.attributes))assert(a.count===p.count&&a.array.every(Number.isFinite));
  assert(g.index.array.every(i=>i<p.count));
  for(let i=0;i<p.count;i++){
   position.fromBufferAttribute(p,i);
   if(position.y>.91501)assert(Math.abs(position.x)>.487,'reserved hand and leaf clearance');
  }
  draws++;faces+=g.index.count/3;
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  m.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.shopPower,lighting.uniforms.shopPower);
  if(m.material.name==='French polish and milk paint')assert.equal(shader.uniforms.binderFeed,d.feed);
 });
 return {draws,faces};
}
const nearView=budget(3),midView=budget(79),farView=budget(160);
assert(nearView.draws<20&&nearView.faces<30000);
assert(midView.faces<10000&&farView.faces<1500);
desk.interaction(visitor).fn();desk.update(1);
assert.equal(budget(350).faces,0);
assert.deepEqual(budget(3),nearView);
assert.equal(d.phase,1);
console.log('Atlas desk • worktop, four boxes, lamp, index sweep and return',nearView,midView,farView);
