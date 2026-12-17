// Lane paths span the approach, curved intersection movement and receiving lane.
const TURN_EXTENT=12.6;
function gradeConnection(node,dx,dz){
 for(const route of GRADE_ROADS.routes){
  const direction=route.axis==='ew'?dx:dz;
  if(!direction)continue;
  const [entry,exit]=direction>0?route.ends:[route.ends[1],route.ends[0]];
  if(node[0]===entry[0] && node[1]===entry[1])return {route,direction,exit};
 }
 return null;
}
function planMovement(ai,forcedExit,allowRamp=true){
 const {a,b}=ai,dx=b[0]-a[0],dz=b[1]-a[1],section=segmentSection(a,b);
 let lane=section.outer?ai.lane||0:0;
 const options=neighbors(b).filter(n=>n[0]!==a[0] || n[1]!==a[1]);
 const turnOf=n=>dx*(n[1]-b[1])-dz*(n[0]-b[0]);
 const legal=options.filter(n=>!section.outer || (lane?turnOf(n)>=0:turnOf(n)<=0));
 const straight=options.find(n=>n[0]-b[0]===dx && n[1]-b[1]===dz);
 const exit=forcedExit || (straight && Math.random()<.62?straight:pick(legal.length?legal:options))||a;
 const ex=exit[0]-b[0],ez=exit[1]-b[1],turn=turnOf(exit),out=segmentSection(b,exit);
 if(section.outer && turn)lane=turn>0?1:0;
 const exitLane=out.outer?(turn?Number(turn>0):section.outer?lane:1):0;
 const connection=!turn && gradeConnection(b,dx,dz);
 const ramp=connection?.route && allowRamp && Math.random()<.55?connection:null;
 const u=ai.incomingOffset??laneCenter(section,dx,dz,lane);
 const v=ramp?ramp.route.width*.225:laneCenter(out,ex,ez,exitLane);
 const x=b[0]*CELL,z=b[1]*CELL;
 const start={x:x-dx*TURN_EXTENT-dz*u,z:z-dz*TURN_EXTENT+dx*u};
 const end={x:x+ex*TURN_EXTENT-ez*v,z:z+ez*TURN_EXTENT+ex*v};
 const control=turn ? {x:dx?end.x:start.x,z:dz?end.z:start.z} :
  {x:(start.x+end.x)/2,z:(start.z+end.z)/2};
 const points=[];
 for(let k=0;k<=12;k++){
  const t=k/12,r=1-t;
  const p={x:r*r*start.x+2*r*t*control.x+t*t*end.x,z:r*r*start.z+2*r*t*control.z+t*t*end.z};
  p.s=k?points[k-1].s+dist2(points[k-1],p):0;points.push(p);
 }
 const rule=junctionControl(...b);
 return {dx,dz,ex,ez,x,z,u,node:b,exit,exitLane,turn,section,points,rule,ramp,axis:dx?'ew':'ns',
  stop:stopLine(rule).outer,arrived:null,dwell:0,committed:false};
}
function pathProgress(m,pos,projection=null){
 const before=(pos.x-m.x)*m.dx+(pos.z-m.z)*m.dz+TURN_EXTENT;
 if(before<0&&!projection)return before;
 let nearest=Infinity,progress=0;
 for(let n=1;n<m.points.length;n++){
  const a=m.points[n-1],b=m.points[n],dx=b.x-a.x,dz=b.z-a.z;
  const t=clamp(((pos.x-a.x)*dx+(pos.z-a.z)*dz)/(dx*dx+dz*dz),0,1);
  const d=(pos.x-a.x-t*dx)**2+(pos.z-a.z-t*dz)**2;
  if(d<nearest){
   nearest=d;progress=lerp(a.s,b.s,t);
   if(projection){projection.x=dx/(b.s-a.s);projection.z=dz/(b.s-a.s);}
  }
 }
 if(projection){
  const end=m.points[m.points.length-1],dx=pos.x-end.x,dz=pos.z-end.z;
  const beyond=dx*m.ex+dz*m.ez,side=dx*m.ez-dz*m.ex;
  if(beyond>0&&side*side<nearest){
   projection.x=m.ex;projection.z=m.ez;nearest=side*side;progress=end.s+beyond;
  }
  projection.distance=Math.sqrt(nearest);
 }
 return progress;
}
function pathTarget(m,s){
 const first=m.points[0],last=m.points[m.points.length-1];
 if(s<=0)return {x:first.x+m.dx*s,z:first.z+m.dz*s};
 if(s>=last.s)return {x:last.x+m.ex*(s-last.s),z:last.z+m.ez*(s-last.s)};
 const n=m.points.findIndex(p=>p.s>=s),a=m.points[n-1],b=m.points[n],t=(s-a.s)/(b.s-a.s);
 return {x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t)};
}
function conflictingPaths(a,b){
 if(a.dx===b.dx && a.dz===b.dz && Math.abs(a.u-b.u)<1)return false;
 return a.points.some(p=>b.points.some(q=>(p.x-q.x)**2+(p.z-q.z)**2<2.55**2));
}
function approachGap(c,m){
 return (m.x-c.pos.x)*m.dx+(m.z-c.pos.z)*m.dz-m.stop-c.spec.L*.5;
}
function crossingEdge(crossing){
 const {i,j,legX,legZ}=crossing;
 return HALF-(hasCurbExtension(i,j,-legX,-legZ)?EXTENSION_WIDTH:0);
}
function turnSpeed(m){
 return (m.turn>0?4.2:5)*Math.sqrt(weather.trafficPace);
}
// Sweep the actual ridden assembly along its heading. Directed reach avoids
// claiming a junction the cyclist has already left or a separate bridge deck.
function riderConflict(c,m){
 const ride=globalThis.CycleRide?.current;
 if(!ride||Math.abs(ride.pos.y)>1.5)return false;
 const fx=Math.sin(ride.yaw),fz=Math.cos(ride.yaw);
 const half=ride.item.size[2]/2,side=(ride.item.size[0]+c.spec.W)/2+.35;
 const dx=ride.pos.x-c.pos.x,dz=ride.pos.z-c.pos.z;
 // A following rider in the same lane cannot overtake through the car.
 // One on a parallel cycle track can reach the turn from behind.
 if(fx*m.dx+fz*m.dz>.9 && dx*m.dx+dz*m.dz < -c.spec.L*.5 && Math.abs(dx*m.dz-dz*m.dx)<side)return false;
 const approach=(m.x-c.pos.x)*m.dx+(m.z-c.pos.z)*m.dz-TURN_EXTENT;
 const pace=m.turn?turnSpeed(m):m.section.speed*weather.trafficPace;
 const startup=Math.max(0,pace-c.speed)/(4*weather.trafficPace);
 return m.points.some(p=>{
  const x=p.x-ride.pos.x,z=p.z-ride.pos.z,along=x*fx+z*fz;
  if(Math.abs(x*fz-z*fx)>=side)return false;
  // Predict through rear-bumper clearance at this particular conflict,
  // including time to accelerate from rest at the stop line.
  const clearance=(approach+p.s+c.spec.L*.5+1)/pace+startup;
  const reach=ride.speed*Math.max(2.5,clearance);
  return along>=Math.min(0,reach)-half-1 && along<=Math.max(0,reach)+half+1;
 });
}
function crossingOccupied(m,c=null){
 for(const p of peds){
  if(p.dead || p.mode!=='walk' || !p.cross || p.pos.y>1)continue;
  const crossing=p.cross;
  if(crossing.i!==m.x/CELL || crossing.j!==m.z/CELL)continue;
  const across=crossing.axis==='ew'?p.pos.x-m.x:p.pos.z-m.z;
  if(crossing.waiting){
   // Offer a gap to walkers actually at an unsignalled ramp. Waiting
   // during DON'T WALK must leave the parallel vehicle phase usable.
   if(m.rule==='signal' || !(Math.hypot(p.pos.x-crossing.waitX,p.pos.z-crossing.waitZ)<.085))continue;
   // Once too close to stop before the bar, clear the stripes while the
   // walker is still on the kerb. Never waive priority once they step out.
   if(c && approachGap(c,m)<c.speed*c.speed/(8*weather.trafficPace))continue;
  }else if(across*(crossing.dx||crossing.dz)>crossingEdge(crossing)+.30)continue;
  // A pedestrian may occupy the approach crosswalk or the crosswalk the car turns into.
  if(crossing.legX===-m.dx && crossing.legZ===-m.dz ||
     crossing.legX===m.ex && crossing.legZ===m.ez)return true;
 }
 return false;
}
function waitingOnClearance(c,m){
 return crossingOccupied(m,c) || riderConflict(c,m) || cars.some(q=>q!==c &&
  Math.abs(q.pos.y-c.pos.y)<1.6 && exitIsBlocked(c,m,q));
}
// Build the order once for the arrivals at this stop. A four-way tie can otherwise
// leave every driver waiting for the one on their right indefinitely.
function hasStopPriority(c,m){
 const waiting=cars.filter(o=>{
  const n=o.ai?.movement;
  if(!o.driver || o.dead || !n || n.x!==m.x || n.z!==m.z || n.arrived==null ||
   n.committed || Math.abs(o.pos.y-c.pos.y)>=1.6 || !mustStop(n.rule,n.axis))return false;
  // An earlier arrival still owns its timestamp when the exit clears. Until
  // then let cross traffic use the junction rather than locking all four arms.
  return o===c || !waitingOnClearance(o,n);
 }).sort((a,b)=>a.ai.movement.arrived-b.ai.movement.arrived);
 while(waiting.length>1){
  const firstTime=waiting[0].ai.movement.arrived;
  const tied=waiting.filter(o=>o.ai.movement.arrived-firstTime<=.18);
  const next=tied.find(a=>!tied.some(b=>{
   if(b===a)return false;
   const p=a.ai.movement,q=b.ai.movement;
   if(!conflictingPaths(p,q))return false;
   const fromRight=q.dx*p.dz-q.dz*p.dx>0;
   return fromRight || p.dx===-q.dx && p.dz===-q.dz && p.turn<0 && q.turn>=0;
  })) || tied[0];
  if(c===next)return true;
  if(conflictingPaths(m,next.ai.movement))return false;
  waiting.splice(waiting.indexOf(next),1);
 }
 return true;
}
function exitIsBlocked(c,m,o){
 if(Math.abs(o.speed)>=1)return false;
 const end=m.points[m.points.length-1],dx=o.pos.x-end.x,dz=o.pos.z-end.z;
 const forward=dx*m.ex+dz*m.ez,side=dx*m.ez-dz*m.ex;
 if(forward < -5 || forward>c.spec.L+8 || Math.abs(side)>6)return false;
 const aligned=Math.abs(Math.sin(o.h)*m.ex+Math.cos(o.h)*m.ez);
 const across=Math.abs(Math.sin(o.h)*m.ez-Math.cos(o.h)*m.ex);
 const halfLength=(aligned*o.spec.L+across*o.spec.W)*.5,halfWidth=(aligned*o.spec.W+across*o.spec.L)*.5;
 return forward+halfLength>0 && forward-halfLength<STREET_DESIGN.crossWidth/2+c.spec.L+1.3 &&
  Math.abs(side)<halfWidth+c.spec.W*.5+.12;
}
function approachingPriorityCar(c,m,o){
 if(!o.driver || o.dead || o.speed<=1)return false;
 const dx=Math.sin(o.h),dz=Math.cos(o.h),heading=dx*m.dx+dz*m.dz;
 const crossing=Math.abs(heading)<.42,opposing=heading<-.85;
 const onMainRoad=crossing && mustStop(m.rule,m.axis) && !mustStop(m.rule,m.dx?'ns':'ew');
 if(!(onMainRoad || opposing && m.turn<0 || o.siren))return false;
 if((m.x-o.pos.x)*dx+(m.z-o.pos.z)*dz<=0)return false;
 const halfLength=o.spec.L*.5,reach=o.speed*(m.turn<0?3.4:3)+halfLength;
 const sideClearance=(c.spec.W+o.spec.W)*.5+.15;
 return m.points.some(p=>{
  const x=p.x-o.pos.x,z=p.z-o.pos.z,along=x*dx+z*dz;
  return along>=-halfLength && along<reach && Math.abs(x*dz-z*dx)<sideClearance;
 });
}
function canEnter(c,m,gap,dt,emergency=false){
 if(m.committed)return true;
 const stop=mustStop(m.rule,m.axis);
 if(stop&&!emergency){
  if(gap<1.25 && Math.abs(c.speed)<.26){
   if(m.arrived===null)m.arrived=time;
   m.dwell+=dt;
  }else if(m.dwell<.85){m.arrived=null;m.dwell=0;}
  if(m.dwell<.85)return false;
  if(!hasStopPriority(c,m))return false;
 }
 if(m.rule==='signal'&&!emergency){
  const light=phaseForGroup(signalGroup(...m.node),time)[m.axis].vehicle;
  if(light==='R')return false;
  // Continue on amber only when the front bumper can no longer stop comfortably.
  if(light==='Y' && (c.speed<1 || gap>Math.max(0,c.speed)*.55+c.speed*c.speed/7.5))return false;
 }
 if(gap>Math.max(14,c.speed*c.speed/(5*weather.trafficPace)+1))return true;
 if(crossingOccupied(m,c) || riderConflict(c,m))return false;
 for(const o of roadObstructions(m.x,m.z)){
  if(o.top<=c.pos.y+.16||o.pos.y>=c.pos.y+c.spec.r)continue;
  if(m.points.some(p=>Math.abs(o.pos.x-p.x)<o.spec.W*.5+c.spec.W*.54&&
   Math.abs(o.pos.z-p.z)<o.spec.L*.5+c.spec.W*.54))return false;
 }
 if(emergency&&gap>3&&gap<c.speed**2/7+2)return false;
 for(const o of cars){
  if(o===c || Math.abs(o.pos.y-c.pos.y)>1.6 ||
    Math.abs(o.pos.x-m.x)>48 || Math.abs(o.pos.z-m.z)>48)continue;
  if(exitIsBlocked(c,m,o))return false;
  if(!o.driver || o.dead || o.driver==='player' || o.siren){
   if(approachingPriorityCar(c,m,o) || m.points.some(p=>bodyInsideCar(o,{x:p.x,z:p.z,y:c.pos.y},c.spec.W*.54)))return false;
   continue;
  }
  if(o.clearing && o.clearing.x===m.x && o.clearing.z===m.z && conflictingPaths(m,o.clearing))return false;
  const other=o.ai?.movement;
  if(!other || other.x!==m.x || other.z!==m.z || !conflictingPaths(m,other))continue;
  if(other.committed)return false;
  const otherStop=mustStop(other.rule,other.axis);
  const opposing=m.dx===-other.dx && m.dz===-other.dz;
  const permissiveLeft=m.turn<0 && opposing && other.turn>=0 && !otherStop;
  const otherGap=approachGap(o,other);
  if((stop && !otherStop || permissiveLeft) && o.speed>1 && otherGap<o.speed*(m.turn<0?3.4:3.0))return false;
  if(permissiveLeft && Math.abs(o.speed)<=1 && otherGap<2.1 && !waitingOnClearance(o,other))return false;
 }
 if(gap<.48)m.committed=true;
 return true;
}
// A stopped queue leaves bumper space. At speed aim for 1.45 seconds
// of headway, extended by poor visibility. The braking envelope also caps
// closing speed when the leader slows more quickly than the gap controller.
function followingSpeed(gap,lead,pace){
 const room=Math.max(0,gap-1.25);
 return Math.min(Math.sqrt(lead*lead+5.6*pace*room),lead+.58*(room*pace-1.45*lead));
}
function obstacleSpeed(c,target,m=null,progress=0,pass=null){
 const fx=Math.sin(c.h),fz=Math.cos(c.h),pace=weather.trafficPace;
 const range=9+Math.max(c.speed,4)*2.65/pace;
 const projection=m?.turn&&m.committed?{}:null;
 const approach=m&&!m.committed&&fx*m.dx+fz*m.dz>.9;
 function limit(pos,width,length,h,speed,margin){
  const dx=pos.x-c.pos.x,dz=pos.z-c.pos.z;
  if(dx>range || dx< -range || dz>range || dz< -range || Math.abs(c.pos.y-pos.y)>1.5)return;
  let forward=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx),tx=fx,tz=fz;
  // Look around the bend, including the straight beyond the last path
  // sample. Keep a short check at the actual nose while steering catches up.
  if(projection && !(forward>0 && forward<c.spec.L*.5+length*.5+1 && side<c.spec.W*.5+width*.5)){
   forward=pathProgress(m,pos,projection)-progress;
   side=projection.distance;tx=projection.x;tz=projection.z;
  }else if(approach && forward>9){
   // A small steering correction must not transfer the car's attention
   // to an adjacent queue. Beyond the steering lookahead use the lane.
   tx=m.dx;tz=m.dz;forward=dx*tx+dz*tz;
   side=Math.abs((pos.z-m.z)*tx-(pos.x-m.x)*tz-m.u);
  }
  if(forward<=0 || forward>=range || side>(c.spec.W+width+length)*.5+margin)return;
  const ox=h==null?tx:Math.sin(h),oz=h==null?tz:Math.cos(h);
  const cos=ox*tx+oz*tz,sin=Math.abs(ox*tz-oz*tx);
  if(side>(c.spec.W+width*Math.abs(cos)+length*sin)*.5+margin)return;
  const gap=forward-(c.spec.L+length*Math.abs(cos)+width*sin)*.5;
  target=Math.min(target,followingSpeed(gap,Math.max(0,speed*cos),pace));
 }
 for(const o of cars)if(o!==c&&o!==pass?.blocker)limit(o.pos,o.spec.W,o.spec.L,o.h,o.speed,.23);
 for(const o of roadObstructions(c.pos.x,c.pos.z))if(o!==pass?.blocker&&o.top>c.pos.y+.16&&o.pos.y<c.pos.y+c.spec.r)
  limit(o.pos,o.spec.W,o.spec.L,0,0,.32);
 const ride=globalThis.CycleRide?.current;
 if(ride)limit(ride.pos,ride.item.size[0],ride.item.size[2],ride.yaw,ride.speed,.65);
 else if(!player.car)limit(player.pos,.52,.6,null,0,.45);
 for(const p of peds)if(!p.dead)limit(p.pos,.5,.5,null,0,.4);
 return target;
}
function trafficDrive(c,target,aim,dt,origin=c.pos){
 const diff=wrapA(Math.atan2(aim.x-origin.x,aim.z-origin.z)-c.h);
 const dist=Math.max(1,dist2(aim,origin)),angle=Math.atan2(4*c.spec.wb*Math.sin(diff),dist);
 const limit=Math.min(.61,Math.atan(2*c.spec.wb*8.2/(c.speed*c.speed+7))+.024);
 const steer=clamp(angle/limit,-1,1),stopped=target<.55 && Math.abs(c.speed)<.82;
 c.hb=stopped;
 // Ordinary drivers leave a queue progressively in both simulation tiers.
 const accel=c.driver==='ai'?2.45*weather.trafficPace:Infinity;
 if(c.phys){
  const command=clamp((target-c.speed)*.54,-1,Math.min(1,accel*c.spec.mass/c.spec.F));
  physCarControl(c,stopped || command<0 && c.speed<.75?0:command,steer,stopped);
 }else{
  c.braking=target<c.speed-.55 || stopped;
  kinematicDrive(c,(stopped?0:Math.min(target,c.speed+accel*dt))/c.spec.max,clamp(angle*2.1,-1,1),dt);
 }
 setCarLights(c,c.braking || stopped);
}
function responseExit(ai,response){
 const {a,b}=ai;
 if(response.approach&&b[0]===response.approach[0]&&b[1]===response.approach[1]&&
  (a[0]!==response.cross[0]||a[1]!==response.cross[1]))return response.cross;
 const [x,z]=response.approach||nearestNode(response.goal);
 const options=neighbors(b).filter(n=>n[0]!==a[0]||n[1]!==a[1]);
 return options.sort((p,q)=>Math.abs(p[0]-x)+Math.abs(p[1]-z)-Math.abs(q[0]-x)-Math.abs(q[1]-z))[0];
}
function resumeStreetLane(c){
 const [i,j]=nearestNode(c.pos),dx=Math.sin(c.h),dz=Math.cos(c.h);
 const ew=Math.abs(dx)>Math.abs(dz),dir=ew?Math.sign(dx):Math.sign(dz);
 const a=ew?[clamp(Math.floor(c.pos.x/CELL)+(dir<0?1:0),0,N),j]:
  [i,clamp(Math.floor(c.pos.z/CELL)+(dir<0?1:0),0,N)];
 const b=[a[0]+(ew?dir:0),a[1]+(ew?0:dir)];
 if(b.some(n=>n<0||n>N))return null;
 const offset=ew?(c.pos.z-j*CELL)*dir:-(c.pos.x-i*CELL)*dir;
 const section=segmentSection(a,b);
 return {a,b,lane:section.outer&&Math.abs(offset-section.outer)<Math.abs(offset-section.inner)?1:0,incomingOffset:clamp(offset,-HALF,HALF)};
}
function aiTraffic(c,dt,response=null){
 c.queuedFor=Math.abs(c.speed)<.32?(c.queuedFor||0)+dt:0;
 if(response&&!c.ai)c.ai=resumeStreetLane(c);
 if(!c.ai){
  const a=nearestNode(c.pos),fx=Math.sin(c.h),fz=Math.cos(c.h);
  const b=neighbors(a).sort((p,q)=>(q[0]-p[0])*fx+(q[1]-p[1])*fz)[0];
  c.ai={a,b};
 }
 if(c.ai.grade){followGradeRoad(c,dt);return;}
 const ai=c.ai,exit=response?responseExit(ai,response):null;
 const current=ai.movement;
 if(!current||exit&&!current.committed&&approachGap(c,current)>14&&(current.exit[0]!==exit[0]||current.exit[1]!==exit[1]))ai.movement=planMovement(ai,exit,!response);
 if(!response&&c.driver==='ai'&&!ai.movement.committed){
  // Reconsider an originally clear exit if its queue spills back while
  // approaching. Scripted turns and emergency responses stay on course.
  if(!current||current.autonomous&&time>=current.reviewAt&&approachGap(c,current)>2){
   ai.movement=routeAroundQueue(c,ai.movement);
   ai.movement.autonomous=true;ai.movement.reviewAt=time+2.5;
  }
 }
 const m=ai.movement;
 if(c.clearing && (c.pos.x-c.clearing.x)*c.clearing.ex+(c.pos.z-c.clearing.z)*c.clearing.ez>
   STREET_DESIGN.crossing+STREET_DESIGN.crossWidth/2+c.spec.L/2)c.clearing=null;
 const outDistance=(c.pos.x-m.x)*m.ex+(c.pos.z-m.z)*m.ez;
 if(m.committed && outDistance>=TURN_EXTENT-.3){
  c.clearing=m;c.ai={a:ai.b,b:m.exit,lane:m.exitLane};
  return aiTraffic(c,dt,response);
 }
 const gap=approachGap(c,m);
 // Guide the rear axle along the curve so the inside rear tyre of a long vehicle clears the curb.
 const rear={x:c.pos.x-c.spec.wb*Math.sin(c.h),z:c.pos.z-c.spec.wb*Math.cos(c.h)};
 const s=pathProgress(m,rear),look=m.turn && s> -12?clamp(2.9+Math.abs(c.speed)*.29,3.4,5.6):
  clamp(3.6+Math.abs(c.speed)*.53,3.8,9.6);
 let target=response?response.speed*weather.trafficPace:m.section.speed*weather.trafficPace*(c.driverPace??(c.driverPace=rnd(.89,1.05)));
 if(response){
  if(m.turn)target=Math.min(target,Math.sqrt(40+7*Math.max(0,gap)));
  else if(gap<10&&!m.committed)target=Math.min(target,10);
 }
 if(!response)target=closureApproachSpeed(c,m,target);
 // Approach a bend or hump at a comfortable deceleration. The rear axle
 // follows the curve, so start the speed restriction one wheelbase early.
 if(m.turn){
  const corner=turnSpeed(m);
  target=Math.min(target,Math.sqrt(corner*corner+4.5*weather.trafficPace*Math.max(0,-s-2*c.spec.wb-1)));
 }
 const block=m.dx?Math.min(ai.a[0],ai.b[0]):Math.min(ai.a[1],ai.b[1]);
 const line=m.dx?ai.b[1]:ai.b[0],at=m.dx?c.pos.x:c.pos.z;
 const hump=((block+.5)*CELL-at)*(m.dx||m.dz),extent=STREET_DESIGN.humpLength*.5+c.spec.wb;
 if(hump> -extent && hasSpeedHump(m.axis,line,block))
  target=Math.min(target,Math.sqrt(25+4.5*weather.trafficPace*Math.max(0,hump-extent-1)));
 const allowed=canEnter(c,m,gap,dt,!!response&&c.siren);
 if(!allowed){
  const available=Math.max(0,gap-.57);
  target=Math.min(target,Math.sqrt(5.6*weather.trafficPace*available),available*1.3);
 }
 if(m.ramp && m.committed && s>TURN_EXTENT-2){
  const next=m.ramp.route.sections.findIndex(section=>m.dx?section.b.x>c.pos.x:section.b.z>c.pos.z);
  ai.grade={...m.ramp,index:clamp(next-(m.ramp.direction<0?1:0),0,m.ramp.route.sections.length-1)};
  ai.movement=null;followGradeRoad(c,dt);return;
 }
 c.indicating=gap<18 || m.committed?m.turn:0;
 const aim=pathTarget(m,s+look);
 const pass=!response&&c.driver==='ai'?passingLine(c,m,gap):null;
 if(pass){
  aim.x-=m.dz*pass.offset;aim.z+=m.dx*pass.offset;
  target=Math.min(target,4.2);
  c.indicating=Math.sign(pass.offset);
 }
 trafficDrive(c,obstacleSpeed(c,target,m,s+c.spec.wb,pass),aim,dt,rear);
 if(c.phys && c.upY<.4 && c.driver==='ai'){
  c.flipT=(c.flipT||0)+dt;
  if(c.flipT>3){const exit=carDoorSpot(c);if(exit){c.driver=null;ejectPed(exit.x,exit.z,c.pos.x,c.pos.z,exit.y);}}
 }else c.flipT=0;
}
function closureApproachSpeed(car,m,target){
 for(const unit of cars){
  const closure=unit.closure;
  if(!closure?.closed||unit===car||closure.axis!==m.axis||closure.line!==(m.axis==='ew'?m.node[1]:m.node[0]))continue;
  const gap=(closure.at-(m.axis==='ew'?car.pos.x:car.pos.z))*(m.dx||m.dz);
  if(gap>0&&gap<CELL)target=Math.min(target,Math.max(0,(gap-7)*.65));
 }
 return target;
}
function pedestrianCanStart(p,crossing){
 const {i,j,axis,legX,legZ}=crossing,control=junctionControl(i,j);
 if(control==='signal' && phaseForGroup(signalGroup(i,j),time)[axis].ped!=='walk')return false;
 // At unsigned crossings wait for a gap; at all crossings avoid a vehicle already on the stripes.
 const x=i*CELL+legX*STREET_DESIGN.crossing,z=j*CELL+legZ*STREET_DESIGN.crossing;
 const ride=globalThis.CycleRide?.current;
 if(ride && Math.abs(ride.pos.y)<1.5){
  const dx=ride.pos.x-x,dz=ride.pos.z-z,along=dx*legX+dz*legZ;
  const vx=Math.sin(ride.yaw)*ride.speed,vz=Math.cos(ride.yaw)*ride.speed;
  const toward=-Math.sign(along)*(vx*legX+vz*legZ);
  const room=Math.abs(along)-ride.item.size[2]*.5-STREET_DESIGN.crossWidth*.5;
  const eta=room<=0?0:toward>0?room/toward:Infinity;
  if(eta<3.2 && Math.abs((dx+vx*eta)*legZ-(dz+vz*eta)*legX)<HALF+ride.item.size[0]*.5)return false;
 }
 for(const c of cars){
  if(c.pos.y>1.5)continue;
  const movement=c.ai?.movement?.committed?c.ai.movement:c.clearing;
  if(movement && movement.x===i*CELL && movement.z===j*CELL &&
    movement.dx===-legX && movement.dz===-legZ &&
    (c.pos.x-x)*legX+(c.pos.z-z)*legZ> -c.spec.L/2-.5)return false;
  if(movement && movement.x===i*CELL && movement.z===j*CELL &&
    movement.ex===legX && movement.ez===legZ &&
    (c.pos.x-x)*legX+(c.pos.z-z)*legZ<c.spec.L/2+.5)return false;
  const dx=c.pos.x-x,dz=c.pos.z-z,forward=dx*legX+dz*legZ,side=dx*legZ-dz*legX;
  if(Math.abs(side)>HALF+.15 || Math.abs(forward)>30)continue;
  if(Math.abs(forward)<c.spec.L/2+.55)return false;
  const speedToward=-(Math.sin(c.h)*legX+Math.cos(c.h)*legZ)*c.speed*Math.sign(forward);
  if(speedToward>1 && (Math.abs(forward)-c.spec.L*.5)/speedToward<3.2)return false;
 }
 return true;
}
function crossingRoute(i,j,legX,legZ,dx,dz,far){
 const route={i,j,legX,legZ,dx,dz,axis:dx?'ew':'ns',waiting:true};
 // Opposing walkers keep right, within the two-metre clear width of each ramp.
 const x=i*CELL+legX*STREET_DESIGN.crossing-dz*.47,z=j*CELL+legZ*STREET_DESIGN.crossing+dx*.47;
 const landing=crossingEdge(route)+.47;
 route.waitX=x-dx*landing;route.waitZ=z-dz*landing;
 route.x=dx?(dx>0?far.x0:far.x1):x;route.z=dz?(dz>0?far.z0:far.z1):z;
 return route;
}
function advanceCrossing(p,dt){
 const route=p.cross;
 const waitX=route.waitX??p.pos.x,waitZ=route.waitZ??p.pos.z;
 if(route.waiting && Math.hypot(waitX-p.pos.x,waitZ-p.pos.z)<.085 && pedestrianCanStart(p,route))route.waiting=false;
 const x=(route.waiting?waitX:route.x)-p.pos.x,z=(route.waiting?waitZ:route.z)-p.pos.z,d=Math.hypot(x,z);
 if(d<.02){if(!route.waiting)attachPed(p);return;}
 let stride=Math.min(d,p.spd*dt);
 for(const peer of peds){
  const other=peer.cross;
  if(peer===p || peer.dead || !other || other.dx!==route.dx || other.dz!==route.dz ||
   other.i!==route.i || other.j!==route.j || other.legX!==route.legX || other.legZ!==route.legZ)continue;
  const px=peer.pos.x-p.pos.x,pz=peer.pos.z-p.pos.z;
  const gap=(px*x+pz*z)/d;
  if(gap>0 && Math.abs(px*z-pz*x)/d<.63)stride=Math.min(stride,Math.max(0,gap-.75));
 }
 p.pos.x+=x/d*stride;p.pos.z+=z/d*stride;
}
function tryCrosswalk(p){
 if(p.cross)return;
 if(time<p.crossAfter)return;
 const {x,z}=p.pos,R=p.R,i=Math.floor(x/CELL),j=Math.floor(z/CELL);
 const sx=x<(R.x0+R.x1)/2?-1:1,sz=z<(R.z0+R.z1)/2?-1:1;
 const ni=i+Number(sx>0),nj=j+Number(sz>0),ox=x-ni*CELL,oz=z-nj*CELL;
 const acrossX=Math.abs(Math.abs(oz)-STREET_DESIGN.crossing)<.42 && Math.abs(ox)<HALF+2.45;
 const acrossZ=Math.abs(Math.abs(ox)-STREET_DESIGN.crossing)<.42 && Math.abs(oz)<HALF+2.45;
 if(!acrossX && !acrossZ)return;
 p.crossAfter=time+6;
 const a=i+(acrossX?sx:0),b=j+(acrossX?0:sz);
 if(a<0 || b<0 || a>=N || b>=N || Math.random()>.46)return;
 if(blocks[a*N+b].omitted)return;
 const far=perim(blocks[a*N+b]);
 p.cross=crossingRoute(ni,nj,acrossX?0:-sx,acrossX?-sz:0,acrossX?sx:0,acrossX?0:sz,far);
}
function trafficEntrySpeed(c){
 const planned=planMovement(c.ai);
 const m=c.ai.movement=c.driver==='ai'?routeAroundQueue(c,planned):planned,speed=m.section.speed*.8*weather.trafficPace;
 if(c.driver==='ai'){m.autonomous=true;m.reviewAt=time+2.5;}
 const signal=m.rule==='signal' && phaseForGroup(signalGroup(...m.node),time)[m.axis].vehicle!=='G';
 if(signal || mustStop(m.rule,m.axis)){
  const room=Math.max(0,approachGap(c,m)-.65);
  return obstacleSpeed(c,Math.min(speed,Math.sqrt(4.6*weather.trafficPace*room),room*1.1),m);
 }
 return obstacleSpeed(c,speed,m);
}
function parkServiceVehicles(place,type,count){
 const block=blocks[cellKey(place.door.x,place.door.z)];
 const choices=[];
 for(const [axis,line,part,dx,dz] of [['ns',block.i,block.j,0,-1],['ns',block.i+1,block.j,0,1],
  ['ew',block.j,block.i,1,0],['ew',block.j+1,block.i,-1,0]]){
  const offset=parkingCenter(streetSection(axis,line,part),dz);
  if(offset==null)continue;
  for(const along of [25,32,39]){
   const x=(dx?part*CELL+along:line*CELL)-dz*offset,z=(dz?part*CELL+along:line*CELL)+dx*offset;
   if(!nearDriveway(x,z,3))choices.push({x,z,h:Math.atan2(dx,dz)});
  }
 }
 choices.sort((a,b)=>dist2(a,place.door)-dist2(b,place.door));
 const headings=new Set();
 while(count>0&&choices.length){
  const preferred=type==='police'?choices.findIndex(p=>!headings.has(p.h)):-1;
  const [p]=choices.splice(Math.max(0,preferred),1);
  if(cars.some(c=>dist2(c.pos,p)<6.4))continue;
  const car=spawnCar(type,p.x,p.z,p.h,null);car.keep=true;
  if(type==='police'){car.stationFleet=place;headings.add(p.h);}
  count--;
 }
}

