/* Fixed-step rigid bodies and suspension. Distances are in metres. */
const PH={w:null,cars:[],hits:[],mat:{},accumulator:0};
const CV=CANNON.Vec3;
const PHYS_DT=1/90;
const PHYS_GROUP={world:1,car:2,prop:4,ragdoll:8};
const _forward=new CV(),_up=new CV(),_velocity=new CV();
const LOCAL_FORWARD=new CV(-1,0,0),LOCAL_UP=new CV(0,1,0);

class StreetBroadphase extends CANNON.SAPBroadphase {
 nextDynamic=[];
 moving=[];
 rightEdge=[];
 // A foundation slab may span the entire level. It must stay queryable
 // without forcing every ray to visit everything to its right.
 chunkEnd=[];
 wheelQueries=false;
 wheelRegion=new CANNON.AABB();
 wheelCandidates=[];
 wheelValid=false;

 // Use the same filter for the ordinary narrowphase candidates and sweeps.
 needBroadphaseCollision(a,b){
  if((a.shoreBoundary||b.shoreBoundary)&&globalThis.CoastalFloat?.passBarrier(a.shoreBoundary?b:a))return false;
  return super.needBroadphaseCollision(a,b);
 }

 firstOverlap(left){
  let l=0,u=this.axisList.length;
  while(l<u){const mid=(l+u)>>1;if(this.rightEdge[mid]<left)l=mid+1;else u=mid;}
  return l;
 }

 aabbQuery(world,box,result=[]){
  // Only the suspension rays run between collisionPairs and integration, while
  // the sorted bounds are current. Other callers may have moved or added bodies.
  const bodies=this.axisList;
  const plane=PH.ground?.world===world;
  if(!this.wheelQueries||this.dirty||(plane&&bodies[0]!==PH.ground))
   return super.aabbQuery(world,box,result);
  // Wheel origins on the same car are a few metres apart. Collect one
  // padded set in SAP order, then test the exact box for every individual
  // ray. A different car, a long query or the next tick can refill it.
  const region=this.wheelRegion,list=this.wheelCandidates;
  if(!this.wheelValid||!region.contains(box)){
   this.wheelValid=true;
   list.length=0;
   const a=box.lowerBound,b=box.upperBound;
   region.lowerBound.set(a.x-5,a.y-1,a.z-5);
   region.upperBound.set(b.x+5,b.y+1,b.z+5);
   const axis=['x','y','z'][this.axisIndex],end=region.upperBound[axis];
   // installWorksPhysics replaces the initial plane with finite bodies.
   // In that case index zero is real terrain and participates normally.
   if(plane&&PH.ground.aabb.overlaps(region))list.push(PH.ground);
   const left=region.lowerBound[axis];
   for(let i=Math.max(plane?1:0,this.firstOverlap(left));i<bodies.length;i++){
    if(!(i&15)&&this.chunkEnd[i>>4]<left){i+=15;continue;}
    const body=bodies[i],bounds=body.aabb;
    if(bounds.lowerBound[axis]>end)break;
    if(bounds.upperBound[axis]>=left&&bounds.overlaps(region))list.push(body);
   }
  }
  for(let i=0;i<list.length;i++)if(list[i].aabb.overlaps(box))result.push(list[i]);
  return result;
 }

 collisionPairs(world,pairsA,pairsB){
  // Poses and streamed bodies can change since the last wheel raycast.
  this.wheelValid=false;this.sortList();this.dirty=false;
  const bodies=this.axisList,nextDynamic=this.nextDynamic;
  const axis=['x','y','z'][this.axisIndex];
  this.moving.length=0;
  let right=-Infinity,chunk=-Infinity;
  const {STATIC,DYNAMIC,SLEEPING}=CANNON.Body;
  // Doors, lifts and other scenery are positioned by the city. Only a dynamic body can respond to their contacts.
  nextDynamic[bodies.length]=bodies.length;
  for(let i=bodies.length-1;i>=0;i--){
   nextDynamic[i]=bodies[i].type===DYNAMIC?i:nextDynamic[i+1];
  }
  for(let i=0;i<bodies.length;i++){
   const a=bodies[i],end=a.aabb.upperBound[axis];
   const dynamic=a.type===DYNAMIC;
   // A sleeping dynamic may be woken by a collision during this very solve.
   if(dynamic||a.type!==STATIC&&a.sleepState!==SLEEPING)this.moving.push(a);
   // Prefix maximum permits a binary search even for long, overlapping compounds.
   if(!(i&15))chunk=-Infinity;
   if(a!==PH.ground){
    if(end>right)right=end;
    if(end>chunk)chunk=end;
   }
   if((i&15)===15||i===bodies.length-1)this.chunkEnd[i>>4]=chunk;
   this.rightEdge[i]=right;
   for(let j=dynamic?i+1:nextDynamic[i+1];j<bodies.length;j=dynamic?j+1:nextDynamic[j+1]){
    const b=bodies[j];
    // The list is sorted by AABB start. Flat, long terrain tiles have large bounding spheres.
    if(b.aabb.lowerBound[axis]>end)break;
    if(!a.aabb.overlaps(b.aabb)||!this.needBroadphaseCollision(a,b))continue;
    pairsA.push(a);pairsB.push(b);
   }
  }
 }
}

