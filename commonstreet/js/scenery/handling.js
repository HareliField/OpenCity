/* One pair of hands, one existing dynamic body. The grip supplies a bounded
 * change of velocity before the 90 Hz solve. Cannon still owns every transform,
 * collision, door obstruction and release. Grip strength and timing are estimates. */
globalThis.Handling=(()=>{
 const V=THREE.Vector3,Q=THREE.Quaternion,clamp=THREE.MathUtils.clamp;
 const names={'receiving-carton':'CARTON','sealed-bottle':'BOTTLE',Cup:'CUP',Receipt:'RECEIPT'};
 const sides=['Left','Right'],world=b=>b.getWorldPosition(new V());
 let grip=null;
 // A fitted loose item can supply its own prompt. The same physical
 // body still passes mass, sight line, clearance and live-state checks.
 function caption(row){return row.node?.userData?.carryLabel||names[row.t];}
 function portable(row){
  if(row.node?.userData?.carryLabel)return true;
  return row.t==='receiving-carton'||row.t==='sealed-bottle'||row.fragment&&row.body?.assembly?.parts[0].node.userData.litter&&
   (row.t==='Cup'||row.t==='Receipt');
 }
 function available(p){
  const c=p.c;
  return c&&!p.car&&!p.down&&!p.gloves&&!c.body&&!c.hands&&!c.guard&&!(c.punch>=0)&&!(c.aim>0)&&
   !c.talk&&c.root.visible&&c.bones?.RightKnuckle&&c.bones.LeftKnuckle;
 }
 function live(row,b){
  return row.body===b&&b.world===PH.w&&b.type===CANNON.Body.DYNAMIC&&b.collisionResponse&&
   !b.isTrigger&&b.shapes.length===1&&b.shapes[0].collisionResponse&&b.shapes[0].halfExtents&&
   b.mass>0&&b.mass<9&&PROPS.active.has(row);
 }
 function local(p,x,y,z){
  const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
  return new CV(p.pos.x+c*x+s*z,p.pos.y+y,p.pos.z+c*z-s*x);
 }
 function reachable(p,row){
  const b=row.body;
  if(!b||!portable(row)||!live(row,b)||b.velocity.length()>1.2||b.angularVelocity.length()>6)return false;
  const a=b.position,x=a.x-p.pos.x,z=a.z-p.pos.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  const f=s*x+c*z,side=c*x-s*z,carton=row.t==='receiving-carton';
  if(row.coffee)return row.coffee.reachable(p,b,f,side);
  if(f<(carton?.45:.19)||f>(carton?.82:.74)||Math.abs(side)>(carton?.28:.38)||
   a.y<p.pos.y-.08||a.y>p.pos.y+1.28)return false;
  return rayWorld(p.pos.x,p.pos.z,a.x,a.z,p.pos.y+.92,a.y+.02,.012,true,true)>=.999;
 }
 // At pickup check both the reaching arm and room to lift. This catches
 // unindexed loose bodies, including the carton stacked on top of this one.
 function clear(b,part,travel){
  const at=part.center,r=part.shape.boundingSphereRadius+travel.length();
  for(const other of PH.w.bodies){
   if(other===b||other.isTrigger||!other.collisionResponse||other===PH.ground)continue;
   if(other.position.distanceSquared(at)>(r+other.boundingRadius)**2)continue;
   for(let j=0;j<other.shapes.length;j++){
    const shape=other.shapes[j];
    if(!shape.collisionResponse||!(shape.vertices||shape.halfExtents||shape.radius))continue;
    const obstacle=contactShape(other,j,other.quaternion,other.position);
    if(contactInterval(part,obstacle,travel,true))return false;
   }
  }
  return true;
 }
 function pickup(p,row){
  if(grip||!available(p)||!reachable(p,row))return;
  const b=row.body,carton=row.t==='receiving-carton',h=b.shapes[0].halfExtents;
  const arm=local(p,carton?0:-.14,.95,0),to=b.position.vsub(arm);
  to.y+=.04;
  const lift=contactShape(b,0,b.quaternion,b.position);lift.center.y+=.005;
  const room=row.coffee?row.coffee.clear(p,b,clear,local):
   clear(b,contactPart(new CANNON.Box(new CV(.025,.025,.025)),arm,new CANNON.Quaternion()),to)&&
   clear(b,lift,new CV(0,.19,0));
  if(!room){toast('Clear space to lift',1400);return;}
  const bones=nodeMap(p.c.model),saved=[];
  for(const b of Object.values(bones))if(b.isBone)saved.push({b,q:new Q(),pos:new V()});
  grip={p,row,b,carton,h,bones,saved,actor:p.c,phase:'reach',time:0,start:b.position.clone(),
   rotation:b.quaternion.clone(),last:p.pos.clone(),blocked:0};
  row.held=true;row.moved=true;
  if(typeof PoliceDepartment!=='undefined')PoliceDepartment.touch(p,row,b.position,carton?'Shipping carton':caption(row));
  signal('pickup');
 }
 function signal(action){
  globalThis.commonstreetAgentEvent?.('handling',{action,kind:grip.row.t,site:grip.row.owner?.site});
 }
 function unpose(){
  if(!grip?.posed)return;
  for(const {b,q,pos} of grip.saved){b.quaternion.copy(q);b.position.copy(pos);}
  grip.posed=false;
 }
 function drop(action='drop'){
  if(!grip)return;
  unpose();
  if(grip.phase==='recover'){grip=null;return;}
  signal(action);
  const {row,b}=grip;
  row.held=false;
  if(row.body===b)b.wakeUp();
  if(action==='set-down'||action==='toss'){
   // Release physics immediately. Withdraw the hands from the last contact
   // instead of following a tossed cup or snapping out of a deep squat.
   grip.phase='recover';grip.time=0;grip.duration=action==='toss'?.2:.33;
   grip.contact={position:b.position.clone(),quaternion:b.quaternion.clone(),shapeOrientations:b.shapeOrientations};
  }else grip=null;
 }
 function release(s,toss){
  if(grip!==s||s.phase!=='hold')return;
  const {p,b,row,carton}=s;
  if(!available(p)||!live(row,b))return drop();
  if(toss){
   const speed=carton?1.45:2.25;
   b.velocity.set(Math.sin(p.yaw)*speed,carton?.58:.95,Math.cos(p.yaw)*speed);
   b.angularVelocity.set(0,carton?.35:1.1,0);
   drop('toss');return;
  }
  s.phase='lower';s.time=0;s.start.copy(b.position);
  const end=local(p,carton?0:-.18,0,carton?.69:.51);
  end.y=groundY(end.x,end.z,p.pos.y)+s.h.y+.018;
  // Never reach down a shaft or pull a box up through a higher landing.
  end.y=clamp(end.y,p.pos.y+s.h.y-.09,p.pos.y+.92);
  s.end=row.coffee?.rest(p,b,end,local)??end;
 }
 function interaction(p){
  if(grip){
   const s=grip;
   if(s.phase==='recover')return {label:'ACTION',fn:()=>{}};
   return {label:s.phase==='hold'?'SET DOWN':s.phase==='lower'?'LOWERING':'LIFTING',
    carry:true,hot:s.phase==='hold',fn:(toss=false)=>release(s,toss)};
  }
  if(!available(p))return null;
  let best=null,dist=Infinity;
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  for(const row of PROPS.active){
   if(!reachable(p,row))continue;
   // Prefer the object the player faces and the upper carton in a stack.
   const a=row.body.position,x=a.x-p.pos.x,z=a.z-p.pos.z;
   const d=(c*z+s*x)**2+8*(c*x-s*z)**2+.12*(p.pos.y+1-a.y)**2;
   if(d<dist){best=row;dist=d;}
  }
  return best?{label:best.coffee?.label()||'PICK UP '+caption(best),hot:true,carry:true,fn:()=>pickup(p,best)}:null;
 }
 const ease=t=>(t=clamp(t,0,1),t*t*(3-2*t));
 function limit(v,max){
  if(v.lengthSquared()>max*max)v.scale(max/v.length(),v);
  return v;
 }
 function step(dt){
  if(!grip)return;
  const s=grip,{b,p,carton,row}=s;
  if(!live(row,b)||!available(p)||s.actor!==p.c||s.last.distanceToSquared(p.pos)>.55**2)return drop();
  s.time+=dt;
  if(s.phase==='recover'){
   if(s.time>=s.duration)drop();
   return;
  }
  if(s.phase==='reach'){
   if(!reachable(p,row)||b.position.distanceTo(s.start)>.08)return drop();
   if(row.coffee){
    // Require a displayed, closed grip before the first impulse, even
    // when several physics steps run between animation samples.
    if(!s.closed){
     if(s.time>.8)drop();
     return;
    }
    if(!row.coffee.clear(p,b,clear,local))return drop();
   }else if(s.time<.34)return;
   s.phase='lift';s.time=0;
  }
  const target=local(p,carton?0:-.21,carton?1.15:1.12,carton?.51:.42);
  const rot=new CANNON.Quaternion();
  rot.setFromEuler(0,p.yaw,0);
  rot.mult(b.shapeOrientations[0].conjugate(),rot);
  if(row.coffee)row.coffee.target(s,target,local);
  if(s.phase==='lift'){
   const t=ease(s.time/.62);
   if(row.coffee)row.coffee.lift(s,target);
   else s.start.lerp(target,t,target);
   s.rotation.slerp(rot,t,rot);
   if(s.time>.72)s.phase='hold';
  }else if(s.phase==='lower'){
   s.start.lerp(s.end,ease(s.time/.69),target);
   if(s.time>.76){b.velocity.setZero();b.angularVelocity.setZero();return drop('set-down');}
  }
  const delta=target.vsub(b.position),gap=delta.length();
  if(gap>.16)s.blocked+=dt;else s.blocked=0;
  if(gap>.48||s.blocked>.16||b.velocity.length()>5||b.angularVelocity.length()>14)return drop();
  b.wakeUp();
  const speed=limit(delta.scale(29),3.25);
  speed.y-=PH.w.gravity.y*dt;
  b.velocity.vadd(limit(speed.vsub(b.velocity),dt*43),b.velocity);
  const err=rot.mult(b.quaternion.conjugate());
  const turn=new CV(err.x,err.y,err.z).scale(err.w<0?-37:37);
  b.angularVelocity.vadd(limit(limit(turn,5.5).vsub(b.angularVelocity),dt*48),b.angularVelocity);
 }
 function turn(b,axis,angle){
  const local=axis.clone().applyQuaternion(b.parent.getWorldQuaternion(new Q()).invert());
  b.quaternion.premultiply(new Q().setFromAxisAngle(local,angle));
  b.updateWorldMatrix(false,true);
 }
 // Layer a squat over the sampled walk. Leave the walking root and floor
 // contact in place. Both hands follow the solved body, even when it lags.
 function pose(s){
  const {actor:c,p,carton,h,bones}=s,B=c.bones,b=s.contact||s.b;
  for(const {b,q,pos} of s.saved){q.copy(b.quaternion);pos.copy(b.position);}
  s.posed=true;
  const reach=s.phase==='reach'?ease(s.time/(s.row.coffee?.reach||.34)):s.phase==='recover'?1-ease(s.time/s.duration):1;
  const bend=clamp((1.1-b.position.y+p.pos.y)/1.06,0,1)*reach;
  const right=new V(Math.cos(p.yaw),0,-Math.sin(p.yaw));
  const front=new V(Math.sin(p.yaw),0,Math.cos(p.yaw));
  if(bend>.001){
   const feet=sides.map(side=>[world(B[side+'Foot']),B[side+'Foot'].getWorldQuaternion(new Q())]);
   const hip=world(B.Root);hip.y-=.52*bend;
   B.Root.position.copy(B.Root.parent.worldToLocal(hip));
   turn(bones[BMAP.Spine],right,bend*1.12);
   turn(bones[BMAP.Neck],right,-bend*.37);
   sides.forEach((side,i)=>{
    const foot=B[side+'Foot'],[pos,q]=feet[i];
    reachDriverLimb(B[side+'Thigh'],B[side+'Calf'],foot,pos,front.clone().addScaledVector(right,i?-.42:.42));
    foot.quaternion.copy(foot.parent.getWorldQuaternion(new Q()).invert().multiply(q));
   });
  }
  if(s.row.coffee)return s.row.coffee.pose(s,b,reach,bend,{right,front,world,turn});
  const q=new Q().copy(b.quaternion).multiply(new Q().copy(b.shapeOrientations[0]));
  const sideAxis=carton?new V(1,0,0).applyQuaternion(q):right;
  if(sideAxis.dot(right)<0)sideAxis.negate();
  for(const side of sides){
   if(!carton&&side==='Left')continue;
   const sign=side==='Left'?1:-1,hand=B[side+'Hand'],knuckle=B[side+'Knuckle'];
   const palm=front.clone().addScaledVector(new V(0,1,0),-.16-.78*bend).normalize();
   const at=new V().copy(b.position).addScaledVector(sideAxis,sign*(h.x+.018));
   at.y+=carton?.014+.068*bend:.032;
   const wrist=at.clone().addScaledVector(palm,-world(hand).distanceTo(world(knuckle)));
   reachDriverLimb(B[side+'Arm'],B[side+'ForeArm'],hand,world(hand).lerp(wrist,reach),
    right.clone().multiplyScalar(sign*.71).add(new V(0,-1,0)));
   pointBone(hand,knuckle,palm,reach);
   const finger=i=>bones['Bip01_'+side[0]+'_Finger'+i];
   const across=world(finger(4)).sub(world(finger(1))).projectOnPlane(palm).normalize();
   const down=new V(0,-1,0).projectOnPlane(palm).normalize();
   turn(hand,palm,reach*Math.atan2(palm.dot(across.clone().cross(down)),across.dot(down)));
   for(let i=1;i<=4;i++){
    const base=finger(i),mid=finger(i+'1'),tip=finger(i+'2');
    pointBone(base,mid,front.clone().addScaledVector(right,-sign*(carton?.1:.35)),reach);
    pointBone(mid,tip,front.clone().addScaledVector(right,-sign*(carton?.12:2)),reach);
   }
  }
 }
 function tick(dt,p,onFoot){
  if(!grip)return;
  const s=grip,{b,row}=s;
  if(!onFoot||p!==s.p||p.c!==s.actor||!available(p)||!live(row,b)||
     p.pos.distanceToSquared(s.last)>.55**2)return drop();
  s.last.copy(p.pos);
  const supported=pose(s);
  if(row.coffee&&s.phase!=='reach'&&s.phase!=='recover'&&!supported)drop();
 }
 function status(){
  if(!grip?.row.held)return null;
  const {row,b,phase}=grip;
  return {kind:row.t,phase,mass:b.mass,position:{x:b.position.x,y:b.position.y,z:b.position.z}};
 }
 return Object.freeze({get held(){return grip?.row.held?grip.row:null;},get busy(){return !!grip&&grip.phase!=='hold';},
  interaction,step,tick,unpose,drop,status,portable});
})();