function trafficPopulation(){
 return globalThis.DistrictTest?12:QUALITY.mobileAuto?28:QUALITY.level===2?62:QUALITY.level===1?46:32;
}

// Share the physics broad phase across all drivers. Only take the part of
// a live prop that could occupy the roadway, including toppled street lamps.
const propSectors=new Map(),noDebris=[];
let propScanAt=-Infinity;
function sectorOf(x,z){return Math.floor(x/32)*1024+Math.floor(z/32);}
function roadObstructions(x,z){
 if(typeof PROPS==='undefined'&&!globalThis.trafficBodies)return noDebris;
 if(time>=propScanAt&&time-propScanAt<.1)return propSectors.get(sectorOf(x,z))||noDebris;
 propScanAt=time;
 for(const list of propSectors.values())list.length=0;
 function index(b){
  if(!b?.collisionResponse)return;
  if(b.aabbNeedsUpdate)b.updateAABB();
  const {lowerBound:a,upperBound:d}=b.aabb;
  if(d.y-a.y<.16||d.x-a.x>64||d.z-a.z>64||!Number.isFinite(a.x+a.z+d.x+d.z))return;
  const o={pos:{x:(a.x+d.x)*.5,y:a.y,z:(a.z+d.z)*.5},top:d.y,
   spec:{W:d.x-a.x,L:d.z-a.z},h:0,speed:0};
  for(let i=Math.floor((a.x-40)/32);i<=Math.floor((d.x+40)/32);i++)
   for(let j=Math.floor((a.z-40)/32);j<=Math.floor((d.z+40)/32);j++){
    const k=i*1024+j;
    if(!propSectors.has(k))propSectors.set(k,[]);
    propSectors.get(k).push(o);
   }
 }
 if(typeof PROPS!=='undefined')for(const p of PROPS.active)if(!p.held)index(p.body);
 if(globalThis.trafficBodies)for(const b of globalThis.trafficBodies())index(b);
 return propSectors.get(sectorOf(x,z))||noDebris;
}
function clearTrafficSpawn(x,z){
 const y=groundY(x,z);
 for(const o of roadObstructions(x,z))if(o.top>y+.16&&o.pos.y<y+2&&
  Math.abs(x-o.pos.x)<3.2+o.spec.W/2&&Math.abs(z-o.pos.z)<3.2+o.spec.L/2)return false;
 return !peds.some(p=>!p.dead&&Math.abs(p.pos.y-y)<2&&Math.abs(x-p.pos.x)<3.6&&Math.abs(z-p.pos.z)<3.6);
}
function blockedRoute(c,m){
 if(m.ramp)return false;
 const end=m.points.at(-1);
 function covers(o){
  if(o===c||Math.abs(o.pos.y-c.pos.y)>1.5||Math.abs(o.speed)>1)return false;
  const dx=o.pos.x-end.x,dz=o.pos.z-end.z;
  if(Math.abs(dx)>CELL||Math.abs(dz)>CELL)return false;
  if(exitIsBlocked(c,m,o))return true;
  if(o.driver&&!o.dead)return false;
  if(m.points.some(p=>bodyInsideCar(o,{x:p.x,z:p.z,y:c.pos.y},c.spec.W*.54)))return true;
  const ahead=dx*m.ex+dz*m.ez;
  if(ahead<0||ahead>CELL-2*TURN_EXTENT)return false;
  const width=Math.abs(Math.sin(o.h)*m.ex+Math.cos(o.h)*m.ez)*o.spec.W+
   Math.abs(Math.sin(o.h)*m.ez-Math.cos(o.h)*m.ex)*o.spec.L;
  return Math.abs(dx*m.ez-dz*m.ex)<(width+c.spec.W)*.5+.2;
 }
 return cars.some(covers)||roadObstructions(end.x,end.z).some(covers);
}
// Pick another legal movement while still on the approach. Forced exits,
// emergency routes and cars already inside the conflict area are immutable.
function routeAroundQueue(c,m){
 if(!blockedRoute(c,m))return m;
 const {a,b}=c.ai;
 for(const n of neighbors(b)){
  if(n[0]===a[0]&&n[1]===a[1]||n[0]===m.exit[0]&&n[1]===m.exit[1])continue;
  const alt=planMovement(c.ai,n,false);
  if(Math.abs(alt.u-m.u)>.1||blockedRoute(c,alt))continue;
  return alt;
 }
 return m;
}
// A partial obstruction can be passed only if the whole swept corridor
// fits in the motor carriageway. Include following traffic in the adjacent
// lane so a slower vehicle cannot simply pull across a faster driver.
function passingLine(c,m,gap){
 if(m.committed||gap<1||!m.section.motorEdge||m.section===ROAD_SECTIONS.viaduct)return null;
 const {dx,dz,u}=m;
 const along=p=>(p.x-c.pos.x)*dx+(p.z-c.pos.z)*dz;
 const lateral=p=>(p.z-m.z)*dx-(p.x-m.x)*dz-u;
 const left=-u+c.spec.W/2+.17,right=m.section.motorEdge-u-c.spec.W/2-.17;
 let blocker=null,nearest=Infinity,offset=0,clear=0;
 function inspect(o){
  if(o===c||o.driver&&!o.dead&&o.driver!=='player'&&!(o.queuedFor>6&&o.ai?.movement&&!o.ai.movement.committed&&approachGap(o,o.ai.movement)>9)||Math.abs(o.pos.y-c.pos.y)>1.5||Math.abs(o.speed)>.6)return;
  const ahead=along(o.pos),side=lateral(o.pos);
  if(ahead>Math.min(21,gap-1)||ahead< -7||Math.abs(side)>4.8||ahead>=nearest)return;
  const cos=Math.abs(Math.sin(o.h)*dx+Math.cos(o.h)*dz),sin=Math.abs(Math.sin(o.h)*dz-Math.cos(o.h)*dx);
  const room=(o.spec.W*cos+o.spec.L*sin+c.spec.W)*.5+.48;
  const half=(o.spec.L*cos+o.spec.W*sin+c.spec.L)*.5;
  if(Math.abs(side)>room-.2||ahead< -half-.4)return;
  const choices=[side-room,side+room].filter(v=>v>=left&&v<=right).sort((a,b)=>Math.abs(a)-Math.abs(b));
  if(!choices.length)return;
  blocker=o;nearest=ahead;offset=choices[0];clear=half;
 }
 for(const o of cars)inspect(o);
 for(const o of roadObstructions(c.pos.x,c.pos.z))inspect(o);
 if(!blocker)return null;
 const low=Math.min(offset,0)-c.spec.W*.5-.29,high=Math.max(offset,0)+c.spec.W*.5+.29;
 function occupied(o){
  if(o===blocker||o===c||Math.abs(o.pos.y-c.pos.y)>1.5)return false;
  const ahead=along(o.pos);
  if(ahead< -6-Math.abs(o.speed||0)*1.6||ahead>nearest+clear+6)return false;
  if(ahead< -5&&o.ai?.movement?.u===u&&o.ai.movement.dx===dx&&o.ai.movement.dz===dz)return false;
  const width=o.spec?(Math.abs(Math.sin(o.h)*dx+Math.cos(o.h)*dz)*o.spec.W+
   Math.abs(Math.sin(o.h)*dz-Math.cos(o.h)*dx)*o.spec.L)*.5:.57;
  const side=lateral(o.pos);
  return side+width>low&&side-width<high;
 }
 const rider=globalThis.CycleRide?.current;
 if(cars.some(occupied)||peds.some(occupied)||roadObstructions(c.pos.x,c.pos.z).some(occupied)||
    !player.car&&occupied(player)||rider&&occupied(rider))return null;
 // A late lane change with the front corner already against the obstacle
 // would cut through it. Hold there for clearance instead.
 if(nearest<clear+1+Math.abs(lateral(c.pos)-offset)*1.6&&Math.abs(lateral(c.pos)-offset)>.42)return null;
 return {blocker,offset};
}
