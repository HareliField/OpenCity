/* Real local GLB, compressed cloth, ten moving samples. Texture decode is
 * stubbed in the VM. Optional --record writes poses for the shared studio. */
const vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL,fileURLToPath}=require('node:url');
const base=path.resolve(__dirname,'..'), baseURI=pathToFileURL(base+path.sep).href;
const read=url=>fs.readFileSync(fileURLToPath(new URL(url,baseURI)));
const THREE=require(path.join(base,'lib/three.min.js'));
let transfers=0,disposed=0,stale=false;
const packet=url=>{
  const b=read(url);
  transfers++;
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
};
THREE.FileLoader.prototype.load=function(url,done,progress,fail){
  queueMicrotask(()=>{try{done(packet(url));}catch(error){fail(error);}});
};
THREE.TextureLoader.prototype.load=function(url,done){
  const t=new THREE.Texture();
  t.addEventListener('dispose',()=>disposed++);
  queueMicrotask(()=>done(t));
  return t;
};
const ctx=vm.createContext({
  THREE,console,window:{},navigator:{userAgent:'node'},document:{baseURI},
  Blob,URL,TextDecoder,AbortController,fetch:async url=>{
    const b=packet(url);
    if(stale)new Uint8Array(b)[0]^=1;
    return {ok:true,arrayBuffer:async()=>b};
  }
});
ctx.self=ctx;
for(const file of ['lib/GLTFLoader.js','js/residents/resident-assets.js','js/residents/suki.js'])
  vm.runInContext(read(file).toString(),ctx);
