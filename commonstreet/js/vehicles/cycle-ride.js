/* Ride the shop vehicle already on the street. A parked assembly owns a
 * dynamic body. A ridden assembly owns the same root, swept through the
 * walking world with two tyre contacts. Never run both solvers on that root.
 * Distances in metres, time in seconds. Tuning and impact loads are estimates. */
globalThis.CycleRide=(()=>{
 const T=THREE,V=T.Vector3,clamp=T.MathUtils.clamp;
 const world=node=>node.getWorldPosition(new V());
 const notice=message=>toast(message,1450);
 const signal=(s,action)=>globalThis.commonstreetAgentEvent?.('cycle',{site:s.site,action});
 const ease=(v,target,rate,dt)=>v+(target-v)*(1-Math.exp(-rate*dt));
 let active=null;

 // Keep the ordinary actor and its clothes. Pose from the aligned template
 // each frame, then restore the exact local transforms when walking resumes.
 function riderRig(c){
  if(!c?.model||!c.bones?.RightFoot||!TPL[c.name])return null;
  const rest=nodeMap(TPL[c.name].scene),bones=nodeMap(c.model);
  const saved=[];
  for(const b of Object.values(bones)){
   const t=rest[b.name];
   if(b.isBone&&t)saved.push({b,t,q:b.quaternion.clone(),p:b.position.clone()});
  }
  return {saved,bones};
 }
 // Rotate about a world-space axis even under the retargeted armature.
 function turnBone(b,axis,angle){
  const local=axis.clone().applyQuaternion(b.parent.getWorldQuaternion(new T.Quaternion()).invert());
  b.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(local,angle));
  b.updateWorldMatrix(false,true);
 }
 function hold(names,B,side,sign,bar,dir){
  const {axis,grip}=bar;
  const forward=axis.clone().cross(dir(0,1,0)).normalize().multiplyScalar(sign);
  const up=forward.clone().cross(axis).multiplyScalar(sign);
  const target=(x,y,z)=>grip.clone().addScaledVector(axis,x).addScaledVector(up,y).addScaledVector(forward,z);
  const hand=B[side+'Hand'],knuckle=B[side+'Knuckle'];
  const palm=forward.clone().addScaledVector(up,-.17).normalize();
  // The knuckle rides above the rubber. Aim the wrist, then roll the palm
  // until the index-to-pinky line follows the steered bar, thumb inboard.
  const wrist=target(0,.024,.016).addScaledVector(palm,-world(hand).distanceTo(world(knuckle)));
  reachDriverLimb(B[side+'Arm'],B[side+'ForeArm'],hand,wrist,dir(sign*.51,-1,-.12));
  pointBone(hand,knuckle,palm);
  const finger=i=>names['Bip01_'+side[0]+'_Finger'+i];
  const across=world(finger(4)).sub(world(finger(1))).projectOnPlane(palm).normalize();
  turnBone(hand,palm,Math.atan2(palm.dot(across.clone().cross(axis)),across.dot(axis)));
  for(let i=1;i<=4;i++){
   const base=finger(i),mid=finger(i+'1'),end=finger(i+'2');
   const x=world(base).sub(grip).dot(axis);
   pointBone(base,mid,target(x,-.008,.031).sub(world(base)));
   pointBone(mid,end,target(x,-.028,.013).sub(world(mid)));
   // The last phalanx has no child joint. Continue the bend under the grip.
   turnBone(end,axis,.71*sign);
  }
  const thumb=finger(0),mid=finger('01'),tip=finger('02');
  pointBone(thumb,mid,target(-.045,.005,-.034).sub(world(thumb)));
  pointBone(mid,tip,target(-.042,-.018,-.022).sub(world(mid)));
  turnBone(tip,axis,-.58*sign);
 }
 function rider(s){
  const {actor:p,root,motor,rig}=s,c=p.c,B=c.bones;
  for(const {b,t} of rig.saved){b.quaternion.copy(t.quaternion);b.position.copy(t.position);}
  const at=CycleWorks.contacts(root);
  const dir=(x,y,z)=>new V(x,y,z).applyQuaternion(root.quaternion);
  const lean=motor?.63:.48;
  c.root.position.copy(root.position);
  c.root.quaternion.copy(root.quaternion);
  c.root.rotateX(lean);
  c.root.updateMatrixWorld(true);
  const pelvis=world(B.LeftThigh).lerp(world(B.RightThigh),.5);
  c.root.position.add(at.saddle.clone().add(dir(0,motor?.106:.121,motor?0:-.043)).sub(pelvis));
  c.root.updateMatrixWorld(true);
  const names=rig.bones;
  pointBone(names[BMAP.Neck],B.Head,dir(0,1,.035));
  turnBone(B.Head,dir(1,0,0),motor?.20:.28);
  for(const side of ['Left','Right']){
   const sign=side==='Left'?1:-1;
   const [thigh,knee,foot,toe]=['Thigh','Calf','Foot','Toe'].map(key=>B[side+key]);
   const ankle=at[side].support.clone().add(dir(0,motor?.111:.1095,motor?-.061:-.126));
   reachDriverLimb(thigh,knee,foot,ankle,dir(sign*(motor?.45:.18),.35,1));
   pointBone(foot,toe,dir(sign*.04,-.81,1));
   hold(names,B,side,sign,at[side],dir);
  }
 }
 function restore(s,at){
  const p=s.actor;
  for(const {b,q,p:position} of s.rig.saved){b.quaternion.copy(q);b.position.copy(position);}
  p.spd=p.turn=p.pace=0;
  if(p.c!==s.actorModel||p.car||p.c.body)return;
  p.pos.copy(at);p.c.root.position.copy(at);
  p.c.root.rotation.set(0,p.yaw,0);p.c.yaw=p.yaw;
  p.c.root.updateMatrixWorld(true);
 }
 function station(pos,yaw,x,z){
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  return new V(pos.x+x*cs+z*sn,pos.y,pos.z+z*cs-x*sn);
 }
 function support(pos,yaw,z,x=0){
  const p=station(pos,yaw,x,z);
  p.y=groundY(p.x,p.z,pos.y);
  return p;
 }
 function sample(s,pos,yaw){
  const half=s.item.wheelbase*.5;
  const front=support(pos,yaw,half),rear=support(pos,yaw,-half);
  const grade=(front.y-rear.y)/s.item.wheelbase;
  return {front,rear,grade,y:(front.y+rear.y)*.5};
 }
 function canStand(s){
  const {pos,yaw,road}=s;
  if(Math.abs(road.grade)>.085)return false;
  const z=s.motor?-.22:-.20,w=s.motor?.162:.142;
  for(const side of [-1,1]){
   const floor=support(pos,yaw,z,side*w);
   if(Math.abs(floor.y-road.y-z*road.grade)>.016)return false;
  }
  return true;
 }
 function personNear(at,r){
  for(const ped of peds){
   if(!ped.dead&&Math.abs(ped.pos.y-at.y)<1.7&&Math.hypot(ped.pos.x-at.x,ped.pos.z-at.z)<r+.31)return true;
  }
  return false;
 }
 function exit(s){
  for(const sign of [1,-1]){
   const d=s.motor?.91:.82;
   const at=support(s.pos,s.yaw,-.13,d*sign);
   if(Math.abs(at.y-s.pos.y)>.22||personNear(at,.36)||cars.some(c=>bodyInsideCar(c,at,.37)))continue;
   if(rayWorld(s.pos.x,s.pos.z,at.x,at.z,s.pos.y+.9,at.y+.9,.16)<1)continue;
   if(!collideWorld(at,.37,{startX:s.pos.x,startZ:s.pos.z}))return at;
  }
  return null;
 }
 // Project the sidewall and rim along gravity. Correct both contact patches
 // together: fork rake and lean move the contact point off the upright line.
 function wheelCorrection(s,wheel,normal){
  const q=s.root.quaternion,axle=new V(1,0,0).applyQuaternion(wheel.quaternion).applyQuaternion(q);
  const tyre=s.motor?.047:.023;
  const width=s.motor?(wheel===s.front ? .042 : .05):.021;
  const lateral=axle.dot(normal),up=Math.sqrt(Math.max(0,1-lateral*lateral));
  const extent=(s.item.radius-tyre)*up+Math.hypot(tyre*up,width*lateral);
  const center=wheel.position.clone().applyQuaternion(q).add(s.root.position);
  return groundY(center.x,center.z,s.pos.y)+extent/normal.y-center.y;
 }
 function align(s,parked){
  const {root,road}=s;
  root.position.copy(s.pos);
  let roll=-s.lean;
  const z=s.motor?-.22:-.20,w=s.motor?.162:.142;
  const side=(support(s.pos,s.yaw,z,w).y-support(s.pos,s.yaw,z,-w).y)/(2*w);
  const grade=Math.abs(side)<.18?side:0;
  const sn=Math.sin(s.yaw),cs=Math.cos(s.yaw);
  const normal=new V(-cs*grade-sn*road.grade,1,sn*grade-cs*road.grade).normalize();
  roll+=Math.atan(grade)*(parked?1:1-s.fold);
  root.rotation.set(-Math.atan(road.grade),s.yaw,roll,'YXZ');
  CycleWorks.pose(root,{distance:s.distance,frontDistance:s.frontDistance,
   crank:s.crank,seatDrop:parked?0:.052,fold:parked?0:s.fold,steer:parked?0:s.steer});
  const a=wheelCorrection(s,s.front,normal),b=wheelCorrection(s,s.rear,normal);
  root.position.y+=(a+b)*.5;
  root.rotation.x+=Math.atan((b-a)/s.item.wheelbase);
 }
 function release(s,at,hit){
  const {vehicle:p}=s;
  active=null;
  p.record.keeper=null;
  align(s,true);
  StreetFurniture.release(p);
  restore(s,at);
  if(hit){
   const body=p.body;
   body.wakeUp();
   body.velocity.set(Math.sin(s.yaw)*s.speed*.18,0,Math.cos(s.yaw)*s.speed*.18);
   body.angularVelocity.set(-Math.cos(s.yaw)*1.8,0,Math.sin(s.yaw)*1.8);
   const chunk=p.rig.main;
   const part=chunk.parts.find(q=>q.name===(hit.back?'Rear wheel':'Front wheel'));
   const energy=.5*body.mass*hit.speed*hit.speed;
   if(part&&energy>=part.strength)chunk.pending={part,energy,ratio:energy/part.strength};
   if(typeof damagePlayer==='function')damagePlayer(Math.min(42,(hit.speed-3)*2));
   signal(s,'impact');
   notice('Impact · check the wheels');
  }else signal(s,'park');
 }
 function leave(p){
  if(!active||active.actor!==p)return;
  const s=active;
  const teleported=p.pos.distanceTo(s.pos)>1;
  release(s,teleported?p.pos.clone():exit(s)||s.pos.clone());
 }
 function park(s){
  if(!canStand(s)){notice('Find level ground for the stand');return false;}
  const at=exit(s);
  if(!at){notice('Leave room to dismount');return false;}
  release(s,at);return true;
 }
 function eligible(p,vehicle){
  if(!vehicle.body||vehicle.source!==CycleWorks||vehicle.riding||vehicle.record?.keeper)return false;
  const at=vehicle.renderPosition;
  return Math.abs(at.y-p.pos.y)<.42&&Math.hypot(at.x-p.pos.x,at.z-p.pos.z)<1.65&&
   rayWorld(p.pos.x,p.pos.z,at.x,at.z,p.pos.y+.98,at.y+.98,.09)>=1;
 }
 function mount(p,vehicle){
  if(active||p.car||p.down>0||p.hp<=0||!eligible(p,vehicle))return;
  const rig=riderRig(p.c);
  if(!rig||vehicle.broken||vehicle.rig.main.pending){notice('Cycle unavailable');return;}
  const forward=new V(0,0,1).applyQuaternion(vehicle.renderQuaternion);
  if(new V(0,1,0).applyQuaternion(vehicle.renderQuaternion).y<.97){notice('Cycle has fallen');return;}
  const motor=vehicle.t==='motorcycle',item=CycleWorks.items[vehicle.t];
  const s={actor:p,actorModel:p.c,vehicle,site:vehicle.site,root:vehicle.rig.root,rig,motor,item,
   probes:[[motor?.86:.74,.19],[.39,motor?.43:.35],[0,.34],[-.39,.30],[motor?-.86:-.74,.21]],
   pos:vehicle.renderPosition.clone(),yaw:Math.atan2(forward.x,forward.z),speed:0,steer:0,
   lean:0,fold:0,skid:false,distance:0,frontDistance:0,crank:0,stopping:false,
   tyres:[{suspensionForce:4.4*(item.mass+75)},{suspensionForce:5.4*(item.mass+75)}]};
  s.front=s.root.getObjectByName('Front wheel');s.rear=s.root.getObjectByName('Rear wheel');
  s.road=sample(s,s.pos,s.yaw);
  if(!canStand(s)){notice('Unstable footing');return;}
  s.distance=s.rear.rotation.x*item.radius;
  s.frontDistance=s.distance;
  if(!motor)s.crank=s.root.getObjectByName('Chainset').rotation.x;
  if(!StreetFurniture.claim(vehicle)){notice('Wait for the wheels to stop');return;}
  const path={startX:p.pos.x,startZ:p.pos.z};
  if(collideWorld(s.pos.clone(),.28,path)||!exit(s)||obstacle(s,s.pos,s.yaw,0)){
   StreetFurniture.release(vehicle);notice('Clear space around the cycle');return;
  }
  active=s;vehicle.record.keeper=p.personId||'player';
  p.pendingPunch=null;p.c.aim=0;p.turn=0;
  display(s);signal(s,'mount');
 }
 function interaction(p){
  if(!p||p.down>0||p.car||p.hp<=0)return null;
  const s=active;
  if(s&&s.actor!==p)return null;
  if(s)return {label:s.stopping?'CANCEL STOP':Math.abs(s.speed)>.2?'BRAKE TO PARK':'PARK',fn:()=>{
   if(s!==active||s.actor!==p)return;
   if(s.stopping||Math.abs(s.speed)>.2)s.stopping=!s.stopping;
   else park(s);
  }};
  let nearest=null,d=Infinity;
  for(const vehicle of StreetFurniture.sites){
   if(!eligible(p,vehicle))continue;
   const gap=vehicle.renderPosition.distanceToSquared(p.pos);
   if(gap<d){d=gap;nearest=vehicle;}
  }
  if(!nearest)return null;
  return {label:nearest.broken?'DAMAGED':nearest.t==='bicycle'?'RIDE BICYCLE':'RIDE MOTORCYCLE',
   hot:!nearest.broken,fn:()=>mount(p,nearest)};
 }
 // Overlapping discs span both tyres, the rider and the bar ends. Limit
 // travel between samples and let the same swept world query as a walker
 // resolve screens, doors, props and grade rails. Cars can cross an entire
 // sample interval even while the rider is stationary, so sweep relative to
 // their previous centre too.
 function obstacle(s,to,yaw,dt){
  for(const [z,r] of s.probes){
   const at=station(to,yaw,0,z),from=station(s.pos,s.yaw,0,z);
   const dx=at.x-from.x,dz=at.z-from.z;
   const hit=collideWorld(at,r,{startX:from.x,startZ:from.z,dx,dz,dt});
   if(hit){
    const speed=dt?Math.max(0,-(dx*hit[0]+dz*hit[1])/dt):0;
    return {speed,back:z<0};
   }
   if(personNear(at,r))return {speed:0,back:z<0};
   for(const c of cars){
    if(Math.abs(c.pos.y-at.y)>2.4)continue;
    const start=s.previousCars?.get(c)||c.pos;
    const cx=c.pos.x-start.x,cz=c.pos.z-start.z;
    if(Math.abs(c.pos.x-at.x)>c.spec.L+Math.abs(cx)||Math.abs(c.pos.z-at.z)>c.spec.L+Math.abs(cz))continue;
    const swept=sweepFootprint(from.x,from.z,dx-cx,dz-cz,r,start.x,start.z,c.spec.W/2,c.spec.L/2,c.h);
    if(!swept&&!bodyInsideCar(c,at,r))continue;
    const vx=Math.sin(s.yaw)*s.speed-(c.vel?.x||0),vz=Math.cos(s.yaw)*s.speed-(c.vel?.z||0);
    return {speed:swept?Math.max(0,-vx*swept.nx-vz*swept.nz):Math.hypot(vx,vz),back:z<0};
   }
  }
  // A helmet and shoulders reach higher than the normal walk query.
  if(rayWorld(s.pos.x,s.pos.z,to.x,to.z,s.pos.y+1.77,to.y+1.77,.15)<1)
   return {speed:Math.abs(s.speed)};
  return null;
 }
 function patch(s,i,point){
  const local=globalThis.CoastalGround?.wheel(s.tyres[i],point);
  if(local)return local;
  const roof=typeof weatherCover!=='undefined'&&weatherCover?.heightAt(point.x,point.z);
  const exposed=!roof||point.y>=roof-.25;
  const wet=exposed?weather.wetness||0:0,snow=exposed?weather.snowCover||0:0;
  return {traction:.89-.25*wet-.47*snow,resistance:.105+.16*snow};
 }
 // Single-track bicycle equations with a bounded tyre force circle. No
 // electric grid dependency: rider power or the motor drives the rear tyre.
 function move(s,dt,turn,forward,boost){
  const motor=s.motor,L=s.item.wheelbase,v=Math.abs(s.speed);
  const front=patch(s,0,s.road.front),rear=patch(s,1,s.road.rear);
  const grip=9.81*clamp(Math.min(front.traction,rear.traction),.12,1.1);
  const brake=s.stopping||forward<-.12;
  const back=!s.stopping&&boost&&forward<-.12&&s.speed<=.1;
  const throttle=brake?0:Math.max(0,forward);
  const drive=throttle*(motor?5.2:boost?3.05:1.95);
  const drag=(front.resistance+rear.resistance)*.5+v*v*(motor?.008:.023);
  const braking=(motor?8.15:6.2)*(s.stopping?1:Math.max(0,-forward));
  const desired=-turn*(motor?.54:.64)/Math.sqrt(1+(v/(motor?5.7:3.9))**4);
  s.steer=ease(s.steer,desired,9,dt);
  const demand=v*v*Math.tan(s.steer)/L;
  const decel=brake?Math.min(grip*.95,braking):0;
  const ax=clamp(drive,-grip*.68,grip*.68)-decel;
  const lateral=Math.sqrt(Math.max(0,grip*grip-ax*ax));
  const corner=clamp(demand,-lateral,lateral);
  s.skid=v>2.2&&(braking>grip*.95||Math.abs(demand)>lateral+.25);
  s.lean=ease(s.lean,Math.atan2(corner,9.81),10,dt);
  // Raise the feet of the stand before moving, and lower them only after
  // coming to rest. Hold back plus boost for a feet-assisted rollback.
  const rolling=back||throttle>.1||v>.015;
  s.fold=clamp(s.fold+dt*(rolling?4.6:-4),0,1);
  let speed=s.speed;
  if(s.fold<1)speed=0;
  else if(back)speed=Math.max(-.85,speed-dt*1.55);
  else if(speed<0)speed=Math.min(0,speed+dt*3.1);
  else speed=clamp(speed+dt*(ax*(s.skid?.88:1)-drag-9.81*s.road.grade),0,motor?24:11);
  const distance=(s.speed+speed)*.5*dt;
  const change=v>.15?corner/s.speed*dt:distance*Math.tan(s.steer)/L;
  const yaw=s.yaw+change;
  const heading=s.yaw+change*.5+Math.atan(.5*Math.tan(s.steer))*(s.skid?.4:1);
  const to=station(s.pos,heading,0,distance);
  const road=sample(s,to,yaw);
  to.y=road.y;
  let hit=obstacle(s,to,yaw,dt);
  if(!Number.isFinite(to.y)||Math.abs(road.grade)>.36||
   Math.abs(road.front.y-s.road.front.y)>.135||Math.abs(road.rear.y-s.road.rear.y)>.135)
   hit={speed:v};
  if(hit){
   if(hit.speed>4){
    release(s,exit(s)||s.pos.clone(),hit);
    return;
   }
   s.speed=0;s.skid=false;s.lean=0;
   return;
  }
  s.road=road;s.pos.copy(to);s.yaw=yaw;s.speed=speed;
  const slip=s.skid&&brake?.46:1;
  s.distance+=distance*slip;
  s.frontDistance+=distance/Math.cos(s.steer);
  if(!motor&&(throttle>.1||distance<0))s.crank+=distance/(s.item.radius*2.65);
  if(s.skid&&typeof skid==='function'){
   const last=s.skidLast?.[1];
   if(!last||Math.hypot(road.rear.x-last.x,road.rear.z-last.z)>.095)skid(s,1,road.rear);
  }else if(s.skidLast)s.skidLast[1]=null;
 }
 function display(s){
  const p=s.actor;
  p.pos.copy(s.pos);p.yaw=p.c.yaw=s.yaw;
  p.pace=s.speed;p.spd=Math.abs(s.speed);
  align(s,false);rider(s);
 }
 function step(dt,p,play,jx=0,jy=0,sprint=false){
  const s=active;
  if(!s||s.actor!==p)return false;
  if(!play||p.car||p.down>0||p.hp<=0||p.c!==s.actorModel||p.pos.distanceTo(s.pos)>1||
   !s.vehicle.riding||s.vehicle.broken){
   leave(p);return false;
  }
  if(![dt,jx,jy].every(Number.isFinite)||dt<=0)return true;
  // Keep checking the street during a fitted mount. Releasing throttle
  // and steering here also keeps the stand down until the rider is seated.
  if(globalThis.PlayerStudy?.entering?.('ride')){jx=jy=0;sprint=false;}
  const elapsed=Math.min(dt,.125),count=Math.ceil(elapsed*120);
  for(let i=0;i<count&&s===active;i++){
   move(s,elapsed/count,clamp(jx,-1,1),clamp(jy,-1,1),!!sprint);
   if(i===0)s.previousCars=null;
  }
  if(s===active){
   s.previousCars=new Map();
   for(const c of cars)if(Math.abs(c.pos.x-s.pos.x)<16&&Math.abs(c.pos.z-s.pos.z)<16)
    s.previousCars.set(c,c.pos.clone());
   display(s);
   if(s.stopping&&Math.abs(s.speed)<.04){
    s.stopping=false;park(s);
   }
  }
  return true;
 }
 // A service stand can exercise the very same rider without a city, a
 // parked compound body, a player singleton or the rest of the cast.
 function fitRider(c){
  const rig=riderRig(c);
  if(!rig)throw new Error('Incomplete rider skeleton');
  return root=>rider({actor:{c},rig,root,motor:root.userData.id==='motorcycle'});
 }
 return {interaction,step,leave,fitRider,get current(){return active;}};
})();