// Cast the actual children of compounds. Sweeping their enclosing boxes would seal
// gaps between posts, doorways and the truck's open cargo bay.
const contactAxes=[new CV(1,0,0),new CV(0,1,0),new CV(0,0,1)];
function contactShape(b,i,q=b.previousQuaternion,position=b.previousPosition){
 const shape=b.shapes[i];
 const center=q.vmult(b.shapeOffsets[i]),rotation=q.mult(b.shapeOrientations[i]);
 center.vadd(position,center);
 return contactPart(shape,center,rotation);
}
function contactPart(shape,center,rotation){
 const axes=shape.halfExtents?contactAxes:shape.uniqueAxes||shape.faceNormals||[];
 const normals=axes.map(n=>rotation.vmult(n));
 const edges=shape.halfExtents?normals:(shape.uniqueEdges||[]).map(n=>rotation.vmult(n));
 const points=shape.vertices?.map(v=>rotation.vmult(v));
 return {center,shape,normals,edges,points};
}
function contactExtent(part,axis){
 const h=part.shape.halfExtents;
 if(h){
  const [x,y,z]=part.normals;
  return h.x*Math.abs(x.dot(axis))+h.y*Math.abs(y.dot(axis))+h.z*Math.abs(z.dot(axis));
 }
 if(part.points){
  let max=-Infinity;
  for(const v of part.points)max=Math.max(max,v.dot(axis));
  return max;
 }
 return part.shape.radius;
}

// Time interval during which all face and edge projections overlap. A tiny
// overlap lets Cannon own the normal impulse, friction, wake-up and hit events
// at the next fixed tick. Never synthesize duplicate damage.
function contactInterval(a,b,travel,includeOverlap=false){
 const start=a.center.vsub(b.center);
 let enter=-Infinity,leave=1,gap=-Infinity,closing=0,depth=0;
 const neg=new CV(),normal=new CV(),entryNormal=new CV();
 function clip(n){
  const p=start.dot(n),v=travel.dot(n);
  n.negate(neg);
  const lo=-contactExtent(a,n)-contactExtent(b,neg)-p;
  const hi=contactExtent(a,neg)+contactExtent(b,n)-p;
  const length=n.length(),distance=Math.max(lo,-hi)/length;
  if(distance>gap){
   gap=distance;
   depth=(hi-lo)*.5/length;
   n.scale((lo>-hi?1:-1)/length,normal);
   closing=travel.dot(normal);
  }
  if(Math.abs(v)<1e-10)return lo<=0&&hi>=0;
  const arrival=(v>0?lo:hi)/v;
  if(arrival>enter){
   enter=arrival;
   n.scale(Math.sign(v)/length,entryNormal);
  }
  leave=Math.min(leave,(v>0?hi:lo)/v);
  return enter<=leave&&leave>=0;
 }
 for(const n of a.normals)if(!clip(n))return null;
 for(const n of b.normals)if(!clip(n))return null;
 const axis=new CV();
 for(const u of a.edges)for(const v of b.edges){
  u.cross(v,axis);
  if(axis.lengthSquared()>1e-12&&!clip(axis))return null;
 }
 if(!a.normals.length||!b.normals.length){
  // Refine spherical corners using the separating direction to the closest
  // point, instead of treating the expanded box as square at its edges.
  const box=a.normals.length?a:b;
  const h=box.shape.halfExtents;
  if(h||!box.normals.length)for(let i=0;i<10;i++){
   start.addScaledVector(Math.max(0,enter),travel,axis);
   if(h)for(const [k,n] of box.normals.entries()){
    const extent=k===0?h.x:k===1?h.y:h.z;
    axis.addScaledVector(-Math.max(-extent,Math.min(extent,n.dot(axis))),n,axis);
   }
   if(axis.normalize()<=(h?(a.shape.radius||b.shape.radius):a.shape.radius+b.shape.radius)+1e-8)break;
   if(!clip(axis))return null;
  }
 }
 // An off-centre impact can leave inward COM motion even after the impulse
 // spins the contact point away. Do not let that residual step cross the face.
 if(enter<0){
  if(includeOverlap)return {t:0,depth:-gap};
  return closing>Math.max(.005,depth*.4)?{t:0,normal,closing}:null;
 }
 if(enter>1)return null;
 return {t:Math.min((enter+leave)/2,enter+.0005/Math.max(.001,travel.length())),entryNormal};
}

