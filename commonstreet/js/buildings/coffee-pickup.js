/* Maré · loopback street fitting. The served demitasse has its own
 * streamed prop identity. The original shop and Workshop keep their
 * existing pour and exchange. Lengths in metres, timing in seconds. */
globalThis.CoffeePickup=(()=>{
 const url=globalThis.location;
 if(!url||!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||
    new URLSearchParams(url.search).get('pickup')!=='review')return null;
 const V=THREE.Vector3,clamp=THREE.MathUtils.clamp;
 const ease=t=>(t=clamp(t,0,1),t*t*(3-2*t));
 const reach=.52,half=.0355,spares=5;
 const curl=[[.068,-.21,.99,-.1],[.245,-.1,1.318,.024],[.272,-.05,1.02,0],[.28,-.08,.708,-.045]];
 let service=null;
 function reachable(p,b,f,side){
  const a=b.position,h=a.y-p.pos.y;
  if(!Number.isFinite(f+side+h)||h<-.06||h>1.28||f<.30||f>.63||
     side<-.35||side>.07||p.c.model.visible===false)return false;
  return rayWorld(p.pos.x,p.pos.z,a.x,a.z,p.pos.y+1.32,a.y+.012,.009,true,true)>=.999;
 }
 // Draw towards the breastbone without pulling a wide reach across
 // the till. The sweep and actual lift share this lateral limit.
 function carrySide(p,a){
  const side=Math.cos(p.yaw)*(a.x-p.pos.x)-Math.sin(p.yaw)*(a.z-p.pos.z);
  return clamp(side+.12,-.17,-.04);
 }
 function clear(p,b,sweep,local){
  const a=b.position,high=a.y>p.pos.y+.8;
  const near=local(p,-.23,high?1.26:.68,.14);
  const far=new CV(a.x,a.y+.051,a.z);
  // Visitors are walking capsules, not Cannon bodies. A spectator to
  // one side is fine, but don't reach through a person at the bar.
  const dx=far.x-near.x,dz=far.z-near.z;
  if(typeof peds!=='undefined')for(const visitor of peds){
   const v=visitor.pos;
   if(visitor.dead||Math.abs(v.y-p.pos.y)>.7)continue;
   const t=clamp(((v.x-near.x)*dx+(v.z-near.z)*dz)/Math.max(dx*dx+dz*dz,1e-6),0,1);
   if((v.x-near.x-t*dx)**2+(v.z-near.z-t*dz)**2<.32**2)return false;
  }
  const palm=contactPart(new CANNON.Box(new CV(.071,.04,.071)),near,new CANNON.Quaternion());
  if(!sweep(b,palm,far.vsub(near)))return false;
  // Include the loop handle in the sweep. Clear the saucer vertically
  // before drawing the bowl back toward the chest.
  const top=local(p,carrySide(p,a),1.27,.28);
  const dh=top.y-a.y;
  // Sweep the full height of the curve, including the wrist and rim,
  // so a thin obstruction between the endpoints also blocks the lift.
  const volume=new CANNON.Box(new CV(.108,half+Math.abs(dh)/2+.023,.108));
  const lift=contactPart(volume,new CV(a.x,a.y+dh/2+.027,a.z),new CANNON.Quaternion());
  return sweep(b,lift,new CV(top.x-a.x,0,top.z-a.z));
 }
 function target(s,to,local){
  s.carrySide??=carrySide(s.p,s.start);
  to.copy(local(s.p,s.carrySide,1.27,.28));
 }
 function lift(s,to){
  const y=to.y;
  s.start.lerp(to,ease((s.time-.14)/.48),to);
  to.y=s.start.y+(y-s.start.y)*ease(s.time/.51);
 }
 function rest(p,b,end,local){
  const {seat}=service;
  const x=seat.x-p.pos.x,z=seat.z-p.pos.z;
  const f=Math.sin(p.yaw)*x+Math.cos(p.yaw)*z;
  const side=Math.cos(p.yaw)*x-Math.sin(p.yaw)*z;
  if(f>.48&&f<.613&&side>-.33&&side<.025&&Math.abs(seat.y-p.pos.y-1.029)<.035&&
     !service.occupied(b.prop)){
   return new CV(seat.x,seat.y+half+.0007,seat.z);
  }
  const above=local(p,-.18,1.22,.51);
  const t=rayWorld(above.x,above.z,above.x,above.z,above.y,end.y-half-.01,0,true,true);
  if(t<1)end.y=above.y+(end.y-half-.01-above.y)*t+half+.002;
  return end;
 }
 // Right hand around the bowl. Keep the ring on the opposite side.
 // Use the actual wrist and phalange lengths, with no scaling or
 // translation of the hand. Reach over the rim before closing the grip.
 function pose(s,b,w,bend,{right,front,world,turn}){
  const close=ease((w-.75)/.25);
  w=Math.min(1,w/.8);
  const {bones,actor:{bones:B}}=s,hand=B.RightHand,knuckle=B.RightKnuckle;
  const finger=i=>bones['Bip01_R_Finger'+i];
  const dir=(x,y,z)=>new V(0,y,0).addScaledVector(right,x).addScaledVector(front,z).normalize();
  const at=new V().copy(b.position);
  const lean=clamp((at.clone().sub(s.p.pos).dot(front)-.36)*1.45,0,.4)*(1-bend)*w+.24*bend**4;
  if(lean>0){
   turn(bones[BMAP.Spine],right,lean);
   turn(bones[BMAP.Neck],right,-lean*.42);
  }
  // Look down before the fingers arrive. Keep sight of the foot through
  // separation, then lift the gaze as the cup comes back to the body.
  const look=s.phase==='reach'?ease(s.time/.21):(s.phase==='lift'||s.phase==='hold')?1-ease((s.time-.54)/.51):
   s.phase==='lower'?ease(s.time/.34):s.phase==='recover'?w:0;
  if(look){
   turn(bones[BMAP.Neck],right,.152*look);
   turn(B.Head,right,.217*look);
   turn(B.Head,new V(0,1,0),-.15*look);
  }
  // Approach the flank of the bowl, clear of the loop. Keep the elbow
  // low as the bowl moves to the centre of the chest.
  // At arm's length bring the wrist nearer the shoulder. Otherwise
  // the two-link reach saturates and pulls the pads through the wall.
  const span=Math.hypot(at.x-s.p.pos.x,at.z-s.p.pos.z);
  const tuck=1-ease((span-.28)/.19);
  // When carrying out to one side, let the elbow follow the bowl
  // and turn the hand less so the wrist stays closer to straight.
  const lateral=-(at.x-s.p.pos.x)*right.x-(at.z-s.p.pos.z)*right.z;
  const wide=clamp(lateral-.05,0,.12)*tuck;
  const swing=(.84+.09*tuck-wide-.63*ease((span-.56)/.13))*ease((w-.1)/.75)*(1-ease((bend-.17)/.68));
  const rotation=new THREE.Quaternion().setFromAxisAngle(new V(0,1,0),swing);
  const elbow=right.clone().negate();
  front.applyQuaternion(rotation);right.applyQuaternion(rotation);
  const palm=dir(.04,-.13,1);
  const wrist=at.clone().addScaledVector(right,-.0681).addScaledVector(front,-.013)
   .addScaledVector(palm,-world(hand).distanceTo(world(knuckle)));
  wrist.y+=.018;
  const approach=world(hand).lerp(wrist,w);
  const arc=Math.sin(w*Math.PI),over=arc*ease((w-.35)/.4);
  approach.y+=.16*arc+.055*over+.007*w*(1-close);
  approach.addScaledVector(front,-.075*over);
  approach.addScaledVector(right,-.13*swing*over-.024*ease((w-.46)/.34)*(1-close));
  // Start with a lateral pole. A downward pole can line up with the
  // hanging arm and flip the elbow as the hand passes the waist.
  elbow.lerp(dir(-.75-.15*tuck-3*wide,-1,0),ease((w-.24)/.72));
  reachDriverLimb(B.RightArm,B.RightForeArm,hand,approach,elbow);
  pointBone(hand,knuckle,palm,w);
  const across=world(finger(4)).sub(world(finger(1))).projectOnPlane(palm).normalize();
  const down=new V(0,-1,0).projectOnPlane(palm).normalize();
  turn(hand,palm,w*Math.atan2(palm.dot(across.clone().cross(down)),across.dot(down)));
  // Curl in the turning hand's frame. A fixed world direction pulls
  // adjacent fingertips through one another partway through the reach.
  const aim=new THREE.Quaternion().setFromUnitVectors(palm,world(knuckle).sub(world(hand)).normalize());
  for(let i=1;i<=4;i++){
   const base=finger(i),mid=finger(i+'1'),tip=finger(i+'2');
   const [near,down,far,dip]=curl[i-1];
   // The little and ring fingers gather first. Leave room to pass
   // outside the bowl, then flex around it as the palm settles.
   const wrap=ease((close-.063*(4-i))/.81);
   const gather=ease((w-.38+.083*i)/.37)*(1-wrap);
   const spread=.025*(2.5-i)*(1-wrap);
   pointBone(base,mid,dir(near*(wrap+.25*gather),down+spread,1).applyQuaternion(aim),w);
   // Lower the index only as it closes. Curl its last joint around
   // the lip without pulling the straight approach into the middle finger.
   const slope=i===1?dip*wrap:dip;
   pointBone(mid,tip,dir(far*wrap+(.15+.128*i)*gather,slope,1).applyQuaternion(aim),Math.min(1,1.45*w));
   if(i===1&&wrap)turn(tip,new V(0,1,0),.13*wrap);
  }
  // Oppose the pads below the painted stripe. Roll the last phalanx
  // into the wall tangent instead of presenting the corner of the nail.
  pointBone(finger(0),finger('01'),dir(1,-.611,.1+.446*close),w);
  pointBone(finger('01'),finger('02'),dir(1,-.78,.455*close),w);
  turn(finger('02'),dir(.5525,-.551,-.6255),.515*w);
  const gap=world(hand).distanceTo(wrist);
  s.closed=close>=.999&&gap<.004;
  if(s.phase==='lift'&&s.closed&&b.position.y-s.start.y>.022)s.row.coffee.collect(s.p);
  return gap<.009;
 }
 // Quasi-static free surface. Estimate retained depth by integrating over
 // vertical strips of a 40 mm radius cylinder. Draw against the actual
 // tapered wall. The low rim drains any excess and righting never refills.
 // No droplets, slosh or change to the estimated rigid mass.
 const strips=Array.from({length:24},(_,i)=>{
  const x=(i+.5)/12-1;
  return {x:x*.04,w:Math.sqrt(1-x*x)};
 });
 const total=strips.reduce((t,p)=>t+p.w,0);
 function fill(height,slope){
  let volume=0;
  for(const p of strips)volume+=p.w*Math.max(0,height+slope*p.x-.027);
  return volume/total;
 }
 function surface(mesh){
  const g=mesh.geometry,position=g.attributes.position,normal=g.attributes.normal;
  const n=new V(),last=new V(),inv=new THREE.Quaternion();
  let depth=.034;
  return quaternion=>{
   if(!depth)return;
   inv.copy(quaternion).invert();
   n.set(0,1,0).applyQuaternion(inv);
   if(n.distanceToSquared(last)<1e-10)return;
   last.copy(n);
   const slope=Math.hypot(n.x,n.z)/Math.max(.08,n.y);
   let high=.067-.044*slope,low=.027-.04*slope;
   const capacity=fill(high,slope);
   depth=n.y<.08?0:Math.min(depth,capacity);
   if(depth<.0001){mesh.visible=false;depth=0;return;}
   if(depth<capacity)for(let j=0;j<18;j++){
    const mid=(low+high)/2;
    if(fill(mid,slope)<depth)low=mid;else high=mid;
   }
   // Move the centre of the fan into the wet segment when the high
   // side of the bottom is exposed. Intersect each spoke with the cone
   // and stop at the bottom if the plane meets that first.
   const sx=-n.x/n.y,sz=-n.z/n.y;
   const offset=clamp((.029-high)/Math.max(slope,1e-6),0,.0395)/Math.max(slope,1e-6);
   const x=offset*sx,z=offset*sz,y=high+offset*slope*slope;
   const radius=.03996+(y-.027)/11;
   for(let i=0;i<=28;i++){
    const a=-2*Math.PI*i/28,dx=Math.sin(a),dz=Math.cos(a),dy=dx*sx+dz*sz;
    const A=1-(dy/11)**2,B=x*dx+z*dz-radius*dy/11,C=x*x+z*z-radius*radius;
    let length=(Math.sqrt(Math.max(0,B*B-A*C))-B)/A;
    if(dy<0)length=Math.min(length,(.027-y)/dy);
    for(let j=0;j<=12;j++){
     const k=i+j*29,u=j/12,r=u*length;
     position.setXYZ(k,x+dx*r,y+dy*r+.0006*u**15,z+dz*r);
     normal.setXYZ(k,n.x,n.y,n.z);
    }
   }
   normal.needsUpdate=position.needsUpdate=true;
  };
 }
 function install(root,pickup,refresh){
  const {pump,solids}=root.userData;
  solids.push([pickup.x-.05,pickup.x+.05,-pickup.z-.05,-pickup.z+.05,pickup.y-.009,pickup.y]);
  const seat=root.localToWorld(new V(pickup.x,pickup.y,pickup.z));
  const rows=[],foot=pump.foot.value;
  const inverse=root.quaternion.clone().invert();
  function updateContact(){
   let best=.16**2;
   foot.set(0,1,0);
   for(const row of rows){
    const d=row.renderPosition.distanceToSquared(seat);
    if(d<best){
     best=d;
     foot.subVectors(row.renderPosition,seat).applyQuaternion(inverse);
    }
   }
  }
  const source=pump.customer.children[0],foam=pump.crema.children[0];
  const mesh=foam.geometry,count=mesh.index.count/2;
  let elapsed=0;
  function serve(){
   const node=new THREE.Group();
   node.name='House coffee · teal band';node.userData.carryLabel='DEMITASSE';
   node.position.copy(seat);node.rotation.y=root.rotation.y+Math.PI;
   // Split the two-head liquid surface on its index boundary. Preserve
   // the served half and its meniscus in the same frame as the porcelain.
   const bowl=source.clone(),liquid=foam.clone();
   const g=liquid.geometry=new THREE.BufferGeometry();
   const head=mesh.attributes.position.count/2;
   for(const [key,attr] of Object.entries(mesh.attributes)){
    g.setAttribute(key,new THREE.BufferAttribute(attr.array.slice(0,head*attr.itemSize),attr.itemSize));
   }
   g.setIndex(new THREE.BufferAttribute(mesh.index.array.slice(0,count),1));
   mesh.setDrawRange(count,count);
   node.add(bowl,liquid);
   const base=source.position;
   bowl.rotation.y=Math.PI;
   bowl.position.set(pickup.x-base.x,base.y-pickup.y,pickup.z-base.z);
   const settle=surface(liquid);
   settle(node.quaternion);
   g.boundingSphere=new THREE.Sphere(new V(0,half,0),.065);
   source.visible=false;bowl.castShadow=true;
   scene.add(node);
   // Estimated ceramic + drink mass. The dynamic box follows the bowl,
   // not its decorative loop. The clearance sweep covers both.
   registerLooseFixture(node,'house-coffee',seat.x,seat.y,seat.z,node.rotation.y,[.098,2*half,.098],.31);
   const row=PROPS.list.at(-1);
   if(!rows.length)PH.w.addEventListener('postStep',()=>{
    for(const cup of rows)if(cup.body)cup.coffee.settle(cup.body.quaternion);
   });
   rows.push(row);pump.order=row;updateContact();
   let collected=false;
   row.coffee={settle,reachable,clear,pose,target,lift,rest,reach,
    label:()=>collected?'PICK UP DEMITASSE':'COLLECT COFFEE',
    collect(p){
     if(collected||pump.order!==row)return;
     collected=true;pump.ready=false;
     p.hp=Math.min(100,p.hp+5);toast('House coffee',1400);
    }
   };
   if(player.pos.distanceToSquared(seat)<62**2)streamProp(row);
  }
  function occupied(except){
   return rows.some(row=>row!==except&&row.renderPosition.distanceToSquared(seat)<.17**2);
  }
  function status(){
   if(pump.order)return pump.ready?'FACE CUP · STEP CLOSER':'CHANGING CUP';
   if(pump.empty)return 'OUT OF CUPS';
   if(occupied())return 'CLEAR SAUCER';
  }
  function blocked(p){
   const reason=status();
   if(!reason)return false;
   const action=pump.ready&&Handling.interaction(p);
   if(action?.label==='COLLECT COFFEE')action.fn();
   else toast(reason,1200);
   return true;
  }
  function update(dt){
   updateContact();
   if(!pump.order||pump.ready||pump.order.held||occupied()){elapsed=0;return;}
   elapsed+=clamp(dt,0,.1);
   if(elapsed<.9)return;
   // The group starts loaded. Each replacement consumes one visible
   // spare, leaving all the player's previously bought props in place.
   pump.order=null;elapsed=0;
   pump.empty=rows.length>spares;
   const remaining=Math.max(0,spares-rows.length);
   pump.rack.setDrawRange(0,remaining*pump.rack.index.count/spares);
   mesh.setDrawRange(0,count*2);refresh();
  }
  service={serve,status,blocked,update,seat,occupied};
  return service;
 }
 return {install,update(dt){service?.update(dt);}};
})();
