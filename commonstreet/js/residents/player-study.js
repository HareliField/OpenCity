/* Explicit local fitting trial. One wardrobe, attached only to the player.
 * The city owns the mover, orientation, level changes, body and interactions.
 * Leave the ordinary outfit in place until the requested pair is verified. */
globalThis.PlayerStudy=(()=>{
 let lab=null,owner=null,pose=null,visible=false,unavailable=false;
 async function prepare(params,wardrobe=globalThis.PlayerWardrobe) {
  if(params.get('study')!=='player'||unavailable||lab)return;
  try{
   const fit=await wardrobe.preview();
   if(!fit.digest||!fit.travel?.walk?.speed||!fit.travel?.run?.speed){
    fit.dispose();
    throw new Error('Incomplete fitted performance');
   }
   lab=fit;
  }catch(error){
   unavailable=true;
   console.warn('Player study could not load. Keeping the original player.',error);
  }
 }
 function detach(){
  if(!owner)return;
  if(visible)owner.model.visible=true;
  owner.root.remove(lab.root);
  owner=null;visible=false;pose=null;
 }
 function tick(dt,p,onFoot){
  if(!lab)return;
  const c=p.c;
  if(owner!==c)detach();
  const allowed=onFoot&&!p.car&&!p.down&&!p.gloves&&!c.body&&!c.hands&&
   !c.guard&&!(c.punch>=0)&&!(c.aim>0)&&!c.talk&&c.root.visible;
  if(!allowed){detach();return;}
  if(!owner){
   if(!c.model.visible)return;
   owner=c;
   c.root.add(lab.root);
  }
  try{
   if(!visible)lab.resetDrive();
   // Skinned vertices live in the fitted frame. Its parent may have moved
   // since the last draw, including a map jump to a different storey.
   pose=lab.advance(dt,p.pace||0);
   c.model.visible=false;
   visible=true;
  }catch(error){
   detach();lab.dispose();lab=null;unavailable=true;
   console.warn('Player study stopped. Keeping the original player.',error);
  }
 }
 function info(){
  if(!lab)return unavailable?{loaded:false}:undefined;
  return {loaded:true,active:visible,motion:pose?.motion||null,
   clipTime:pose?.time||0,transition:!!pose?.transition,
   walk:lab.travel.walk.speed,run:lab.travel.run.speed};
 }
 function speed(direction,sprint){
  if(direction<0)return lab?-1.4:-1.85;
  return lab?lab.travel[sprint?'run':'walk'].speed:sprint?6.9:3.9;
 }
 return Object.freeze({prepare,tick,detach,info,speed});
})();