function sweepRigidContacts(bp){
 const {moving,axisList:bodies}=bp;
 const axis=['x','y','z'][bp.axisIndex];
 let reach=0;
 for(const b of moving)reach=Math.max(reach,b.position.distanceSquared(b.previousPosition));
 // Lower than half the span of even the small loose fixtures and door panels.
 if(reach<.025**2)return;
 reach=Math.sqrt(reach);
 const stops=new Map(),offset=new CV();
 for(const a of moving){
  const delta=a.position.vsub(a.previousPosition);
  if(delta.lengthSquared()<.025**2||!a.collisionResponse)continue;
  if((a.prop||a.assembly)&&typeof sweepPropWalker==='function'){
   const hit=sweepPropWalker(a,delta);
   if(hit)stops.set(a,hit);
  }
  const lo=a.aabb.lowerBound,hi=a.aabb.upperBound;
  // The infinite ground plane is deliberately absent from the prefix index.
  const ground=PH.ground;
  if(a.type===CANNON.Body.DYNAMIC&&ground?.world&&ground.collisionResponse&&
     lo.y>0&&lo.y+delta.y<0&&bp.needBroadphaseCollision(a,ground)){
   const t=Math.min(1,(lo.y+.0005)/-delta.y);
   if(t<(stops.get(a)?.t??1))stops.set(a,{t});
  }
  const left=lo[axis]+Math.min(0,delta[axis])-reach,right=hi[axis]+Math.max(0,delta[axis])+reach;
  for(let k=bp.firstOverlap(left);k<bodies.length;k++){
   if(!(k&15)&&bp.chunkEnd[k>>4]<left){k+=15;continue;}
   const b=bodies[k],min=b.aabb.lowerBound,max=b.aabb.upperBound;
   if(min[axis]>right)break;
   if(a===b||!b.collisionResponse)continue;
   if(a.type!==CANNON.Body.DYNAMIC&&b.type!==CANNON.Body.DYNAMIC)continue;
   if(lo.x-reach*2>max.x||hi.x+reach*2<min.x||lo.z-reach*2>max.z||hi.z+reach*2<min.z||
      lo.y-reach*2>max.y||hi.y+reach*2<min.y)continue;
   if(!bp.needBroadphaseCollision(a,b))continue;
   const other=b.position.vsub(b.previousPosition),travel=delta.vsub(other);
   if(lo.x+Math.min(0,travel.x)>max.x||hi.x+Math.max(0,travel.x)<min.x||
      lo.y+Math.min(0,travel.y)>max.y||hi.y+Math.max(0,travel.y)<min.y||
      lo.z+Math.min(0,travel.z)>max.z||hi.z+Math.max(0,travel.z)<min.z)continue;
   if(a.id>b.id&&other.lengthSquared()>=.025**2)continue;
   for(let i=0;i<a.shapes.length;i++){
    const sa=a.shapes[i];
    if(!sa.collisionResponse||!(sa.halfExtents||sa.vertices||sa.radius))continue;
    const pa=contactShape(a,i);
    for(let j=0;j<b.shapes.length;j++){
     const sb=b.shapes[j];
     if(!sb.collisionResponse||!(sb.halfExtents||sb.vertices||sb.radius)||
       !(sa.collisionFilterMask&sb.collisionFilterGroup)||!(sb.collisionFilterMask&sa.collisionFilterGroup))continue;
     b.previousQuaternion.vmult(b.shapeOffsets[j],offset);
     offset.vadd(b.previousPosition,offset);
     if(pa.center.distanceSquared(offset)>(sa.boundingSphereRadius+sb.boundingSphereRadius+2*reach)**2)continue;
     const hit=contactInterval(pa,contactShape(b,j),travel);
     if(!hit)continue;
     const {t,normal,closing}=hit;
     for(const body of [a,b]){
      if(body.type!==CANNON.Body.DYNAMIC||t>=(stops.get(body)?.t??1))continue;
      const partner=body===a?b:a;
      const residual=normal?.scale((body===a?-1:1)*closing*body.invMass/(a.invMass+b.invMass));
      stops.set(body,{t,residual,follow:partner.type===CANNON.Body.KINEMATIC?(body===a?other:delta):null});
     }
    }
   }
  }
 }
 for(const [body,{t,follow,residual,walker}] of stops){
  if(walker){
   const speed=Math.max(0,body.velocity.dot(walker));
   body.position.addScaledVector(-(1-t)*speed*PHYS_DT,walker,body.position);
   body.velocity.addScaledVector(-speed,walker,body.velocity);
  }else if(residual){
   // Keep the tangential motion and spin. Split the remaining normal impulse by inverse mass.
   body.position.vadd(residual,body.position);
   body.velocity.addScaledVector(1/PHYS_DT,residual,body.velocity);
  }else{
   body.previousPosition.lerp(body.position,t,body.position);
   if(follow)body.position.addScaledVector(1-t,follow,body.position);
   body.previousQuaternion.slerp(body.quaternion,t,body.quaternion);
   body.updateInertiaWorld();
  }
  body.aabbNeedsUpdate=true;
 }
}

