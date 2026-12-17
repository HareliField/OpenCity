/* Load and exercise production street GLBs without a browser. */
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm');
const { pathToFileURL, fileURLToPath } = require('node:url');
const dir = path.resolve(__dirname, '..'),
  THREE = require(path.join(dir, 'lib/three.min.js'));
const base = pathToFileURL(dir + path.sep).href;
function url(link, prefix) {
  return new URL(link, prefix || base);
}
function bytes(link) {
  return link.protocol === 'data:'
    ? Buffer.from(link.href.slice(link.href.indexOf(',') + 1), 'base64')
    : fs.readFileSync(fileURLToPath(link));
}
THREE.FileLoader.prototype.load = function (link, onload, progress, onerror) {
  const target = url(link, this.path);
  queueMicrotask(() => {
    try {
      const b = bytes(target);
      onload(
        this.responseType === 'arraybuffer'
          ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
          : b.toString()
      );
    } catch (e) {
      onerror(e);
    }
  });
};
THREE.TextureLoader.prototype.load = function (link, onload, progress, onerror) {
  const texture = new THREE.Texture(),
    target = url(link, this.path);
  queueMicrotask(() => {
    try {
      if(target.protocol!=="blob:")assert(bytes(target).length);
      onload(texture);
    } catch (e) {
      onerror(e);
    }
  });
  return texture;
};
const ctx = vm.createContext({
  THREE,
  console,
  URL,
  Blob,
  assert,
  TextDecoder,
  window: {},
  navigator: { userAgent: 'node' },
  document: { baseURI: base },
  fetch: async (target) => {
    const b = bytes(url(target));
    return {
      ok: true,
      json: async () => JSON.parse(b.toString()),
      arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
    };
  }
});
ctx.self = ctx;
function run(code) {
  return vm.runInContext(code, ctx);
}
function file(name) {
  run(fs.readFileSync(path.join(dir, name), 'utf8'));
}
file('lib/GLTFLoader.js');
file('lib/SkeletonUtils.js');
run(
  'const V3=THREE.Vector3,CV=THREE.Vector3,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),PoliceDepartment={cases:[],identify(){}},peds=[],cops=[],gang=[],guards=[],departmentPeople=[],player={pos:new V3(),car:null}; let time=0;const streetPedReserved=()=>false;'
);
file('js/residents/chars.js');
for (const name of [
  'resident-assets',
  'resident-motion',
  'resident-rig',
  'resident-cast',
  'resident-contact',
  'pavement-pose'
])
  file('js/residents/' + name + '.js');
