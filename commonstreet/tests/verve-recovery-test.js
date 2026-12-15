// The ordinary player's own mesh, skeleton and mixer. No city boot or GPU.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3,Q=THREE.Quaternion;
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const ctx=vm.createContext({THREE,V3:V,CV:V,LOWSHADOW:false,scene:new THREE.Scene(),
 clamp:THREE.MathUtils.clamp,console,TextDecoder,window:{},self:{URL}});
const run=src=>vm.runInContext(src,ctx);
for(const script of ['lib/GLTFLoader','lib/SkeletonUtils','js/residents/chars',...['works-plan','ground-field','clay','soil-contact','recovery'].map(name=>'js/streets/verve/'+name)])
 run(read(script+'.js'));
async function asset(name){
 const data=JSON.parse(read('models/'+name+'.json'));
 if(data.materials)data.materials=data.materials.map(({name})=>({name}));
 return new Promise((resolve,reject)=>new THREE.GLTFLoader().parse(JSON.stringify(data),'',resolve,reject));
}
const world=o=>o.getWorldPosition(new V()),rotation=o=>o.getWorldQuaternion(new Q());
async function verify(){
 ctx.anim=await asset('anim_x');ctx.avatar=await asset('Male_Adult_07');
 run("addAnimSource('x',anim,0,null);addTemplate('Male_Adult_07',avatar,'player','x',{idle:'idle',walk:'walk',run:'run'})");
 const c=run("makeChar('Male_Adult_07',{shadow:true})"),B=c.bones;
 const clay=ctx.VerveClay.create(),grid=clay.grid;
 const height=(x,z)=>grid.height(x,z)??ctx.VerveWorksPlan.surface(x,z);
 const bed={height,print:clay.print,ceiling:()=>Math.max(.16,grid.geo.boundingBox.max.y),
  sample:(x,z)=>({mud:clay.mud(x,z),moisture:clay.wet(x,z),height:height(x,z),kind:grid.contains(x,z)?'mud':'asphalt'})};
 const soil=ctx.VerveSoilContact.create();
 const action=ctx.VerveRecovery.create(bed),p={c,pos:new V(),hp:100};
 function place(x,z,yaw,speed,time){
  action.cancel();p.pos.set(x,height(x,z),z);c.root.position.copy(p.pos);
  p.yaw=c.yaw=yaw;p.spd=p.pace=speed;c.mixer.setTime(time);
  ctx.updChar(c,speed,0,true);action.ground(p);
 }
 function tick(dt){
  action.unpose();ctx.updChar(c,0,dt,true);action.step(dt,p);
 }
 const measure=skin(c,height);
 const capture=()=>{
  const pose=[];
  c.model.traverse(o=>pose.push(...o.position.toArray(),...o.quaternion.toArray()));
  return pose;
 };
 // Approach across the crown, turn while planted and step back. Check
 // both shoes at the old correction boundary and on adjoining slabs.
 const feet=skin(c,height,true);
 for(const hz of [24,60])for(const angle of [0,30,60]){
  const yaw=-Math.PI/2+angle*Math.PI/180,dx=Math.sin(yaw),dz=Math.cos(yaw);
  clay.reset();soil.clear(p);
  place(250.75-2*dx,350-2*dz,yaw,0,.12);
  for(let i=1;i<=hz*5;i++){
   const t=i/hz,d=t<2?-2+1.6*t:t<3?1.2:1.2-1.6*(t-3);
   const x=250.75+d*dx,z=350+d*dz;
   action.unpose();
   p.pos.set(x,height(x,z),z);
   p.spd=p.pace=t>2&&t<=3?0:1.6;
   p.yaw=c.yaw=yaw+Math.PI*THREE.MathUtils.clamp(t-2,0,1);
   const at=c.root.position;
   at.set(x,at.y+(p.pos.y-at.y)*12/hz,z);
   ctx.updChar(c,p.spd,1/hz,true);action.ground(p,clay.box);
   const {L_Foot,R_Foot}=feet();
   assert(Math.min(L_Foot,R_Foot)>-.004,'shoe clipped at '+[hz,angle,x,z,L_Foot,R_Foot]);
   soil.step(1/hz,p,bed);grid.flush();
  }
 }
 place(255,350,0,0,0);action.unpose();
 const distant=capture();
 action.ground(p,clay.box);
 assert.deepEqual(capture(),distant);
 let deep=0,cycles=0,largestStep=0;
 for(const fps of [24,30,60]){
  for(const [x,z,yaw,speed,start,stalls] of [
   [250.04,350,-Math.PI/2,0,0,false],
   [251.62,350,Math.PI/2,1.6,.22,false],
   [250.75,350,2.23,4.7,.47,true]
  ]){
   soil.clear(p);clay.reset();place(x,z,yaw,speed,start);
   const standing=measure(),initial=p.pos.clone();
   if(!speed){
    for(const k of ['L_Foot','R_Foot'])assert(Math.abs(standing[k])<.004);
   }
   const before=capture();
   assert(action.start(p));assert.equal(action.start(p),false);
   assert.deepEqual(capture(),before);
   const {duration}=action.report();
   assert.equal(p.down,duration);assert.equal(p.pace,0);
   let last=Object.values(B).map(world),previous=0,sole=null,palm=null;
   const touched=new Set(),phases=new Set();
   for(let i=0;action.busy&&i<fps*4;i++){
    const dt=stalls&&[.35,.89,2.02].some(a=>previous<a&&previous+1/fps>=a)?.117:1/fps;
    tick(dt);
    const pose=action.report(),time=pose?.time??duration;
    phases.add(pose?.phase);
    assert(Math.abs(p.down-(duration-time))<1e-6);
    assert(c.root.position.equals(p.pos)&&Number.isFinite(p.pos.y));
    assert(p.pos.distanceTo(initial)<.30);
    const points=Object.values(B).map(world);
    const displacement=Math.max(...points.map((v,i)=>v.distanceTo(last[i])));
    largestStep=Math.max(largestStep,displacement/dt);
    assert(displacement<dt*9.5,`jump of ${displacement} m at ${time}`);
    last=points;previous=time;
    for(const side of ['Left','Right']){
     const f=B[side+'Foot'],calf=B[side+'Calf'];
     assert(Math.abs(world(f).distanceTo(world(calf))-.397)<.001);
     assert(Math.abs(world(B[side+'Hand']).distanceTo(world(B[side+'ForeArm']))-.271)<.001);
     assert(f.quaternion.angleTo(new Q())<1.6,'foot turned through shin');
    }
    const gaps=measure();
    for(const [key,gap] of Object.entries(gaps)){
     deep=Math.max(deep,-gap);
     assert(gap>-.004,`${fps} Hz, ${speed} m/s, ${time}s: ${key} entered soil by ${-gap} m`);
    }
    assert(Math.min(gaps.L_Foot,gaps.R_Foot)<.018,`lost both supports at ${time}`);
    if(time>.25&&time<3.13){
     const foot=world(B.LeftFoot);sole??=foot;
     assert(Math.hypot(foot.x-sole.x,foot.z-sole.z)<.003,'planted ankle slid');
    }
    if(time>.69&&time<1.62){
     const hand=world(B.RightHand);palm??=hand;
     assert(Math.hypot(hand.x-palm.x,hand.z-palm.z)<.003,'bracing hand slid');
     assert(gaps.R_Hand<.006);
    }
    for(const {key,x,z,sample,pressure} of action.contacts){
     assert(gaps[key]<=.01201&&sample.height===height(x,z));
     assert(pressure>0&&pressure<=1);
     if(sample.kind==='mud')touched.add(key);
    }
    // Contact exchange changes the support surface for the next pose.
    soil.step(dt,p,bed,action.busy?action.contacts:null);grid.flush();
    if(time>.83&&time<1.1)assert(world(B.Head).y-p.pos.y<.27);
    if(time>3.37)assert(world(B.Head).y-p.pos.y>1.5);
   }
   assert(!action.busy&&p.down===0&&!c.body);
   assert(!action.contacts.length&&!action.report());
   for(const phase of ['fall','catch','rest','roll','brace','kneel','rise','settle'])assert(phases.has(phase),phase);
   if(!speed){
    assert(clay.report().compactionL>0);
    const dirt=soil.report(p);
    assert(dirt.left>0&&dirt.right>0);
    for(const key of ['R_Hand','L_Hand','R_Forearm','Pelvis','Spine2','R_Calf']){
     assert(touched.has(key),key);
     assert(dirt.regions.includes(key),'no soil transfer on '+key);
    }
   }
   const rest=world(B.Head);
   action.unpose();ctx.updChar(c,0,1/fps,true);action.ground(p);
   assert(world(B.Head).distanceTo(rest)<.01);
   cycles++;
  }
 }
 place(250.04,350,-Math.PI/2,0,0);
 action.unpose();const idle=capture();
 assert(action.start(p));action.step(.9,p);const lying=capture();
 action.step(0,p);assert.deepEqual(capture(),lying);
 action.cancel();assert.deepEqual(capture(),idle);
 assert(!action.busy&&p.down===0&&!action.contacts.length);
 assert(action.start(p));action.step(.74,p);action.step(.1,{...p,c:null});
 assert(!action.busy&&p.down===0);assert.deepEqual(capture(),idle);
 c.body={};assert(!action.start(p));c.body=null;
 assert(action.start(p));tick(5);assert(!action.busy&&p.down===0);
 console.log(`Verve falls: ${cycles} cycles at 24/30/60 Hz including stalls, deepest vertex ${(1000*deep).toFixed(2)} mm, peak joint travel rate ${largestStep.toFixed(2)} m/s. Reset and interruption passed.`);
}
// Independent shader-equivalent skinning of every vertex, including the
// quantized head and fingers. Check the surface directly below each sample.
function skin(c,height,feetOnly=false){
 const points=[],update=[],v=new V(),term=new V();
 c.model.traverse(o=>{
  if(!o.isSkinnedMesh)return;
  const {position:p,skinWeight:w,skinIndex:j}=o.geometry.attributes,sk=o.skeleton;
  assert(p.normalized&&w.normalized&&p.array.BYTES_PER_ELEMENT===2&&w.array.BYTES_PER_ELEMENT===1);
  const matrices=sk.bones.map(()=>new THREE.Matrix4());
  update.push(()=>matrices.forEach((m,i)=>m.multiplyMatrices(sk.bones[i].matrixWorld,sk.boneInverses[i])));
  for(let i=0;i<p.count;i++){
   const base=new V().fromBufferAttribute(p,i).multiplyScalar(1/32767).applyMatrix4(o.bindMatrix);
   const parts=[];let best=0,name;
   for(const read of ['getX','getY','getZ','getW']){
    const k=j[read](i),weight=w[read](i);
    if(weight>best){best=weight;name=sk.bones[k].name.replace('Bip01_','');}
    if(weight)parts.push([matrices[k],weight/255]);
   }
   name=name.replace(/Finger\d+/,'Hand').replace('Toe0','Foot').replace(/^Spine.*$/,'Spine2');
   if(!feetOnly||name.endsWith('_Foot'))points.push({name,base,parts});
  }
 });
 return ()=>{
  c.root.updateMatrixWorld(true);update.forEach(f=>f());const out={};
  for(const {name,base,parts} of points){
   v.setScalar(0);
   for(const [m,w] of parts)v.addScaledVector(term.copy(base).applyMatrix4(m),w);
   const delta=v.y-height(v.x,v.z);
   if(!(out[name]<delta))out[name]=delta;
  }
  return out;
 };
}
verify().catch(error=>{console.error(error);process.exitCode=1;});
