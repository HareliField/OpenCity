// Exercise Lionel's actual skin and the pedestrian mixer. No GPU image uploads.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const path=require('node:path'),game=path.resolve(__dirname,'..');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3;
const ctx=vm.createContext({THREE,console,URL,Blob,TextDecoder,self:{URL},window:{URL},
 V3:V,CV:V,scene:new THREE.Scene(),LOWSHADOW:false,clamp:THREE.MathUtils.clamp,
 peds:[],weather:{rain:.22,windX:1,windZ:3.5},DistrictTest:{key:'verve'},qp:new URLSearchParams('coat=trial')});
const run=src=>vm.runInContext(src,ctx);
for(const f of ['lib/GLTFLoader','lib/SkeletonUtils','js/residents/chars','js/residents/resident-rig',
 'js/residents/pavement-pose','js/residents/resident-secondary'])run(fs.readFileSync(path.join(game,f+'.js'),'utf8'));
THREE.FileLoader.prototype.load=function(uri,done){
 const bytes=uri.startsWith('data:')?Buffer.from(uri.split(',')[1],'base64'):fs.readFileSync(path.resolve(this.path,uri));
 queueMicrotask(()=>done(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)));
};
THREE.TextureLoader.prototype.load=function(uri,done){
 const t=new THREE.Texture();queueMicrotask(()=>done(t));return t;
};
function load(file){
 const full=path.join(game,file);
 return new Promise((resolve,reject)=>new THREE.GLTFLoader().parse(fs.readFileSync(full,'utf8'),path.dirname(full)+'/',resolve,reject));
}
async function test(){
 ctx.template=await load('assets/residents/cast/AH-R1368.gltf');
 ctx.mocap=await load('models/anim_x.json');
 ctx.driver=await load('models/Male_Adult_07.json');
 run("addAnimSource('x',mocap,0,null);addTemplate('test',driver,'m','x',{idle:'idle',walk:'walk',run:'run'})");
 const c=ctx.c=run("makeChar('test')");
 c.resident={name:'Lionel Wu',personId:'AH-R1368',residentId:'AH-R1368'};
 const person={c,mode:'walk'};
 ctx.peds.push(person);
 const install=()=>ctx.rig=run('ResidentRig.install(c,template,false)');
 const tick=(dt,speed)=>{
  ctx.dt=dt;ctx.speed=speed;
  run('c.root.position.z+=dt*speed;updChar(c,speed,dt,true);rig.update(dt);c.root.updateMatrixWorld(true)');
 };
 const templateSleeve=ctx.template.scene.getObjectByName('Sleeve_l').geometry;
 for(const [key,flag,id] of [['verve','off','AH-R1368'],['shore','trial','AH-R1368'],['verve','trial','AH-R0002']]){
  ctx.qp.set('coat',flag);ctx.DistrictTest.key=key;c.resident.personId=id;
  const r=install();tick(.016,1.4);
  assert.equal(r.root.getObjectByName('Sleeve_l').geometry,templateSleeve);
  r.dispose();
 }
 c.resident.personId='AH-R1368';
 for(const hz of [24,30,60]){
  c.mixer.setTime(0);c.root.position.set(0,0,0);c.yaw=0;
  const rig=install(),b=rig.bones,point=n=>b[n].getWorldPosition(new V());
  const sleeve=rig.root.getObjectByName('Sleeve_l'),shoe=rig.root.getObjectByName('Shoe_l');
  let coat;rig.root.traverse(o=>{if(o.morphTargetDictionary?.['Hem drag']!==undefined)coat=o;});
  assert.notEqual(sleeve.geometry,templateSleeve);
  const xs=[],folds=[],lifts=[],v=new V();
  let drift=0,anchor=null,low=Infinity,contacts=0;
  for(let i=0;i<2*hz;i++){
   tick(1/hz,1.42);
   xs.push(point('pelvis').x);folds.push(sleeve.morphTargetInfluences[0]);lifts.push(coat.morphTargetInfluences[2]);
   const t=c.acts.walk.time/c.acts.walk.getClip().duration;
   // r128 CPU boneTransform reads byte weights without normalising.
   let sole=Infinity;
   for(let j=0;j<shoe.geometry.attributes.position.count;j++){
    shoe.boneTransform(j,v).applyMatrix4(shoe.matrixWorld).divideScalar(255);
    sole=Math.min(sole,v.y);
   }
   low=Math.min(low,sole);
   if(t>.38&&t<.59){
    assert(Math.abs(sole-.002)<.002,'shoe supported');
    if(!anchor)anchor=point('foot_l');
    drift=Math.max(drift,anchor.distanceTo(point('foot_l')));contacts++;
   }else anchor=null;
  }
  const range=a=>Math.max(...a)-Math.min(...a);
  assert(contacts>=8&&drift<.002&&low>-.002,'no left midstance skate or penetration');
  assert(range(xs)>.05&&range(lifts)>.7&&range(folds)>.8);
  assert(coat.morphTargetInfluences[1]<0,'hem trails travel');
  tick(.22,1.42);
  assert.equal(coat.morphTargetInfluences[2],0,'stall resets panel');
  ctx.weather.windX=ctx.weather.windZ=ctx.weather.rain=0;
  for(let i=0;i<2*hz;i++){c.yaw=Math.PI*Math.min(1,i/hz);tick(1/hz,0);}
  assert(coat.morphTargetInfluences.slice(0,2).every(w=>Math.abs(w)<.003),'hem within 0.02 mm at idle')
  for(let i=0;i<hz;i++){c.root.position.z-=2*1.25/hz;tick(1/hz,1.25);}
  assert(coat.morphTargetInfluences.every(Number.isFinite));
  c.residentTake={};tick(1/hz,0);assert.equal(coat.morphTargetInfluences[2],0);delete c.residentTake;
  let disposed=false;sleeve.geometry.addEventListener('dispose',()=>disposed=true);
  rig.dispose();assert(disposed);Object.assign(ctx.weather,{rain:.22,windX:1,windZ:3.5});
  console.log(hz,'Hz', {minimumLeftSole:low,midstanceDrift:drift,hipRange:range(xs),liftRange:range(lifts)});
 }
}
test().catch(e=>{console.error(e);process.exitCode=1;});
