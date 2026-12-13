/* The shipped Three loader, real actor and solved cache. Only texture decoding is
 * stubbed. Optional --record writes actor-space poses for the CPU film and master. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {fileURLToPath, pathToFileURL} = require('node:url');
const base = path.resolve(__dirname,'..');
const baseURI = pathToFileURL(base+path.sep).href;
const THREE = require(path.join(base,'lib/three.min.js'));
const read = url => fs.readFileSync(fileURLToPath(new URL(url,baseURI)));
const requests = [];
let fail = false;
THREE.FileLoader.prototype.load = function(url, done, progress, error) {
  requests.push(url);
  queueMicrotask(() => {
    try {
      const b = read(url);
      done(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
    } catch (e) { error(e); }
  });
};
let released = 0;
THREE.TextureLoader.prototype.load = function(url, done) {
  const t = new THREE.Texture();
  t.addEventListener('dispose', () => ++released);
  queueMicrotask(() => done(t));
  return t;
};
const ctx = vm.createContext({
  THREE, Blob, TextDecoder, URL, AbortController, document:{baseURI}, window:{},
  console, navigator:{userAgent:'node'},
  fetch:async url => {
    requests.push(url);
    const b = read(url);
    return {ok:!fail, status:503, arrayBuffer:async () => b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
  }
});
ctx.self = ctx;
for (const script of ['lib/GLTFLoader.js','js/residents/resident-assets.js','js/residents/miro.js']) {
  vm.runInContext(read(script).toString(), ctx);
}
const Miro = ctx.MiroQuade;
const tick = () => new Promise(resolve => setImmediate(resolve));
async function lifecycle() {
  assert.equal(Miro.id, 'AH-R0046');
  assert.equal(requests.length, 0);
  const abandoned = Miro.acquire();
  assert.equal(Miro.acquire(), null);
  abandoned.release();
  abandoned.release();
  assert.equal(await abandoned.ready, null);
  await tick();
  assert.equal(abandoned.root.children.length,0);
  fail = true;
  const unavailable = Miro.acquire();
  await assert.rejects(unavailable.ready,/503/);
  await tick();
  assert.equal(unavailable.activity,'released');
  fail = false;
}
function materials(root) {
  const objects = [];
  root.traverse(m => {
    if (!m.isSkinnedMesh) return;
    objects.push(m);
    const {skinIndex:j,skinWeight:w} = m.geometry.attributes;
    for (let i=0; i<w.count; i++) {
      const weights=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];
      assert(Math.abs(weights.reduce((a,b)=>a+b,0)-1)<1.e-5);
      assert(Math.min(...weights)>=0);
      assert(Math.max(j.getX(i),j.getY(i),j.getZ(i),j.getW(i))<m.skeleton.bones.length);
    }
  });
  assert.equal(objects.length,13);
  const triangles = objects.reduce((n,m) => n+m.geometry.index.count/3,0);
  assert(triangles<121842);
  console.log('Miro',objects.length,'meshes,',triangles,'triangles,',objects[0].skeleton.bones.length,'bones');
}
function snapshot(root, raw) {
  const body = root.getObjectByName('Miro');
  const skeleton = body.skeleton;
  root.updateMatrixWorld(true);
  skeleton.update();
  const matrices = skeleton.boneMatrices;
  assert(matrices.every(Number.isFinite));
  const wrist = root.getObjectByName('HandR').getWorldPosition(new THREE.Vector3());
  if (raw) {
    const pose = skeleton.bones.flatMap(b => [...b.position.toArray(), ...b.quaternion.toArray()]);
    raw.push({matrices:Array.from(matrices),pose,morphs:body.morphTargetInfluences.slice()});
  }
  return wrist;
}
async function check(hz, record, midReach=false) {
  const lease = Miro.acquire();
  const parent = new THREE.Group();
  parent.add(lease.root);
  assert.equal(await lease.ready,lease);
  assert.equal(Miro.acquire(),null);
  const root = lease.root;
  if (hz===24 && !midReach) materials(root);
  const sole = root.getObjectByName('Soles');
  const token = root.getObjectByName('Zip');
  const coat = root.getObjectByName('Denim');
  const position = coat.geometry.getAttribute('position');
  // West-facing price card on rack i=8, row 3. Miro turns +π/2 toward east.
  const hand = root.getObjectByName('Miro');
  const rest = hand.geometry.getAttribute('position');
  const digits = [];
  for (let k=0;k<rest.count;k++) {
    if (rest.getY(k)<.825 && rest.getX(k)<0) digits.push(k);
  }
  let closest = Infinity, reach = 0;
  const start = position.array.slice();
  let maxLift=0, maxGaze=0, maxBlink=0, maxStep=0;
  const history = record ? [] : null;
  const output = record ? fs.openSync(record+'.bin','w') : null;
  const phases = new Set();
  let prev = start;
  for (let i=0; i<=hz*9; i++) {
    const t = i/hz;
    const cue = midReach ? {near:t>=1.9 && t<3.7, yaw:-.65, wind:5} :
      {near:t>=6.4 && t<8.3, yaw:.62, wind:2};
    lease.update(!i ? 0 : 1/hz,cue);
    phases.add(lease.activity);
    const wrist = snapshot(root, history);
    assert(Math.abs(wrist.x)<.45 && wrist.z<.82);
    maxLift = Math.max(maxLift,wrist.y);
    maxGaze = Math.max(maxGaze, (midReach?-1:1)*root.getObjectByName('Head').rotation.y);
    maxBlink = Math.max(maxBlink, root.getObjectByName('Miro').morphTargetInfluences[0]);
    const p = new THREE.Vector3();
    if (i%4===0) {
      const ground = [Infinity,Infinity];
      for (let j=0;j<sole.geometry.attributes.position.count;j++) {
        sole.boneTransform(j,p);
        const side = Number(p.x>0);
        ground[side] = Math.min(ground[side],p.y);
      }
      assert(ground.every(y=>Math.abs(y)<1e-5));
    }
    if (t>=1.65 && t<=(midReach?5.8:3.8)) {
      for (const k of digits) {
        hand.boneTransform(k,p);
        reach = Math.max(reach,p.z);
        closest = Math.min(closest,Math.hypot(p.x+.151,p.y-1.278,p.z-.574));
      }
    }
    const seam = p.fromBufferAttribute(position,coat.userData.anchor);
    assert(token.position.distanceTo(seam)<1e-6);
    const points = position.array;
    if (record) fs.writeSync(output,Buffer.from(points.buffer,points.byteOffset,points.byteLength));
    for(let j=0;j<points.length;j++) maxStep=Math.max(maxStep,Math.abs(points[j]-prev[j]));
    prev=points.slice();
    if (!midReach && i===6*hz) {
      for (let j=0;j<points.length;j++) assert(Math.abs(points[j]-start[j])<1e-6);
    }
  }
  console.log('Card distance',closest.toFixed(5),'m, reach',reach.toFixed(5),'m');
  assert(closest<.007 && reach<.5741);
  assert(maxLift>1.22 && maxGaze>.40 && maxBlink>.78);
  assert.deepEqual([...phases].sort(),['acknowledge','count','idle']);
  assert(maxStep<.047);
  console.log(hz,'Hz. Peak wrist height',maxLift.toFixed(4),'m, largest cloth component step',maxStep.toFixed(5),'m');
  if (record) {
    fs.closeSync(output);
    fs.writeFileSync(record,JSON.stringify(history));
  }
  lease.update(.75,{near:true, yaw:-.5, wind:6});
  snapshot(root);
  const disposedBefore = released;
  lease.release();
  lease.update(1);
  assert.equal(parent.children.length,0);
  assert.equal(root.children.length,0);
  assert(released>disposedBefore);
  assert.equal(ctx.ResidentAssets.resourceCount(),0);
}
(async()=>{
  await lifecycle();
  const output = process.argv[2]==='--record' ? process.argv[3] : null;
  for (const hz of [24,30,60]) await check(hz, hz===24 ? output : null);
  await check(24,output ? output+'.interrupt' : null,true);
})().catch(error=>{ console.error(error); process.exitCode=1; });
