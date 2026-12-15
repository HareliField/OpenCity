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
 function carry(p,native,load){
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
  const spread=T.MathUtils.clamp((load?.width??.36)-shoulder.clone().sub(r.position).dot(right),.08,.20);
  desired.addScaledVector(right,spread);
  desired.y-=Math.sqrt(Math.max(.01,(length*.949)**2-spread**2));
  keep(arm);keep(elbow);keep(wrist);
  reachDriverLimb(arm,elbow,wrist,desired,right.clone().multiplyScalar(load?.elbow??.37).sub(forward));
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
  if(!p.bag&&!p.pavementLook&&!globalThis.CompactNeighbors)return;
  const bones=native||globalThis.ResidentCast?.bones(c);
  const load=globalThis.CompactNeighbors?.pose?.(p,bones,keep);
  if(p.bag)carry(p,bones,load);
  if(!c.talk&&!c.residentTake)glance(bones?.head||c.bones.Head,p.pavementLook);
 }
 // The two shoes on this fit have only ankle and ball weights. Sample
 // the skinned sole in metres, including the toe roll of the source take.
 function soleHeight(shoe){
  const {position,skinIndex,skinWeight}=shoe.geometry.attributes;
  const {bones,boneInverses}=shoe.skeleton;
  const ankle=skinIndex.getX(0),toe=skinIndex.getY(0);
  const a=new T.Matrix4(),b=new T.Matrix4(),footQ=new T.Quaternion();
  const rest=boneInverses[ankle].clone().invert();
  const orientation=new T.Quaternion().setFromRotationMatrix(rest);
  const toeRest=new T.Quaternion().setFromRotationMatrix(
   boneInverses[ankle].clone().multiply(boneInverses[toe].clone().invert()));
  return {level(q,w){
   const foot=bones[ankle];
   foot.getWorldQuaternion(footQ).slerp(Q.copy(q).multiply(orientation),w);
   foot.parent.getWorldQuaternion(inv).invert();
   foot.quaternion.copy(inv.multiply(footQ));
   bones[toe].quaternion.slerp(toeRest,w);
   foot.updateWorldMatrix(false,true);
  },low(){
   a.multiplyMatrices(bones[ankle].matrixWorld,boneInverses[ankle]);
   b.multiplyMatrices(bones[toe].matrixWorld,boneInverses[toe]);
   const A=a.elements,B=b.elements;
   let low=Infinity;
   for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const ha=A[1]*x+A[5]*y+A[9]*z+A[13],hb=B[1]*x+B[5]*y+B[9]*z+B[13];
    low=Math.min(low,hb+(ha-hb)*skinWeight.getX(i)/255);
   }
   return low;
  }};
 }
 // Review only. The mixer's walk phase and the support window below
 // refer to anim_x, retargeted to Lionel's shorter shin and longer shoes.
 function rainWalk(c,model,bones){
  if(c.resident?.personId!=='AH-R1368'||globalThis.DistrictTest?.key!=='verve'||
     typeof qp==='undefined'||qp.get('coat')!=='trial'||!c.acts?.walk)return;
  const person=peds.find(p=>p.c===c);
  if(!person)return;
  const {smoothstep}=T.MathUtils;
  const left=new V(),front=new V(),up=new V(0,1,0);
  const last=c.root.position.clone(),footQ=new T.Quaternion();
  const sides=['l','r'].map((s,i)=>({
   sign:i?-1:1,hip:bones['thigh_'+s],knee:bones['calf_'+s],foot:bones['foot_'+s],
   collar:bones['clavicle_'+s],arm:bones['upperarm_'+s],elbow:bones['lowerarm_'+s],
   sole:soleHeight(model.getObjectByName('Shoe_'+s)),plant:null
  }));
  function turn(b,a,angle){
   b.parent.getWorldQuaternion(inv).invert();
   axis.copy(a).applyQuaternion(inv);
   b.quaternion.premultiply(Q.setFromAxisAngle(axis,angle));
   b.updateWorldMatrix(false,true);
  }
  return {sides,front,left,active:false,update(dt){
   this.active=!person.dead&&!c.body&&!c.residentTake&&!c.talk&&!person.bag&&
    (person.mode==='walk'||person.mode==='stand');
   const distance=last.distanceTo(c.root.position);
   last.copy(c.root.position);
   this.reset=!this.active||dt<=0||dt>.12||distance>.4;
   if(this.reset)for(const side of sides)side.plant=null;
   if(!this.active)return;
   left.set(1,0,0).applyQuaternion(c.root.quaternion);
   front.set(0,0,1).applyQuaternion(c.root.quaternion);
   const walk=c.acts.walk,phase=walk.time/walk.getClip().duration;
   const weight=walk.getEffectiveWeight(),rain=smoothstep(weather.rain,0,.5);
   const support=-Math.cos(phase*2*Math.PI)*weight;
   const swing=Math.sin(phase*2*Math.PI)*weight;
   // Retargeting keeps only vertical translation from the source hips.
   // Restore the shift over the loaded leg, with independent chest and gaze.
   model.position.x+=.028*support;
   model.updateWorldMatrix(false,true);
   turn(bones.spine_01,front,-.022*support);
   turn(bones.spine_02,left,.024*weight+.082*rain);
   turn(bones.spine_03,up,.042*swing);
   turn(bones.neck_01,left,.038*rain);
   turn(bones.head,left,-.022*weight-.040*rain);
   for(const side of sides){
    const {sign,hip,knee,foot,collar,arm,elbow}=side;
    const load=sign*support;
    turn(collar,front,sign*(.072*rain-.035*load));
    turn(arm,front,-sign*.055*rain);
    turn(arm,left,.056*rain-.042*sign*swing);
    turn(elbow,left,-.26*rain-.052*weight+.048*load);
    // Left heel strike near .24, right half a cycle later. Keep a world
    // contact through midstance. Release before the trailing toe lifts.
    const t=(phase+(sign<0?.5:0))%1;
    const lock=smoothstep(t,.21,.32)*(1-smoothstep(t,.64,.78))*smoothstep(weight,.4,.95);
    const target=foot.getWorldPosition(new V());
    if(lock>0){
     if(!side.plant)side.plant=c.root.position.clone().addScaledVector(left,sign*.087)
      .addScaledVector(front,.014+(.50-t)*walk.getClip().duration*1.5);
     const offset=side.plant.clone().sub(target).setY(0).clampLength(0,.12);
     target.addScaledVector(offset,lock);
    }else side.plant=null;
    side.sole.level(c.root.quaternion,lock);
    const gap=side.sole.low()-c.root.position.y;
    target.y+=Math.max(0,.002-gap)+Math.min(0,.002-gap)*lock;
    foot.getWorldQuaternion(footQ);
    reachDriverLimb(hip,knee,foot,target,front.clone().addScaledVector(left,.10*sign));
    knee.getWorldQuaternion(inv).invert();
    foot.quaternion.copy(inv.multiply(footQ));
    foot.updateWorldMatrix(false,true);
    side.advance=knee.getWorldPosition(new V()).sub(hip.getWorldPosition(new V())).dot(front);
   }
  }};
 }
 return {apply,restore,rainWalk};
})();
