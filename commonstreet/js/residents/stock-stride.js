/* Lighthouse Cove movement review. The stock Rocketbox suit, in metres.
 * The only inputs are the resolved on-foot step and the floor under it. */
(()=>{
 const site=globalThis.location;
 if(!site||!['localhost','127.0.0.1','[::1]'].includes(site.hostname))return;
 const params=new URLSearchParams(site.search);
 if(params.get('stride')!=='review'||params.get('study')==='player')return;

 const V=THREE.Vector3,Q=THREE.Quaternion,smooth=THREE.MathUtils.smoothstep;
 const up=new V(0,1,0),across=new V(1,0,0);
 const world=b=>b.getWorldPosition(new V()),orient=b=>b.getWorldQuaternion(new Q());
 const axis=(v,a)=>new Q().setFromAxisAngle(v,a);
 const setWorld=(b,q)=>b.quaternion.copy(orient(b.parent).invert().multiply(q));
 const phase=f=>f-Math.floor(f);
 let state,posed,frame=0;
 function unpose(){
  frame++;
  if(!posed)return;
  for(const [bone,q] of posed.saved)bone.quaternion.copy(q);
  posed.c.model.position.y=posed.yBefore;
  posed=null;
 }

 // Decode the two outsole strips once. Each vertex is weighted to just
 // the ankle and toe. Project along the floor normal in joint space,
 // without cloning the body mesh or reading the GPU buffers per frame.
 function sole(mesh,ankle,tip,start){
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes,skin=mesh.skeleton;
  const a=skin.bones.indexOf(ankle),b=skin.bones.indexOf(tip),patch=[];
  for(let k=start;k<start+30;k++){
   const point=new V().fromBufferAttribute(position,k)
    .divideScalar(position.normalized?32767:1).applyMatrix4(mesh.bindMatrix);
   const first=skinWeight.getX(k)/(skinWeight.normalized?255:1);
   const w=skinIndex.getX(k)===a?first:1-first;
   patch.push({a:point.clone().applyMatrix4(skin.boneInverses[a]).multiplyScalar(w),
    b:point.applyMatrix4(skin.boneInverses[b]).multiplyScalar(1-w),toe:1-w});
  }
  return patch;
 }
 function soleDepth(l,q,normal){
  const a=normal.clone().applyQuaternion(q.clone().invert());
  const b=a.clone().applyQuaternion(l.tip.quaternion.clone().invert());
  const base=l.tip.position.dot(a);
  let depth=0;
  for(const v of l.sole)depth=Math.max(depth,-a.dot(v.a)-b.dot(v.b)-base*v.toe);
  return depth;
 }

 // Ankle frames are from anim_x/walk .40 and .90, levelled across the
 // heel and ball. The toe joint remains live as the heel rises.
 function fit(c){
  const B=c.bones;
  let mesh;
  c.model.traverse(o=>{if(o.isSkinnedMesh&&o.material?.name==='m013_body')mesh=o;});
  if(mesh?.geometry.attributes.position.count!==2755)return null;
  const legs=['Left','Right'].map((side,i)=>{
   const sign=i?-1:1;
   const flat=i?new Q(.5412,-.5356,-.4547,.4621):new Q(-.468,.4647,.5284,-.5347);
   const toe=i?new Q(-.00075,.00514,.72838,.68516):new Q(-.00039,.00268,-.71829,-.69574);
   const hip=B[side+'Thigh'],knee=B[side+'Calf'],ankle=B[side+'Foot'],tip=B[side+'Toe'];
   const length=knee.position.length()+ankle.position.length();
   return {sign,sole:sole(mesh,ankle,tip,i?575:431),hip,knee,ankle,tip,flat:flat.normalize(),toe:toe.normalize(),length};
  });
  const back=B.Spine2.parent,head=B.Head;
  const bones=[B.LeftThigh.parent,back,head,B.LeftArm,B.RightArm,...legs.flatMap(l=>[l.hip,l.knee,l.ankle,l.tip])];
  return {c,legs,back,head,saved:bones.map(b=>[b,new Q()]),cycle:0,elapsed:0,motion:0,jog:0};
 }

 function begin(p,dt,sx,sz,play){
  const {c,pos}=p;
  if(!play||!(dt>0)||c?.name!=='Male_Adult_07'||p.car||p.down||p.hp<=0||c.body||
     !c.root.visible||!c.model.visible||c.hands||c.guard||c.punch>=0||c.aim>0||c.talk||
     globalThis.Handling?.held||globalThis.Handling?.busy||globalThis.VerveSite?.ground||
     globalThis.PlayerStudy?.info()?.loaded)return;
  // Leave the local staircase and both edge transitions to the pier fit.
  if(globalThis.PierReview&&pos.x>W&&Math.abs(pos.z-W*.42)<3)return;
  const dx=pos.x-sx,dz=pos.z-sz,distance=Math.hypot(dx,dz);
  if(distance>dt*8.2||Math.abs(pos.y-c.root.position.y)>.18)return;
  if(!state||state.c!==c||state.frame!==frame-1||Math.hypot(sx-state.x,sz-state.z)>.04)state=fit(c);
  const s=state;
  if(!s)return;
  s.dt=dt;s.frame=frame;s.x=pos.x;s.z=pos.z;s.y=pos.y;s.yaw=c.yaw;
  s.front=new V(Math.sin(c.yaw),0,Math.cos(c.yaw));
  s.left=new V(s.front.z,0,-s.front.x);
  const speed=distance/dt,sign=dx*s.front.x+dz*s.front.z<0?-1:1;
  s.elapsed+=dt;
  // The controller brakes exponentially. Finish with two short steps,
  // moving the swinging shoe first and keeping the other one loaded.
  if(!s.stop&&s.speed>.36&&speed<s.speed*Math.exp(-dt*11)){
   const load=l=>l.last.clearance*8+l.last.target.distanceTo(pos);
   const first=load(s.legs[0])>load(s.legs[1])?0:1;
   s.stop={time:0,first,feet:s.legs.map(l=>l.last)};
  }
  if(s.stop){
   s.stop.time+=dt;
   if(s.stop.time>.44||speed>s.speed+.04)s.stop=null;
  }
  s.speed=speed;
  // The mixer clips both cross mid-support at approximately half a
  // cycle. Blend in distance space, including through the walk/jog change.
  const jog=smooth(sign*speed,1.8,3.08);
  s.jog=lerp(s.jog,jog,1-Math.exp(-dt*13));
  s.motion=lerp(s.motion,Math.min(1,speed/1.35),1-Math.exp(-dt*18));
  s.stride=lerp(Math.min(1.59,.82+.39*speed),2.16+.24*(speed-2.74),s.jog);
  s.cycle+=sign*distance/s.stride;
  if(speed<.02&&!s.stop)s.cycle=0;
  return driver;
 }
 function sync(){
  const {cycle,motion,jog,c}=state,A=c.acts;
  A.idle.setEffectiveWeight(1-motion);
  A.walk.setEffectiveWeight(motion*(1-jog));
  A.run.setEffectiveWeight(motion*jog);
  for(const a of [A.walk,A.run]){
   a.timeScale=0;
   a.time=phase(cycle)*a.getClip().duration;
  }
 }

 function plan(s,l,i){
  const {motion,jog,stride,front,left}=s;
  const f=phase(s.cycle+i*.5-.51+.05*jog+.4)-.4;
  // Roll onto the heel, load the full sole, then pivot over the ball.
  const fast=smooth(stride,2.37,3.16);
  const lead=.225-.10*jog-.032*fast,trail=.34-.145*jog-.044*fast;
  const heel=1-smooth(f,-lead-.044,-lead+.079-.049*fast);
  const push=smooth(f,trail-.195+.05*jog+.061*fast,trail+.025);

  const contact=smooth(f,-lead-.11,-lead)*(1-smooth(f,trail,trail+.095));
  const drive=smooth(motion,0,.36);
  const weight=1-drive*(1-contact);
  const rollWeight=weight?drive*contact/weight:0;
  const pitch=rollWeight*(.96*push-.29*heel);
  const flat=new V(s.x,s.y,s.z).addScaledVector(left,l.sign*lerp(.157,.065,motion))
   .addScaledVector(front,-f*stride*rollWeight);
  if(!l.lock&&contact>=1&&drive>.5)l.lock={at:flat.clone(),yaw:s.yaw};
  if(contact===0||motion<.03||s.stop)l.lock=null;
  const lock=l.lock?drive*(1-smooth(flat.distanceTo(l.lock.at),.13,.33)):0;
  if(lock)flat.lerp(l.lock.at,lock);
  const yaw=axis(up,s.yaw);
  if(lock)yaw.slerp(axis(up,l.lock.yaw),lock);
  const rest=s.stop?.feet[i],step=rest?smooth(s.stop.time-(s.stop.first===i?0:.21),0,.21):0;
  if(rest){
   flat.copy(rest.target).lerp(new V(s.x,s.y,s.z).addScaledVector(left,l.sign*.157),step);
   yaw.copy(axis(up,s.yaw));
  }
  const ground=groundY(flat.x,flat.z,s.y);
  const slope=(x,z)=>clamp((groundY(flat.x+x,flat.z+z,s.y)-ground)/.18,-.24,.24);
  const normal=new V(-slope(.18,0),1,-slope(0,.18)).normalize();
  const base=new Q().setFromUnitVectors(up,normal).multiply(yaw);
  const roll=axis(across,rest?0:pitch);
  const pivot=pitch<0?-.066:.135;
  const height=i ? .1045 : .1034;
  const offset=new V(0,height,-pivot).applyQuaternion(roll);
  offset.z+=pivot;
  const floor=new V(flat.x,ground,flat.z);
  flat.copy(floor).add(offset.applyQuaternion(base));
  const q=orient(l.ankle).slerp(base.multiply(roll).multiply(l.flat),rest?1:weight);
  const toe=l.toe.clone();
  if(rest){
   q.slerp(rest.q,1-step);
   l.tip.quaternion.copy(toe).slerp(rest.toe,1-step);
  }else{
   if(pitch>0)toe.premultiply(axis(across.clone().applyQuaternion(l.flat.clone().invert()),-pitch));
   l.tip.quaternion.slerp(toe,weight);
  }
  const target=world(l.ankle).lerp(flat,rest?1:weight);
  const depth=soleDepth(l,q,normal);
  const gap=normal.dot(target.clone().sub(floor))-depth;
  const lift=rest?rest.clearance*(1-smooth(s.stop.time,0,.14))+.042*Math.sin(Math.PI*step):
   Math.max((.023-.014*Math.cos(f*2*Math.PI))*(1-weight),gap);
  const clearance=lift+.0003;
  target.y+=(clearance-gap)/normal.y;
  l.last={target,q,toe:l.tip.quaternion.clone(),clearance};
  const hip=world(l.hip);
  const dx=hip.x-target.x,dz=hip.z-target.z;
  const limit=target.y+Math.sqrt(Math.max(0,(l.length-.002)**2-dx*dx-dz*dz))-hip.y;
  // Clear the swing without pulling the whole pelvis down for one frame.
  const extra=rest?0:Math.min(Math.max(0,-limit),.12*(1-weight));
  target.y+=extra;
  l.last.clearance+=extra;
  return {l,target,q,limit:limit+extra};
 }
 function pose(){
  const s=state,{c,motion,elapsed,front,left}=s,B=c.bones;
  posed=s;
  for(const [bone,q] of s.saved)q.copy(bone.quaternion);
  posed.yBefore=c.model.position.y;
  c.root.updateMatrixWorld(true);
  // Let the shoulders lag changes in pace, with a slower breathing rhythm
  // and a brief look ahead. The root and the camera stay under player control.
  const breath=Math.sin(elapsed*1.65);
  const look=smooth(Math.sin(elapsed*1.18-1.55),.35,.98);
  const twist=motion*(.037*breath+.024*look);
  const upper=orient(s.back);
  // The retargeted jog carries both hips with the shoulders. Let the
  // pelvis lead each knee while the upper spine retains its world pose.
  if(s.jog>.001){
   const pelvis=B.LeftThigh.parent,line=world(B.LeftThigh).sub(world(B.RightThigh));
   const angle=Math.atan2(line.dot(front),line.dot(left));
   const lead=.098*Math.sin(2*Math.PI*(s.cycle-.05));
   setWorld(pelvis,axis(up,(angle-lead)*motion*s.jog*.64).multiply(orient(pelvis)));
  }
  setWorld(s.back,axis(up,twist).multiply(axis(left,.014*breath*motion)).multiply(upper));
  setWorld(s.head,axis(up,motion*.065*look-twist*.6).multiply(orient(s.head)));
  for(const [side,sign] of [['Left',1],['Right',-1]]){
   const arm=B[side+'Arm'];
   setWorld(arm,axis(left,sign*.052*motion*breath).multiply(orient(arm)));
  }
  const plans=s.legs.map((l,i)=>plan(s,l,i));
  const shift=Math.min(0,...plans.map(a=>a.limit));
  s.shift=Math.min((s.shift||0)+s.dt*.42,Math.max(shift,-.12));
  c.model.position.y+=s.shift;
  c.root.updateMatrixWorld(true);
  for(const {l,target,q} of plans){
   reachDriverLimb(l.hip,l.knee,l.ankle,target,front.clone().addScaledVector(left,l.sign*.09));
   setWorld(l.ankle,q);
  }
  c.root.updateMatrixWorld(true);
 }
 const driver={sync,pose};
 globalThis.StockStride=Object.freeze({unpose,begin});
})();
