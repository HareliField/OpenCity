/* Review street only. Sweep the rolling envelope of the tyre down its
 * strut. A centre ray can clear a hole while a shoulder still rests on
 * its rim. All lengths here, including the signed clearances, are metres. */
globalThis.VerveTyreContact=(()=>{
 const V=CANNON.Vec3,{min,max,sqrt,abs}=Math;
 const records=new WeakMap();
 // Outer rings of the Coastal Coupe (rain grooves bridged) and the shared
 // lathed tyre. Rotation between spokes cannot change rolling radius.
 const coupe=[[-.111,.271],[-.108,.307],[-.092,.333],[-.077,.343],[-.047,.345],
  [.047,.345],[.077,.343],[.096,.333],[.109,.313],[.115,.287]];
 const stock=[[-.118,.302],[-.115,.315],[-.091,.332],[-.06,.335],[.06,.335],[.091,.332],[.115,.315],[.118,.302]];
 function profile(w,s,far){
  if(s.type==='sport'&&!far){
   if(w.chassisConnectionPointLocal.z>0)return coupe;
   return coupe.slice().reverse().map(([x,r])=>[-x,r]);
  }
  return stock.map(([x,r])=>[x*(s.tyreWidth/.236||s.wr/.335),r*s.wr/.335]);
 }
 function nearby(road,p){
  for(const tile of road.tiles)if(tile.active)for(const site of tile.islands){
   if(abs(p.x-site.x)<1.58&&abs(p.z-site.z)<1.58)return true;
  }
  for(const {b} of road.fragments.pieces)
   if(abs(p.x-b.position.x)<.64&&abs(p.z-b.position.z)<.64)return true;
  return false;
 }

 // Local coordinates at the strut mount: x along the steered axle, y
 // down, z forward. On a straight generator of the tread, the first
 // allowable hub length at a point is y - sqrt(r(x)^2 - z^2). On a
 // triangle it suffices to test its edges plus the cuts at the profile
 // rings: inside each strip the cone has a straight line to a boundary.
 const axle=new V(),forward=new V(),point=new V(),normal=new V(),velocity=new V();
 const vertices=[],left=new V(),right=new V(),clip0=new V(),clip1=new V();
 let origin,down,rings,radius,best;
 function vertex(i,x,y,z){
  const v=vertices[i]??=new V();
  x-=origin.x;y-=origin.y;z-=origin.z;
  v.set(x*axle.x+y*axle.y+z*axle.z,x*down.x+y*down.y+z*down.z,x*forward.x+y*forward.y+z*forward.z);
  return v;
 }
 function candidate(x,y,z,r){
  const rr=r*r-z*z;
  if(rr<0)return;
  const span=sqrt(rr),length=y-span;
  if(length>=best.length)return;
  best.length=length;best.x=x;best.y=y;best.z=z;best.span=span;
 }
 function segment(a,b,r,s){
  candidate(a.x,a.y,a.z,r);
  candidate(b.x,b.y,b.z,s);
  const dr=s-r,dz=b.z-a.z,dy=b.y-a.y;
  // Stationary point of y(t) - sqrt(A t² + 2 B t + C).
  const A=dr*dr-dz*dz,B=r*dr-a.z*dz,D=dy*dy-A;
  if(D<=0)return;
  let t;
  if(abs(A)>1e-14)t=(dy*abs(r*dz-a.z*dr)/sqrt(D)-B)/A;
  else{
   if(dy*B<=0)return;
   t=(B*B/(dy*dy)-r*r+a.z*a.z)/(2*B);
  }
  if(t>0&&t<1)candidate(a.x+(b.x-a.x)*t,a.y+dy*t,a.z+dz*t,r+dr*t);
 }
 function edge(a,b,start,end){
  const dx=b.x-a.x;
  if(dx<1e-12){
   if(a.x<rings[0][0]||a.x>rings[rings.length-1][0])return;
   let i=start;
   while(rings[i][0]<a.x)i++;
   const [x,r]=rings[i-1],[u,s]=rings[i],d=r+(s-r)*(a.x-x)/(u-x);
   segment(a,b,d,d);return;
  }
  for(let i=start;i<=end;i++){
   const l=rings[i-1],r=rings[i],x=max(a.x,l[0]),u=min(b.x,r[0]);
   if(x>u)continue;
   a.lerp(b,(x-a.x)/dx,clip0);a.lerp(b,(u-a.x)/dx,clip1);
   const slope=(r[1]-l[1])/(r[0]-l[0]);
   segment(clip0,clip1,l[1]+(x-l[0])*slope,l[1]+(u-l[0])*slope);
  }
 }
 function face(a,b,c){
  if(a.x>b.x){const v=b;b=a;a=v;}
  if(b.x>c.x){const v=c;c=b;b=v;}
  if(a.x>b.x){const v=b;b=a;a=v;}
  if(c.x<rings[0][0]||a.x>rings[rings.length-1][0])return;
  const z=max(0,min(a.z,b.z,c.z),-max(a.z,b.z,c.z));
  if(z>=radius||min(a.y,b.y,c.y)-sqrt(radius*radius-z*z)>=best.length)return;
  let i=1;
  while(rings[i][0]<a.x)i++;
  let j=i;
  while(j<rings.length-1&&rings[j][0]<c.x)j++;
  edge(a,b,i,j);edge(a,c,i,j);edge(b,c,i,j);
  if(c.x-a.x<1e-12)return;
  for(let k=i-1;k<=j;k++){
   const [x,r]=rings[k];
   if(x<a.x||x>c.x)continue;
   a.lerp(c,(x-a.x)/(c.x-a.x),left);
   if(x===b.x)right.copy(b);
   else if(x<b.x)b.lerp(a,(x-b.x)/(a.x-b.x),right);
   else b.lerp(c,(x-b.x)/(c.x-b.x),right);
   segment(left,right,r,r);
  }
 }
 function pavement(tile,x,z,rx,rz){
  const {b,grid:g}=tile,h=g.spacing;
  const l=max(0,Math.floor((x-rx-b.x0)/h)),r=min(g.nx,Math.ceil((x+rx-b.x0)/h));
  const a=max(0,Math.floor((b.z1-z-rz)/h)),e=min(g.nz,Math.ceil((b.z1-z+rz)/h));
  if(l>=r||a>=e)return;
  const length=best.length,n=e-a+1;
  for(let i=l;i<=r;i++)for(let j=a;j<=e;j++){
   const k=(i-l)*n+j-a;
   vertex(k,b.x0+i*h,g.heights[i*g.column+j],b.z1-j*h);
   if(i>l&&j>a){
    face(vertices[k-n-1],vertices[k-1],vertices[k-n]);
    face(vertices[k],vertices[k-n],vertices[k-1]);
   }
  }
  if(best.length<length)best.body=g.body?.world?g.body:STREETS_PHYS.bodies.get(tile.tile);
 }
 const chipPose=new CANNON.Quaternion(),centre=new V();
 function fragments(pieces,x,z,rx,rz,t){
  for(let k=0;k<pieces.length;k++){
   const {p,b}=pieces[k];
   b.previousPosition.lerp(b.position,t,centre);
   const v=centre;
   if(abs(v.x-x)>rx+b.boundingRadius||abs(v.z-z)>rz+b.boundingRadius)continue;
   const q=t===1?b.quaternion:b.previousQuaternion.slerp(b.quaternion,t,chipPose);
   for(let i=0;i<p.all.length;i++){
    q.vmult(b.shapes[0].vertices[i],point);point.vadd(v,point);
    vertex(i,point.x,point.y,point.z);
   }
   const length=best.length;
   for(const f of p.faces)for(let i=2;i<f.length;i++)
    face(vertices[f[0]],vertices[f[i-1]],vertices[f[i]]);
   if(best.length<length){best.body=b;best.piece=k;}
  }
 }
 function support(road,w,car,rec){
  origin=w.chassisConnectionPointWorld;down=w.directionWorld;
  axle.set(Math.sin(w.steering),0,Math.cos(w.steering));
  car.vectorToWorldFrame(axle,axle);
  return envelope(road,w,rec);
 }
 function envelope(road,w,rec,t=1){
  rings=rec.rings;radius=w.radius;
  down.cross(axle,forward);
  const mid=w.suspensionRestLength-w.maxSuspensionTravel*.5;
  const x=origin.x+down.x*mid,z=origin.z+down.z*mid;
  const width=max(-rings[0][0],rings[rings.length-1][0]);
  const extent=k=>abs(axle[k])*width+abs(forward[k])*radius+abs(down[k])*(radius+w.maxSuspensionTravel*.5);
  const rx=extent('x'),rz=extent('z');
  best=rec.road;best.length=Infinity;
  for(const tile of road.tiles)pavement(tile,x,z,rx,rz);
  best=rec.plate;best.length=Infinity;
  fragments(road.fragments.pieces,x,z,rx,rz,t);
  best=rec.road.length<=rec.plate.length?rec.road:rec.plate;
  return best;
 }
 // Traverse fast steps at the scale of a road cell. A high intermediate
 // point limits the subsequent rebound, even if the tread clears it by
 // the end of the step. Only the endpoint can supply a current witness.
 const mount=new V(),axis=new V(),strut=new V();
 function reachAtEnd(road,v,w,rec,dt){
  const p=w.chassisConnectionPointWorld;
  if(!dt){
   rec.start.copy(p);rec.down.copy(w.directionWorld);
   rec.axle.set(Math.sin(w.steering),0,Math.cos(w.steering));
   v.chassisBody.vectorToWorldFrame(rec.axle,rec.axle);
   return rec.length;
  }
  const pair=v.wheelInfos[v.wheelInfos.indexOf(w)^1];
  // Unloaded strut against the rebound damper and anti-roll bar.
  // Estimate the differential rate relative to the existing spring.
  const bar=1.1,free=(w.suspensionRestLength+bar*pair.suspensionLength)/(1+bar);
  const n=min(8,max(1,Math.ceil(p.distanceTo(rec.start)/.05)));
  const decay=Math.exp(-dt*w.suspensionStiffness*(1+bar)/(n*w.dampingRelaxation));
  let reach=rec.length;
  rec.substeps=n;
  if(n>1){
   axis.set(Math.sin(w.steering),0,Math.cos(w.steering));
   v.chassisBody.vectorToWorldFrame(axis,axis);
   for(let j=1;j<n;j++){
    const t=j/n;
    rec.start.lerp(p,t,mount);origin=mount;
    rec.down.lerp(w.directionWorld,t,strut);strut.normalize();down=strut;
    rec.axle.lerp(axis,t,axle);axle.normalize();
    reach=min(free+(reach-free)*decay,envelope(road,w,rec,t).length);
   }
  }
  return free+(reach-free)*decay;
 }
 // The last centimetres of compression engage the bump stop. Resolve
 // closing motion beyond the remaining travel at the bearing point.
 // A small part of the existing mass (3% per corner, an estimate) is
 // unsprung. Its change of direction on a lip costs forward momentum.
 // The impulse never drives a separating contact or adds restitution.
 const arm=new V(),moment=new V(),impulse=new V(),spin=new V();
 function inverseMass(body,at,dir){
  at.cross(dir,moment);
  body.invInertiaWorld.vmult(moment,impulse);
  return body.invMass+moment.dot(impulse);
 }
 function bump(car,w,rec,dt){
  const closing=-normal.dot(velocity);
  if(closing<=0)return;
  const cos=-normal.dot(down),incoming=closing+rec.rate*cos;
  const sag=9.81/(4*w.suspensionStiffness);
  // Coastal Coupe wheelhouse radius .393 m, rolling radius .345 m.
  const travel=car.car?.type==='sport'?.048:w.maxSuspensionTravel;
  const remaining=max(0,w.suspensionLength-w.suspensionRestLength+sag+travel);
  point.vsub(car.position,arm);
  const inv=inverseMass(car,arm,normal);
  const stop=max(0,closing-cos*remaining/dt)/inv;
  const inertia=min(closing/inv,max(0,incoming)*.03*car.mass);
  rec.impact=max(stop,inertia);
  if(rec.impact>0){
   normal.scale(rec.impact,impulse);car.applyImpulse(impulse,arm);
  }
 }
 // Project the relative speed of the actual rolling tread onto the
 // leading corner of the plate. Resist slip under load up to Coulomb
 // friction. A small body already supported by the pavement transmits
 // normal load through its base. Limit downward travel before the next
 // rigid solve to avoid driving through the thin heightfield.
 function strike(road,car,w,h,rec){
  const b=h.body;
  point.vsub(b.position,arm);
  b.getVelocityAtWorldPoint(point,left);
  velocity.vsub(left,velocity);
  velocity.addScaledVector(rec.rate,down,velocity);
  down.scale(h.span,spin);spin.addScaledVector(h.z,forward,spin);
  axle.cross(spin,left);
  velocity.addScaledVector(w.deltaRotation/PHYS_DT,left,velocity);
  const approach=-normal.dot(velocity);
  velocity.addScaledVector(approach,normal,velocity);
  const slip=velocity.normalize();
  const j=max(0,approach)/inverseMass(b,arm,normal);
  const drag=min(.58*max(j,w.suspensionForce*PHYS_DT),slip/inverseMass(b,arm,velocity));
  normal.scale(-j,impulse);impulse.addScaledVector(drag,velocity,impulse);
  let gap=Infinity;
  for(const v of b.shapes[0].vertices){
   b.pointToWorldFrame(v,left);
   const y=road.height(left.x,left.z);
   if(y!=null)gap=min(gap,left.y-y);
  }
  impulse.y=max(impulse.y,-(max(0,gap)+.001)*b.mass/PHYS_DT);
  const size=impulse.length();
  if(size<.001*b.mass)return;
  rec.slip=slip;rec.kick=size;
  b.applyImpulse(impulse,arm);
  impulse.negate(impulse);point.vsub(car.position,arm);car.applyImpulse(impulse,arm);
 }
 function witness(h){
  point.copy(origin);
  point.addScaledVector(h.x,axle,point);point.addScaledVector(h.y,down,point);point.addScaledVector(h.z,forward,point);
  return {x:point.x,y:point.y,z:point.z};
 }
 function solve(road,v,w,dt){
  const car=v.chassisBody,p=w.chassisConnectionPointWorld,d=w.directionWorld,hit=w.raycastResult;
  let rec=records.get(w);
  if(d.y>-.85||!nearby(road,p)||road.height(p.x,p.z)===null||
     hit.body&&!road.tiles.some(t=>t.grid.body===hit.body||STREETS_PHYS.bodies.get(t.tile)===hit.body)&&
      !road.fragments.pieces.some(o=>o.b===hit.body)){
   if(rec)records.delete(w);
   return;
  }
  const far=!!car.car?.hero?.far;
  if(!rec||rec.far!==far){
   rec={rings:profile(w,v.spec,far),far,rate:0,impact:0,road:{},plate:{},length:w.suspensionLength,
    start:p.clone(),down:d.clone(),axle:new V()};
   records.set(w,rec);
  }
  const reach=reachAtEnd(road,v,w,rec,dt),h=support(road,w,car,rec);
  if(!Number.isFinite(h.length)||!h.body?.world){records.delete(w);return;}
  const rest=w.suspensionRestLength;
  const before=rec.length;
  if(dt){
   rec.impact=0;
   // Cannon's coast brake can zero spin during an unloaded tick.
   // Preserve free rolling through the gap until the driver brakes.
   const u=car.car?.controls;
   if(rec.freeSpin&&u&&u.brakePedal<.02&&!u.handbrake){
    w.deltaRotation=rec.freeSpin*Math.exp(-.4*dt);
    w.rotation=w.previousSpin+w.deltaRotation;
   }
  }
  w.isInContact=h.length<=reach+.0002;
  if(dt)rec.freeSpin=w.isInContact?0:w.deltaRotation;
  rec.length=w.suspensionLength=max(rest-w.maxSuspensionTravel,w.isInContact?h.length:reach);
  rec.h=h;
  hit.reset();
  if(!w.isInContact){
   if(dt)rec.rate=(rec.length-before)/dt;
   w.suspensionRelativeVelocity=0;w.clippedInvContactDotSuspension=1;
   d.negate(hit.hitNormalWorld);return -1;
  }
  witness(h);
  // A sharp corner can supply several normals. Use the rolling tangent
  // at the bearing point, retaining crossfall through the strut frame.
  d.scale(-h.span,normal);normal.addScaledVector(-h.z,forward,normal);normal.normalize();
  hit.set(p,point,normal,point,h.body.shapes[0],h.body,h.length+w.radius);hit.hasHit=true;
  w.clippedInvContactDotSuspension=1/max(.35,-normal.dot(d));
  car.getVelocityAtWorldPoint(point,velocity);
  w.suspensionRelativeVelocity=normal.dot(velocity)*w.clippedInvContactDotSuspension;
  if(dt){
   if(h===rec.road)bump(car,w,rec,dt);
   rec.rate=(rec.length-before)/dt;
  }else if(h===rec.plate){
   rec.kick=rec.slip=0;
   strike(road,car,w,h,rec);
   const p=trace?.plates[h.piece];
   if(p){
    p.peakSlip=max(p.peakSlip,rec.slip);p.peakImpulse=max(p.peakImpulse,rec.kick);p.impulse+=rec.kick;
   }
  }
  return hit.distance;
 }
 // Opt in after settling the scene. Retain just three recent heights,
 // first and peak witnesses and one row per wheel and loose plate.
 let trace=null;
 const xyz=v=>({x:v.x,y:v.y,z:v.z});
 function reset(){
  const wheels=Array.from({length:4},(_,wheel)=>({wheel,ticks:0,road:0,air:0,fragment:0,reverse:0,
   peakLift:0,peakDrop:0,peakLift3:0,maxGap:0,penetration:0,peakForce:0,peakImpact:0,
   compression:0,sweeps:0,recent:[]}));
  trace={ticks:0,dt:PHYS_DT,wheels,plates:[]};
 }
 function sample(car,i,w,r){
  const {wheels,plates,ticks}=trace;
  const data=wheels[i];
  const h=r.h,hub=w.chassisConnectionPointWorld.addScaledVector(r.length,w.directionWorld);
  const past=data.recent;
  if(data.lastTick!==ticks-1)past.length=0;
  if(past.length){
   const dy=hub.y-past[past.length-1];
   if(dy>data.peakLift){
    data.peakLift=dy;data.peak={tick:ticks,...report(w)};
   }
   data.peakDrop=max(data.peakDrop,-dy);
   if(past.length===3)data.peakLift3=max(data.peakLift3,hub.y-past.shift());
  }
  data.lastTick=ticks;data.ticks++;past.push(hub.y);
  data.sweeps+=r.substeps-1;
  data.compression=max(data.compression,w.suspensionRestLength-9.81/(4*w.suspensionStiffness)-r.length);
  data.peakForce=max(data.peakForce,w.suspensionForce);
  data.peakImpact=max(data.peakImpact,r.impact);
  data.maxGap=max(data.maxGap,h.length-r.length);
  data.penetration=max(data.penetration,r.length-h.length);
  if(!w.raycastResult.body){data.air++;return;}
  if(car.body.velocity.dot(forward)<-.12)data.reverse++;
  if(h===r.road){data.road++;return;}
  data.fragment++;
  const p=plates[h.piece];
  if(!p)return;
  if(!p.ticks){
   p.first={tick:ticks,wheel:i,...xyz(w.raycastResult.hitPointWorld)};
   p.start=xyz(h.body.position);
  }
  p.ticks++;p.wheels|=1<<i;
 }
 function track(road){
  trace.ticks++;
  for(const [i,{b}] of road.fragments.pieces.entries()){
   const p=trace.plates[i]??={piece:i,wheels:0,ticks:0,peakSpeed:0,peakSpin:0,peakTravel:0,
    travel:0,peakSlip:0,peakImpulse:0,impulse:0};
   if(!p.start)continue;
   p.travel=b.position.distanceTo(p.start);p.peakTravel=max(p.peakTravel,p.travel);
   p.peakSpeed=max(p.peakSpeed,b.velocity.length());p.peakSpin=max(p.peakSpin,b.angularVelocity.length());
  }
 }
 const evidence=()=>trace&&JSON.parse(JSON.stringify(trace));
 function finish(road,cars,dt){
  if(trace)track(road);
  for(const car of cars)for(const w of car.veh.wheelInfos){
   if(car.body.sleepState===CANNON.Body.SLEEPING){
    // First fracture replaces an intact body. Its old, sleeping contacts
    // must be sampled again even if no chip happens to strike the car.
    if(w.raycastResult.body&&!w.raycastResult.body.world&&
       (records.has(w)||nearby(road,w.chassisConnectionPointWorld)))car.body.wakeUp();
    continue;
   }
   if(records.has(w)){
    car.veh.updateWheelTransformWorld(w);
    solve(road,car.veh,w,dt);
    const r=records.get(w);
    if(trace&&r&&car.driver==='player')sample(car,car.veh.wheelInfos.indexOf(w),w,r);
   }
  }
 }
 function report(w){
  const r=records.get(w);
  if(!r)return null;
  const {length,h}=r,hit=w.raycastResult,touching=!!hit.body,p=hit.hitPointWorld;
  const hub=w.chassisConnectionPointWorld.addScaledVector(length,w.directionWorld);
  const gap=h.length-length;
  return {touching,kind:touching?h===r.road?'road':'fragment':null,piece:touching?h.piece??null:null,
   x:touching?p.x:null,y:touching?p.y:null,z:touching?p.z:null,hub:{x:hub.x,y:hub.y,z:hub.z},gap,
   roadGap:r.road.length-length,fragmentGap:Number.isFinite(r.plate.length)?r.plate.length-length:null,
   penetration:max(0,-gap),force:w.suspensionForce};
 }
 // Independent of the saved contact: re-project the rolling envelope
 // from the wheel pose handed to heroWheel, after updateWheelTransform.
 function measure(w){
  const road=globalThis.VerveSite?.ground?.road,r=records.get(w);
  if(!road||!r)return null;
  const t=w.worldTransform,check={rings:r.rings,road:{},plate:{}};
  down=w.directionWorld;origin=t.position.addScaledVector(-w.suspensionLength,down);
  t.vectorToWorldFrame(w.axleLocal,axle);
  const h=envelope(road,w,check),gap=h.length-w.suspensionLength;
  if(!Number.isFinite(gap))return null;
  return {gap,penetration:max(0,-gap),roadGap:check.road.length-w.suspensionLength,
   fragmentGap:Number.isFinite(check.plate.length)?check.plate.length-w.suspensionLength:null,
   road:Number.isFinite(check.road.length)?witness(check.road):null,fragment:Number.isFinite(check.plate.length)?
    {...witness(check.plate),piece:check.plate.piece}:null};
 }
 return {solve,finish,report,measure,reset,evidence};
})();
