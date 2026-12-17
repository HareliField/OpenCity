/* Replay the open atlas, measured contact and the optional startle cue using
 * the game's renderer input. The Node loader stubs only texture decoding. */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
const {fileURLToPath,pathToFileURL}=require('node:url');
const base=path.resolve(__dirname,'..');
const baseURI=pathToFileURL(base+path.sep).href;
const file=name=>fs.readFileSync(fileURLToPath(new URL(name,baseURI)));
const THREE=require(path.join(base,'lib/three.min.js'));
const dump=process.argv[2]==='--record' ? process.argv[3] : null;
let transfers=0,disposals=0,stale=false;
function bytes(name){
  const b=file(name);
  transfers++;
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}
THREE.FileLoader.prototype.load=function(url,done,progress,error){
  queueMicrotask(()=>{try{done(bytes(url));}catch(exception){error(exception);}});
};
THREE.TextureLoader.prototype.load=function(url,done){
  const texture=new THREE.Texture();
  texture.addEventListener('dispose',()=>disposals++);
  queueMicrotask(()=>done(texture));
  return texture;
};
const ctx=vm.createContext({
  THREE,AbortController,Blob,TextDecoder,URL,document:{baseURI},console,window:{},
  navigator:{userAgent:'node'},fetch:async url=>{
    const b=bytes(url);
    if(stale)new DataView(b).setUint32(0,0,true);
    return {ok:true,arrayBuffer:async()=>b};
  }
});
ctx.self=ctx;
for(const code of ['lib/GLTFLoader.js','js/residents/resident-assets.js','js/residents/mavis.js'])
  vm.runInContext(file(code).toString(),ctx);
const api=ctx.MavisYeo, runs=[];
const point=new THREE.Vector3();

function checkModel(root){
  let tris=0;
  root.traverse(m=>{
    if(!m.isSkinnedMesh)return;
    tris+=m.geometry.index.count/3;
    const {skinWeight:w,skinIndex:j}=m.geometry.attributes;
    for(let i=0;i<w.count;i++){
      const a=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];
      assert(Math.min(...a)>=0&&Math.abs(a.reduce((n,b)=>n+b,0)-1)<.00001);
      assert(Math.max(j.getX(i),j.getY(i),j.getZ(i),j.getW(i))<m.skeleton.bones.length);
    }
  });
  console.log(tris,'triangles including atlas');
}

function support(mesh){
  const goals=[Infinity,Infinity];
  for(let i=0;i<mesh.geometry.attributes.position.count;i++){
    mesh.boneTransform(i,point);
    const side=Number(point.x>0);
    goals[side]=Math.min(goals[side],point.y);
  }
  return goals;
}

async function run(hz,cue) {
  const actor=api.acquire();
  assert.equal(api.acquire(),null);
  const stage=new THREE.Group();
  stage.add(actor.root);
  assert.equal(await actor.ready,actor);
  const find=name=>actor.root.getObjectByName(name);
  const body=find('Mavis'),coat=find('Raincoat'),sole=find('Soles'),book=find('Bookcloth');
  assert.equal(body.morphTargetInfluences.length,4);
  assert.equal(actor.page,find('Leaf'));
  assert.equal(actor.atlas,find('Atlas'));
  if(!cue&&hz===24)checkModel(actor.root);
  const record=dump&&hz===24 ? dump+(cue?'-visitor':'') : '';
  const writer=record?fs.openSync(record+'.bin','w'):null;
  const frames=[],states=[];
  const rain=coat.geometry.attributes.position.array;
  const page=actor.page.geometry.attributes.position.array;
  const previous=page.slice();
  let low=Infinity,high=0,open=0,registration=0,largestStep=0,smallest=Infinity;
  const active=new Set();
  const rests=[Infinity,Infinity];
  const supportPads=[];
  const raw=body.geometry.attributes.position;
  for(let i=0;i<raw.count;i++){
    if(raw.getY(i)<.964&&raw.getZ(i)>.301)supportPads.push(i);
  }
  for(let i=0;i<=hz*10;i++){
    const t=i/hz;
    actor.update(i?1/hz:0,{
      near:cue&&t>3.41&&t<6.32,yaw:.57,wind:1.7,
      startle:cue&&t>=1.36&&t<1.78
    });
    if(states.at(-1)!==actor.activity)states.push(actor.activity);
    active.add(actor.activity);
    actor.root.updateMatrixWorld(true);
    body.skeleton.update();
    const matrices=body.skeleton.boneMatrices;
    assert(matrices.every(Number.isFinite));
    if(i%5===0){
      for(const k of supportPads) {
        body.boneTransform(k,point);
        if(point.z>.3 && point.z<1.13){
          const side=Number(raw.getX(k)>0);
          rests[side]=Math.min(rests[side],point.y-.915);
        }
      }
      assert(support(sole).every(v=>Math.abs(v)<.00001));
      assert(support(book).every(v=>Math.abs(v-.915)<.00001));
    }
    const edge=page[32*3];
    low=Math.min(edge,low);
    high=Math.max(edge,high);
    registration=Math.max(registration,Math.abs(page[0]));
    for(let j=0;j<page.length;j+=3){
      open=Math.max(open,page[j+1]);
      smallest=Math.min(smallest,page[j+1]);
      for(let k=0;k<3;k++)largestStep=Math.max(largestStep,Math.abs(page[j+k]-previous[j+k]));
    }
    previous.set(page);
    if(record){
      frames.push({matrices:Array.from(matrices),morphs:body.morphTargetInfluences.slice(),phase:actor.phase,state:actor.activity});
      for(const data of [rain,page])fs.writeSync(writer,Buffer.from(data.buffer,data.byteOffset,data.byteLength));
    }
  }
  if(record){
    fs.closeSync(writer);
    fs.writeFileSync(record+'.json',JSON.stringify(frames));
  }
  assert(low<-.213&&high>.213&&open>1.134&&smallest>.9402);
  assert(registration<.0003&&largestStep<.050);
  for(const name of ['trace','turn','register','return'])assert(active.has(name));
  if(cue) {
    assert.equal(states.filter(s=>s==='startle').length,1);
    assert(active.has('recover')&&active.has('listen'));
  }
  actor.update(.54,{near:true,yaw:-.59});
  assert(Number.isFinite(actor.phase));
  assert(rests.every(clearance=>clearance>=-.00001 && clearance<.004));
  const before=disposals;
  actor.release();
  actor.release();
  assert.equal(stage.children.length,0);
  assert.equal(actor.page,null);
  assert(disposals>before&&ctx.ResidentAssets.resourceCount()===0);
  runs.push({hz,cue,low,high,open,smallest,registration,largestStep,rests,states});
}
(async()=>{
  assert.equal(transfers,0);
  assert.equal(api.id,'AH-R0061');
  const off=api.acquire();off.release();
  assert.equal(await off.ready,null);
  stale=true;
  const bad=api.acquire();
  await assert.rejects(bad.ready,/matching cloth/);
  stale=false;
  for(const hz of [24,30,60])await run(hz,false);
  await run(24,true);
  console.log(runs);
  if(dump&&process.argv[4])fs.writeFileSync(process.argv[4],JSON.stringify({id:api.id,runs},null,2)+'\n');
})().catch(error=>{console.error(error);process.exitCode=1;});
