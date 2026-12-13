// Exercise enablement, fallbacks and world-space placement in the real classic
// scripts. Use the measured stream for both rotations, not an invented rig.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {pathToFileURL,fileURLToPath}=require('node:url');
const base=path.resolve(__dirname,'..'),baseURI=pathToFileURL(base+'/').href;
const THREE=require('../lib/three.min.js');
const source=file=>fs.readFileSync(path.join(base,file),'utf8');
const boot=()=>vm.createContext({THREE,console:{warn(){}},URL,Blob,TextDecoder,
 crypto:require('node:crypto').webcrypto,document:{baseURI},navigator:{userAgent:'node'},window:{}});
const attach=ctx=>{vm.runInContext(source('js/residents/player-study.js'),ctx);return ctx.PlayerStudy;};
const params=new URLSearchParams('study=player');
const original=()=>{const root=new THREE.Group(),model=new THREE.Group();root.add(model);return {root,model,punch:-1};};
async function run(){
 const plain=attach(boot());
 let requests=0;
 const missing={preview:async()=>{requests++;throw Error('Unavailable');}};
 await plain.prepare(new URLSearchParams('agent=1'),missing);
 assert.equal(requests,0);
 assert.equal(plain.info(),undefined);
 assert.equal(plain.speed(1,true),6.9);
 assert.equal(plain.speed(1,false),3.9);
 assert.equal(plain.speed(-1,true),-1.85);
 await plain.prepare(params,missing);
 assert.equal(plain.info().loaded,false);
 assert.equal(plain.speed(1,false),3.9);
 const context=boot();
 context.self=context;
 const urls=[];
 THREE.FileLoader.prototype.load=function(name,done,progress,fail){
  urls.push(name);
  queueMicrotask(()=>{
   try{
    const url=new URL(name,baseURI);
    const b=url.protocol==='data:'?Buffer.from(url.href.split(',')[1],'base64'):fs.readFileSync(fileURLToPath(url));
    done(this.responseType==='arraybuffer'?b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength):b.toString());
   }catch(e){fail(e);}
  });
 };
 THREE.TextureLoader.prototype.load=function(name,done){const tex=new THREE.Texture();queueMicrotask(()=>done(tex));return tex;};
 vm.runInContext('const V3=THREE.Vector3,CV=V3;',context);
 for(const file of ['lib/GLTFLoader.js','lib/SkeletonUtils.js','js/residents/chars.js','js/residents/player-wardrobe.js'])
  vm.runInContext(source(file),context);
 const study=attach(context),p={c:original(),pace:0};
 await study.prepare(params);
 await study.prepare(params);
 assert(study.info().loaded);
 assert.equal(urls.filter(s=>/fabric\.bin/.test(s)).length,1);
 assert(study.speed(1,true)>3&&study.speed(1,true)<4);
 assert(study.speed(1,false)>1.4&&study.speed(1,false)<1.8);
 assert.equal(study.speed(-1,true),-1.4);
 const dt=1/30;
 for(const [x,y,z,yaw] of [[0,0,0,0],[721.87,.262,158.32,-1.42],[1012,35.29,612,2.77]]){
  p.c.root.position.set(x,y,z);
  p.c.root.rotation.y=yaw;
  study.tick(dt,p,true);
  assert.equal(p.c.root.children.length,2);
  assert(study.info().active&&!p.c.model.visible);
  const sole=p.c.root.getObjectByName('Sole');
  const v=new THREE.Vector3();
  let low=Infinity;
  for(const i of sole.userData.sole){
   sole.boneTransform(i,v).applyMatrix4(sole.matrixWorld);
   assert(Math.hypot(v.x-x,v.z-z)<.8);
   low=Math.min(low,v.y);
  }
  assert(Math.abs(low-y)<.0005,'both actor and shoe use the current storey');
 }
 for(const [obj,field,value] of [[p,'car',{}],[p,'down',1],[p,'gloves',true],[p.c,'body',{}],[p.c,'guard',1],[p.c,'hands',1],[p.c,'punch',0],[p.c,'aim',.1]]){
  const prev=obj[field];
  obj[field]=value;study.tick(dt,p,true);
  assert(!study.info().active&&p.c.model.visible&&p.c.root.children.length===1);
  obj[field]=prev;study.tick(dt,p,true);
  assert(study.info().active&&p.c.root.children.length===2);
 }
 // A stationary turn must not leave the left and right ankles exchanged.
 // Test heading changes with the same rotation response used in the city.
 const turnPose=(angle,rate)=>{
  p.c.root.rotation.y=angle;
  study.tick(1/60,p,true);
  const foot=side=>{
   const node=p.c.root.getObjectByName('Bip01_'+side+'_Foot');
   return p.c.root.worldToLocal(node.getWorldPosition(new THREE.Vector3()));
  };
  const l=foot('L'),r=foot('R');
  assert(l.x-r.x>.045,'ankles exchanged at yaw '+angle.toFixed(2)+' with speed '+rate);
  assert(Math.abs(l.z-r.z)<.59,'stride longer than a standing turn');
 };
 for(const direction of [-1,1])for(const count of [70,140]){
  study.detach();p.pace=0;
  let angle=0,rate=0;
  for(let i=0;i<count+70;i++){
   rate+=((i<count?direction*2.85:0)-rate)*(1-Math.exp(-14/60));
   angle+=rate/60;turnPose(angle,rate);
  }
 }
 const old=p.c;
 p.c=original();study.tick(dt,p,true);
 assert(old.model.visible&&old.root.children.length===1);
 assert(!p.c.model.visible);
 for(const [pace,name] of [[1.64,'walk'],[3.496,'run'],[0,'idle'],[-1.4,'walk'],[0,'idle']]){
  p.pace=pace;
  for(let i=0;i<65;i++)study.tick(dt,p,true);
  assert.equal(study.info().motion,name);
 }
 study.tick(dt,p,false);
 assert(p.c.model.visible&&p.c.root.children.length===1);
 console.log('Player study default isolation, missing asset, translated and rotated soles, fallback, respawn and motion passed.');
}
run().catch(error=>{console.error(error);process.exitCode=1;});
