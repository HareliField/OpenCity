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
// Decode the recovery independently of the playback implementation.
// Original jacket data is the sole source throughout the loaded lift.
function jacket(packet,coat){
 const extra=read('assets/residents/coastal-cast/AH-R0001/recovery.bin');
 const {frames,order,tag}=coat.userData;
 const length=coat.geometry.attributes.position.array.length;
 const stride=length+3*order.length;
 assert.equal(extra.readUInt32LE(4),tag);
 assert.equal(extra.length,16+40*stride*2);
 const data=new Int16Array(packet.buffer,packet.byteOffset+4,(packet.length-4)/2);
 const values=data.slice();
 for(let i=0;i<40;i++){
  const frame=i<17?151+i:i-17;
  for(let j=0;j<length;j++)values[frame*length+j]+=extra.readInt16LE(16+2*(stride*i+j));
  for(let j=0;j<frames[0].length;j++){
   if(extra.readInt16LE(16+2*(stride*i+length+j)))
    assert.match(order[Math.floor(j/3)],/^(Hand|Thumb|Index|Middle|Ring|Little)[LR]/);
  }
 }
 return index=>values[index];
}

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
 const offset=jacket(packet,coat);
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
   const take=index=>offset(index*rest.length+j);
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
// Check the actual welded vertices, including UV splits. A matching normal
// alone used to hide a notch where the forearm met the palm.
function wrists(body,arms){
 const vertex=(mesh,key,i)=>new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes[key],i);
 const key=(m,i)=>vertex(m,'position',i).toArray().join(',');
 const arm=new Map();
 for(let i=0;i<arms.geometry.attributes.position.count;i++)arm.set(key(arms,i),i);
 const rim=new Set(),pairs=[];
 for(let i=0;i<body.geometry.attributes.position.count;i++){
  if(body.geometry.attributes.position.getY(i)>1.24)continue;
  const j=arm.get(key(body,i));
  if(j==null)continue;
  assert(vertex(body,'normal',i).distanceTo(vertex(arms,'normal',j))<1e-6);
  rim.add(j);pairs.push([i,j]);
 }
 assert.equal(rim.size,88);assert.equal(pairs.length,100);
 for(const side of [-1,1]){
  const rows=[...rim].map(j=>vertex(arms,'position',j)).filter(p=>p.x*side>0);
  const center=rows.reduce((a,p)=>a.add(p),new THREE.Vector3()).divideScalar(rows.length);
  assert(center.y>.925&&center.y<.940,'heel of palm follows forearm');
 }
 return ()=>{
  const a=new THREE.Vector3(),b=new THREE.Vector3();
  for(const [i,j] of pairs)assert(body.boneTransform(i,a).distanceTo(arms.boneTransform(j,b))<1e-6);
 };
}

// Three's boneTransform reads only the base position. Include the pressure
// target before skinning the two fixed contact points from held.json.
function pad(body,i){
 const g=body.geometry,{position,skinIndex,skinWeight}=g.attributes;
 const p=new THREE.Vector3().fromBufferAttribute(position,i);
 p.addScaledVector(new THREE.Vector3().fromBufferAttribute(g.morphAttributes.position[4],i),
  body.morphTargetInfluences[4]).applyMatrix4(body.bindMatrix);
 const result=new THREE.Vector3(),s=body.skeleton;
 for(const channel of ['getX','getY','getZ','getW']){
  const j=skinIndex[channel](i);
  const q=p.clone().applyMatrix4(s.boneInverses[j]).applyMatrix4(s.bones[j].matrixWorld);
  result.addScaledVector(q,skinWeight[channel](i));
 }
 return result.applyMatrix4(body.bindMatrixInverse).applyMatrix4(body.matrixWorld);
}