// Cannon's GSSolver walks world.bodies three times whenever any equation
// exists. Only equation endpoints can receive an impulse. Keep all equations
// in their original order, including joints, friction and newly woken bodies.
class CompactContactSolver extends CANNON.GSSolver {
 participants=new Set();
 subset={bodies:[]};
 solve(dt,world){
  const equations=this.equations;
  if(!equations.length||equations.length>=world.bodies.length)return super.solve(dt,world);
  const {participants,subset}=this;
  for(const eq of equations){
   participants.add(eq.bi);participants.add(eq.bj);
  }
  for(const b of participants)if(b.world===world)subset.bodies.push(b);
  participants.clear();
  // The full world and broadphase stay intact for casts and the swept pass.
  try{return super.solve(dt,subset);}
  finally{subset.bodies.length=0;}
 }
}

// Sleeping fixtures still participate in collision queries and remain in
// world.bodies. The integration list includes any relocated fixture and
// every dynamic body, even one woken midway through contact resolution.
function streetSteppingList(){
 const work=[];
 const {STATIC,SLEEPING}=CANNON.Body;
 return function(bodies){
  if(!this.allowSleep||this.subsystems.length)return bodies;
  let n=0;
  for(const b of bodies){
   if(b.type===STATIC&&b.sleepState===SLEEPING&&!b.aabbNeedsUpdate&&!b.wakeUpAfterNarrowphase&&
      b.position.x===b.previousPosition.x&&b.position.y===b.previousPosition.y&&b.position.z===b.previousPosition.z&&
      b.quaternion.x===b.previousQuaternion.x&&b.quaternion.y===b.previousQuaternion.y&&
      b.quaternion.z===b.previousQuaternion.z&&b.quaternion.w===b.previousQuaternion.w)continue;
   work[n++]=b;
  }
  work.length=n;
  return work;
 };
}

function physInit(){
 const solver=globalThis.CompactCity||globalThis.CityView?.full?new CompactContactSolver():undefined;
 const w=PH.w=new CANNON.World({broadphase:new StreetBroadphase(),solver});
 if(globalThis.CityView?.full)w.steppingList=streetSteppingList();
 w.gravity.set(0,-9.81,0);
 // Track actual contacts so streamed city geometry doesn't require clearing two dense matrices.
 w.collisionMatrix=new CANNON.ObjectCollisionMatrix();
 w.collisionMatrixPrevious=new CANNON.ObjectCollisionMatrix();
 w.allowSleep=true;
 w.solver.iterations=10;
 w.defaultContactMaterial.friction=.5;
 w.defaultContactMaterial.restitution=.04;
 for(const name of ['ground','concrete','sand','car','prop'])PH.mat[name]=new CANNON.Material(name);
 const {ground,concrete,sand,car,prop}=PH.mat;
 for(const [a,b,friction,restitution] of [
  [ground,car,.42,.05],[concrete,car,.5,.05],[sand,car,.68,.025],
  [car,car,.34,.09],[ground,prop,.58,.13],[concrete,prop,.65,.11],
  [sand,prop,.77,.04],[car,prop,.44,.10],[prop,prop,.52,.12]
 ])w.addContactMaterial(new CANNON.ContactMaterial(a,b,{friction,restitution}));
 const g=new CANNON.Body({mass:0,material:ground,collisionFilterGroup:PHYS_GROUP.world});
 g.addShape(new CANNON.Plane());
 g.quaternion.setFromEuler(-Math.PI/2,0,0);
 w.addBody(g);
 PH.ground=g;
 w.addEventListener('preStep',()=>{
  w.broadphase.wheelQueries=true;
  try{
   for(const c of PH.cars){
    if(c.body.sleepState===CANNON.Body.SLEEPING)continue;
    applyDrivingForces(c,w.dt);
    c.veh.updateVehicle(w.dt);
   }
  }finally{w.broadphase.wheelQueries=false;}
 });
}

