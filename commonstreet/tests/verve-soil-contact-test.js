// Actual player, cast skin, fitted display, motion clips and Cannon contacts.
// The wardrobe harness stubs image decoding. Shader assembly is checked
// here, while appearance and GPU timing need the muted Verve preview.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {THREE:T,wardrobe}=require('./player-wardrobe-test.js');
const ctx=vm.createContext({THREE:T,window:{},console,V3:T.Vector3,scene:new T.Scene(),
 LOWSHADOW:false,clamp:T.MathUtils.clamp,groundY:()=>0});
const load=name=>vm.runInContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),ctx,{filename:name});
load('lib/cannon.js');
vm.runInContext('const CANNON=window.CANNON;',ctx);
for(const name of ['vehicles/phys','residents/chars','residents/resident-rig','residents/player-study','streets/verve/shoe-earth','streets/verve/soil-contact'])
 load('js/'+name+'.js');
const loader=new T.GLTFLoader(),soil=ctx.VerveSoilContact.create();
const mud={kind:'mud',mud:1,moisture:1,height:0},road={kind:'asphalt',mud:0,moisture:0,height:0};
function bed(sample=()=>mud){
 const prints=[];
 return {sample,rain:0,temperature:21,wind:2,prints,print(row){
  for(const key of ['x','z','yaw','length','width','amount','pressure'])assert(Number.isFinite(row[key]),key);
  assert(row.amount>=0&&row.amount<=1&&row.pressure>=0&&row.pressure<=1);
  assert([-1,1].includes(row.side)&&['shoe','cloth'].includes(row.kind));
  prints.push(row);
 }};
}
function actor(name='Male_Adult_07'){
 const c=ctx.makeChar(name);
 c.root.position.set(251,0,350);c.mixer.setTime(0);
 return {c};
}
function body(c){
 let m;c.model.traverse(o=>{if(o.isSkinnedMesh&&/_body$/.test(o.material.name))m=o;});
 return m;
}
function tick(p,b,dt=1/30,speed=0,update){
 const c=p.c;
 if(!c.body)c.root.position.z+=speed*dt;
 ctx.updChar(c,speed,dt,true);
 update?.(dt);
 soil.step(dt,p,b);
}
function isolation(){
 const p=actor(),other=actor(),mesh=body(p.c),peer=body(other.c);
 const source=mesh.geometry,original=mesh.material;
 assert.equal(peer.material,original);assert.equal(peer.geometry,source);
 const before=original.onBeforeCompile,key=original.customProgramCacheKey;
 original.onBeforeCompile=sh=>{sh.uniforms.prior={value:42};};
 original.customProgramCacheKey=()=>'wardrobe';
 const b=bed(x=>x>251?mud:road);
 p.c.root.position.y=.05;
 tick(p,b);assert.equal(b.prints.length,0);assert.equal(mesh.material,original);
 p.c.root.position.y=0;
 tick(p,b);
 const initial=soil.report(p);
 assert(initial.left>.7&&initial.right===0);
 assert.equal(b.prints.length,2);
 assert.equal(b.prints[0].side,-1);assert(b.prints[0].x>251);
 assert.equal(b.prints[1].side,1);assert(b.prints[1].x<251);
 assert.notEqual(mesh.material,original);assert.notEqual(mesh.geometry,source);
 assert.equal(peer.material,original);assert.equal(peer.geometry,source);
 assert.equal(mesh.material.map,original.map);assert.equal(source.attributes.verveEarth,undefined);
 assert.equal(mesh.geometry.attributes.skinWeight,source.attributes.skinWeight);
 assert.equal(mesh.geometry.index,source.index);
 const mask=mesh.geometry.attributes.verveEarth;
 assert(mask.normalized&&mask.count===source.attributes.position.count);
 const left=mask.array.filter((v,i)=>!(i%3)&&v);
 assert(left.length>75&&left.length<mask.count*.12&&new Set(left).size>25);
 assert(!mask.array.some((v,i)=>i%3===2&&v));
 const sh={...T.ShaderLib.standard,uniforms:{}};
 mesh.material.onBeforeCompile(sh);
 assert.equal(sh.uniforms.prior.value,42);
 assert.match(mesh.material.customProgramCacheKey(),/^wardrobe\|verve-soil/);
 assert(sh.vertexShader.includes('vEarthMask=verveEarth')&&sh.vertexShader.includes('#include <skinning_vertex>'));
 assert(sh.fragmentShader.includes('roughnessFactor=mix')&&sh.fragmentShader.includes('diffuseColor.rgb=mix'));
 assert.equal(sh.uniforms.soilLoad.value.y,0);
 for(let i=0;i<120;i++)tick(p,b);
 p.c.root.position.x+=5;
 for(let i=0;i<60;i++)tick(p,b);
 assert.equal(b.prints.length,2,'idle and map jumps do not duplicate plants');
 assert(soil.report(p).wetLeft<.9);
 b.rain=1;tick(p,b,1);
 assert(soil.report(p).wetLeft>.95&&soil.report(p).left<initial.left);
 let disposed=0;
 mesh.geometry.addEventListener('dispose',()=>disposed++);
 mesh.material.addEventListener('dispose',()=>disposed++);
 soil.release(p);
 assert.equal(disposed,2);
 assert.equal(mesh.geometry,source);assert.equal(mesh.material,original);
 tick(p,b);assert.notEqual(mesh.material,original);
 assert.equal(b.prints.length,2);
 soil.clear(p);assert.equal(mesh.material,original);assert.equal(soil.report(p).left,0);
 original.onBeforeCompile=before;original.customProgramCacheKey=key;
 const dry=bed(()=>({...mud,kind:'soil',moisture:.03}));
 tick(p,dry);
 assert(soil.report(p).left>0&&soil.report(p).left<initial.left*.25);
 soil.clear(p);
}
function priming(){
 const p=actor(),peer=actor(),m=body(p.c),source=m.geometry,original=m.material;
 assert(!soil.prime(null));
 assert(soil.prime(p));
 const mat=m.material,view=m.geometry,mask=view.attributes.verveEarth;
 assert.notEqual(mat,original);assert.notEqual(view,source);
 assert.equal(body(peer.c).material,original);
 assert.equal(soil.report(p).contacts,0);
 assert(!mask.array.some(Boolean),'preparing the display cannot create a mark');
 const sh={...T.ShaderLib.standard,uniforms:{}};
 mat.onBeforeCompile(sh);
 assert.equal(sh.uniforms.soilLoad.value.x,0);
 const version=mat.version;
 p.c.root.visible=false;tick(p,bed());p.c.root.visible=true;
 assert.equal(m.material,mat);
 assert(soil.prime(p));
 tick(p,bed());assert(mask.array.some(Boolean));
 assert(sh.uniforms.soilLoad.value.x>.5);
 soil.clear(p);
 assert.equal(soil.report(p).contacts,0);
 assert(!mask.array.some(Boolean));
 assert.equal(sh.uniforms.soilLoad.value.x,0);
 tick(p,bed());
 assert(mask.array.some(Boolean));
 assert.equal(m.material,mat);assert.equal(m.geometry,view);assert.equal(m.material.version,version);
 soil.release(p);
 assert.equal(m.material,original);assert.equal(m.geometry,source);
 soil.clear(p);
}
// Only pass the solver's right forearm contacts through the adapter. The
// rest of the body is still lying on the wet floor, including the other arm.
function sleeve(){
 const p=actor(),c=p.c,m=body(c),b=bed();
 soil.prime(p);
 const mat=m.material,mask=m.geometry.attributes.verveEarth;
 tick(p,b);tick(p,b);
 ctx.ragdoll(c,1.1,.25,-1.55);
 const arm=c.rag.parts.find(t=>t.bone.name==='Bip01_R_Forearm').b;
 for(let i=0;i<120;i++){
  ctx.physStep(1/60);
  const world=c.body.world,all=world.contacts;
  world.contacts=all.filter(e=>e.bi===arm||e.bj===arm);
  try{tick(p,b,1/60);}finally{world.contacts=all;}
 }
 assert.equal(m.material,mat);assert.equal(m.geometry.attributes.verveEarth,mask);
 const {skinIndex:j,skinWeight:w}=m.geometry.attributes;
 let total=0,marked=0;
 for(let i=0;i<mask.count;i++){
  let best=-1,name;
  for(const get of ['getX','getY','getZ','getW'])if(w[get](i)>best){
   best=w[get](i);name=m.skeleton.bones[j[get](i)].name;
  }
  if(name==='Bip01_R_Forearm')total++;
  if(mask.getZ(i)>0){
   assert.match(name,/^Bip01_R_(Forearm|Hand|Finger)/,'soil outside supported limb');
   if(name==='Bip01_R_Forearm')marked++;
  }
 }
 assert(marked>0&&marked<total*.6,'the exposed cuff must remain visible '+marked+'/'+total);
 assert(soil.report(p).regions.includes('R_Forearm'));
 ctx.releaseRagdoll(c);
 soil.clear(p);
 assert(!mask.array.some(Boolean),'clearing the primed material removes cloth pigment too');
 soil.release(p);
}
function edge(){
 const p=actor(),mesh=body(p.c);
 const b=bed((x,z)=>z>350.08?mud:road);
 tick(p,b);
 const r=soil.report(p);
 assert(r.left>.25&&r.left<.55,'toe-only contact loads less mud');
 for(let i=0;i<8;i++)tick(p,b);
 const partial=mesh.geometry.attributes.verveEarth.array.slice();
 soil.clear(p);
 const all=bed();
 for(let i=0;i<9;i++)tick(p,all);
 const full=mesh.geometry.attributes.verveEarth.array;
 let toe=0,heel=0;
 for(let i=0;i<full.length;i+=3){
  if(partial[i]>180)toe++;
  if(!partial[i]&&full[i]>150)heel++;
 }
 assert(toe>5&&heel>5,'toe and heel masks differ when crossing the edge');
 soil.clear(p);
 p.c.yaw=Math.PI/2;
 const side=bed((x,z)=>z<350?mud:road);
 tick(p,side);
 assert(soil.report(p).left>0&&soil.report(p).right===0);
 assert(side.prints.every(m=>Math.abs(m.yaw-Math.PI/2)<.55));
 soil.clear(p);
}
// Drive the actual ankle from a lifted toe to a flat plant on a uniform
// wet bed. Only the pose changes where the clay can adhere.
function roll(hz,stall=false){
 const p=actor(),mesh=body(p.c),dt=1/hz;
 const b=bed();b.height=()=>0;
 soil.prime(p);
 const {position,verveEarth:mask}=mesh.geometry.attributes;
 function snapshot(){
  const row={heel:0,toe:0,upper:0,cuff:0};
  for(let i=0;i<mask.count;i++){
   const v=mask.getX(i);
   if(!v)continue;
   // Male_Adult_07 has signed 16-bit bind positions, Z up and
   // toe pointing toward -Y. Inspect the left mask on that mesh.
   const y=position.getY(i)/32767,z=position.getZ(i)/32767;
   if(z<-.975&&y>.075)row.heel=Math.max(row.heel,v);
   if(z<-.975&&y<-.155)row.toe=Math.max(row.toe,v);
   if(z>-.951)row.upper=Math.max(row.upper,v);
   if(z>-.92)row.cuff=Math.max(row.cuff,v);
  }
  return row;
 }
 p.c.root.position.y=.035;
 ctx.updChar(p.c,0,0,true);
 const ankle=p.c.bones.LeftFoot,q=ankle.quaternion.clone();
 ankle.rotateZ(.26);soil.step(dt,p,b);
 p.c.root.position.y=.014;
 let t=0;
 while(t<.125-1e-6){
  const d=Math.min(dt,.125-t);soil.step(d,p,b);t+=d;
 }
 const heel=snapshot();
 ankle.quaternion.copy(q);p.c.root.position.y=0;
 soil.step(dt,p,b);
 const first=snapshot();
 t=dt;
 while(t<.25-1e-6){
  const d=Math.min(stall&&t<.1?.117:dt,.25-t);soil.step(d,p,b);t+=d;
 }
 const settled=snapshot();
 assert(heel.heel>130&&heel.toe===0,'raised toe picked up mud at '+hz+' Hz');
 assert(first.toe>0&&first.toe<85&&first.heel>=heel.heel,'a single sample flooded the toe');
 assert(settled.toe>180&&settled.heel>210,'mud missing from the loaded tread');
 assert(settled.upper>0&&settled.upper<65&&settled.cuff<30,'splashes stay thin up the shoe');
 assert.equal(b.prints.filter(o=>o.side===-1).length,1,'roll repeated the physical stamp');
 p.c.root.position.y=.2;
 const before=mask.array.slice();
 for(let i=0;i<hz;i++)soil.step(dt,p,b);
 assert.deepEqual(mask.array,before,'wet pigment changed in the air');
 soil.clear(p);soil.release(p);
 return settled;
}
function compareRoll(){
 const base=roll(60);
 for(const r of [roll(24),roll(30),roll(30,true)])
  for(const k in base)assert(Math.abs(r[k]-base[k])<10,'frame-dependent loading at '+k);
}
const times=[];
function walk(rate,stall=false){
 const p=actor(),b=bed((x,z)=>z>=349.5&&z<=350.5?mud:road);
 p.c.root.position.z=347.4;
 let t=0;
 while(t<10){
  const dt=stall&&t>=1.45&&t<1.5?.12:1/rate;
  p.c.root.position.z+=1.5*dt;
  ctx.updChar(p.c,1.5,dt,true);
  const start=performance.now();soil.step(dt,p,b);times.push(performance.now()-start);
  t+=dt;
 }
 const marks=b.prints;
 assert(marks.length>=18&&marks.length<=23,'walk cadence '+rate+' '+marks.length);
 for(let i=1;i<marks.length;i++){
  assert(marks[i].z-marks[i-1].z>.4,'duplicate strike');
  assert.notEqual(marks[i].side,marks[i-1].side,'alternating gait');
 }
 assert(marks.some(m=>m.z>=349.5&&m.z<=350.5));
 const tracks=marks.filter(m=>m.z>350.5&&m.amount>0);
 assert(tracks.length>=6);
 for(const side of [-1,1]){
  const shoe=tracks.filter(m=>m.side===side);
  for(let i=1;i<shoe.length;i++)assert(shoe[i].amount<shoe[i-1].amount,'taper after leaving soil');
 }
 assert.equal(soil.report(p).transfers,marks.filter(m=>m.amount>.001).length);
 soil.clear(p);
}
function sprint(){
 const p=actor(),b=bed((x,z)=>z<352?mud:road),dt=1/60,speed=6.9;
 soil.prime(p);
 const mat=body(p.c).material;
 for(let i=0;i<240;i++)tick(p,b,dt,speed);
 assert(b.prints.length>=12&&b.prints.length<=16,'sprint cadence');
 for(let i=1;i<b.prints.length;i++){
  assert.notEqual(b.prints[i].side,b.prints[i-1].side);
  assert(b.prints[i].z-b.prints[i-1].z>1.2);
 }
 assert.equal(body(p.c).material,mat);
 soil.release(p);
}
// Repeat the High crossing on the live height field. The fitted foot
// correction can hold a toe near the ground even through a full swing.
function repairBed(){
 for(const script of ['works-plan','ground-field','clay','recovery'])load('js/streets/verve/'+script+'.js');
 const clay=ctx.VerveClay.create(),grid=clay.grid;
 // Continue onto the 15 cm west sidewalk past the surveyed road.
 const height=(x,z)=>grid.height(x,z)??ctx.VerveWorksPlan.surface(x,z)??.15;
 const b=bed((x,z)=>({kind:grid.contains(x,z)?'mud':'asphalt',height:height(x,z),
  mud:clay.mud(x,z),moisture:clay.wet(x,z)}));
 b.height=height;b.ceiling=()=>Math.max(.16,grid.geo.boundingBox.max.y);
 const record=b.print;
 b.print=mark=>{
  record(mark);
  if(grid.contains(mark.x,mark.z))clay.print(mark);
 };
 const p=actor(),c=p.c,m=body(c),recovery=ctx.VerveRecovery.create(b);
 p.pos=new T.Vector3();soil.prime(p);
 function place(x,phase){
  recovery.cancel();clay.reset();soil.clear(p);
  p.pos.set(x,height(x,350),350);c.root.position.copy(p.pos);
  c.yaw=p.yaw=-Math.PI/2;p.spd=p.pace=0;
  ctx.updChar(c,0,0,true);c.mixer.setTime(phase);ctx.updChar(c,0,0,true);
  recovery.ground(p);soil.step(1/60,p,b);grid.flush();b.prints.length=0;
 }
 for(const hz of [24,30,60]){
  for(const [target,phase,stall] of [[1.5,0,false],[2.34,.42,false],[2.808,.28,true],[3.9,.73,true]]){
   place(253,phase);
   let time=0;
   while(p.pos.x>244.5&&time<8){
    const dt=stall&&time<.86&&time+1/hz>=.86?.117:1/hz;
    time+=dt;recovery.unpose();
    const speed=grid.contains(p.pos.x,350)?target*(.99-.28*clay.mud(p.pos.x,350)):target;
    p.spd=p.pace+=(speed-p.pace)*(1-Math.exp(-8*dt));
    p.pos.x-=p.pace*dt;p.pos.y=height(p.pos.x,350);
    const at=c.root.position;
    at.set(p.pos.x,at.y+(p.pos.y-at.y)*Math.min(1,dt*12),350);
    ctx.updChar(c,p.spd,dt,true);
    recovery.ground(p,clay.box);
    soil.step(dt,p,b);grid.flush();
   }
   const r=soil.report(p),marks=b.prints.filter(o=>grid.contains(o.x,o.z));
   assert(marks.length>=(target===3.9?2:3)&&marks.length<=4,'unexpected impressions '+hz+' '+target+' '+marks.length);
   for(let k=1;k<marks.length;k++)assert.notEqual(marks[k-1].side,marks[k].side);
   assert(r.leftRim>.3&&r.rightRim>.3,'both actual soles crossed the repair');
   for(const side of [-1,1])assert(b.prints.some(o=>o.x<249.5&&o.side===side&&o.amount>.01),'missing outbound track');
  }
  place(250.04,0);
  assert(recovery.start(p));
  let elapsed=0;
  while(recovery.busy&&elapsed<4){
   const dt=elapsed<.73&&elapsed+1/hz>=.73?.117:1/hz;
   elapsed+=dt;recovery.unpose();ctx.updChar(c,0,dt,true);recovery.step(dt,p);
   soil.step(dt,p,b,recovery.busy?recovery.contacts:null);grid.flush();
  }
  assert(!c.body&&!recovery.busy);
  const r=soil.report(p);
  assert.equal(r.bodyContacts,b.prints.filter(o=>o.kind==='cloth').length);
  const {skinWeight:w,skinIndex:j,verveEarth:mask}=m.geometry.attributes;
  const counts={};
  for(let i=0;i<mask.count;i++){
   let best=-1,key;
   for(const read of ['getX','getY','getZ','getW'])if(w[read](i)>best){
    best=w[read](i);key=m.skeleton.bones[j[read](i)].name.slice(6).replace(/Finger.*/,'Hand');
   }
   const row=counts[key]??={total:0,marked:0,heavy:0};
   row.total++;
   if(mask.getZ(i))row.marked++;
   if(mask.getZ(i)>80)row.heavy++;
  }
  for(const key of ['R_Hand','L_Hand','R_Forearm','L_Forearm','Pelvis','Spine2']){
   const {total,marked,heavy}=counts[key];
   assert(marked>0&&marked<total*.55,'overspread or absent '+hz+' '+key+' '+marked+'/'+total);
   if(!key.endsWith('Hand'))assert(heavy>1,'no concentrated pigment on '+key);
  }
 }
 soil.release(p);
}
function tumble(raised){
 const p=actor(),b=bed(),c=p.c,m=body(c),source=m.geometry;
 const platform=raised&&ctx.physBox(245,257,0,.75,345,355);
 c.root.position.y=raised?.75:0;
 tick(p,b);tick(p,b);
 ctx.ragdoll(c,1.1,.25,-1.55);
 tick(p,b);assert.equal(soil.report(p).bodyContacts,0,'a fall alone does not soil clothing');
 for(let i=0;i<65;i++){
  ctx.physStep(1/30);tick(p,b);
 }
 const r=soil.report(p);
 if(raised){
  assert.equal(r.bodyContacts,0);assert.equal(r.regions.length,0);assert.equal(source,m.geometry);
  ctx.physRemove(platform);
 }else{
  assert(r.bodyContacts>=4&&r.bodyContacts<35,'resting solver contacts deduplicated');
  assert.equal(r.bodyContacts,b.prints.filter(m=>m.kind==='cloth').length);
  assert(r.regions.some(k=>/Thigh|Calf/.test(k)));
  assert(r.regions.some(k=>/Spine|Pelvis/.test(k)));
  assert(r.regions.some(k=>/Hand|Forearm/.test(k)));
  const mask=m.geometry.attributes.verveEarth;
  const count=mask.array.filter((v,i)=>i%3===2&&v).length;
  assert(count>40&&count<mask.count*.6,'local body mask');
  ctx.releaseRagdoll(c);c.root.position.set(251,0,350);
  tick(p,b);
  assert.equal(m.geometry.attributes.verveEarth,mask);
  soil.release(p);assert.equal(m.geometry,source);
  tick(p,b);
  assert.deepEqual(m.geometry.attributes.verveEarth.array,mask.array,'stains survive visual streaming');
 }
 ctx.releaseRagdoll(c);soil.clear(p);assert.equal(m.geometry,source);
}
async function cast(){
 const p=actor('Female_Adult_01'),b=bed(),c=p.c;
 const model=await loader.loadAsync('assets/residents/cast/AH-R0032.gltf');
 c.resident={name:'Resident',residentId:'AH-R0032',personId:'AH-R0032'};
 const instance=ctx.ResidentRig.install(c,{scene:model.scene});
 ctx.ResidentCast={modelRoot:()=>instance.root};
 const shoe=instance.root.getObjectByName('Shoe_l'),source=shoe.material;
 for(let i=0;i<60;i++)tick(p,b,1/30,1.5,instance.update);
 assert(b.prints.length>=3&&soil.report(p).left>0&&soil.report(p).right>0);
 assert.notEqual(shoe.material,source);assert(!body(c).geometry.attributes.verveEarth);
 instance.dispose();delete ctx.ResidentCast;
 tick(p,b);
 assert.equal(shoe.material,source);
 assert(body(c).geometry.attributes.verveEarth,'stream fallback still has the same dirty shoes');
 c.resident={personId:'AH-R0033'};
 tick(p,bed(()=>road));assert.equal(soil.report(p).left,0);
 assert(!body(c).geometry.attributes.verveEarth,'a recycled slot starts clean');
 soil.clear(p);
}
async function fitted(){
 const p=actor(),b=bed(),study=ctx.PlayerStudy;
 let lab;
 await study.prepare(new URLSearchParams('study=player'),{preview:async()=>lab=await wardrobe.preview()});
 p.pace=0;
 tick(p,b,1/30,0,dt=>study.tick(dt,p,{play:true}));
 assert(study.info().active);
 for(const name of ['Sole','Leather'])assert(lab.root.getObjectByName(name).geometry.attributes.verveEarth,name);
 assert(!body(p.c).geometry.attributes.verveEarth);
 assert(!lab.root.getObjectByName('Field').geometry.attributes.verveEarth);
 study.detach();tick(p,b);
 assert(body(p.c).geometry.attributes.verveEarth);
 assert(!lab.root.getObjectByName('Sole').geometry.attributes.verveEarth);
 soil.clear(p);lab.dispose();
}
async function run(){
 ctx.addAnimSource('x',await loader.loadAsync('models/anim_x.json'),0,null);
 for(const name of ['Male_Adult_07','Female_Adult_01'])
  ctx.addTemplate(name,await loader.loadAsync('models/'+name+'.json'),'player','x',{idle:'idle',walk:'walk',run:'run'});
 ctx.physInit();
 isolation();priming();edge();compareRoll();for(const hz of [24,30,60])walk(hz);walk(30,true);sprint();
 tumble(true);tumble(false);sleeve();repairBed();
 await cast();await fitted();
 times.sort((a,b)=>a-b);
 console.log('Verve soil contact passed. VM walking adapter ms, samples / median / p95 / max',
  times.length,...[.5,.95,1].map(q=>times[Math.floor((times.length-1)*q)].toFixed(3)));
}
run().catch(error=>{console.error(error);process.exitCode=1;});