const api=ctx.SukiMossman;
const destination=process.argv[2]==='--record' ? process.argv[3] : null;
const stats=[];
function validate(root){
  let total=0;
  root.traverse(o=>{
    if (!o.isSkinnedMesh)return;
    total+=o.geometry.index.count/3;
    const {skinWeight:w,skinIndex:j}=o.geometry.attributes;
    for(let i=0;i<w.count;i++){
      const weights=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];
      assert(Math.min(...weights)>=0 && Math.abs(weights.reduce((a,b)=>a+b,0)-1)<1e-5);
      assert(Math.max(j.getX(i),j.getY(i),j.getZ(i),j.getW(i))<o.skeleton.bones.length);
    }
  });
  assert(total<110000);
  console.log(total,'triangles');
}
async function run(hz,interrupt=false){
  const actor=api.acquire(), root=actor.root;
  assert.equal(await actor.ready,actor);
  assert.equal(api.acquire(),null);
  assert.equal(actor.swatches.length,10);
  assert.equal(new Set(actor.shades.map(entry=>entry[1])).size,10);
  assert.equal(actor.shades[0][0],'Accidental turquoise');
  const world=new THREE.Group();
  world.add(root);
  const skin=root.getObjectByName('Suki');
  const coat=root.getObjectByName('Cardigan');
  const shades=root.getObjectByName('Lacquer');
  const sole=root.getObjectByName('Soles');
  if(hz===24&&!interrupt) validate(root);
  assert.equal(skin.skeleton.bones.length,67);
  assert.equal(skin.geometry.morphAttributes.position.length,4);
  const coord=coat.geometry.attributes.position.array;
  const prev=coord.slice();
  const history=[];
  const save=destination&&hz===24;
  const filename=destination+(interrupt?'-visitor':'');
  const writer=save?fs.openSync(filename+'.bin','w'):null;
  let maxStep=0,minSpread=Infinity,maxSpread=0,minX=Infinity,lowest=Infinity,smallest=1;
  const activities=new Set(), point=new THREE.Vector3();
  const centres=actor.swatches.map(()=>new THREE.Vector3());
  const fingers=['MiddleR1','RingR1','LittleR1'].map(key=>root.getObjectByName(key));
  const settle=[0,0,0];
  const observed=[];
  const welcome=[];
  const touchFacing=[];
  const wristAngles=[];
  let firstCurl=[Infinity,Infinity,Infinity];
  for(let i=0;i<=hz*9;i++){
    const t=i/hz;
    const near=interrupt?t>=1.61&&t<=2.83:t>=3.13&&t<=6.55;
    actor.update(i===0?0:1/hz,{near,yaw:-.65,wind:1.9});
    activities.add(actor.activity);
    root.updateMatrixWorld(true);
    const rig=skin.skeleton;
    rig.update();
    assert(rig.boneMatrices.every(Number.isFinite));
    minX=Math.min(minX,actor.fan.position.x);
    for(let k=0;k<3;k++){
      settle[k]=Math.max(settle[k],fingers[k].rotation.y);
      if(fingers[k].rotation.y>.03) firstCurl[k]=Math.min(firstCurl[k],t);
    }
    if(actor.activity==='offer') {
      welcome.push(actor.fan.position.y);
      const elbow = root.getObjectByName('ElbowR').getWorldPosition(new THREE.Vector3());
      const wrist = root.getObjectByName('HandR').getWorldPosition(new THREE.Vector3());
      // The fitted hand starts angled in the bind pose. Use the actual
      // fingertip joint instead of the wrist's unrotated local axes.
      const fingertip = root.getObjectByName('IndexR3').getWorldPosition(new THREE.Vector3());
      wristAngles.push(fingertip.sub(wrist).angleTo(wrist.clone().sub(elbow))*180/Math.PI);
    }
    if(actor.phase>=1.33 && actor.phase<=4.67) {
      const normal=new THREE.Vector3(0,0,1).transformDirection(actor.fan.matrixWorld);
      touchFacing.push(-normal.x);
    }
    if(actor.phase>3.88 && actor.phase<4.22)observed.push(actor.fan.rotation.y);
    const aperture=actor.swatches[0].rotation.z-actor.swatches[9].rotation.z;
    minSpread=Math.min(minSpread,aperture);
    maxSpread=Math.max(maxSpread,aperture);
    for(let k=0;k<10;k++){
      const bone=actor.swatches[k];
      centres[k].set(0,.126,0).applyMatrix4(bone.matrixWorld);
      assert(centres[k].z<.798 && centres[k].y>.866);
      if(k)smallest=Math.min(smallest,centres[k-1].distanceTo(centres[k]));
      shades.boneTransform(k*96,point);
      assert(point.distanceTo(centres[k])<.007);
    }
    if(i%5===0) {
      const feet=[1,1];
      for(let k=0;k<sole.geometry.attributes.position.count;k++){
        sole.boneTransform(k,point);
        const s=Number(point.x>0);
        feet[s]=Math.min(feet[s],point.y);
      }
      assert(feetOnFloor(feet));
      lowest=Math.min(lowest,...feet);
    }
    for(let k=0;k<coord.length;k++)maxStep=Math.max(maxStep,Math.abs(coord[k]-prev[k]));
    prev.set(coord);
    if(save){
      history.push({phase:actor.phase,activity:actor.activity,matrices:Array.from(rig.boneMatrices),morphs:skin.morphTargetInfluences.slice()});
      fs.writeSync(writer,Buffer.from(coord.buffer,coord.byteOffset,coord.byteLength));
    }
  }
  if(save){
    fs.closeSync(writer);
    fs.writeFileSync(filename+'.json',JSON.stringify(history));
  }
  const drop=Math.max(...welcome)-Math.min(...welcome);
  const frontYaw=Math.min(...observed);
  assert(settle.every(x=>x>.15));
  assert(firstCurl[0]<firstCurl[1] && firstCurl[1]<firstCurl[2]);
  assert(frontYaw<-.85 && drop>.003);
  const minAisleFacing=Math.min(...touchFacing);
  const offerWrist=Math.max(...wristAngles);
  assert(minAisleFacing>.62 && offerWrist<30);
  const result={hz,interrupt,minAisleFacing,offerWrist,minSpread,maxSpread,smallest,minX,lowest,maxStep,
                firstCurl,drop,frontYaw,activities:[...activities]};
  console.log(result);
  assert(minSpread<1.13 && maxSpread>1.95 && smallest>.014);
  assert(minX<-.035 && maxStep<.03);
  assert(activities.has('welcome')&&activities.has('turquoise')&&activities.has('offer'));
  actor.update(.85,{near:true,yaw:-.65});
  assert(Number.isFinite(actor.phase));
  const before=disposed;
  actor.release();
  actor.release();
  assert.equal(world.children.length,0);
  assert(disposed>before);
  assert.equal(ctx.ResidentAssets.resourceCount(),0);
  stats.push(result);
}
function feetOnFloor(pair){return pair.every(y=>Math.abs(y)<.00001);}
(async()=>{
  assert.equal(transfers,0);
  const abandoned=api.acquire();
  assert.equal(api.acquire(),null);
  abandoned.release();
  assert.equal(await abandoned.ready,null);
  stale=true;
  const candidate=api.acquire();
  await assert.rejects(candidate.ready,/matching knit/);
  stale=false;
  for(const hz of [24,30,60])await run(hz);
  await run(24,true);
  if(destination&&process.argv[4])fs.writeFileSync(process.argv[4],JSON.stringify({id:api.id,stats},null,2)+'\n');
})().catch(error=>{console.error(error);process.exitCode=1;});