function physBox(x0,x1,y0,y1,z0,z1,material=PH.mat.concrete){
 const b=new CANNON.Body({mass:0,material,collisionFilterGroup:PHYS_GROUP.world});
 b.addShape(new CANNON.Box(new CV((x1-x0)/2,(y1-y0)/2,(z1-z0)/2)));
 b.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
 PH.w.addBody(b);
 return b;
}

function physStep(dt){
 PH.accumulator=Math.min(PH.accumulator+dt,PHYS_DT*6);
 while(PH.accumulator+1e-9>=PHYS_DT){
  if(typeof moveLiftBodies==='function')moveLiftBodies(PHYS_DT);
  if(typeof animateDoorBodies==='function')animateDoorBodies(PHYS_DT);
  globalThis.QuayReview?.step(PHYS_DT,time-PH.accumulator+PHYS_DT);
  if(typeof updateFreightCranes==='function')updateFreightCranes(time-PH.accumulator+PHYS_DT,PHYS_DT);
  globalThis.Handling?.step(PHYS_DT);
  if(globalThis.CoastalFloat&&typeof time==='number')CoastalFloat.step(PHYS_DT,time-PH.accumulator+PHYS_DT);
  PH.w.step(PHYS_DT);
  sweepRigidContacts(PH.w.broadphase);
  // Cannon samples before integration. Refresh the broken-road contact
  // at the same final pose used for the wheels and their shadows.
  const road=globalThis.VerveSite?.ground?.road;
  if(road)globalThis.VerveTyreContact?.finish(road,PH.cars,PHYS_DT);
  globalThis.RoadReview?.Kerb?.finish();
  PH.accumulator=Math.max(0,PH.accumulator-PHYS_DT);
 }
}

class StreetVehicle extends CANNON.RaycastVehicle{
 constructor(body,spec){
  super({chassisBody:body,indexRightAxis:2,indexForwardAxis:0,indexUpAxis:1});
  this.spec=spec;
  this.parkingBrake=false;
 }
 castRay(wheel){
  const depth=super.castRay(wheel);
  const road=globalThis.VerveSite?.ground?.road;
  const tread=road&&globalThis.VerveTyreContact?.solve(road,this,wheel,0);
  if(tread!=null)return tread;
  if(!globalThis.VerveSite&&globalThis.RoadReview?.Kerb){
   const support=RoadReview.Kerb.cast(this,wheel);
   if(support!=null)return support;
  }
  // A slightly tilted centre ray can also graze the vertical wall of a
  // slot below the tread. That wall cannot carry the suspension load.
  if(!globalThis.VerveSite||depth>=0&&wheel.raycastResult.hitNormalWorld.y>0)return depth;
  const p=wheel.chassisConnectionPointWorld,v=wheel.directionWorld;
  if(v.y>=0)return depth;
  const t=-p.y/v.y;
  if(t<0||t>wheel.suspensionRestLength+wheel.radius)return depth;
  const dz=VerveSite.grateOffset(p.x+t*v.x,p.z+t*v.z);
  if(!dz)return depth;
  // Recast from within the tread onto the actual bar. Cannon resolves
  // the suspension and impulse at that hit. Loose objects keep the slots.
  const mount=wheel.chassisConnectionPointLocal;
  const patch=this.chassisBody.vectorToLocalFrame(new CV(0,0,dz));
  mount.vadd(patch,patch);
  wheel.chassisConnectionPointLocal=patch;
  try{return super.castRay(wheel);}
  finally{
   wheel.chassisConnectionPointLocal=mount;
   this.chassisBody.pointToWorldFrame(mount,p);
  }
 }
 updateFriction(dt){
  const wheels=this.wheelInfos;
  for(let i=0;i<wheels.length;i++){
   const wheel=wheels[i];
   const surface=wheel.raycastResult.body?.material;
   const contact=wheel.raycastResult.hitPointWorld;
   const exposed=contact.y>=weatherCover.heightAt(contact.x,contact.z)-.25;
   const film=globalThis.VerveSite&&wheel.raycastResult.body&&VerveSite.sample(contact.x,contact.z);
   if(film)globalThis.VerveSite.tread?.touch(wheel,contact,dt);
   const water=Math.max(exposed?weather.wetness:0,film?.wetness||0),snow=exposed?weather.snowCover:0;
   const traction=surface===PH.mat.sand?.58-.16*snow:surface===PH.mat.concrete?
    .92-.15*water-.45*snow:.88-.20*water-.49*snow;
   const rear=i>=2;
   const patch=wheel.raycastResult.body&&(globalThis.VerveSite?.ground?.wheel(wheel,contact)??
    globalThis.CoastalGround?.wheel(wheel,contact,surface===PH.mat.sand));
   wheel.rollingLoss=patch?.resistance;
   wheel.frictionSlip=(rear?this.spec.gripR:this.spec.gripF)*(patch?.traction??traction)*(rear&&this.parkingBrake?.43:1);
   wheel.suspensionForce=Math.min(wheel.suspensionForce,wheel.maxSuspensionForce);
   if(!wheel.raycastResult.body)continue;
   // The stock solver treats brake as an impulse. Limit both longitudinal inputs by tyre load.
   const limit=wheel.suspensionForce*wheel.frictionSlip;
   wheel.brake=Math.min(wheel.brake,limit*dt);
   wheel.engineForce=Math.max(-limit,Math.min(limit,wheel.engineForce));
  }
  super.updateFriction(dt);
 }
 updateVehicle(dt){
  for(const w of this.wheelInfos)w.previousSpin=w.rotation;
  super.updateVehicle(dt);
  this.chassisBody.vectorToWorldFrame(LOCAL_FORWARD,_forward);
  for(let i=0;i<this.wheelInfos.length;i++){
   const wheel=this.wheelInfos[i];
   if(!wheel.raycastResult.body)continue;
   this.chassisBody.getVelocityAtWorldPoint(wheel.raycastResult.hitPointWorld,_velocity);
   const rolling=_velocity.dot(_forward)/wheel.radius;
   const locked=this.parkingBrake&&i>=2;
   wheel.deltaRotation=rolling*dt*(locked?.07:1);
   wheel.rotation=wheel.previousSpin+wheel.deltaRotation;
  }
 }
}