file('js/residents/resident-secondary.js');
file('js/residents/street-wardrobe.js');
run(`
const scene=new THREE.Scene(),LOWSHADOW=false;
async function check(){
 const ld=u=>new THREE.GLTFLoader().loadAsync(new URL(u,document.baseURI).href);
 await ResidentCast.load();await ResidentMotion.load();
 addAnimSource('x',await ld('models/anim_x.json'),0,null);
 const requests=[],pending=[];
 const initial=await StreetWardrobe.load(u=>{
  requests.push(u);
  if(requests.length<=2)return ld(u);
  return new Promise(resolve=>pending.push(async()=>resolve(await ld(u))));
 },true);
 assert.equal(requests.length,2);
 assert(StreetWardrobe.ready);
 addTemplate('stream',{scene:initial},'m','x',{idle:'idle',walk:'walk',run:'run',talk:'agree'});
 const sample=makeChar('stream');
 StreetWardrobe.fit(sample,4,0);
 const temporary=sample.streetMesh.geometry;
 globalThis.camera={position:new V3(90,0,0)};
 StreetWardrobe.pose(sample,0,0);
 assert.equal(pending.length,0);
 delete globalThis.camera;
 for(const i of [4,4,6,8,4]){
  StreetWardrobe.fit(sample,i,0);
  StreetWardrobe.pose(sample,0,0);
 }
 assert.equal(pending.length,2);
 await Promise.all(pending.map(done=>done()));
 StreetWardrobe.pose(sample,0,0);
 assert.notEqual(sample.streetMesh.geometry,temporary);
 assert.equal(sample.streetMesh.userData.streetBody,5);
 removeChar(sample);
 addTemplate('test',{scene:await StreetWardrobe.load(ld)},'m','x',{idle:'idle',walk:'walk',run:'run',talk:'agree'});
 const c=makeChar('test'),mesh=c.model.getObjectByName('StreetBody');
 const bodies=new Set(),styles=new Set(),all=new Set();
 for(const row of ResidentCast.search('')){
  if(row.personId.startsWith('ah-pd-'))continue;
  StreetWardrobe.dress(c,row);
  bodies.add(mesh.geometry);styles.add(mesh.material);all.add(mesh.userData.streetBody);
 }
 assert.equal(bodies.size,20);assert.equal(styles.size,140);
 console.log(bodies.size,'bodies',styles.size,'combinations');
 const counts=new Map();
 for(const row of ResidentCast.search('').filter(r=>r.personId.startsWith('ah-pd-'))){
  ResidentCast.bind(c,row.personId,false);
  const id=mesh.userData.streetBody;
  assert([21,22,28].includes(id));assert.equal(mesh.userData.outfit,14);
  counts.set(id,(counts.get(id)||0)+1);
  ResidentCast.unbind(c);
  c.seated=true;c.role='ai';
  ResidentCast.seat({officer:row,mesh:c.root},c);
  assert.equal(mesh.userData.streetBody,id);assert.equal(mesh.userData.outfit,14);
  ResidentCast.unbind(c);c.seated=false;
 }
 for(const id of [21,22,28])assert.equal(counts.get(id),16);
 console.log('Department models',Object.fromEntries(counts));
 ResidentCast.bind(c,'AH-R0002');
 const info=JSON.stringify(mesh.userData);
 const driver=makeChar('test'),car={mesh:driver.root,castDriver:c.resident};
 driver.role='ai';car.seatedDriver=driver;
 ResidentCast.seat(car,driver);
 assert.equal(JSON.stringify(driver.model.getObjectByName('StreetBody').userData),info);
 assert.equal(ResidentCast.releaseCar(car),'AH-R0002');
 removeChar(driver);
 for(let i=0;i<20;i++){
  for(const k of [1,6]){
   StreetWardrobe.fit(c,i,k);
   const shell=mesh.getObjectByName('PaddedVest');
   assert(shell.geometry.index.count>300);
   assert.equal(shell.skeleton,mesh.skeleton);
   assert.equal(shell.morphTargetInfluences,mesh.morphTargetInfluences);
  }
 }
 ResidentCast.unbind(c);ResidentCast.bind(c,'AH-R0002');
 assert.equal(JSON.stringify(mesh.userData),info);
 const pose=new V3(),bounds=new THREE.Box3();
 for(const speed of [0,1.5,5.6]){
  for(let i=0;i<15;i++){
   updChar(c,speed,1/30,true);ResidentCast.tick(1/30,new V3(),5);
   c.root.updateMatrixWorld(true);
   for(const g of bodies){
    mesh.geometry=g;
    for(let j=0;j<g.attributes.position.count;j+=103){
     mesh.boneTransform(j,pose.fromBufferAttribute(g.attributes.position,j));
     bounds.expandByPoint(pose);
    }
   }
  }
  console.log(speed,bounds.min.toArray(),bounds.max.toArray());
  assert(bounds.min.y>-.35&&bounds.max.y<2.2&&bounds.max.x<1);
 }
 assert(mesh.morphTargetInfluences.some(x=>x!==0));
 ResidentMotion.play(c,'get_up');ResidentCast.tick(.05,new V3(),5);
 assert(Number.isFinite(c.model.position.y));
 delete c.residentTake;
 const hipTrack=TPL.test.clips.walk.tracks.find(t=>t.name==='Bip01_Pelvis.quaternion');
 assert(hipTrack.values.every(Number.isFinite));
 const v=new V3(),u=new V3();
 let highest=0,low=1,errors=0,checked=0;
 const update=StreetWardrobe.motion(c);
 for(let i=0;i<28;i++){
  StreetWardrobe.fit(c,i,StreetWardrobe.officers.includes(i)?14:0);
  const g=mesh.geometry,at=g.attributes;
  const hands=[],feet=[],face=[];
  for(let j=0;j<at.position.count;j++){
   v.fromBufferAttribute(at.position,j);
   if(v.y<.07)feet.push(j);
   if(v.y>1.56&&Math.abs(v.x)<.075&&v.z>.04)face.push(j);
   if(Math.abs(v.x)>.805)hands.push(j);
   for(let k=0;k<4;k++){
    const b=at.skinIndex.array[4*j+k],w=at.skinWeight.array[4*j+k];
    if(w>0&&v.y<1.15)assert(b<35||b>72,'Arm influence below torso');
    if(w>0&&v.y<.14)assert(b===75||b===79,'Foot split');
   }
  }
  assert(hands.length&&feet.length&&face.length);
  for(const [key,speed] of [['idle',0],['walk',1.5],['run',5.6],['fight',0],['punch',0],['jump',0],['dodge',0],['sidestep',0],['wave',0],['stumble',0],['get_up',0]]){
   for(let frame=0;frame<12;frame++){
    c.guard=Number(key==='fight'||key==='punch');
    c.punch=c.guard&&frame<6?frame/6:-1;
    if(ResidentMotion.duration(key))c.residentTake={key,elapsed:frame/12*ResidentMotion.duration(key)};
    else delete c.residentTake;
    updChar(c,speed,1/20,true);update(1/20);c.root.updateMatrixWorld(true);
    let floor=Infinity;
    for(const j of feet){
     mesh.boneTransform(j,v).applyMatrix4(mesh.matrixWorld);
     floor=Math.min(floor,v.y);
    }
    if(['idle','walk','run','fight','punch','jump'].includes(key)){
     if(floor<-.01||!Number.isFinite(floor))errors++;
     low=Math.min(floor,low);
     if(key==='jump')highest=Math.max(highest,floor);
    }
    // The lower face must undergo one rigid transform even during the turn.
    const start=face[0],end=face[face.length-1];
    const distance=v.fromBufferAttribute(at.position,start).distanceTo(u.fromBufferAttribute(at.position,end));
    assert(Math.abs(mesh.boneTransform(start,v).distanceTo(mesh.boneTransform(end,u))-distance)<.001);
    assert(mesh.morphTargetInfluences.every(Number.isFinite));
    checked++;
   }
  }
 }
 console.log('Action samples',checked,'lowest sole',low,'jump clearance',highest,'invalid contacts',errors);
 assert.equal(errors,0);assert(highest>.24&&highest<.4);
 const rows=ResidentCast.search('').slice(0,245);
 const lots=Array.from({length:256},(_,n)=>({i:n%16,j:n>>4,x0:(n%16)*64,x1:(n%16)*64+64,z0:(n>>4)*64,z1:(n>>4)*64+64}));
 const crowd=[];
 const groups=StreetWardrobe.distribute(crowd,lots,(b,i,k,group)=>{
  const pos=new V3(b.x0+10+k,0,b.z0+12+i);
  if(group.some(q=>pos.distanceTo(q.pos)<105))return null;
  const actor={pos,c:makeChar('test')};
  actor.c.resident=rows[crowd.length];crowd.push(actor);return actor;
 });
 assert.equal(crowd.length,245);
 for(const [i,g] of groups.entries()){
  assert.equal(g.length,i<20?10:9);
  assert.equal(new Set(g.map(p=>p.c.streetMesh.userData.outfit)).size,g.length);
  for(const p of g)removeChar(p.c);
 }
 removeChar(c);
}
check()`).catch(e=>{console.error(e);process.exitCode=1;});
