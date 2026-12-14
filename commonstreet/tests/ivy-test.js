/* Exercise the shipped lease, rig, sleeve grip and wood contact without
 * rendering a city. Optionally record the live Three poses for the editor. */
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');
const {pathToFileURL,fileURLToPath} = require('node:url');
const base = path.resolve(__dirname,'..');
const baseURI = pathToFileURL(base+path.sep).href;
const THREE = require(path.join(base,'lib/three.min.js'));
const read = file => fs.readFileSync(fileURLToPath(new URL(file,baseURI)));
let requests = 0, releases = 0, damaged = false;
function binary(url) {
  requests++;
  const data = read(url);
  return data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
}
THREE.FileLoader.prototype.load = function(url, done, progress, fail) {
  queueMicrotask(()=>{
    try { done(binary(url)); } catch(error) { fail(error); }
  });
};
THREE.TextureLoader.prototype.load = function(url,done) {
  const map = new THREE.Texture();
  map.addEventListener('dispose',()=>releases++);
  queueMicrotask(()=>done(map));
  return map;
};
const ctx = vm.createContext({
  console, Blob, THREE, URL, URLSearchParams, TextDecoder, AbortController,
  location:{hostname:'localhost',search:''},
  document:{baseURI},navigator:{userAgent:'node'},window:{},
  fetch:async url=>{
    const data=binary(url);
    if (damaged) new Uint8Array(data)[1]^=1;
    return {ok:true,arrayBuffer:async()=>data};
  }
});
ctx.self=ctx;
for (const file of ['lib/GLTFLoader.js','js/residents/resident-assets.js','js/residents/ivy.js']) {
  vm.runInContext(read(file).toString(),ctx);
}
const ivy=ctx.IvyKnight;
const frame=new THREE.Vector3();
const samples=[];
async function lifecycle() {
  assert.equal(ivy.id,'AH-R0384');
  assert.equal(requests,0);
  const cancelled=ivy.acquire();
  assert.equal(ivy.acquire(),null);
  cancelled.release();
  cancelled.release();
  assert.equal(await cancelled.ready,null);
  assert.equal(cancelled.root.children.length,0);
  damaged=true;
  const retry=ivy.acquire();
  await assert.rejects(retry.ready,/matching performance/);
  assert.equal(retry.activity,'released');
  damaged=false;
}
function setup(root) {
  let total=0;
  root.traverse(m=>{
    if(!m.isSkinnedMesh) return;
    total+=m.geometry.index.count/3;
    const {skinWeight:w,skinIndex:j}=m.geometry.attributes;
    for(let i=0;i<w.count;i++){
      const weights=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];
      assert(Math.min(...weights)>=0);
      assert(Math.abs(weights.reduce((a,b)=>a+b,0)-1)<.00001);
      assert(Math.max(j.getX(i),j.getY(i),j.getZ(i),j.getW(i))<m.skeleton.bones.length);
    }
  });
  assert(total<121842);
  console.log(total,'submitted triangles');
}
function lowest(mesh) {
  let bottom=Infinity;
  for(let j=0;j<mesh.geometry.getAttribute('position').count;j++){
    mesh.boneTransform(j,frame);
    bottom=Math.min(bottom,frame.y);
  }
  return bottom;
}
async function exercise(hz,destination,interrupt=false) {
  const actor = ivy.acquire();
  const scene = new THREE.Group();
  const root=actor.root;
  scene.add(root);
  assert.equal(await actor.ready,actor);
  assert.equal(actor.album.userData.title,'Landing Light');
  assert.equal(ivy.acquire(),null);
  if(hz===24 && !interrupt) setup(root);
  const body = root.getObjectByName('Ivy');
  const coat = root.getObjectByName('Windbreaker');
  const position = coat.geometry.attributes.position;
  const sole = root.getObjectByName('Soles');
  const skeleton = body.skeleton;
  const poses = [];
  if(destination && ctx.location.search){
    const {position,normal}=root.getObjectByName('RoseTee').geometry.attributes;
    fs.writeFileSync(destination+'-knit.bin',Buffer.concat([position,normal,body.geometry.attributes.normal].map(a=>
      Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))));
  }
  const file = destination ? fs.openSync(destination+'.bin','w') : null;
  const actions = new Set();
  let floor=Infinity,raised=0,held=0,step=0;
  let last=position.array.slice();
  // Protect the photographic eye registration. Check the full iris span,
  // avoiding the earlier lower mask which stretched the iris on closure.
  const keys=body.geometry.morphAttributes.position;
  const attrs=body.geometry.attributes.position;
  assert.equal(keys.length,4);
  for(const sign of [-1,1]) {
    const open=[],closed=[];
    let drop=0;
    for(let j=0;j<attrs.count;j++){
      if(Math.abs(attrs.getX(j)-sign*.032)>.006 ||
         Math.abs(attrs.getY(j)-1.573)>.006 || attrs.getZ(j)<.052) continue;
      open.push(attrs.getY(j));
      closed.push(attrs.getY(j)+keys[0].getY(j));
      drop+=keys[2].getY(j);
    }
    assert(open.length>5);
    assert(drop/open.length<-.004);
    const ratio=(Math.max(...closed)-Math.min(...closed))/(Math.max(...open)-Math.min(...open));
    assert(ratio>.06 && ratio<.2);
  }
  const pads=[];
  let gap=0;
  const raw=body.geometry.attributes.position;
  const review=ctx.location.search==='?vinyl=review';
  const fingers=['R','L'].map(side=>root.getObjectByName('Little'+side+'2'));
  const lastFinger=[0,0];
  if(review){
    const tee=root.getObjectByName('RoseTee').geometry.attributes.position;
    let rear=0;
    for(let i=0;i<tee.count;i++)if(tee.getZ(i)<-.09)rear=Math.max(rear,tee.getY(i));
    assert(rear>1.451&&rear<1.453);
    const n=body.geometry.attributes.normal;
    for(let i=0;i<raw.count;i++){
      if(raw.getY(i)>=1.465||raw.getZ(i)>-.085||Math.abs(raw.getX(i))>.012)continue;
      assert(n.getZ(i)<-.9);
    }
  }
  for(const side of [-1,1]) for(const wall of [-1,1]){
    let best=Infinity,contact=-1;
    for(let j=0;j<raw.count;j++){
      const x=raw.getX(j)*side,z=wall*(raw.getZ(j)-.408);
      if(x<.123||x>.155||z<.0025||z>best) continue;
      best=z;
      contact=j;
    }
    assert(best<.004);
    pads.push(contact);
  }
  for(let i=0;i<=hz*9;i++){
    const t=i/hz;
    const near=interrupt ? t>=1.72 && t<4.2 : t>=4.91 && t<7.3;
    actor.update(i ? 1/hz : 0,{near,yaw:interrupt?-.62:.54,wind:2.7});
    root.updateMatrixWorld(true);
    skeleton.update();
    actions.add(actor.activity);
    assert(skeleton.boneMatrices.every(Number.isFinite));
    const contact=lowest(actor.album);
    floor=Math.min(floor,contact);
    raised=Math.max(raised,contact);
    if (actor.activity==='offer') {
      assert(Math.abs(contact-.95)<1e-5);
      held++;
    }
    for(const [side,finger] of fingers.entries()){
      const turn=Math.abs(finger.rotation.y);
      if(!review||contact>.95001)assert(turn<1e-5,'released with unsupported sleeve');
      if(review&&actor.activity==='offer')assert(turn>.14);
      if(i)assert(Math.abs(turn-lastFinger[side])*hz<.7,'abrupt finger curl');
      lastFinger[side]=turn;
    }
    if(i%5===0) assert(Math.abs(lowest(sole))<1e-5);
    const inverse=actor.record.matrixWorld.clone().invert();
    for(const index of pads) {
      body.boneTransform(index,frame);
      frame.applyMatrix4(inverse);
      assert(Math.abs(frame.x)<.1575 && Math.abs(frame.y)<.1575);
      gap=Math.max(gap,Math.abs(frame.z)-.0025);
      assert(Math.abs(frame.z)>.0024 && Math.abs(frame.z)<.0043);
    }
    for(let j=0;j<last.length;j++) step=Math.max(step,Math.abs(last[j]-position.array[j]));
    last.set(position.array);
    if(destination) {
      poses.push({matrices:Array.from(skeleton.boneMatrices),morphs:body.morphTargetInfluences.slice(),
                  phase:actor.phase,activity:actor.activity});
      fs.writeSync(file,Buffer.from(position.array.buffer,position.array.byteOffset,position.array.byteLength));
    }
  }
  if(destination){
    fs.closeSync(file);
    fs.writeFileSync(destination+'.json',JSON.stringify(poses));
  }
  console.log(hz,interrupt?'interrupt':'show','support range',floor,raised,'max component step',step);
  assert(floor>.94999 && floor<.95001 && raised>1.03);
  assert(actions.has('read')&&actions.has('lift')&&actions.has('lower'));
  if(interrupt) assert(actions.has('acknowledge'));
  else assert(held>hz);
  assert(step<.034);
  if(review)assert(gap<.0012);
  actor.update(.72,{near:true,yaw:-.64,wind:4});
  assert(Number.isFinite(actor.phase));
  const before=releases;
  actor.release();
  assert.equal(scene.children.length,0);
  assert.equal(actor.album,null);
  assert(releases>before);
  assert.equal(ctx.ResidentAssets.resourceCount(),0);
  samples.push({hz,interrupt,albumLowM:floor,albumHighM:raised,offerFrames:held,
    largestComponentStepM:step,maxSampledPadGapMM:gap*1000,activities:[...actions]});
}
(async()=>{
  await lifecycle();
  const dest=process.argv[2]==='--record' ? process.argv[3] : null;
  for(const review of dest?[process.argv.includes('--vinyl')]:[false,true]){
    ctx.location.search=review?'?vinyl=review':'';
    for(const hz of [24,30,60]) await exercise(hz,hz===24?dest:null);
    await exercise(24,dest?dest+'-interrupt':null,true);
  }
  if (dest && process.argv[4]) {
    fs.writeFileSync(process.argv[4], JSON.stringify({id:ivy.id,samples},null,2)+'\n');
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