function physCarAdd(c){
 const s=c.spec;
 if(c.body)return;
 const b=new CANNON.Body({mass:s.mass,material:PH.mat.car,collisionFilterGroup:PHYS_GROUP.car});
 const length=s.L/2-.09,width=s.W/2-.09,clear=s.gc+.07;
 // A lower sill and narrower cabin let contact height determine pitch and roll.
 if(s.chassisBoxes){
  for(const [x,y,z,L,H,W] of s.chassisBoxes)b.addShape(new CANNON.Box(new CV(L/2,H/2,W/2)),new CV(x,y-s.com,z));
 }else{
  b.addShape(new CANNON.Box(new CV(length,(s.hb-clear)/2,width)),new CV(0,(s.hb+clear)/2-s.com,0));
  const cabin=(s.L-s.hood-s.tr)*.39;
  b.addShape(new CANNON.Box(new CV(cabin,(s.r-s.hb)/2,width-.14)),
    new CV((s.hood-s.tr)/2,(s.r+s.hb)/2-s.com,0));
 }
 b.angularDamping=.27;
 b.linearDamping=.012;
 b.allowSleep=true;
 b.sleepSpeedLimit=.16;
 b.sleepTimeLimit=1.1;
 b.car=c;
 const v=new StreetVehicle(b,s);
 const sag=9.81/(4*s.k);
 const height=s.wr+s.rest-sag-s.com;
 const wheelRate=Math.sqrt(s.k)*.86;
 for(const [axle,side] of [[-1,1],[-1,-1],[1,1],[1,-1]]){
  v.addWheel({
   radius:s.wr,directionLocal:new CV(0,-1,0),axleLocal:new CV(0,0,1),
   chassisConnectionPointLocal:new CV(axle*s.wb,height,side*(s.W/2-.14)),
   isFrontWheel:axle<0,suspensionStiffness:s.k,suspensionRestLength:s.rest,
   dampingRelaxation:wheelRate,dampingCompression:wheelRate*.72,maxSuspensionForce:s.mass*8,
   rollInfluence:s.roll,maxSuspensionTravel:.23
  });
 }
 v.world=PH.w;
 c.body=b;
 if(c.type==='harborbox')updateCargoGate(c,c.serviceState?.CargoShutter?.phase||0);
 c.veh=v;
 c.controls={throttle:0,steer:0,handbrake:false,drivePedal:0,brakePedal:0,gear:1,interlock:false};
 b.addEventListener('collide',e=>{
  const contact=e.contact;
  const iv=contact.getImpactVelocityAlongNormal();
  if(iv<1.9)return;
  const self=contact.bi===b,r=self?contact.ri:contact.rj;
  PH.hits.push({
   car:c,other:e.body,iv,approachSpeed:b.velocity.dot(contact.ni)*(self?1:-1),
   otherApproach:-e.body.velocity.dot(contact.ni)*(self?1:-1),px:b.position.x+r.x,py:b.position.y+r.y,pz:b.position.z+r.z,
   nx:contact.ni.x*(self?1:-1),ny:contact.ni.y*(self?1:-1),nz:contact.ni.z*(self?1:-1)
  });
 });
}

