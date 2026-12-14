// Local equipment checks. The full room and powered light field belong to
// the Verve review route. Use the shipped mesh builder, shader and pushOut.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),V3=THREE.Vector3;
const ctx=vm.createContext({THREE,V3,clamp:THREE.MathUtils.clamp});
function load(name,start,end){
 const src=fs.readFileSync(path.join(__dirname,'../js/'+name+'.js'),'utf8');
 vm.runInContext(start?src.slice(src.indexOf(start),src.indexOf(end)):src,ctx);
}
load('game','function pushOut(','function indexStatic(');
load('buildings/shop-geometry');
load('buildings/shop-architecture');
load('streets/verve/night-kitchen');
const K=ctx.NightKitchen,root=K.build({uniforms:{shopPower:{value:1}}}),d=root.userData,s=d.state;
const close=(a,b)=>assert(Math.abs(a-b)<.00001,a+' vs '+b);
const bounds=new THREE.Box3().setFromObject(root);
assert(bounds.min.x>=-4.36&&bounds.max.x<=4.36&&bounds.min.z>=-6.46&&bounds.max.z<=-5.28);
close(bounds.min.y,.174);close(bounds.max.y,3.52);
function count(near){
 K.detail(root,near);
 let draws=0,tris=0;
 root.traverseVisible(m=>{
  if(!m.isMesh)return;
  assert(m.material.customProgramCacheKey().includes('-shop-luminaires'));
  for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite));
  tris+=m.geometry.index.count/3;draws++;
 });
 return {tris,draws};
}
const near=count(true),far=count(false);
assert(near.tris<30000&&near.draws<=18&&far.tris<7500&&far.draws<=8);
assert(!d.fine.visible&&!d.carrier.visible);
K.step(root,1,{power:true});assert(s.rpm>50);
K.detail(root,true);assert(d.fine.visible&&d.carrier.visible);
root.updateMatrixWorld(true);
function ray(x,y,z,dx,dy,dz){
 return new THREE.Raycaster(new V3(x,y,z),new V3(dx,dy,dz)).intersectObject(root,true);
}
for(const y of [1.175,1.852]){
 const hits=ray(1.19,y,-4.7,0,0,-1);
 assert(hits[0].object.material.transparent);
 assert(hits.some(h=>h.object.material===d.deck&&h.distance>hits[0].distance+.12));
 close(ray(1.19,y+.211,-4.7,0,0,-1)[0].point.z,-5.337);
}
assert(ray(3.54,1.791,-4.7,0,0,-1)[0].object.material===d.pilot);
for(const x of [-2.6,-1,2.38,3.21])close(ray(x,1.2,-5.404,0,-1,0)[0].point.y,1.09);
for(const x of [-4.292,-3.476,.38,2]){
 const z=x<0?-5.433:-5.57;
 close(ray(x,0,z,0,1,0)[0].point.y,.174);
}
for(const [x0,x1,v0,v1,y0,y1] of d.solids){
 assert(x0<x1&&v0<v1&&y0<y1&&y0>=.174&&y1<=3.52);
 const r={x0,x1,z0:-v1,z1:-v0};
 const p=new V3((x0+x1)/2,.174,-v0+.2);
 assert(ctx.pushOut(p,.36,r));close(p.z,-v0+.36);
 for(let x=-4.1;x<=4.1;x+=.05)assert(!ctx.pushOut(new V3(x,.174,-4.7),.36,r));
}
// Sweep every paddle vertex in the moving frame. Compare to conservative
// inner radii over the lower curve, side and throat of the fixed bowl.
const p=new V3();
for(let i=0;i<180;i++){
 K.step(root,1/90,{power:true,water:false,temperature:20});
 root.updateMatrixWorld(true);
 const beater=d.paddle.children[0],pos=beater.geometry.attributes.position;
 for(let j=0;j<pos.count;j++){
  p.fromBufferAttribute(pos,j).applyMatrix4(beater.matrixWorld);
  assert(p.y>1.24&&p.y<=1.599);
  if(p.y<1.51)assert(Math.hypot(p.x-3.54,p.z+5.817)<.154);
 }
}
assert(s.rpm>61&&s.fanRpm>680&&s.watts>0);
const hot=s.ovenC;
K.step(root,.05,{power:false});
assert(!s.running&&s.rpm>0&&s.rpm<61&&s.fanRpm>0&&s.ovenC<hot&&s.ovenC>hot-.01);
assert(!K.toggle(root));assert.equal(s.watts,0);
assert.equal(d.pilot.emissiveIntensity,0);assert.equal(d.deck.emissiveIntensity,0);
K.step(root,60,{power:false});close(s.rpm,0);close(s.fanRpm,0);
K.step(root,1,{power:true});assert(!s.running&&s.fanRpm>0);
assert(K.toggle(root));assert(!K.toggle(root));
function run(hz){
 const g=K.build();
 K.step(g,1e9,{power:false,temperature:8});close(g.userData.state.ovenC,8);
 K.step(g,0,{power:true});K.toggle(g);
 for(let i=0;i<20*hz;i++)K.step(g,1/hz,{temperature:15});
 const u=g.userData;
 const phase=[Math.sin(u.carrier.rotation.y),Math.sin(u.paddle.rotation.y),u.state.ovenC];
 K.step(g,1900,{temperature:15});
 assert(u.state.ovenC>181&&u.state.ovenC<196);
 phase.push(u.state.ovenC);
 K.step(g,NaN,{temperature:Infinity});K.step(g,-1);K.step(g,Number.MAX_VALUE);
 for(const val of [u.state.rpm,u.state.fanRpm,u.fan.rotation.y,u.state.watts,u.state.ovenC])assert(Number.isFinite(val));
 assert(u.state.ovenC<=196&&u.state.watts<=10700);
 return [...phase,u.state.ovenC];
}
const stalled=run(.05);
for(const hz of [24,30,60])run(hz).forEach((v,i)=>close(v,stalled[i]));
console.log('Night Shift bakehouse controls, thermal recovery, contact and drawing budget passed',near,far);
