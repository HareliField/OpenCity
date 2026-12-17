/* Ordinary walkers keep their city route and identity. A short local steering
 * decision is separate from the swept contacts that constrain every step. */
globalThis.Pavement=(()=>{
 const angles=[0,-.27,.27,-.51,.51,-.78,.78,-1.06,1.06,-1.34,1.34,-Math.PI/2,Math.PI/2];
 const radius=p=>p.bag?.47:.34;
 function lane(p){
  // Positive perimeter travel has the inside of the block on its right.
  const gait=p.c.resident?.performance?.gait??p.spd/1.35;
  return perim(p.R,p.dir*clamp(.53+(gait-1)*.45,.47,.61));
 }
 function aim(p){
  const r=lane(p),t=perimT(r,p.pos.x,p.pos.z);
  const [x,z]=perimPos(r,t+p.dir*1.12);
  return Math.atan2(x-p.pos.x,z-p.pos.z);
 }
 function seed(p){
  p.pavement=null;p.pavementAttention=null;p.pavementLook=0;p.c.talk=0;
  const r=lane(p),[x,z]=perimPos(p.R,p.t),at=perimT(r,x,z);
  // A fixture or another person can already occupy this piece of pavement.
  // Only unplaced actors search for a start. Live walkers never jump lanes.
  for(const offset of [0,1,-1,2,-2,3,-3,4,-4]){
   const [u,v]=perimPos(r,at+offset*p.dir),spot=new V3(u,groundY(u,v),v);
   if(dist2(spot,player.pos)<1.1||peds.some(q=>q!==p&&!q.dead&&dist2(spot,q.pos)<1.05))continue;
   if(collideWorld(spot,radius(p)+.03))continue;
   p.pos.copy(spot);break;
  }
  p.t=perimT(p.R,p.pos.x,p.pos.z);
  if(p.mode==='walk')p.c.yaw=aim(p);
  p.c.root.rotation.y=p.c.yaw;p.c.root.position.copy(p.pos);
 }
 // Include the ordinary model during appearance streaming. Player movement
 // slides tangentially, then goes through the existing world and bone sweeps.
 function playerContact(pos,r,motion){
  let x=motion.startX,z=motion.startZ,dx=pos.x-x,dz=pos.z-z,result=null;
  if(!Number.isFinite(dx+dz))return null;
  for(let pass=0;pass<3&&dx*dx+dz*dz>1e-12;pass++){
   let best=null;
   for(const p of peds){
    if(p.dead||!p.c?.root.visible||p.c.body||Math.abs(p.pos.y-pos.y)>1.3)continue;
    const hit=disc(x,z,dx,dz,p.pos.x,p.pos.z,r+radius(p));
    if(hit&&(!best||hit.t<best.t))best=hit;
   }
   if(!best)break;
   const {t,nx,nz}=best,dot=dx*nx+dz*nz;
   x+=dx*t;z+=dz*t;dx=(dx-dot*nx)*(1-t);dz=(dz-dot*nz)*(1-t);
   pos.x=x+dx;pos.z=z+dz;result=[nx,nz];
  }
  return result;
 }
 function disc(x,z,dx,dz,cx,cz,r){
  const a=x-cx,b=z-cz,d2=a*a+b*b;
  if(a*dx+b*dz>=0)return null;
  if(d2<=r*r){const d=Math.sqrt(d2);return {t:0,nx:a/d,nz:b/d};}
  return sweepFootprint(x,z,dx,dz,r,cx,cz,0,0);
 }
 // A runner doesn't follow a block perimeter. Look a fraction of a second
 // ahead and keep the tangent around the obstruction instead of bouncing
 // between random headings at the door or pushing a stationary player.
 function run(p,speed,dt){
  const {x,y,z}=p.pos,v=p.fv;
  const dx=v.x*speed*.28,dz=v.z*speed*.28;
  let nearest=null;
  for(const c of cars){
   if(Math.abs(x-c.pos.x)>8||Math.abs(z-c.pos.z)>8||y>c.pos.y+c.spec.r||y+1.6<c.pos.y)continue;
   const hit=sweepFootprint(x,z,dx-c.vel.x*.28,dz-c.vel.z*.28,.51,c.pos.x,c.pos.z,c.spec.W/2,c.spec.L/2,c.h);
   if(hit&&(!nearest||hit.t<nearest.t))nearest=hit;
  }
  const bodies=nearby(p);
  for(const b of bodies){
   const hit=disc(x,z,dx,dz,b.x,b.z,b.r+.14);
   if(hit&&(!nearest||hit.t<nearest.t))nearest=hit;
  }
  if(nearest){
   const {nx,nz}=nearest;
   if(v.x*nx+v.z*nz<0){
    const sign=v.z*nx-v.x*nz>=0?1:-1;
    v.set(-nz*sign+nx*.12,0,nx*sign+nz*.12).normalize();
   }
  }
  const step=speed*dt;
  p.pos.addScaledVector(v,step*clearance(p,bodies,v.x*step,v.z*step,0));
 }
 // Express both endpoints in the car frame at their respective times.
 // Even a stationary person can be swept by a turning car. The first
 // contact plane keeps them on the side they came from through a long
 // step. This is independent of damage thresholds and vehicle streaming.
 function carContact(p,ox,oz){
  const pos=p.pos;
  for(const c of cars){
   const a=c.motionStart?.time===time?c.motionStart:c.pos;
   const w=c.spec.W/2,l=c.spec.L/2,r=.30,reach=l+w+r;
   if(Math.min(ox,pos.x)>Math.max(a.x,c.pos.x)+reach||Math.max(ox,pos.x)<Math.min(a.x,c.pos.x)-reach||
      Math.min(oz,pos.z)>Math.max(a.z,c.pos.z)+reach||Math.max(oz,pos.z)<Math.min(a.z,c.pos.z)-reach||
      pos.y>Math.max(a.y,c.pos.y)+c.spec.r||pos.y+1.6<Math.min(a.y,c.pos.y))continue;
   const ca=Math.cos(a.h??c.h),sa=Math.sin(a.h??c.h),cb=Math.cos(c.h),sb=Math.sin(c.h);
   const u=(ox-a.x)*ca-(oz-a.z)*sa,v=(ox-a.x)*sa+(oz-a.z)*ca;
   const dx=pos.x-c.pos.x,dz=pos.z-c.pos.z;
   const to={x:dx*cb-dz*sb,z:dx*sb+dz*cb};
   const hit=sweepFootprint(u,v,to.x-u,to.z-v,r,0,0,w,l);
   if(hit){
    const inward=((to.x-u)*hit.nx+(to.z-v)*hit.nz)*(1-hit.t);
    to.x-=hit.nx*inward;to.z-=hit.nz*inward;
   }
   // A car or a pedestrian can already overlap on its first active frame.
   if(!pushOut(to,r,{x0:-w,x1:w,z0:-l,z1:l})&&!hit)continue;
   pos.x=c.pos.x+cb*to.x+sb*to.z;pos.z=c.pos.z-sb*to.x+cb*to.z;
   if(p.pavement)p.pavement.next=0;
  }
 }
 function nearby(p){
  const bodies=[],{x,y,z}=p.pos;
  function add(q,r,actor){
   if(Math.abs(q.y-y)<1.3&&Math.abs(x-q.x)<3.6&&Math.abs(z-q.z)<3.6)
    bodies.push({x:q.x,z:q.z,r:r+radius(p),actor});
  }
  for(const q of peds)if(q!==p&&!q.dead)add(q.pos,radius(q),q);
  const ride=globalThis.CycleRide?.current;
  if(ride){
   for(const [d,r] of ride.probes)add({x:ride.pos.x+d*Math.sin(ride.yaw),y:ride.pos.y,z:ride.pos.z+d*Math.cos(ride.yaw)},r,player);
  }else if(!player.car)add(player.pos,.36,player);
  return bodies;
 }
 function glance(p,dt,bodies=nearby(p)){
  const s=p.pavementAttention??={nextLook:0};
  let target=0;
  if(!p.c.talk&&!p.c.residentTake){
   const {x,z}=p.pos;
   if(s.last&&!bodies.some(b=>b.actor===s.last))s.last=null;
   if(time>=s.nextLook){
    let closest=2.85;
    for(const b of bodies){
     if(b.actor===s.last)continue;
     const d=Math.hypot(b.x-x,b.z-z);
     if(d>=closest||Math.abs(wrapA(Math.atan2(b.x-x,b.z-z)-p.c.yaw))>1.32)continue;
     if(!los(p.pos,b.actor.pos))continue;
     closest=d;s.look=b.actor;
    }
    if(s.look){
     s.last=s.look;
     s.lookUntil=time+.36+.18*clamp(p.c.resident?.performance?.attention??1,.5,2);
     s.nextLook=s.lookUntil+1.7;
    }
   }
   if(s.look&&time<s.lookUntil){
    const a=s.look.pos;
    target=clamp(wrapA(Math.atan2(a.x-x,a.z-z)-p.c.yaw),-.32,.32);
   }else s.look=null;
  }
  p.pavementLook=lerp(p.pavementLook||0,target,1-Math.exp(-8*dt));
 }
 // Distance inside the rounded curb, or inside the marked crossing.
 function margin(p,x,z){
  const c=p.cross;
  if(c){
   const lateral=(x-c.i*CELL)*c.legX+(z-c.j*CELL)*c.legZ;
   return STREET_DESIGN.crossWidth/2-Math.abs(lateral-STREET_DESIGN.crossing);
  }
  const r=STREET_DESIGN.radius,R=p.R;
  const u=Math.min(x-R.x0,R.x1-x)+PAVEMENT_CENTRE,v=Math.min(z-R.z0,R.z1-z)+PAVEMENT_CENTRE;
  return u<r&&v<r?r-Math.hypot(r-u,r-v):Math.min(u,v);
 }
 function clearance(p,bodies,dx,dz,comfort){
  const {x,y,z}=p.pos;
  let t=1;
  for(const q of bodies){
   // advanceCrossing already spaces followers. Don't try to overtake the
   // queue on a ramp. Still check actual shoulder clearance on every step.
   const other=q.actor.cross;
   if(comfort&&p.cross&&other&&other.dx===p.cross.dx&&other.dz===p.cross.dz)continue;
   const hit=disc(x,z,dx,dz,q.x,q.z,q.r+comfort);
   if(hit)t=Math.min(t,hit.t);
  }
  for(const c of cars){
   if(Math.abs(c.pos.x-x)>7||Math.abs(c.pos.z-z)>7||y>c.pos.y+c.spec.r||y+1.6<c.pos.y)continue;
   const hit=sweepFootprint(x,z,dx,dz,radius(p)+comfort,c.pos.x,c.pos.z,c.spec.W/2,c.spec.L/2,c.h);
   if(hit)t=Math.min(t,hit.t);
  }
  return t;
 }
 function plan(p,s,bodies,yaw,range){
  const {x,y,z}=p.pos,edge=Math.min(radius(p)+.12,margin(p,x,z));
  let best=-Infinity;
  for(const turn of angles){
   const heading=yaw+turn,dx=range*Math.sin(heading),dz=range*Math.cos(heading);
   let t=clearance(p,bodies,dx,dz,p.cross?.04:.18);
   if(t===0)continue;
   const boundary=margin(p,x+dx,z+dz);
   if(boundary<edge)t=Math.min(t,(margin(p,x,z)-edge)/(margin(p,x,z)-boundary));
   if(t===0)continue;
   const hit=sweepWalk({x:x+dx,y,z:z+dz},radius(p)+(s.touching?0:.065),{startX:x,startZ:z},true);
   if(hit)t=Math.min(t,hit.t);
   if(t<.02)continue;
   if(!p.cross&&Math.abs(turn)>1){
    // Don't shuffle side to side along an unbroken wall. A wide sidestep
    // should lead to a usable path beyond the corner of the obstruction.
    const u=x+dx*t*.92,v=z+dz*t*.92;
    if(sweepWalk({x:u+Math.sin(yaw),y,z:v+Math.cos(yaw)},radius(p),{startX:u,startZ:v},true))continue;
   }
   const score=t-.32*Math.abs(turn)-.16*Math.abs(wrapA(heading-s.heading));
   if(score>best){s.target=heading;s.free=t===1?1:t*range;best=score;}
   if(turn===0&&t===1)break;
  }
  if(best===-Infinity)s.free=0;
 }
 // If the entire path is closed, let a temporary obstruction clear first.
 // Only turn back when there really is an exit. Never reverse on a crossing.
 function blocked(p,s,bodies,dt){
  if(p.cross)return false;
  if(s.turning){
   p.c.yaw=lerpA(p.c.yaw,s.heading,1-Math.exp(-6*dt));
   if(Math.abs(wrapA(s.heading-p.c.yaw))<.22)s.turning=false;
   return true;
  }
  if(Math.abs(p.t-s.lastT)>.38){s.lastT=p.t;s.blocked=0;return false;}
  s.blocked+=dt;
  if(s.blocked<1.65)return false;
  const yaw=aim({...p,dir:-p.dir}),dx=.65*Math.sin(yaw),dz=.65*Math.cos(yaw);
  const {x,y,z}=p.pos;
  if(clearance(p,bodies,dx,dz,0)<1||sweepWalk({x:x+dx,y,z:z+dz},radius(p),{startX:x,startZ:z},true)){
   s.blocked=1.3;return false;
  }
  p.dir*=-1;s.blocked=0;s.turning=true;s.next=0;s.target=s.heading=yaw;
  return true;
 }
 function walk(p,dt,distance){
  // An errand supplies the next point on this block. The ordinary path
  // planner still owns every step and resumes crossings at the exit.
  const stop=globalThis.CompactNeighbors?.target?.(p,dt);
  if(!stop&&!p.streetHome)tryCrosswalk(p);
  const {x,y,z}=p.pos,bodies=nearby(p);
  if(distance<32)glance(p,dt,bodies);
  else p.pavementLook=0;
  let stride=p.spd*dt,yaw;
  if(stop){
   if(!stop.pace){p.pavement=null;return;}
   yaw=Math.atan2(stop.x-x,stop.z-z);
   stride=Math.min(stride*stop.pace,stop.distance);
  }else if(p.cross){
   // Signals, queue order and the far landing remain owned by city traffic.
   // If someone is standing on the exact wait mark, queue one pace farther
   // back on the pavement, keeping the original stripe and signal.
   const c=p.cross;
   if(c.waiting&&!c.setBack&&bodies.some(b=>!b.actor.cross&&Math.hypot(b.x-c.waitX,b.z-c.waitZ)<b.r+.06)){
    c.waitX-=c.dx*1.05;c.waitZ-=c.dz*1.05;c.setBack=true;
   }
   // Already safely over the far curb. Join the pavement a step early if
   // the exact endpoint is occupied instead of circling around the person.
   if(!c.waiting&&Math.hypot(c.x-x,c.z-z)<1.1&&blockOf(x,z)&&
      bodies.some(b=>Math.hypot(b.x-c.x,b.z-c.z)<b.r+.08)){
    attachPed(p);p.pavementLook=0;return;
   }
   advanceCrossing(p,dt);
   const dx=p.pos.x-x,dz=p.pos.z-z;
   p.pos.set(x,y,z);
   stride=Math.hypot(dx,dz);yaw=Math.atan2(dx,dz);
   if(stride<1e-6){p.pavement=null;return;}
  }else yaw=aim(p);
  if(!p.pavement||p.pavement.route!==p.R||p.pavement.cross!==p.cross){
   p.pavement={route:p.R,cross:p.cross,heading:yaw,target:yaw,next:0,blocked:0,lastT:p.t};
  }
  const s=p.pavement;
  if(stop!==s.stop){s.stop=stop;s.next=0;}
  if(!stop&&blocked(p,s,bodies,dt))return;
  const c=p.cross;
  const range=stop?Math.min(1.9,stop.distance):
   c?Math.min(1.9,Math.hypot((c.waiting?c.waitX:c.x)-x,(c.waiting?c.waitZ:c.z)-z)):1.9;
  if(range<.45){
   // Finish the last half-step directly. A smoothed heading would orbit a
   // point closer than the turning radius and never release the crossing.
   s.target=s.heading=yaw;s.free=1;
  }else if(time>=s.next){
   plan(p,s,bodies,yaw,range);
   s.next=time+(distance<32?.13:.29);
  }
  s.heading=lerpA(s.heading,s.target,1-Math.exp(-11*dt));
  stride*=clamp(s.free/.65,0,1);
  const dx=Math.sin(s.heading)*stride,dz=Math.cos(s.heading)*stride;
  let t=clearance(p,bodies,dx,dz,0);
  if(p.cross?.waiting){
   const c=p.cross,forward=dx*c.dx+dz*c.dz;
   if(forward>0)t=Math.min(t,Math.max(0,((c.waitX-x)*c.dx+(c.waitZ-z)*c.dz)/forward));
  }
  p.pos.x+=dx*t;p.pos.z+=dz*t;
  const motion={startX:x,startZ:z,continuous:s.touching};
  const contact=distance<25&&t>0&&stride>0&&globalThis.ResidentContact?.push(p.pos,.245,y,motion,p);
  const hit=collideWorld(p.pos,radius(p),motion);
  // A slide along a wall can enter the other walker's space. Give up that
  // step and replan if the contact correction would squeeze them together.
  if((contact||hit)&&bodies.some(b=>Math.hypot(b.x-p.pos.x,b.z-p.pos.z)<Math.min(b.r,Math.hypot(b.x-x,b.z-z))-.0001)){
   p.pos.x=x;p.pos.z=z;
  }
  s.touching=!!hit;
  if(hit||contact||t<1)s.next=0;
  if(!p.cross)p.t=perimT(p.R,p.pos.x,p.pos.z);
 }
 return {seed,walk,run,glance,playerContact,carContact};
})();
