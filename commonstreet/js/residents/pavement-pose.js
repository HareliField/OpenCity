/* Small, silent adjustments after the visible skeleton has been retargeted.
 * Undo our local rotations before the next mixer advance. Three can skip
 * unchanged tracks, including some held keys, so accumulating is unsafe. */
globalThis.PavementPose=(()=>{
 const T=THREE, V=T.Vector3;
 const rotations=[],Q=new T.Quaternion(),axis=new V(),inv=new T.Quaternion();
 let count=0;
 function keep(b){
  const entry=rotations[count++]||{q:new T.Quaternion()};
  entry.node=b;entry.q.copy(b.quaternion);
  rotations[count-1]=entry;
 }
 function restore(){
  for(let i=count-1;i>=0;i--){
   const e=rotations[i];
   e.node.quaternion.copy(e.q);
   e.node=null;
  }
  count=0;
 }
 function glance(node,angle){
  if(!node||!Number.isFinite(angle)||Math.abs(angle)<.001)return;
  keep(node);
  node.parent.getWorldQuaternion(inv).invert();
  axis.set(0,1,0).applyQuaternion(inv);
  node.quaternion.premultiply(Q.setFromAxisAngle(axis,T.MathUtils.clamp(angle,-.32,.32)));
  node.updateWorldMatrix(false,true);
 }
 function carry(p,native){
  const c=p.c,base=c.bones;
  const arm=native?.upperarm_r||base.RightArm,elbow=native?.lowerarm_r||base.RightForeArm;
  const wrist=native?.hand_r||base.RightHand,middle=native?.middle_01_r||base.RightKnuckle;
  if(!arm||!elbow||!wrist||!middle)return;
  const r=c.root;
  r.updateWorldMatrix(true,true);
  const right=new V(-1,0,0).applyQuaternion(r.quaternion),forward=new V(0,0,1).applyQuaternion(r.quaternion);
  const shoulder=arm.getWorldPosition(new V()),hand=wrist.getWorldPosition(new V());
  const side=shoulder.clone().sub(r.position).dot(right)>0?1:-1;
  right.multiplyScalar(side);
  const mid=elbow.getWorldPosition(new V());
  const length=shoulder.distanceTo(mid)+hand.distanceTo(mid);
  // A loaded arm has less swing. Preserve the walk's phase at the wrist.
  const swing=T.MathUtils.clamp(hand.clone().sub(shoulder).dot(forward)*.22,-.055,.055);
  const desired=shoulder.clone().addScaledVector(forward,.061+swing);
  const spread=T.MathUtils.clamp(.36-shoulder.clone().sub(r.position).dot(right),.08,.20);
  desired.addScaledVector(right,spread);
  desired.y-=Math.sqrt(Math.max(.01,(length*.949)**2-spread**2));
  keep(arm);keep(elbow);keep(wrist);
  reachDriverLimb(arm,elbow,wrist,desired,right.clone().multiplyScalar(.37).sub(forward));
  pointBone(wrist,middle,new V(0,-1,0).addScaledVector(forward,.28));
  const grip=middle.getWorldPosition(new V());
  // The long side rests along the walking direction. The handle ridge of
  // the library bag is one centimetre above the origin of this carrier.
  grip.y-=.014;
  p.bag.rotation.set(0,Math.PI/2,0);
  p.bag.position.copy(r.worldToLocal(grip));
  const from=(a,b,direction)=>{
   if(!a||!b)return;
   keep(a);pointBone(a,b,direction);
  };
  const ext=['index','middle','ring','pinky'];
  for(let k=1;k<=4;k++){
   const bone=j=>native?.[ext[k-1]+'_0'+(j+1)+'_r']||
    c.model.getObjectByName('Bip01_R_Finger'+k+(j||''));
   from(bone(0),bone(1),right.clone().multiplyScalar(-.4).setY(-1));
   from(bone(1),bone(2),right.clone().negate().setY(.28));
  }
 }
 function apply(p,native){
  const c=p.c;
  if(!c?.root.visible||p.dead||c.body||!['walk','stand'].includes(p.mode))return;
  if(!p.bag&&!p.pavementLook)return;
  const bones=native||globalThis.ResidentCast?.bones(c);
  if(p.bag)carry(p,bones);
  if(!c.talk&&!c.residentTake)glance(bones?.head||c.bones.Head,p.pavementLook);
 }
 return {apply,restore};
})();