function positionChassis(c,x,z,h,speed,referenceY=null){
 const b=c.body;
 const y=typeof groundY==='function'?groundY(x,z,referenceY):0;
 b.position.set(x,c.spec.com+y+.018,z);
 b.quaternion.setFromEuler(0,h+Math.PI/2,0);
 b.velocity.set(Math.sin(h)*speed,0,Math.cos(h)*speed);
 b.angularVelocity.set(0,0,0);
 b.force.set(0,0,0);
 b.torque.set(0,0,0);
 b.aabbNeedsUpdate=true;
 c.steerA=0;
 c.controls.drivePedal=0;
 c.controls.brakePedal=0;
 c.controls.gear=speed<0?-1:1;
 c.controls.interlock=false;
 for(const w of c.veh.wheelInfos){
  w.suspensionLength=c.spec.rest-9.81/(4*c.spec.k);
  w.raycastResult.reset();
  w.rotation=w.deltaRotation=w.steering=0;
 }
}

function physCarOn(c){
 if(c.phys)return;
 physCarAdd(c);
 positionChassis(c,c.pos.x,c.pos.z,c.h,c.speed,c.pos.y??null);
 PH.w.addBody(c.body);
 PH.cars.push(c);
 c.phys=true;
 if(!c.driver&&Math.abs(c.speed)<.1){
  c.body.position.y-=.018;
  c.body.sleep();
 }else c.body.wakeUp();
}

function physCarOff(c){
 if(!c.phys)return;
 PH.w.removeBody(c.body);
 const i=PH.cars.indexOf(c);
 if(i>=0)PH.cars.splice(i,1);
 c.phys=false;
}

function physCarRead(c){
 const b=c.body;
 rememberCarPose(c);
 b.quaternion.vmult(LOCAL_FORWARD,_forward);
 b.quaternion.vmult(LOCAL_UP,_up);
 const hl=Math.hypot(_forward.x,_forward.z)||1;
 c.h=Math.atan2(_forward.x,_forward.z);
 c.pos.set(b.position.x,Math.max(0,b.position.y-c.spec.com),b.position.z);
 c.vel.set(b.velocity.x,b.velocity.y,b.velocity.z);
 c.speed=(b.velocity.x*_forward.x+b.velocity.z*_forward.z)/hl;
 c.upY=_up.y;
 c.air=c.veh.numWheelsOnGround===0;
}

function rememberCarPose(c){
 const start=c.motionStart??={};
 start.x=c.pos.x;start.y=c.pos.y;start.z=c.pos.z;start.h=c.h;
 start.time=typeof time==='number'?time:0;
}

function physCarSet(c,x,z,h,speed=0){
 c.motionStart=null;
 c.pos.set(x,0,z);
 c.h=h;
 c.speed=speed;
 if(!c.phys)return;
 positionChassis(c,x,z,h,speed);
 c.body.wakeUp();
}

function physCarControl(c,throttle,steer,handbrake){
 Object.assign(c.controls,{throttle,steer,handbrake});
 if(Math.abs(throttle)>.04||Math.abs(steer)>.04)c.body.wakeUp();
}

function clampSteeringSpeed(speed){return Math.min(1,Math.max(0,(speed-5.5)/11));}

