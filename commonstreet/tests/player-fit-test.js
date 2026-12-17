// Compare the playable cut to the original studio recording in actor space.
const assert=require('node:assert/strict');
const {THREE,wardrobe}=require('./player-wardrobe-test.js');
const v=new THREE.Vector3();
const at=(mesh,i)=>mesh.boneTransform(i,v).applyMatrix4(mesh.matrixWorld);
function band(mesh,y,limit){
 let min=Infinity,max=-Infinity,back=Infinity,front=-Infinity;
 for(let i=0;i<limit;i++){
  const p=at(mesh,i);
  if(Math.abs(p.y-y)>.025)continue;
  min=Math.min(min,p.x);max=Math.max(max,p.x);
  front=Math.max(front,p.z);back=Math.min(back,p.z);
 }
 assert(Number.isFinite(min));
 return {width:max-min,back,front};
}
async function check(liveFit){
 const lab=await wardrobe.preview({liveFit}),get=n=>lab.root.getObjectByName(n);
 const coat=get('Field'),pants=get('Twill'),pelvis=get('Bip01_Pelvis');
 const profile=y=>band(coat,y,1357);
 lab.pose('idle',0);lab.root.updateMatrixWorld(true);
 const waist=profile(1.05),seat=profile(.95),back=profile(1.1),shoulder=profile(1.45);
 let min=Infinity,max=-Infinity,maxSeam=0;
 const a=new THREE.Vector3();
 for(const clip of ['walk','run']){
  for(let f=0;f<60;f++){
   lab.pose(clip,lab.clips[clip].duration*f/60);lab.root.updateMatrixWorld(true);
   if(clip==='walk'){
    const x=pelvis.getWorldPosition(v).x;
    min=Math.min(min,x);max=Math.max(max,x);
   }
   // The trousers have 32 vertices per ring and 34 rings per leg.
   for(const offset of [0,34*32])for(let i=offset+11*32;i<offset+25*32;i++){
    a.copy(at(pants,i));maxSeam=Math.max(maxSeam,a.distanceTo(at(pants,i+32)));
   }
  }
 }
 lab.dispose();
 return {waist:waist.width,shoulder:shoulder.width,hem:seat.front-seat.back,
  hollow:Math.abs(seat.back-back.back),travel:max-min,maxSeam};
}
(async()=>{
 const original=await check(false),fit=await check(true);
 console.table({original,fit});
 assert(fit.waist<original.waist*.95&&fit.shoulder>original.shoulder);
 assert(fit.hem<original.hem*.9&&fit.hollow<original.hollow*.55);
 assert(fit.travel<original.travel*.55&&fit.travel>.02);
 assert(fit.maxSeam<.055,'Knee panel stretched across adjacent rings');
})().catch(e=>{console.error(e);process.exitCode=1});
