// Survey, hydrology, foot sweep, switch and power loss for 105's service lane.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),scene=new THREE.Scene(),panels=[],block={bld:[]};
let power=true;
const ctx=vm.createContext({console,THREE,scene,VerveSite:{revision:'street'},weather:{rain:1,lamps:1},
 VerveElevations:{runoff:(id,w)=>{assert.equal(id,'donuts');return 13.02*w.rain*w.rain;}},
 cityPowerAt:(x,z)=>{assert(x<244&&z>350);return power;},worksPanel:(...p)=>panels.push(p),
 V3:THREE.Vector3,clamp:THREE.MathUtils.clamp});
function load(file,start,stop){
 const s=fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8');
 if(start)assert(s.includes(start)&&s.includes(stop));
 vm.runInContext(start?s.slice(s.indexOf(start),s.indexOf(stop,s.indexOf(start))):s,ctx,{filename:file});
}
load('buildings/shop-geometry');load('world','function lrect(','const PASTEL=');
load('buildings/interiors','function addRoomCollider(','function makeFixture(');
load('game','function pushOut(','function indexStatic(');load('streets/verve/passage');
const P=ctx.VervePassage,near=(a,b,r=1e-6)=>assert(Math.abs(a-b)<r,a+' vs '+b);
const M=new THREE.Matrix4().makeRotationY(Math.PI/2);M.setPosition(244,0,352);
const model=P.install(M,block),d=model.userData;
assert.throws(()=>P.install(M,block),/Duplicate/);
let triangles=0,calls=0;
model.traverse(o=>{
 if(!o.isMesh)return;
 calls++;triangles+=o.geometry.index.count/3*(o.isInstancedMesh?o.count:1);
 for(const a of Object.values(o.geometry.attributes))assert(a.array.every(Number.isFinite));
});
assert(calls<13&&triangles<12000);
const shoe=d.solids.find(b=>b.name==='Cast shoe'),riser=d.solids.find(b=>b.name.startsWith('Leader'));
assert(shoe&&riser);near(riser.hi,15);
const center=new THREE.Vector3(.34,15,-6.2).applyMatrix4(M);near(center.x,237.8);near(center.z,351.66);
for(const flow of [.01,.3,3,13.02])for(let i=0;i<120;i++){
 const end=P.streamAt(flow,1,i/60);
 near(end.y,.166);
 assert(Math.abs(end.u-.56)+end.r<.141&&Math.abs(end.v-6.2)+end.r<.142);
}
let y=.158+.206;
for(const q of d.boxes){
 near(q.base,y);y+=q.h;
 const c=Math.abs(Math.cos(q.yaw)),s=Math.abs(Math.sin(q.yaw));
 assert(Math.abs(q.x-.586)+(q.w*c+q.d*s)/2<.281&&Math.abs(q.z+14.07)+(q.w*s+q.d*c)/2<.442);
}
assert.equal(d.boxes.length,8);assert.equal(panels.length,2);
for(const side of [-1,1])for(let i=0;i<=875;i++){
 const pos=new THREE.Vector3(244-.02*i,.158,350.09+.34*side);
 for(const s of block.bld)if(s.y0<1.83&&s.h>.31)assert(!ctx.pushOut(pos,.39,s));
}
assert(block.bld.some(s=>s.y0<.5&&s.h>1&&ctx.pushOut(new THREE.Vector3(229.95,.158,351.15),.36,s)));
assert(P.report().lit);panels[0][4]();assert(!P.report().lit);
power=false;panels[0][4]();assert(!P.report().lit&&P.report().switchOn);
power=true;P.step(0,ctx.weather);assert(P.report().lit);
panels[1][4]();P.step(1.55,ctx.weather);assert.equal(P.report().water.spoutLps,0);
P.step(.37,ctx.weather);assert(model.getObjectByName('Downpipe discharge').visible);
P.step(2,ctx.weather);assert(model.getObjectByName('Runback on joint').visible);
assert(P.report().water.overflowL>0);
assert(model.getObjectByName('Inlet test plate').visible);
const spray=model.getObjectByName('Grate spray'),bead=new THREE.Matrix4();
for(let i=0;i<spray.count;i++){
 spray.getMatrixAt(i,bead);
 const [u,y,z]=bead.elements.slice(12,15);
 assert(y>.167&&y<.24&&Math.abs(z+6.2)<.14&&Math.abs(u-.56)<.18);
}
panels[1][4]();P.step(6,{rain:0,lamps:0});
assert(!model.getObjectByName('Inlet test plate').visible);
near(P.report().water.trapL,0);near(P.report().water.residualL,0);
for(const hz of [24,30,60,120]){
 const drain=P.plumbing();assert.throws(()=>drain.obstruct(-.01));assert.throws(()=>drain.obstruct(NaN));
 for(const dt of [NaN,Infinity,-1,0])drain.tick(dt,13);near(drain.report().receivedL,0);
 drain.obstruct(1);
 for(let i=0;i<30*hz;i++)drain.tick(1/hz,13.02);
 const peak=drain.report();near(peak.receivedL,390.6);near(peak.trapL,8);
 near(peak.filmL,5);near(peak.residualL,0);near(peak.pipeL,13.02*1.65);
 drain.obstruct(.5);drain.tick(.5,0);near(drain.report().stormL,3.5);
 drain.obstruct(0);drain.tick(5,0,.036);
 const r=drain.report();near(r.trapL+r.pipeL+r.filmL,0);near(r.residualL,0);
 const pulse=P.plumbing();pulse.tick(.002,13.02);pulse.tick(3,0);
 near(pulse.report().stormL,.02604);
}
console.log('105 passage • roof joint, 1752 swept positions, eight returns, weather, gully and power pass', {calls,triangles});
