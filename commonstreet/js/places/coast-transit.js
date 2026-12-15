/* South Shore Harbor. The same launch, visitor and kinematic hull make a
 * guided circuit in the compact study. The three other boats stay moored. */
if(globalThis.CompactCity&&globalThis.QuayReview)globalThis.CoastTransit=(()=>{
 const T=THREE,V=T.Vector3,pi=Math.PI,clamp=T.MathUtils.clamp,mix=T.MathUtils.lerp;
 const smooth=v=>{const t=clamp(v,0,1);return t*t*(3-2*t);};
 const world=node=>node.getWorldPosition(new V());
 const berth=HARBOR.boats.find(b=>b.type==='launch'),dock=HARBOR.docks[berth.dock];
 const gateX=berth.x-.186*berth.length;
 const mark=new V(gateX,dock.y,dock.z0+.9);
 const lead=21,radius=11,clearance=3,circle=2*pi*radius;
 // The turn begins beyond the last pile and arcs away from all four berths.
 const peak=lead+circle,topSpeed=4.4;
 function fitLanding({fixed,fine}){
  // Broaden the toe rail into a single supported step, clear of the two
  // hanging fenders. Keep the rest of the walking lane unobstructed.
  const x=gateX,z=dock.z0;
  fixed.box(0x79543a,x,.355,z+.216,.94,.21,.20);
  STATIC.push({x0:x-.47,x1:x+.47,z0:z+.116,z1:z+.316,y0:dock.y,h:.46});
  for(const d of [.042,.148,.255])fixed.box(0x393a36,x,.463,z+d,.91,.006,.026);
  for(const side of [-1,1])for(const d of [.095,.207])
   fine.beam(0xa5a498,[x+side*.404,.459,z+d],[x+side*.404,.466,z+d],.012,QuayCraft.alloy);
  // Mount the berth number beside the step, leaving the center of the
  // finger clear. The arrow is read from the public side, facing north.
  const post=x-1.31,face=z+.377,w=1.19,y=1.464;
  fixed.box(0x3a4544,post,.265,face-.064,.21,.03,.209,QuayCraft.alloy);
  fixed.beam(0x69746c,[post,.28,face-.064],[post,y+.12,face-.064],.048,QuayCraft.alloy);
  fixed.box(0xb9b493,post,y,face,w,.334,.048,QuayCraft.alloy);
  STATIC.push({x0:post-.048,x1:post+.048,z0:face-.112,z1:face-.016,y0:dock.y,h:y+.12,radius:.048});
  STATIC.push({x0:post-w/2,x1:post+w/2,z0:face-.024,z1:face+.024,y0:y-.167,h:y+.167});
  const board=atlasSlot((g,width,height)=>{
   g.fillStyle='#133c44';g.fillRect(0,0,width,height);
   g.strokeStyle='#efdfbb';g.lineWidth=2;g.strokeRect(6,6,width-12,height-12);
   g.fillStyle='#efb451';g.fillRect(15,15,95,height-30);
   g.textAlign='center';g.textBaseline='middle';g.fillStyle='#173d45';
   g.font='bold 63px Arial, sans-serif';g.fillText('02',62,66,82);
   g.fillStyle='#fff5d8';g.font='bold 44px Arial, sans-serif';g.fillText('HARBOR LOOP',300,44,345);
   g.font='bold 30px Arial, sans-serif';g.fillText('BOARD HERE',269,91,262);
   g.fillStyle='#efb451';g.fillRect(406,87,46,7);
   g.beginPath();g.moveTo(449,75);g.lineTo(472,90);g.lineTo(449,106);g.fill();
  });
  signQuad(board,post,y,face+.025,w-.025,.312,0,false);
  for(const side of [-1,1]){
   fine.beam(0xc1bdaf,[post+.553*side,y,face+.024],[post+.553*side,y,face+.032],.009,QuayCraft.alloy);
   for(const end of [-1,1])fine.beam(0x92958c,[post+.075*side,.28,face-.064+.075*end],
    [post+.075*side,.295,face-.064+.075*end],.013,QuayCraft.alloy,6);
  }
 }
 // Track the stern at fixed time intervals, so the wash follows a curved
 // path. Blend foam into the actual sea surface, without a second mesh.
 const trail=Array.from({length:7},()=>new T.Vector4(0,0,0,0));
 const wash=new V();
 let age=0;
 function wake(s,dt){
  const {root}=s.a;
  age+=dt;
  if(age>=.37){
   for(let i=trail.length-1;i>0;i--)trail[i].copy(trail[i-1]);
   age-=.37;
  }
  wash.set(-berth.length*.5-.22,0,0).applyQuaternion(root.quaternion).add(root.position);
  trail[0].set(wash.x,wash.z,clamp(s.speed/topSpeed,0,1),0);
  for(let i=1;i<trail.length;i++)trail[i].w=age+(i-1)*.37;
 }
 function waterContact(shader){
  shader.uniforms.launchWash={value:trail};
  shader.fragmentShader='uniform vec4 launchWash[7];\n'+shader.fragmentShader.replace(
   'float edgeFoam=0.;',`
    if(distanceToEye<65.&&launchWash[0].z>.01&&distance(p,launchWash[0].xy)<14.){
     float trailFoam=0.;
     for(int k=1;k<7;k++){
      vec4 a=launchWash[k-1],b=launchWash[k];
      if(a.z*b.z<.0001)continue;
      vec2 r=p-a.xy,span=b.xy-a.xy;
      float u=clamp(dot(r,span)/max(.0001,dot(span,span)),0.,1.);
      float behind=mix(a.w,b.w,u),speed=mix(a.z,b.z,u);
      float fade=1.-smoothstep(.45,2.2,behind);
      float lateral=length(r-u*span);
      float centre=1.-smoothstep(.13,.48+behind*.27,lateral);
      float ridge=abs(lateral-(.82+behind*1.37)*speed-.27*(lace-.5));
      float fringe=1.-smoothstep(.016,.22+behind*.13,ridge);
      trailFoam=max(trailFoam,fade*speed*max(centre*.89,fringe*.74));
     }
     bubbles=max(bubbles,trailFoam*smoothstep(.12,.83,lace+.34*broken));
    }
    float edgeFoam=0.;`);
 }
 let active=null;
 const signal=(s,action)=>globalThis.commonstreetAgentEvent?.('launch',{
  action,vessel:'South Shore Harbor · launch',phase:s.phase,speed:s.speed,
  x:s.a.root.position.x,z:s.a.root.position.z
 });
 function open(p,spot){
  const close=(v,r)=>v&&Math.abs(v.y-spot.y)<1.45&&Math.hypot(v.x-spot.x,v.z-spot.z)<r;
  if(typeof peds!=='undefined'&&peds.some(other=>close(other.pos,.76)))return false;
  if(typeof PROPS!=='undefined')for(const item of PROPS.active){
   const body=item.body;
   if(body&&item.riding!==p&&body.boundingRadius>.13&&close(body.position,.41+body.boundingRadius))return false;
  }
  return true;
 }
 function available(p){
  return !p.car&&!p.c?.body&&!p.down&&p.hp>0&&p.c?.bones?.LeftHand&&
   !globalThis.Fitness?.active&&!globalThis.Handling?.held&&!globalThis.Handling?.busy&&
   !globalThis.CycleRide?.current&&Math.abs(p.pos.y-mark.y)<.24&&
   p.pos.z>dock.z0+.37&&p.pos.z<dock.z0+2.12&&Math.abs(p.pos.x-mark.x)<1.14;
 }
 function board(p,a){
  if(active||!available(p)||!open(p,mark))return;
  const c=p.c,names=nodeMap(c.model),rest=nodeMap(TPL[c.name].scene),rig=[];
  for(const bone of Object.values(names))if(bone.isBone&&rest[bone.name]){
   rig.push({bone,rest:rest[bone.name],q:bone.quaternion.clone(),pos:bone.position.clone(),from:new T.Quaternion()});
  }
  const s=active=a.trip={p,c,a,rig,names,phase:'boarding',elapsed:0,entry:p.pos.clone(),entryYaw:p.yaw,
   heading:new T.Quaternion(),release:0,load:0,x:0,z:0,yaw:0,trim:0,bank:0,speed:0,
   travel:0,slow:false,free:false,back:c.back};
  p.spd=p.pace=p.turn=0;
  signal(s,'boarding');
 }
 function button(label,fn){
  let used=false;
  return {label,hot:true,fn:()=>{if(!used){used=true;fn();}}};
 }
 function interaction(p){
  const s=active;
  if(!s){
   if(!available(p))return null;
   const a=QuayReview.fleet.find(row=>row.b===berth);
   if(!a?.pilot)return null;
   return open(p,mark)?button('HARBOR LOOP',()=>board(p,a)):button('BERTH BUSY',()=>{});
  }
  if(s.phase==='boarding')return button('CANCEL',()=>{
   if(s===active&&s.phase==='boarding'&&open(p,s.entry)){s.phase='leaving';signal(s,'cancel');}
  });
  if(s.phase==='berthed'){
   if(!open(p,mark))return button('BERTH BUSY',()=>{});
   return button('STEP ASHORE',()=>{
    if(s!==active||s.phase!=='berthed'||!open(p,mark))return;
    s.phase='leaving';s.entry.copy(mark);signal(s,'disembarking');
   });
  }
  if(s.phase==='outward')return button(s.slow?'CRUISE':'SLOW',()=>{
   if(s===active&&s.phase==='outward'){s.slow=!s.slow;signal(s,s.slow?'slow':'cruise');}
  });
  return button(({leaving:'ASHORE',castoff:'CASTING OFF',return:'RETURNING',secure:'MOORING'})[s.phase],()=>{});
 }
 // The centerline starts parallel to the timber rail, gently opens into
 // the fairway, then turns to port in clear water. Reverse along the same
 // clear corridor for a starboard landing. Metres and seconds throughout.
 function course(s,dt){
  const distance=s.travel,last=s.yaw;
  if(distance<lead){
   const t=distance/lead;
   s.x=distance;
   s.z=-clearance*t*t*t*(10-15*t+6*t*t);
   s.yaw=Math.atan(30*clearance*t*t*(1-t)*(1-t)/lead);
  }else{
   const theta=(distance-lead)/radius;
   s.x=lead+radius*Math.sin(theta);
   s.z=-clearance-radius*(1-Math.cos(theta));
   s.yaw=theta;
  }
  const turn=Math.atan2(Math.sin(s.yaw-last),Math.cos(s.yaw-last))/dt;
  s.bank=clamp(-.037*s.speed*turn,-.052,.052);
  const steering=clamp(-1.1*turn,-.52,.52);
  s.a.pilot.wheel.rotation.x=mix(s.a.pilot.wheel.rotation.x,steering,1-Math.exp(-dt*5));
 }
 function advance(s,dt){
  if(s.phase==='boarding'||s.phase==='leaving'||s.phase==='berthed')return;
  if(s.phase==='castoff'||s.phase==='secure'){
   const out=s.phase==='castoff';
   s.release=clamp(s.release+(out?1:-1)*dt/.84,0,1);
   if(out&&s.release===1){s.phase='outward';s.free=true;signal(s,'depart');}
   if(!out&&s.release===0){s.phase='berthed';signal(s,'moored');}
   return;
  }
  const out=s.phase==='outward',left=out?peak-s.travel:s.travel;
  const mass=s.a.mass+s.load;
  // Estimated available net thrust and braking on a slow harbor launch.
  // Ease off before the berth even when the helm was left on cruise.
  const acceleration=2050/mass,braking=2730/mass;
  const limit=out?(s.slow?2.2:topSpeed):2.55;
  const requested=Math.min(limit,Math.sqrt(2*braking*Math.max(0,left-.012)));
  const v=Math.abs(s.speed),dv=clamp(requested-v,-braking*dt,acceleration*dt);
  s.speed=(out?1:-1)*(v+dv);
  s.trim=s.speed*.0024+dv/dt*.008;
  s.travel=clamp(s.travel+s.speed*dt,0,peak);
  if(left<.033&&Math.abs(s.speed)<.18){
   s.speed=s.trim=0;
   // A full turn leaves precisely the outward heading at the entrance.
   s.travel=out?lead:0;
   s.phase=out?'return':'secure';
   if(!out)s.free=false;
   signal(s,out?'astern':'arrived');
  }
  course(s,dt);
 }
 function leave(p){
  const s=active;
  if(!s||s.p!==p)return;
  const {c,a}=s;
  for(const {bone,q,pos} of s.rig){bone.quaternion.copy(q);bone.position.copy(pos);}
  if(p.c===c&&!p.car&&!c.body){
   p.pos.copy(s.entry);c.root.position.copy(s.entry);
   p.spd=p.pace=p.turn=0;c.back=s.back;c.yaw=p.yaw=s.entryYaw;c.root.rotation.set(0,p.yaw,0);c.root.updateMatrixWorld(true);
  }
  a.pilot.wheel.rotation.x=0;
  // A map jump or respawn can end a visit before docking. Never sweep the
  // kinematic hull across the sea in a single physics frame on re-entry.
  if(s.free){
   const root=a.root;
   root.position.copy(a.origin);root.position.y=a.state.heave;
   root.rotation.set(a.state.roll,0,a.state.pitch,'YXZ');
   if(a.body){
    a.body.position.copy(root.position);a.body.quaternion.copy(root.quaternion);
    a.body.velocity.setZero();a.body.aabbNeedsUpdate=true;
   }
  }
  a.trip=active=null;a.warps.visible=true;a.updateLines();
  for(const sample of trail)sample.set(0,0,0,0);
  age=0;
  signal(s,s.phase==='leaving'?'ashore':'reset');
 }
 // The driver's local forward is +Z, the boat's is +X. Solve against the
 // rotating rim itself, in its own transverse (Y,Z) plane.
 function hold(s,side,sign){
  const {wheel}=s.a.pilot,B=s.c.bones;
  const hand=B[side+'Hand'],knuckle=B[side+'Knuckle'],arm=B[side+'Arm'];
  const point=q=>q.applyMatrix4(wheel.matrixWorld);
  const grip=point(new V(.001,.088,sign*.196));
  const palm=world(hand).distanceTo(world(knuckle));
  const axis=grip.clone().sub(world(arm)).normalize();
  const pole=new V(-.1,-1,sign*.43).applyQuaternion(s.a.root.quaternion);
  reachDriverLimb(arm,B[side+'ForeArm'],hand,grip.clone().addScaledVector(axis,-palm),pole);
  pointBone(hand,knuckle,axis);
  const finger=i=>s.names['Bip01_'+side[0]+'_Finger'+i];
  const tangent=new V(0,.196,-sign*.088).transformDirection(wheel.matrixWorld).projectOnPlane(axis).normalize();
  const across=world(finger(1)).sub(world(finger(4))).projectOnPlane(axis).normalize();
  const angle=Math.atan2(axis.dot(across.clone().cross(tangent)),across.dot(tangent));
  const q=hand.getWorldQuaternion(new T.Quaternion()).premultiply(new T.Quaternion().setFromAxisAngle(axis,angle));
  hand.quaternion.copy(hand.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q));
  hand.updateWorldMatrix(false,true);
  const inverse=wheel.matrixWorld.clone().invert();
  for(let i=0;i<=4;i++){
   const base=finger(i),mid=finger(i+'1'),tip=finger(i+'2');
   const p=world(base).applyMatrix4(inverse);
   const theta=i?Math.atan2(p.y,p.z):Math.atan2(.083,sign*.176);
   const aim=(b,r,x)=>point(new V(x,r*Math.sin(theta),r*Math.cos(theta))).sub(world(b));
   pointBone(base,mid,aim(base,i?.195:.158,i?.037:-.05));
   pointBone(mid,tip,aim(mid,i?.158:.15,i?.03:-.03));
   const end=aim(tip,.156,.001).normalize().applyQuaternion(mid.getWorldQuaternion(new T.Quaternion()).invert());
   tip.quaternion.setFromUnitVectors(new V(1,0,0),end);
  }
 }
 function seated(s,blend){
  const {a,c,p,rig}=s,R=c.root,B=c.bones,{wheel,seat,deck}=a.pilot;
  const dir=(x,y,z)=>new V(x,y,z).applyQuaternion(a.root.quaternion);
  const at=(x,y,z)=>dir(x,y,z).add(a.root.position);
  const from=R.position.clone(),before=R.quaternion.clone();
  for(const {bone,rest,from} of rig){
   if(blend<1)from.copy(bone.quaternion);
   bone.quaternion.copy(rest.quaternion);bone.position.copy(rest.position);
  }
  R.position.copy(a.root.position);R.quaternion.copy(a.root.quaternion);
  R.rotateY(pi/2);R.rotateX(.21);R.updateMatrixWorld(true);
  const hip=world(B.LeftThigh).lerp(world(B.RightThigh),.5);
  R.position.add(at(seat.x+.023,seat.y+.102,0).sub(hip));R.updateMatrixWorld(true);
  pointBone(s.names[BMAP.Neck],B.Head,dir(.04,1,0));
  // Follow the bend and check over the landward shoulder when reversing.
  const neck=s.names[BMAP.Neck],head=B.Head;
  const look=s.speed<0?-.96*smooth(-s.speed):-.5*wheel.rotation.x;
  const pose=head.getWorldQuaternion(new T.Quaternion())
   .premultiply(new T.Quaternion().setFromAxisAngle(dir(0,0,1),-.205))
   .premultiply(new T.Quaternion().setFromAxisAngle(dir(0,1,0),look));
  head.quaternion.copy(neck.getWorldQuaternion(new T.Quaternion()).invert().multiply(pose));
  wheel.updateWorldMatrix(true,false);
  for(const side of ['Left','Right']){
   const sign=side==='Left'?-1:1,foot=B[side+'Foot'];
   reachDriverLimb(B[side+'Thigh'],B[side+'Calf'],foot,at(.017,deck+.107,sign*.156),dir(1,.51,sign*.21));
   pointBone(foot,B[side+'Toe'],dir(1,-.701,sign*.06));
   hold(s,side,sign);
  }
  if(blend<1){
   R.position.lerp(from,1-blend);R.quaternion.slerp(before,1-blend);
   for(const {bone,from} of rig)bone.quaternion.slerp(from,1-blend);
  }
  R.updateMatrixWorld(true);
  p.pos.copy(at(seat.x,deck,0)).lerp(from,1-blend);
  c.yaw=p.yaw=mix(p.yaw,pi/2+a.root.rotation.y,blend);
 }
 // Walk to the toe rail, step over the intervening fender, then turn
 // through the open gate. The same points run in reverse on arrival.
 const duration=4.1;
 function steps(s,t,at,pad){
  const {a,c}=s,B=c.bones,h=a.pilot.deck;
  // The first two stations are fixed. Subsequent footholds follow the
  // deck even during the transfer, including a wave under only one shoe.
  const left=[
   [0,new V(gateX-.106,.25,dock.z0+.681),pi],
   [.98,at(pad.x-.086,pad.y+.054,pad.w-.057),pi,1.46],
   [1.91,at(-1.118,h,.398),pi*.62,2.36],
   [2.71,at(-.073,h,.37),pi*.5,3.14],
   [3.46,at(.017,h,-.156),pi*.5,3.93]
  ];
  const right=[
   [0,new V(gateX+.106,.25,dock.z0+.805),pi],
   [.55,new V(gateX+.106,.466,dock.z0+.234),pi,1],
   [1.46,at(-1.386,h,.632),pi*.84,1.915],
   [2.355,at(-.542,h,.644),pi*.5,2.713],
   [3.135,at(.017,h,.156),pi*.5,3.465]
  ];
  const feet=[],ease=smooth((t-.38)/.19);
  let drop=0;
  for(const [side,path] of [['Left',left],['Right',right]]){
   const ankle=B[side+'Foot'],hip=B[side+'Thigh'],knee=B[side+'Calf'];
   const goal=path[0][1].clone();
   let yaw=path[0][2];
   for(let i=1;i<path.length&&path[i][0]<t;i++){
    const [start,pos,angle,end]=path[i],u=Math.min(1,(t-start)/(end-start));
    goal.lerp(pos,smooth(u));goal.y+=.139*Math.sin(u*pi);
    yaw=mix(yaw,angle,smooth(u));
   }
   goal.y+=.107;goal.lerp(world(ankle),1-ease);
   const offset=world(hip).sub(goal);
   const span=world(hip).distanceTo(world(knee))+world(knee).distanceTo(world(ankle))-.002;
   drop=Math.max(drop,offset.y-Math.sqrt(Math.max(.2,span*span-offset.x**2-offset.z**2)));
   feet.push({side,ankle,hip,knee,goal,yaw});
  }
  c.root.position.y-=drop;c.root.updateWorldMatrix(true,true);
  for(const {side,ankle,hip,knee,goal,yaw} of feet){
   const x=Math.sin(yaw),z=Math.cos(yaw),spread=side==='Left'?.16:-.16;
   reachDriverLimb(hip,knee,ankle,goal,new V(x+z*spread,.48,z-x*spread));
   pointBone(ankle,B[side+'Toe'],new V(x,-.701,z),ease);
  }
 }
 function crossing(s,dt){
  const {a,p,c,elapsed:t}=s,back=s.phase==='leaving',h=a.pilot.deck;
  const onboard=(x,y,z)=>new V(x,y,z).applyQuaternion(a.root.quaternion).add(a.root.position);
  const pad=a.at(-.186),points=[
   [0,s.entry,s.entryYaw],[.58,new V(gateX,.25,dock.z0+.713),pi],
   [.99,new V(gateX,.338,dock.z0+.44),pi],
   [1.46,new V(gateX,.46,dock.z0-.094),pi],
   [1.91,onboard(pad.x,h,.88),pi*.88],
   [2.34,onboard(-1.24,h,.542),pi*.6],
   [2.71,onboard(-.79,h,.523),pi*.5],
   [3.135,onboard(-.28,h,.529),pi*.5],
   [duration,onboard(-.218,h,.209),pi*.5]
  ];
  let i=1;
  while(i<points.length-1&&t>points[i][0])i++;
  const [t0,prev,y0]=points[i-1],[t1,next,y1]=points[i];
  const f=(t-t0)/(t1-t0),blend=smooth((t-3.135)/(duration-3.135));
  p.pos.lerpVectors(prev,next,f);
  p.yaw=c.yaw=lerpA(y0,y1,smooth(f));c.back=back;
  c.root.position.copy(p.pos);
  updChar(c,Math.min(1.42,prev.distanceTo(next)/(t1-t0)),dt,true);
  if(blend>0)seated(s,blend);
  if(t>.38&&t<3.93)steps(s,t,onboard,pad);
  s.load=78*smooth((t-1.28)/.63);
 }
 function tick(dt,p){
  const s=active;
  if(!s)return;
  if(s.p!==p||p.car||p.down>0||p.c!==s.c||p.c.body){leave(s.p);return;}
  if(s.phase==='boarding'||s.phase==='leaving'){
   const step=Math.min(dt,.09)*(s.phase==='boarding'?1:-1);
   s.elapsed=clamp(s.elapsed+step,0,duration);
   crossing(s,dt);
   if(s.elapsed===duration){s.phase='castoff';signal(s,'seated');}
   else if(s.elapsed===0&&s.phase==='leaving')leave(p);
  }else seated(s,1);
 }
 return {interaction,tick,advance,leave,wake,waterContact,fitLanding,get active(){return !!active;}};
})();
