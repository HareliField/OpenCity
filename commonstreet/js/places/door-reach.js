/* A stopped visitor can rest a hand on the keeper's exterior lever. The
 * door moves immediately on C, so only a hand already there follows it.
 * Keep the trial off ordinary doors, other costumes and the fitted study. */
(()=>{
 if(typeof qp==='undefined'||qp.get('reach')!=='review'||qp.get('study')==='player'||!coveBeaconReview())return;
 const V=THREE.Vector3,Q=THREE.Quaternion,world=b=>b.getWorldPosition(new V());
 let action=null,saved=[];
 function cancel(){action=null;}
 function unpose(){
  for(const [bone,rotation] of saved)bone.quaternion.copy(rotation);
  saved.length=0;
 }
 function available(p,d){
  const c=p.c;
  return d?.model?.visible&&d.model.parent&&d.body?.world===PH.w&&d.hand===1&&!d.opensOut&&
   c?.name==='Male_Adult_07'&&c.root.visible&&c.model.visible&&!p.car&&!p.down&&p.hp>0&&!p.gloves&&
   c.root.position.distanceToSquared(p.pos)<.0025&&!c.body&&!c.hands&&!c.guard&&c.punch<0&&!(c.aim>0)&&!c.talk&&
   !globalThis.Handling?.held&&!globalThis.Handling?.busy&&!globalThis.VerveSite?.ground?.busy&&
   Math.abs(p.pos.y-d.base)<.04&&Math.abs(p.pos.x-d.ox)<.85&&Math.abs(p.pos.z-d.oz)<.7;
 }
 // Check the whole approach to this west-facing latch including the cuff.
 // Test compound children separately so the masonry doesn't seal its opening.
 const half=new CV(.404,.49,.26),still=new CV();
 const arm=contactPart(new CANNON.Box(half),new CV(),new CANNON.Quaternion());
 function clear(d){
  const {center}=arm;center.set(d.ox-.28,d.base+1.08,d.oz+.53);
  for(const ped of peds){
   const a=ped.pos;
   if(Math.abs(a.y-d.base)<1.6&&Math.abs(a.x-center.x)<half.x+.32&&Math.abs(a.z-center.z)<half.z+.32)return false;
  }
  for(const b of PH.w.bodies){
   if(b===d.body||b===PH.ground||!b.collisionResponse||b.isTrigger||
      b.position.distanceSquared(center)>(b.boundingRadius+arm.shape.boundingSphereRadius)**2)continue;
   for(let i=0;i<b.shapes.length;i++){
    const shape=b.shapes[i];
    if(!shape.collisionResponse||!(shape.vertices||shape.halfExtents||shape.radius))continue;
    const offset=b.quaternion.vmult(b.shapeOffsets[i]);
    offset.vadd(b.position,offset);
    if(offset.distanceSquared(center)>(shape.boundingSphereRadius+arm.shape.boundingSphereRadius)**2)continue;
    if(contactInterval(arm,contactShape(b,i,b.quaternion,b.position),still,true))return false;
   }
  }
  return true;
 }
 // Only this fitted leaf eases into opening. Invert displacement for
 // every accepted step. A blocked attempt does not advance any timer.
 function travel(d,dt){
  if(d!==COVE.door||d.target!==1||d.hand!==1||d.opensOut||!d.model?.visible||
   !d.model.parent||d.body?.world!==PH.w||!d.model.getObjectByName('Latch spindle'))return;
  const angle=Math.acos(1-2*d.phase)+Math.PI*dt/.95;
  return angle>=Math.PI-1e-10?1-d.phase:(1-Math.cos(angle))*.5-d.phase;
 }
 // The middle knuckle is longer than its neighbours. Bend the two
 // phalanges independently to rest three pads on top of the brass.
 const bends=[[-.24,0],[.28,.2],[-.269,1.05],[-.138,.65],[-.10,.2]];
 const across=new V(0,0,1);
 function fingers(hand){
  for(const [i,[a,b]] of bends.entries()){
   const base=hand.getObjectByName('Bip01_R_Finger'+i),joint=base.children[0];
   const axis=across.clone().applyQuaternion(base.quaternion.clone().invert());
   saved.push([base,base.quaternion.clone()],[joint,joint.quaternion.clone()]);
   base.quaternion.premultiply(new Q().setFromAxisAngle(across,a));
   joint.quaternion.premultiply(new Q().setFromAxisAngle(axis,b));
  }
 }
 const palm=new Q().setFromEuler(new THREE.Euler(Math.PI,Math.PI/2,0,'YXZ'))
  .multiply(new Q().setFromEuler(new THREE.Euler(0,-.10,-.05,'YXZ')));
 function contact(d,lever){
  d.model.updateMatrixWorld(true);
  const q=lever.getWorldQuaternion(new Q()).multiply(palm);
  return {q,wrist:lever.localToWorld(new V(-.084,.053,.222))};
 }
 function pose(c,goal,t){
  const {Spine2:chest,RightArm:arm,RightForeArm:elbow,RightHand:hand}=c.bones;
  saved=[chest,arm,elbow,hand].map(b=>[b,b.quaternion.clone()]);
  const parent=chest.parent.getWorldQuaternion(new Q()).invert();
  const side=new V(0,0,-1).applyQuaternion(parent);
  chest.quaternion.premultiply(new Q().setFromAxisAngle(side,.10));
  // Clear the outer edge on the way up and back, then ease onto the bar.
  const wrist=goal.wrist.clone().addScaledVector(new V(-.35,.88,0),t*t*(1-t));
  reachDriverLimb(arm,elbow,hand,wrist,new V(-.3,-1,.38));
  hand.quaternion.copy(elbow.getWorldQuaternion(new Q()).invert()).multiply(goal.q);
  fingers(hand);
  for(const [bone,base] of saved)bone.quaternion.slerp(base,1-t);
  chest.updateWorldMatrix(true,true);
 }
 function tick(dt,p,play){
  const d=COVE.door;
  if(!play||!available(p,d)||action&&(p.c!==action.c||d!==action.d))return cancel();
  const near=d.ox-p.pos.x,side=p.pos.z-d.oz;
  const ready=near>=.446&&near<=.546&&side>=.25&&side<=.40&&Math.sin(p.yaw)>.98&&
   Math.abs(p.turn||0)<.12&&Math.abs(p.pace||0)<.08&&!d.phase&&!d.target&&actionCtx()?.label==='OPEN DOOR';
  if(!ready&&!action)return;
  if(action&&(!action.lever.visible||action.lever.parent!==d.model||near<.44||near>.61||
    Math.abs(p.yaw-action.yaw)>.30||Math.abs(side-action.side)>.06))return cancel();
  if(!clear(d))return cancel();
  if(!action){
   const lever=d.model.getObjectByName('Latch spindle');
   if(!lever?.visible)return;
   const goal=contact(d,lever);
   action={c:p.c,d,lever,yaw:p.yaw,side,weight:0,phase:0,start:goal.wrist.x,goal};
  }
  const s=action;
  if(!ready)s.release=true;
  if(s.release){
   // Ease out of the moving contact while there is still room to
   // extend. Preserve a little momentum before lowering the forearm.
   const opening=d.target&&d.phase>s.phase&&d.phase<=.119&&s.weight===1;
   if(opening||d.phase<s.phase){
    const next=contact(d,s.lever);
    const excess=next.wrist.x-s.start-.115;
    if(excess>0)next.wrist.x=s.start+.115+.060*(1-Math.exp(-excess/.060));
    if(d.phase<s.phase||world(p.c.bones.RightArm).distanceTo(next.wrist)<.55){
     s.goal=next;s.phase=d.phase;s.pressed=true;
    }
   }
   if(!opening||s.phase!==d.phase)s.weight-=Math.min(dt,.08)/(s.pressed?.54:.32);
   // Blend back faster when the player is already leaving the threshold.
   s.weight=Math.min(s.weight,1-Math.abs(p.yaw-s.yaw)/.30,(.61-near)/.064,1-Math.abs(side-s.side)/.06);
   if(s.weight<=0)return cancel();
  }else s.weight=Math.min(1,s.weight+Math.min(dt,.06)/.43);
  pose(p.c,s.goal,s.weight*s.weight*(3-2*s.weight));
 }
 globalThis.DoorReach=Object.freeze({unpose,tick,travel});
})();