function applyDrivingForces(c,dt){
 const {veh:v,spec:s,body:b,controls:u}=c;
 b.quaternion.vmult(LOCAL_FORWARD,_forward);
 const speed=b.velocity.dot(_forward),absSpeed=Math.abs(speed),playerDriving=c.driver==='player';
 const sign=Math.abs(u.throttle)>.035?Math.sign(u.throttle):0;
 if(!sign||sign===u.gear)u.interlock=false;
 // Hold the brake until released before engaging the opposite gear in the player's car.
 if(sign&&sign*speed<-.85)u.interlock=playerDriving;
 const braking=sign&&(sign*speed<-.65||u.interlock);
 if(sign&&!braking)u.gear=sign;
 const targetDrive=braking?0:Math.abs(u.throttle);
 const targetBrake=braking?Math.abs(u.throttle):0;
 u.drivePedal+=(targetDrive-u.drivePedal)*(1-Math.exp(-dt*(targetDrive>u.drivePedal?(playerDriving?5.8:10):28)));
 u.brakePedal+=(targetBrake-u.brakePedal)*(1-Math.exp(-dt*(playerDriving?31:22)));

 const speedLimit=playerDriving
  ?Math.min(.68,Math.atan(2*s.wb*9.1/(absSpeed*absSpeed+5.5))+.025)
  :Math.min(.61,Math.atan(2*s.wb*8.2/(absSpeed*absSpeed+7))+.024);
 const targetSteer=u.steer*speedLimit;
 c.steerA+=(targetSteer-c.steerA)*(1-Math.exp(-dt*(Math.abs(targetSteer)>Math.abs(c.steerA)?7:11)));
 // Ackermann steering gives the inside front wheel a smaller turning radius.
 const angle=Math.abs(c.steerA),turn=Math.sign(c.steerA);
 const radius=2*s.wb/Math.max(.0001,Math.tan(angle));
 for(let i=0;i<2;i++){
  const side=i===0?1:-1;
  const wheelAngle=angle<.001?0:turn*Math.atan(2*s.wb/Math.max(.5,radius-turn*side*(s.W/2-.14)));
  v.setSteeringValue(wheelAngle,i);
 }

 const reverse=u.gear<0;
 const max=(reverse?(playerDriving?6.3:8):playerDriving?Math.min(s.max,40):s.max)*(c.hp<c.max*.35?.70:1);
 const throttle=u.handbrake?u.drivePedal*.35:u.drivePedal;
 const power=Math.max(0,1-Math.pow(absSpeed/max,2.25));
 const progressive=playerDriving?(.44+.24*Math.min(1,absSpeed/22))*(1-.21*Math.abs(u.steer)*clampSteeringSpeed(absSpeed)):1;
 const force=-u.gear*throttle*s.F*power*progressive*(reverse?.49:1);
 const frontShare=s.awd?.46:s.fwd?1:0;
 const drag=.37*absSpeed*absSpeed;
 const stopped=absSpeed<.65&&!sign;
 const holding=stopped&&!c.driver;
 v.parkingBrake=u.handbrake;
 for(let i=0;i<4;i++){
  const rear=i>=2;
  const share=rear?1-frontShare:frontShare;
  const pedalForce=playerDriving?(rear?2.15:3.02):(rear?1.48:2.36);
  const coast=playerDriving&&!sign&&!u.handbrake?.25+Math.min(.41,absSpeed*.016):.048;
  const brake=b.mass*(u.brakePedal*pedalForce+(holding?1.35:coast));
  const surface=v.wheelInfos[i].raycastResult.body?.material;
  const resistance=v.wheelInfos[i].rollingLoss??(surface===PH.mat.sand?.46:.11);
  v.applyEngineForce(force*share*.5,i);
  v.setBrake((brake+drag*.25+(absSpeed>1?b.mass*resistance:0)+(rear&&u.handbrake?b.mass*3.4:0))*dt,i);
 }
 c.braking=u.brakePedal>.10||u.handbrake;
}

function physDyn(shape,mass,x,y,z,offset){
 const b=new CANNON.Body({mass,material:PH.mat.prop,collisionFilterGroup:PHYS_GROUP.prop});
 b.addShape(shape);
 // Keep the rigid body's centre inside its volume so falling objects tumble about their mass.
 b.position.set(x+(offset?.x||0),y+(offset?.y||0),z+(offset?.z||0));
 b.allowSleep=true;
 b.sleepSpeedLimit=.2;
 b.sleepTimeLimit=1;
 b.angularDamping=.24;
 b.linearDamping=.035;
 PH.w.addBody(b);
 return b;
}
function physRemove(b){if(b&&b.world)PH.w.removeBody(b);}
function physImpulseRadial(x,y,z,r,force,skip){
 for(const b of PH.w.bodies){
  if(b.type!==1||b===skip)continue;
  const dx=b.position.x-x,dy=b.position.y-y+.6,dz=b.position.z-z;
  const d=Math.hypot(dx,dy,dz);
  if(d>r)continue;
  const dd=Math.max(d,.5),f=1-d/r,dv=Math.min(force/1400*f,14)*(b.mass<200?1.6:1);
  b.wakeUp();
  b.applyImpulse(new CV(dx/dd*dv*b.mass,(dy/dd+.6)*dv*b.mass*.6,dz/dd*dv*b.mass),
    new CV(.3*(Math.random()-.5),.1,.3*(Math.random()-.5)));
 }
}
