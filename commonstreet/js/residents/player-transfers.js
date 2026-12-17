/* Display-only approach and departure. The simulation has already accepted
 * the mount or exit and owns the equipment and ground. Carry the last visible
 * pose through the parent change, never the abandoned gameplay proxy. */
globalThis.PlayerTransfers=(()=>{
 const V=THREE.Vector3,Q=THREE.Quaternion,M=THREE.Matrix4;
 const equipment=new Set(['ride','spin-bike','treadmill','press-bench']);
 function ease(t,a=0,b=1){
  const x=THREE.MathUtils.clamp((t-a)/(b-a),0,1);
  return x*x*(3-2*x);
 }
 function bind(lab){
  const bones=lab.root.getObjectByName('Body').skeleton.bones;
  const last=bones.map(()=>new M()),from=bones.map(()=>new M());
  const point=m=>new V().setFromMatrixPosition(m);
  const frame=new M(),position=new V(),scale=new V();
  const rotation=m=>{const q=new Q();m.decompose(position,q,scale);return q.normalize();};
  const sole=lab.root.getObjectByName('Sole');
  let previous=null,transfer=null,oldFloor,previousCycle;
  function reset(){previous=transfer=null;}
  function begin(dt,mode,floor,cycle){
   if(mode!==previous){
    transfer=null;
    const entering=equipment.has(mode),leaving=equipment.has(previous);
    if(previous!==null&&(entering&&!previous||leaving&&!mode)){
     const key=entering?mode:previous;
     // Map jumps, distant loads and respawns must not launch a person
     // across a district. Only bridge a normal approach at the station.
     const distance=point(last[0]).distanceTo(lab.root.getWorldPosition(new V()));
     if(distance<2.65){
      for(let i=0;i<last.length;i++)from[i].copy(last[i]);
      transfer={key,entering,cycle:entering?cycle:previousCycle,floor:entering?oldFloor:floor,elapsed:0,duration:key==='treadmill'?1.22:key==='press-bench'?1.58:1.52};
     }
    }
   }
   previous=mode;oldFloor=floor;previousCycle=cycle;
   if(transfer){
    transfer.elapsed+=Math.min(.085,dt);
    if(transfer.elapsed>=transfer.duration)transfer=null;
   }
   return !!transfer;
  }
  function save(){
   for(let i=0;i<bones.length;i++)last[i].copy(bones[i].matrixWorld);
  }
  function blend(base,origin,parents,delta,link,align,turn){
   if(!transfer)return;
   const {key,entering,elapsed,duration}=transfer;
   const t=elapsed/duration,u=ease(t),bump=4*u*(1-u);
   const treadmill=key==='treadmill',press=key==='press-bench';
   const inv=lab.root.matrixWorld.clone().invert();
   const up=new V(0,1,0).transformDirection(inv);
   const start=from.map(m=>new M().multiplyMatrices(inv,m));
   const finish=base.map((m,i)=>new M().multiplyMatrices(delta[i],m));
   const at=(i,track)=>point(track[i]);
   const pelvis=at(0,start).lerp(at(0,finish),u);
   // Rise off the saddle before the crossing step. On the press, sit
   // first and recline only after the pelvis has reached the deck.
   const saddle=!treadmill&&!press;
   const progress=entering?t:1-t;
   const motor=transfer.cycle==='motorcycle',spin=key==='spin-bike';
   const upright=saddle?-.033*Math.sin(Math.PI*ease(progress,0,.44))+(motor?.105:.047)*Math.sin(Math.PI*ease(progress,.35,1)):
    treadmill?-.097*bump:0;
   if(saddle)pelvis.copy(at(0,entering?start:finish)).lerp(at(0,entering?finish:start),ease(progress,.01,.785));
   pelvis.addScaledVector(up,upright);
   const source=rotation(frame.copy(start[0]).multiply(base[0].clone().invert()));
   const target=rotation(delta[0]);
   const lean=saddle?ease(progress,.03,.58):progress;
   const body=source.clone().slerp(target,entering?lean:1-lean);
   const unturn=source.clone().invert(),undo=target.clone().invert();
   const sideAxis=new V(1,0,0).applyQuaternion(entering?target:source).projectOnPlane(up).normalize();
   const forward=sideAxis.clone().cross(up).normalize();
   transfer.side??=saddle&&at(0,start).sub(at(0,finish)).dot(sideAxis)*(entering?1:-1)<0?-1:1;
   const near=transfer.side;
   const ground=transfer.floor-lab.root.matrixWorld.elements[13];
   if(treadmill){
    // Transfer weight to the leading foot before the trailing heel
    // leaves the floor. The belt is stationary for both steps.
    const a=at(0,entering?start:finish),b=at(0,entering?finish:start);
    const lift=ease(progress,.265,.66);
    const height=a.dot(up)*(1-lift)+b.dot(up)*lift-.063*bump;
    pelvis.addScaledVector(up,height-pelvis.dot(up));
   }
   let yaw;
   if(press){
    // A player standing at the end of the pad faces the rack. Keep
    // the half-turn on a single side before reclining onto the pad.
    const standing=entering?source:target,rest=entering?target:source;
    const standingSide=new V(1,0,0).applyQuaternion(standing).projectOnPlane(up).normalize();
    const angle=standingSide.angleTo(sideAxis);
    transfer.sign??=standingSide.clone().cross(sideAxis).dot(up)<0?-1:1;
    const pivot=new Q().setFromAxisAngle(up,transfer.sign*angle*ease(progress,0,.61));
    yaw=standing.clone().premultiply(pivot);
    body.copy(yaw).slerp(rest,ease(progress,.48,.875));
    const a=at(0,entering?start:finish),b=at(0,entering?finish:start);
    // Sit at the foot of the pad, recline clear of the raised bar,
    // then slide into the working position with the head below it.
    pelvis.copy(a).lerp(b,ease(progress,.04,.69));
    pelvis.addScaledVector(forward,.445*ease(progress,.19,.58)*(1-ease(progress,.78,1)));
    const down=ease(progress,.22,.72);
    pelvis.addScaledVector(up,a.dot(up)*(1-down)+b.dot(up)*down-pelvis.dot(up));
   }
   for(let i=0;i<bones.length;i++){
    const a=rotation(frame.copy(start[i]).multiply(base[i].clone().invert())).premultiply(unturn);
    const b=rotation(delta[i]).premultiply(undo);
    const pivot=i?origin[i].clone().applyMatrix4(delta[parents[i]]):pelvis;
    delta[i]=turn(a.slerp(b,u).premultiply(body),origin[i],pivot);
   }
   if(saddle){
    // Reach the near handle first, then keep the bar as a support while
    // the opposite leg crosses. The same curve runs backward to park.
    for(const [s,arm] of [[1,36],[-1,55]]){
     const hand=arm+2,h=s===near?ease(progress,.01,.385):ease(progress,.09,.63);
     const attach=entering?h:1-h;
     const pivot=origin[arm].clone().applyMatrix4(delta[arm]);
     const wrist=at(hand,start).lerp(at(hand,finish),attach);
     const pole=at(arm+1,start).sub(at(arm,start)).lerp(at(arm+1,finish).sub(at(arm,finish)),attach);
     pole.addScaledVector(sideAxis,s*.55*4*h*(1-h)).addScaledVector(up,-.38*4*h*(1-h));
     const [elbow,end]=link(origin[arm],origin[arm+1],origin[hand],pivot,wrist,pole,.176);
     const move=end.sub(origin[hand].clone().applyMatrix4(delta[hand]));
     for(let i=hand;i<hand+16;i++)delta[i].setPosition(point(delta[i]).add(move));
     const endPoint=origin[hand].clone().applyMatrix4(delta[hand]);
     const older=delta[arm];
     delta[arm]=align(pivot,origin[arm+1].clone().applyMatrix4(older),pivot,elbow).multiply(older);
     const distal=delta[arm+1],fromJoint=origin[arm+1].clone().applyMatrix4(distal);
     delta[arm+1]=align(fromJoint,origin[hand].clone().applyMatrix4(distal),elbow,endPoint).multiply(distal);
    }
   }
   for(const [s,hip] of [[1,73],[-1,77]]){
    const far=s!==near;
    const step=far?ease(progress,.34,.91):ease(progress,.105,.44);
    const phase=treadmill?u:entering?step:1-step;
    const swing=4*phase*(1-phase);
    const ankle=at(hip+2,start).lerp(at(hip+2,finish),phase);
    const over=ease(progress,.265,.61)*(1-ease(progress,.765,.98));
    if(treadmill){
     const a=at(hip+2,entering?start:finish),b=at(hip+2,entering?finish:start);
     const toe=ease(progress,0,.415),finishStep=ease(progress,.59,1);
     const trail=ease(progress,.31,.83);
     ankle.copy(a).lerp(b,far?trail:.50*(toe+finishStep));
     const rise=far?ease(progress,.31,.538):ease(progress,0,.234);
     const lift=far?.098*Math.sin(Math.PI*trail):.099*Math.sin(Math.PI*toe)+.067*Math.sin(Math.PI*finishStep);
     ankle.addScaledVector(up,a.dot(up)*(1-rise)+b.dot(up)*rise+lift-ankle.dot(up));
    }else if(saddle&&far){
     // Pass through the low frame of the bicycle or trainer. The
     // motorcycle needs the rearward route between tank and case.
     const high=motor?1.057:spin?.79:.682;
     ankle.addScaledVector(up,(ground+high-up.dot(ankle))*over);
     const hips=at(0,entering?finish:start);
     const aisle=motor?-.166:spin?.239:.278;
     ankle.addScaledVector(forward,(aisle+hips.sub(ankle).dot(forward))*over);
     ankle.addScaledVector(sideAxis,s*.081*over);
    }else if(!press)ankle.addScaledVector(up,.074*swing);
    const guide=forward.clone().addScaledVector(sideAxis,s*(far?.83:.35)).addScaledVector(up,.47);
    if(spin&&far){
     guide.lerp(sideAxis.clone().multiplyScalar(s*1.85).addScaledVector(forward,.42).addScaledVector(up,-.15),over);
    }
    if(motor&&far){
     guide.lerp(sideAxis.clone().multiplyScalar(s).addScaledVector(forward,-.38),over);
    }
    const oldFoot=rotation(frame.copy(start[hip+2]).multiply(base[hip+2].clone().invert()));
    const flat=rotation(frame.copy(finish[hip+2]).multiply(base[hip+2].clone().invert()));
    const foot=oldFoot.clone().slerp(flat,phase);
    if(press){
     const right=new V(1,0,0).applyQuaternion(yaw).projectOnPlane(up).normalize();
     const front=right.clone().cross(up);
     guide.copy(front).addScaledVector(right,s*.22).addScaledVector(up,.15);
     const r=ease(progress,.55,.865),orient=entering?flat:oldFoot;
     foot.copy(yaw).slerp(orient,r);
     const from=at(hip+2,entering?start:finish),to=at(hip+2,entering?finish:start);
     const lead=far?.20:.015;
     const step=ease(progress,lead,lead+.57);
     const arc=pelvis.clone().addScaledVector(right,s*(.13+.167*step)).addScaledVector(front,.07*step);
     ankle.copy(from).lerp(arc,ease(progress,0,.14)).lerp(to,r);
     const y=from.dot(up)*(1-r)+to.dot(up)*r+.062*Math.sin(Math.PI*step)**2;
     ankle.addScaledVector(up,y-ankle.dot(up));
    }
    // Fit the actual rounded outsole through the turn, including the
    // first and last footfalls at a raised machine.
    const q=new V(),ids=sole.userData.sole,half=ids.length/2;
    let low=Infinity;
    for(let j=s>0?0:half;j<(s>0?half:ids.length);j++){
     sole.boneTransform(ids[j],q).applyMatrix4(sole.matrixWorld).applyMatrix4(inv);
     low=Math.min(low,q.sub(origin[hip+2]).applyQuaternion(foot).dot(up));
    }
    ankle.addScaledVector(up,Math.max(0,ground-low-ankle.dot(up)));
    const kneePole=at(hip+1,start).sub(at(hip,start)).lerp(at(hip+1,finish).sub(at(hip,finish)),u);
    kneePole.lerp(guide,bump);
    const pivot=origin[hip].clone().applyMatrix4(delta[hip]);
    const [knee,end]=link(origin[hip],origin[hip+1],origin[hip+2],pivot,ankle,kneePole,.29);
    // Preserve the roll from the original pose and the parent turn.
    // A fresh shortest swing in the receiving parent's frame can reverse
    // the calf relative to its boot during a 180 degree change of seat.
    const thigh=delta[hip],shin=delta[hip+1];
    delta[hip]=align(pivot,origin[hip+1].clone().applyMatrix4(thigh),pivot,knee).multiply(thigh);
    delta[hip+1]=align(origin[hip+1].clone().applyMatrix4(shin),
     origin[hip+2].clone().applyMatrix4(shin),knee,end).multiply(shin);
    // Keep the foot and toe together even when the leg's reach was bounded.
    delta[hip+2]=delta[hip+3]=turn(foot,origin[hip+2],end);
   }
  }
  return {begin,save,blend,reset};
 }
 return Object.freeze({bind});
})();
