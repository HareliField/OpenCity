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
// Load the real resident, with blank GPU textures in this Node fixture.
for (const script of ['lib/GLTFLoader','js/residents/resident-assets','js/residents/ida-study'])
 vm.runInContext(read(script+'.js').toString(),ctx);
const {IdaStudy,ResidentAssets}=ctx;
async function exercise(hz){
 const a=IdaStudy.acquire();assert.equal(IdaStudy.acquire(),null);
 assert.equal(await a.ready,a);
 const get=name=>a.root.getObjectByName(name);
 for(const k of ['Ida','Shirt','Jeans','Shoes','Socks','Trolley','Grips','Soles','Windbreaker','WashBasket'])assert(get(k)?.isMesh,k);
 const body=get('Ida'),coat=get('Windbreaker'),handle=get('Basket');
 const {frames,order,basket,units,hz:fps,tag}=coat.userData;
 const packet=read('assets/residents/coastal-cast/AH-R0001/jacket.bin');
 assert.equal(packet.readUInt32LE(0),tag);
 const hash=require('node:crypto').createHash('sha256').update(packet.subarray(4)).digest();
 assert.equal(hash.readUInt32LE(0),tag);
 const cloth=coat.geometry.attributes.position;
 const rest=cloth.array.slice(),start=handle.position.clone(),poses=new Set();
 assert.equal(fps,24);assert.equal(frames.length,168);
 const {pelvis,squeeze,pressure}=coat.userData;
 const hips=get('Pelvis'),grips=get('Grips'),startHip=hips.position.clone();
 const bones=order.map(get);
 if(pelvis){
  assert(order.includes('Basket')&&order.includes('KneeL')&&order.includes('KneeR'));
  assert(Math.min(...pelvis.map(v=>v[1]))<-.02);
  assert.equal(Math.max(...squeeze),1);assert(Math.max(...pressure)>.5);
 }
 assert(bones.length>=37);
 let high=0;
 for(let i=1;i<=hz*7;i++){
  a.update(1/hz,{near:i>hz,yaw:-.46});
  const t=i*fps/hz,k=Math.floor(t),m=k%frames.length,n=(m+1)%frames.length,f=t-k;
  const lerp=([x,y])=>x+(y-x)*f;
  for(let j=0;j<3;j++){
   const p=lerp([basket[m][j],basket[n][j]])+start.getComponent(j);
   assert(Math.abs(handle.position.getComponent(j)-p)<1e-6);
  }
  high=Math.max(high,handle.position.y-start.y);
  if(pelvis){
   for(let j=0;j<3;j++){
    const drift=lerp([pelvis[m][j],pelvis[n][j]])-pelvis[0][j];
    assert(Math.abs(hips.position.getComponent(j)-startHip.getComponent(j)-drift)<1e-6);
   }
   assert(Math.abs(grips.morphTargetInfluences[0]-lerp([squeeze[m],squeeze[n]]))<1e-6);
   assert(Math.abs(body.morphTargetInfluences[4]-lerp([pressure[m],pressure[n]]))<1e-6);
  }
  const joints=bones.map(b=>b.rotation.toArray().slice(0,3)).flat();
  for(let j=0;j<joints.length;j++)assert(Math.abs(joints[j]-lerp([frames[m][j],frames[n][j]]))<1e-5);
  for(let j=i%103;j<rest.length;j+=103){
   const take=index=>packet.readInt16LE(4+2*(index*rest.length+j));
   const value=rest[j]+(lerp([take(m),take(n)])-take(0))/units;
   assert(Math.abs(cloth.array[j]-value)<1e-6);
  }
  assert(body.morphTargetInfluences.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
  poses.add(a.activity);
 }
 assert.equal(poses.size,7);assert(high>.14&&high<.2);
 assert(handle.position.distanceTo(start)<1e-6);
 a.update(.52);assert(Math.abs(a.phase-.12)<1e-7);
 a.update(NaN,{near:true,yaw:NaN});assert(body.morphTargetInfluences.every(Number.isFinite));
 a.release();a.release();a.update(.1);assert.equal(a.activity,'Released');assert.equal(a.root.children.length,0);
 assert.equal(ResidentAssets.resourceCount(),0);
 console.log('Ida',hz,'Hz',bones.length,'tracked joints,',cloth.count,'moving vertices, lift',high.toFixed(3));
}
(async()=>{
 for(const rate of [24,30,60])await exercise(rate);
 const old=IdaStudy.acquire();old.release();assert.equal(await old.ready,null);
 const fetch=ctx.fetch;
 ctx.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(16)});
 const mismatch=IdaStudy.acquire();await assert.rejects(mismatch.ready,/matching/);ctx.fetch=fetch;
 assert.equal(ResidentAssets.resourceCount(),0);
})().catch(error=>{console.error(error);process.exitCode=1;});