async function interrupted(hz,at,yaw){
 const a=IdaStudy.acquire();await a.ready;
 const get=name=>a.root.getObjectByName(name);
 const body=get('Ida'),arms=get('Forearms'),basket=get('Basket'),coat=get('Windbreaker');
 const checkSeam=wrists(body,arms);
 const p=coat.geometry.attributes.position.array;
 const packet=read('assets/residents/coastal-cast/AH-R0001/jacket.bin');
 const cloth=jacket(packet,coat);
 const rest=p.slice(),start=basket.position.clone();
 const {units,hz:fps,frames}=coat.userData;
 let elapsed=0,steps=0,blink=0,look=0,held=0,paused=0;
 const phases=[],anchors={};
 while(elapsed<7.38){
  const before=a.phase,age=elapsed-at;
  const dt=steps===Math.round(hz*at)+5 ? .52 : 1/hz;
  a.update(dt,{near:elapsed>1&&elapsed<4.7,yaw:-yaw,startle:age>=-1e-8&&age<1.75,sourceYaw:yaw});
  elapsed+=Math.min(dt,.12);
  const next=a.phase;
  if(next<before){assert(before>6.95);break;}
  assert(next>before&&next-before<=Math.min(dt,.12)+1e-8);
  if(next-before<.5*Math.min(dt,.12))paused++;
  if(a.activity!==phases.at(-1))phases.push(a.activity);
  const w=body.morphTargetInfluences;
  if(elapsed-at>.21&&elapsed-at<.89)assert(w[0]<1e-6,'eyes reopen through the slowdown');
  if(a.activity==='Steady'){
   blink=Math.max(blink,w[0]);look=Math.max(look,Math.sign(yaw)*w[3]);
  }
  a.root.updateMatrixWorld(true);
  checkSeam();
  const f=next*fps,j=Math.floor(f),k=(j+1)%frames.length;
  for(let i=steps%317;i<p.length;i+=317){
   const u=cloth(j*p.length+i),v=cloth(k*p.length+i);
   assert(Math.abs(p[i]-rest[i]-(u+(f-j)*(v-u)-cloth(i))/units)<1e-6);
  }
  if(next>=1.5&&next<=5.24){
   assert.equal(get('Grips').morphTargetInfluences[0],1);
   assert(w[4]>.99);
   for(const [label,side,vertex] of [['L',1,62380],['R',-1,267]]){
    const point=basket.worldToLocal(get('Hand'+label).getWorldPosition(new THREE.Vector3()));
    assert(point.distanceTo(new THREE.Vector3(.304*side,.052,-.096))<.00025);
    const fixed=basket.worldToLocal(pad(body,vertex));
    anchors[label]??=fixed.clone();
    const gap=Math.hypot(fixed.y+.010,fixed.z+.013)-.0145;
    assert(gap>0&&gap<.0002&&fixed.distanceTo(anchors[label])<.00025,'pad contact');
   }
   held++;
  }
  if(next>=5.3)assert(basket.position.distanceTo(start)<1e-6);
  steps++;
 }
 assert(phases.includes('Listen')&&phases.includes('Release')&&phases.includes('Recover'));
 assert.equal(phases.filter(x=>x==='Steady').length,1);
 assert(blink>.9&&look>.65&&held>3*hz&&paused>0);
 assert(Math.abs(elapsed-7-a.phase-.378)<1e-6);
 assert(basket.position.distanceTo(start)<1e-6);
 a.release();assert.equal(ResidentAssets.resourceCount(),0);
 console.log('Door at',at,'s,',hz,'Hz,',held,'loaded samples, re-seated');
}

async function onDemand(){
 const a=IdaStudy.acquire();await a.ready;
 const get=name=>a.root.getObjectByName(name);
 const basket=get('Basket'),start=basket.position.clone(),face=get('Ida').morphTargetInfluences;
 const run=(seconds,work,near=false)=>{
  for(let i=0;i<seconds*60;i++)a.update(1/60,{work,near,yaw:-.6});
 };
 run(8,false,true);
 assert.equal(a.phase,0);assert.equal(a.activity,'Rest');
 assert(face[1]>.1&&face[3]<-.6,'idle visitor acknowledgement');
 // Front edges of chest row 16 and lapel row 22 from the sewn pattern.
 const coat=get('Windbreaker').geometry.attributes.position;
 const chest=coat.getX(523)-coat.getX(549),lapel=coat.getX(713)-coat.getX(753);
 assert(chest>.11&&chest<.13&&lapel>.17&&lapel<.19,'jacket stays seated at rest');
 a.root.updateMatrixWorld(true);
 const body=get('Ida'),v=new THREE.Vector3(),low=[Infinity,Infinity];
 for(let i=0;i<body.geometry.attributes.position.count;i++){
  if(body.geometry.attributes.position.getY(i)>1.24)continue;
  body.boneTransform(i,v);
  const side=Number(v.x>0);
  low[side]=Math.min(low[side],v.y);
 }
 assert(low[0]-low[1]>.018&&low[0]-low[1]<.030,'left hand settles lower');
 run(3,true);
 assert(basket.position.y>start.y+.13);
 run(7,true);
 assert.equal(a.phase,0);assert.equal(a.activity,'Rest','one transfer per task');
 assert(basket.position.distanceTo(start)<1e-6);
 run(.5,false);
 run(2,true);
 run(1,false);
 assert(basket.position.y>start.y+.13,'finish active lift even if the request clears');
 run(6,false);
 assert.equal(a.activity,'Rest');assert.equal(a.phase,0);
 assert(basket.position.distanceTo(start)<1e-6);
 a.release();assert.equal(ResidentAssets.resourceCount(),0);
 console.log('Idle chest opening',chest.toFixed(3),'m, hand levels',low.map(y=>y.toFixed(3)),'m');
}

(async()=>{
 assert(IdaStudy.station.reacts);
 for(const rate of [24,30,60])await exercise(rate);
 for(const trial of [[24,1.25,-.61],[30,2.7,.61],[60,4.8,-.61]])await interrupted(...trial);
 await onDemand();
 const old=IdaStudy.acquire();old.release();assert.equal(await old.ready,null);
 const fetch=ctx.fetch;
 ctx.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(16)});
 const mismatch=IdaStudy.acquire();await assert.rejects(mismatch.ready,/matching/);
 ctx.fetch=async url=>{
  if(!url.endsWith('recovery.bin'))return fetch(url);
  const b=bytes(url);
  new Uint8Array(b)[256]^=1;
  return {ok:true,arrayBuffer:async()=>b};
 };
 const corrupt=IdaStudy.acquire();await assert.rejects(corrupt.ready,/recovery checksum/);
 ctx.fetch=fetch;
 assert.equal(ResidentAssets.resourceCount(),0);
})().catch(error=>{console.error(error);process.exitCode=1;});
