/* Exercise the review adapter against each real shop rig and cloth cache.
 * --film <name> streams matrices, expressions and cloth for the CPU studio. */
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const {fileURLToPath,pathToFileURL} = require('node:url');
const base = path.resolve(__dirname,'..');
const baseURI = pathToFileURL(base+path.sep).href;
const THREE = require(path.join(base,'lib/three.min.js'));
const read = url => fs.readFileSync(fileURLToPath(new URL(url,baseURI)));
function bytes(url) {
  const b = read(url);
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}
THREE.FileLoader.prototype.load = function(url,done,progress,error) {
  queueMicrotask(()=>{try {done(bytes(url));} catch(e) {error(e);}});
};
THREE.TextureLoader.prototype.load = function(url,done) {
  const texture = new THREE.Texture();
  queueMicrotask(()=>done(texture));
  return texture;
};
const ctx = vm.createContext({
  THREE,Blob,URL,TextDecoder,AbortController,console,window:{},
  document:{baseURI},navigator:{userAgent:'node'},
  fetch:async url=>({ok:true,arrayBuffer:async()=>bytes(url)})
});
ctx.self = ctx;
const cases = [
  ['MiroQuade','Miro','Denim','Zip',1.85],
  ['SukiMossman','Suki','Cardigan','Fan',1.62],
  ['IvyKnight','Ivy','Windbreaker','Record',2.03]
];
for (const script of ['lib/GLTFLoader','js/residents/resident-assets','js/residents/shop-recovery',
                      ...cases.map(([,name])=>'js/residents/'+name.toLowerCase())]) {
  vm.runInContext(read(script+'.js').toString(),ctx);
}
const film = process.argv[2]==='--film';
function write(array) {
  const data = Buffer.from(array.buffer,array.byteOffset,array.byteLength);
  for (let i=0;i<data.length;) i+=fs.writeSync(1,data,i,data.length-i);
}
async function exercise([factory,name,coatName,prop,at],hz,sign) {
  const actor = ctx[factory].acquire();
  assert.equal(await actor.ready,actor);
  const get = id=>actor.root.getObjectByName(id);
  const head = get('Head'), face = get(name), cloth = get(coatName).geometry.attributes.position;
  const shape = face.morphTargetInfluences, rig = face.skeleton;
  const tracked = ['HandR','HandL',prop,'Soles',coatName].map(get);
  const saved = tracked.map(()=>new THREE.Matrix4());
  const fabric = cloth.array.slice();
  const before = new THREE.Euler();
  let workStep, activity, calls=0;
  const original = actor.update;
  actor.update = function(dt,cue) {
    calls++;
    original.call(this,dt,cue);
    workStep=dt;
    activity=actor.activity;
    before.copy(head.rotation);
    actor.root.updateMatrixWorld(true);
    tracked.forEach((item,i)=>saved[i].copy(item.matrixWorld));
    fabric.set(cloth.array);
  };
  ctx.ShopRecovery.attach(actor);
  const attached=actor.update;
  ctx.ShopRecovery.attach(actor);
  assert.equal(actor.update,attached);

  let blink=0, turn=0, reverse=0, slow=1, glances=0, returned=0, starts=0, maxRate=0;
  let prev='idle', lastOffset=0;
  const eyes = shape.length>2;
  const count = film ? 108 : 7*hz;
  const cueFrame = Math.round(at*hz);
  let elapsed=0;
  for (let i=0;i<count;i++) {
    const dt = !i ? 0 : hz===30 && i===cueFrame+3 ? .12 : 1/hz;
    const age = (i-cueFrame)/hz;
    // A held cue, a premature echo and then a distinct approach from the
    // opposite side. Keep normal visitor behavior running through the first.
    const again = !film && age>=2.6;
    const cue = {near:age>=0 && age<1.55,yaw:again ? -sign*.63 : sign*.035,wind:3,
      startle:age>=0 && age<.23 || age>=.71 && age<.83 || again,
      sourceYaw:again ? undefined : sign*.63};
    actor.update(dt,cue);
    assert.equal(calls,i+1);
    actor.root.updateMatrixWorld(true);
    rig.update();
    assert(rig.boneMatrices.every(Number.isFinite));
    assert(shape.every(x=>Number.isFinite(x) && Math.abs(x)<=1));
    for (let k=0;k<tracked.length;k++) assert(saved[k].equals(tracked[k].matrixWorld));
    assert.deepEqual(cloth.array,fabric);
    assert(workStep>=0 && workStep<=dt);
    const offset=head.rotation.y-before.y;
    if (dt) maxRate=Math.max(maxRate,Math.abs(offset-lastOffset)/dt);
    lastOffset=offset;
    if (actor.activity==='startle' && prev!=='startle') starts++;
    if (prev==='recover' && actor.activity!=='recover') returned++;
    if (i>=cueFrame) elapsed+=dt;
    if (elapsed>0 && elapsed<.18) blink=Math.max(blink,shape[0]);
    if (age>=0 && age<.6) {
      turn=Math.max(turn,sign*offset);
      slow=Math.min(slow,workStep/dt);
      if (eyes) glances=Math.max(glances,sign*shape[3]);
    }
    if (again) reverse=Math.max(reverse,-sign*offset);
    if (age<0 || age>=1.5 && !again) {
      assert.equal(actor.activity,activity);
      assert(head.rotation.equals(before));
      assert.equal(workStep,dt);
    }
    prev=actor.activity;
    if (film) {
      write(rig.boneMatrices);
      write(Float32Array.from(shape));
      write(cloth.array);
    }
  }
  assert.equal(starts,film ? 1 : 2);
  assert.equal(returned,film ? 1 : 2);
  if (!film) assert(reverse>.05, 'Second turn must follow the opposite visitor bearing');
  assert(blink>.95 && turn>.05 && slow<.8 && maxRate<5 && (!eyes || glances>.28),
         JSON.stringify({name,hz,blink,turn,slow,maxRate,glances}));
  actor.release();
  actor.update(.1,{startle:true});
  assert.equal(actor.activity,'released');
  if (!film) console.log(name,hz,'Hz',starts,'interruptions',returned,'returns',
    'blink',blink.toFixed(2),'peak added yaw',turn.toFixed(3),'minimum pace',slow.toFixed(2));
}
async function approachCheck() {
  const actor=ctx.SukiMossman.acquire();
  await actor.ready;
  ctx.ShopRecovery.attach(actor);
  const advance=(d,visible=true,dt=.05)=>{
    ctx.ShopRecovery.approach(actor,dt,visible,d*d,-.5);
    actor.update(dt,{near:visible,yaw:-.5,wind:0});
    return actor.activity;
  };
  for (const [d,visible,dt] of [[1.8],[1.9],[1.8],[2.1,false],[1.8],[3.4],[1.2],[2.9],[1.7,true,.22],[2.0]])
    assert.notEqual(advance(d,visible,dt),'startle');
  assert.equal(advance(1.74),'startle');
  for(let i=0;i<42;i++)advance(1.74);
  assert(!['startle','recover'].includes(actor.activity));
  actor.release();
}
(async()=>{
  if(!film) await approachCheck();
  for (const test of cases) {
    if (film && test[1]!==process.argv[3]) continue;
    for (const hz of film ? [24] : [24,30,60]) await exercise(test,hz,hz===30 ? -1 : 1);
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
