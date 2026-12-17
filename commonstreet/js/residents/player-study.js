/* One fitted display actor. The city's ordinary skeleton continues to own
 * interaction targets and physics, even while its surfaces are hidden. */
globalThis.PlayerStudy=(()=>{
 let lab=null,actions=null,owner=null,pose=null,unavailable=false;
 async function prepare(params,wardrobe=globalThis.PlayerWardrobe) {
  if(params.get('study')!=='player'||unavailable||lab)return;
  let fit;
  try{
   fit=await wardrobe.preview({liveFit:true});
   if(!fit.digest||!fit.travel?.walk?.speed||!fit.travel?.run?.speed)
    throw new Error('Incomplete fitted performance');
   const driving=await globalThis.PlayerDriver?.load(fit);
   actions=globalThis.PlayerActions?.bind(fit,driving);
   lab=fit;
  }catch(error){
   fit?.dispose();
   unavailable=true;
   console.warn('Player study could not load. Keeping the original player.',error);
  }
 }
 function detach(){
  if(!owner)return;
  owner.model.visible=true;
  lab.root.parent?.remove(lab.root);
  lab.root.position.setScalar(0);
  actions?.reset();
  owner=null;pose=null;
 }
 let lastLook=null,wrist;
 function fitLook(p){
  const key=p.outfit||'Street jacket';
  if(!lab||key===lastLook)return;
  lastLook=key;
  const dyes=key==='Canvas work coat'?[0xf5b576,0x948777]:key==='Tailored wool suit'?[0xd57087,0x676977]:null;
  for(const name of ['Field','Collar','Twill']){
   const mesh=lab.root.getObjectByName(name);if(!mesh?.material?.color)continue;
   const m=mesh.material;m.userData.originalDye??=m.color.clone();
   m.color.copy(m.userData.originalDye);
   if(dyes)m.color.multiply(new THREE.Color(dyes[name==='Twill'?1:0]));
   m.roughness=key==='Canvas work coat'?.94:name==='Twill'?.84:.74;
  }
 }
 function tick(dt,p,options){
  if(!lab)return;
  const c=p.c,seat=p.car?.seatedDriver;
  // Open cabins own a separate, animated driver. Enclosed vehicles don't
  // display a driver. Never insert one into a car with no seat fitting.
  const display=p.car?seat?.role==='player'?seat:null:c;
  if(owner!==display)detach();
  const extended=actions&&display&&display.model?.getObjectByName('Bip01');
  if(!display||(!p.car&&!c.root.visible)||options===false||
     (!extended&&(p.car||p.down||p.gloves||c.body||c.hands||c.talk))||
     (!extended&&(c.guard||c.punch>=0||c.aim>0))){detach();return;}
  if(!owner&&!display.model.visible)return;
  try{
   if(!owner){
    owner=display;
    (p.car?p.car.mesh:c.root).add(lab.root);
    lab.resetDrive();
   }
   fitLook(p);
   wrist??=lab.root.getObjectByName('Bip01_R_Hand');
   pose=extended?actions.step(dt,p,display.model,options):lab.advance(dt,p.pace||0);
   if(pose?.motion==='aim'&&c.gun?.visible){
    const hand=lab.root.getObjectByName('Bip01_R_Hand');
    if(hand)hand.getWorldPosition(c.gun.position).addScaledVector(new THREE.Vector3(0,0,1).applyQuaternion(c.gun.quaternion),.08);
   }
   display.model.visible=false;
  }catch(error){
   detach();lab.dispose();lab=null;actions=null;unavailable=true;
   console.warn('Player study stopped. Keeping the original player.',error);
  }
 }
 // The first equipment update precedes the display tick. Keep the
 // stationary mechanism posed during approach, including that first tick.
 function entering(motion){
  return !!(actions&&owner&&(pose?.motion!==motion||pose?.entering));
 }
 function info(){
  if(!lab)return unavailable?{loaded:false}:undefined;
  return {loaded:true,active:!!owner,motion:pose?.motion||null,
   clipTime:pose?.time||0,transition:!!pose?.transition,entering:!!pose?.entering,recordedDriver:!!pose?.recordedDriver,
   walk:lab.travel.walk.speed,run:lab.travel.run.speed};
 }
 function speed(direction,sprint){
  if(direction<0)return lab?-1.4:-1.85;
  return lab?lab.travel[sprint?'run':'walk'].speed:sprint?6.9:3.9;
 }
 return Object.freeze({prepare,tick,detach,info,speed,entering,get hand(){return owner?wrist:null},get display(){return owner?lab.root:null}});
})();
