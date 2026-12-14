/* Balance the running head over the shoulder girdle. Work in metres in
 * the fitted actor's frame so turning or teleporting cannot change a pose. */
globalThis.PlayerPosture=(()=>{
 function fit(lab){
  const bones=lab.root.getObjectByName('Body').skeleton.bones;
  const M=THREE.Matrix4,V=THREE.Vector3;
  const joints=[5,6,35,54],neck=bones[5],head=bones[6];
  if(bones.length!==81||neck.parent!==bones[4]||[6,35,54].some(i=>bones[i].parent!==neck))
   throw new Error('Unexpected player neck hierarchy');
  const saved=joints.map(()=>new M()),rootInv=new M(),parentInv=new M(),next=new M(),balance=new M();
  const spine=new V(),from=new V(),top=new V(),side=new V(),shift=new V(),gain=new V();
  const origin=i=>side.setFromMatrixPosition(bones[i].matrixWorld).applyMatrix4(rootInv);
  let active=false,disposed=false,retraction=0,lift=0;
  function write(b,m){
   b.matrix.copy(m);
   b.matrix.decompose(b.position,b.quaternion,b.scale);
   b.matrixWorldNeedsUpdate=true;
  }
  function restore(){
   if(!active)return;
   for(let k=0;k<joints.length;k++)write(bones[joints[k]],saved[k]);
   neck.updateMatrixWorld(true);
   active=false;
  }
  // Preserve the length and lateral displacement of each link. Distribute
  // the correction between the upper spine and the base of the skull.
  function rise(y,z,d){return Math.sqrt(y*y+d*(2*z-d))-y;}
  function update(dt,pose={},options={}){
   if(disposed)throw new Error('Disposed player posture');
   restore();
   retraction=lift=0;
   if(options.manual||!['run','walk-to-run','walk','treadmill'].includes(pose.motion))return;
   rootInv.copy(lab.root.matrixWorld).invert();
   spine.copy(origin(4));
   from.copy(origin(5));
   top.copy(origin(6));
   const forward=top.z-(origin(36).z+origin(55).z)*.5;
   const extra=Math.max(0,forward-.032);
   if(!extra||from.y<=spine.y||top.y<=from.y)return;
   const t=Math.min(1,extra/.024),pull=Math.min(.054,.72*extra*t*t*(3-2*t));
   const lower=Math.min(pull*.555,Math.max(0,from.z-spine.z));
   const upper=Math.min(pull-lower,Math.max(0,top.z-from.z));
   if(!lower&&!upper)return;
   retraction=lower+upper;
   const y=rise(from.y-spine.y,from.z-spine.z,lower);
   lift=y+rise(top.y-from.y,top.z-from.z,upper);
   // Rebuild the local translations from the saved world transforms. Both
   // clavicles are children of Neck in this file. Holding their world
   // matrices keeps the entire arm chain and every contact point fixed.
   for(let k=0;k<joints.length;k++)saved[k].copy(bones[joints[k]].matrix);
   active=true;
   shift.copy(from).add(gain.set(0,y,-lower)).applyMatrix4(lab.root.matrixWorld);
   // A translated neck still leans forward, folding the nape back on
   // itself below the hairline. Rotate the intervening link toward the
   // new head axis in actor space. Keep the recorded gaze intact.
   const tilt=Math.atan2(top.z-from.z,top.y-from.y);
   const corrected=Math.atan2(top.z-from.z-upper,top.y-from.y+lift-y);
   const angle=Math.min(.40,(tilt-corrected)*.94);
   balance.makeRotationX(-angle).premultiply(lab.root.matrixWorld).multiply(rootInv);
   next.multiplyMatrices(balance,neck.matrixWorld).setPosition(shift);
   parentInv.copy(next).invert();
   write(neck,rootInv.copy(bones[4].matrixWorld).invert().multiply(next));
   shift.copy(top).add(gain.set(0,lift,-retraction)).applyMatrix4(lab.root.matrixWorld);
   write(head,next.copy(head.matrixWorld).setPosition(shift).premultiply(parentInv));
   for(const i of [35,54])write(bones[i],next.multiplyMatrices(parentInv,bones[i].matrixWorld));
   neck.updateMatrixWorld(true);
  }
  return {restore,update,report:()=>({active,retraction,lift}),dispose(){restore();disposed=true;}};
 }
 return Object.freeze({fit});
})();
