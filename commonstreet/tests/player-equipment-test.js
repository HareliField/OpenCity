/* The game's driver, service-stand rider and Fitness interactions, with
 * imposed vehicle paths. No traffic, room finishes, wheel physics or audio.
 * Run with node --single-threaded commonstreet/tests/player-equipment-test.js
 * Add --json to reproduce the Coastal Player equipment-check.json report. */
const assert=require('node:assert/strict');
const T=require('../lib/three.min.js'), V=T.Vector3;
const {fixture,world}=require('./player-actions-test.js');
const degrees=180/Math.PI;
const clips=['roadster','coupe','bicycle','motorcycle','treadmill','press-bench','spin-bike'];
const ready=new WeakSet();
function setup(x){
 if(ready.has(x))return;
 x.section('buildings/access','function forDoorsNear(','function doorInteraction(');
 x.section('game','const MINX=','function blockOf(');
 x.run(`
 const cars=[],weather={hour:10,snowCover:0,wetness:0},cityPowerAt=()=>true;
 const collideCove=()=>null,collideGradeRails=()=>null,inFreightPort=()=>false,
  inDockYard=()=>false,harborWalkingLimit=()=>null,dockYardGateAt=()=>false,freightGateAt=()=>false;
 `);
 for(const file of ['vehicles/cargen','vehicles/fleet','vehicles/vehicle-components',
  'vehicles/coastal-coupe','vehicles/cycle-works','vehicles/cycle-ride','places/fitness'])x.load('js/'+file+'.js');
 ready.add(x);
}
function drive(x,name){ setup(x);
 const {ctx,p,run}=x, coupe=name==='coupe',root=new T.Group();
 const type=coupe?'sport':'miata',spec=run('CARSPEC.'+type);
 const {darkMat,roadsterGlass,LENS}=run('({darkMat,roadsterGlass,LENS})');
 const paint=new T.MeshStandardMaterial({color:0x315856}),plate=new T.MeshStandardMaterial();
 const car={type,spec,driver:'player',speed:4,steerA:0,phys:true,mesh:root,body3:{},
  beam:{visible:false},paintColor:0x711b29,mats:[paint,roadsterGlass,darkMat,LENS.headOff,LENS.tailOff,plate],
  h:0,pos:new V(128,.03,288),vel:new V()};
 if(coupe)ctx.CoastalCoupe.mount(car,root);
 else{
  // The MX-5's seat, floor and dashboard belong to the shared body batch.
  root.add(new T.Mesh(ctx.carGeo(type).geo,car.mats));
  car.steeringWheel=ctx.makeRoadsterWheel(spec);
  root.add(car.steeringWheel);
 }
 const update=coupe?ctx.CoastalCoupe.driver:ctx.updateSeatedDriver;
 run('scene').add(root);
 p.car=car;p.c.root.visible=false;
 return {root,pose(angle){
  car.steerA=coupe?-Math.atanh(angle/.881)/4.6:-angle/5.2;
  update(car);
  assert(Math.abs(car.steeringWheel.rotation.z-angle)<1e-6,'wheel angle');
 },step(t,dt){
  car.steerA=.32*Math.sin(Math.PI*t);
  car.h=.55+.17*(1-Math.cos(Math.PI*t));
  root.rotation.set(.021*Math.cos(2*Math.PI*t),car.h,-.06*car.steerA,'YXZ');
  car.vel.set(Math.sin(car.h),0,Math.cos(car.h)).multiplyScalar(car.speed);
  car.pos.addScaledVector(car.vel,dt);root.position.copy(car.pos);
  p.pos.copy(car.pos);p.yaw=car.h;
  update(car);
  return {play:true};
 },leave(){
  p.car=null;p.c.root.visible=true;
  car.driver=null;update(car);
  root.parent.remove(root);
  if(coupe)ctx.CoastalCoupe.dispose(car);
  paint.dispose();plate.dispose();
 }};
}
function ride(x,name){
 const {ctx,p,run}=x,{CycleWorks, CycleRide}=ctx;
 const root=CycleWorks.build(name),fit=CycleRide.fitRider(p.c);
 const saved=[];
 p.c.model.traverse(b=>{if(b.isBone)saved.push([b,b.position.clone(),b.quaternion.clone()]);});
 run('scene').add(root);
 const bicycle=name==='bicycle',speed=bicycle?4.4:6;
 p.pos.set(968.8,0,607);
 return {root,step(t,dt){
  const turn=Math.sin(Math.PI*t);
  p.pace=p.spd=speed;p.yaw=p.c.yaw=-.5+.14*(1-Math.cos(Math.PI*t));
  p.pos.x+=speed*dt*Math.sin(p.yaw);p.pos.z+=speed*dt*Math.cos(p.yaw);
  root.position.copy(p.pos);root.rotation.set(0,p.yaw,-turn*.14,'YXZ');
  const distance=speed*t, crank=bicycle?distance/(CycleWorks.items[name].radius*2.65):0;
  CycleWorks.pose(root,{distance,crank,steer:.16*turn,seatDrop:.052,fold:1});
  fit(root);
  return {play:true,riding:true,cycle:root};
 },leave(){
  for(const [b,pos,q] of saved){b.position.copy(pos);b.quaternion.copy(q);}
  root.parent.remove(root);
 }};
}
function exercise(x,name,dt){
 const {ctx,p}=x,F=ctx.Fitness;
 const [a,dx,dz]=({'treadmill':[932.3,0,1.48],'press-bench':[942.1,0,1.34],'spin-bike':[935.1,.81,.18]})[name];
 const site={id:name,name,x:a,z:337,stance:{x:a+dx,z:337+dz},duration:name==='press-bench'?12:20,elapsed:0,total:0,model:null};
 F.sites.push(site);
 p.pos.set(site.stance.x,.17,site.stance.z);
 F.step(dt,p,true);
 F.interaction(p).fn();assert(F.active);
 return {root:site.model,step(t,delta){
  assert(F.step(delta,p,true));
  return {play:true,exercising:true,station:site.id,site};
 },leave(){
  assert(!F.step(dt,p,true,1));assert(!F.active);
  site.model.parent.remove(site.model);F.dispose(site.model);
  F.sites.splice(F.sites.indexOf(site),1);
 }};
}
function stand(x,dt,leavingCycle=false){
 const {p,ctx,study}=x;
 p.spd=p.pace=p.turn=0;p.c.yaw=p.yaw;
 p.c.root.position.copy(p.pos);
 ctx.updChar(p.c,0,dt,true);study.tick(dt,p,{play:true,riding:leavingCycle});
 p.c.root.updateMatrixWorld(true);
}
function posture(lab){
 const values=[];
 for(const side of ['L','R']){
  const pt=name=>world(lab.root.getObjectByName('Bip01_'+side+'_'+name));
  const angle=(a,b,c)=>pt(a).sub(pt(b)).angleTo(pt(c).sub(pt(b)))*degrees;
  values.push(angle('Thigh','Calf','Foot'),angle('UpperArm','Forearm','Hand'),180-angle('Forearm','Hand','Finger2'));
 }
 return values;
}
async function* equipment(x,fps,{names=clips,seconds=2,stall=false,transition}={}){
 setup(x);
 const {p,study,lab}=x;
 const left=lab.root.getObjectByName('Bip01_L_Thigh'),right=lab.root.getObjectByName('Bip01_R_Thigh');
 const step=1/fps;
 const visible=()=>{
  const actor=p.car?.seatedDriver||p.c;
  assert(study.info().active&&!actor.model.visible);
  assert(lab.root.parent===(p.car?.mesh||p.c.root));
  assert(lab.root.visible&&lab.root.parent.visible);
 };
 for(const name of names){
  assert(clips.includes(name));
  const at=p.pos.clone(),yaw=p.yaw;
  p.c.mixer.setTime(0);
  stand(x,step);visible();
  const entry=transition&&posture(lab);
  const act=name==='coupe'||name==='roadster'?drive(x,name):
   name==='bicycle'||name==='motorcycle'?ride(x,name):exercise(x,name,step);
  try{
   for(let i=0,t=0;t<seconds-1e-8;i++){
    const dt=Math.min(seconds-t,stall&&i===Math.round(fps*.45)?.121:step);
    t+=dt;
    const state=act.step(t,dt);
    study.tick(dt,p,state);
    act.root.updateMatrixWorld(true);p.c.root.updateMatrixWorld(true);
    visible();
    if(i===0&&transition)transition(name,'mount',entry,posture(lab));
    yield {name,t,dt,props:[act.root],center:world(left).lerp(world(right),.5)};
   }
  }finally{
   const exit=transition&&posture(lab);
   act.leave();p.pos.copy(at);p.yaw=yaw;stand(x,step);visible();
   if(transition)transition(name,'exit',exit,posture(lab));
  }
 }
}
module.exports={equipment,inspect,drive};

// Project actual triangles, including large sole faces with no vertex over
// the pedal. This samples vertical separation on a grid, not a swept test.
function patch(node,root,center,halfX,halfZ,ceiling,pitch=.004,up=1){
 const nx=Math.ceil(halfX/pitch),nz=Math.ceil(halfZ/pitch),width=nx*2+1;
 const heights=new Float64Array(width*(2*nz+1)).fill(-Infinity);
 function raster(indices,points,visit){
  for(let i=0;i<indices.length;i+=3){
   const a=points[indices[i]],b=points[indices[i+1]],c=points[indices[i+2]];
   if(!a||!b||!c)continue;
   const x0=Math.max(-nx,Math.ceil(Math.min(a.x,b.x,c.x)/pitch)),x1=Math.min(nx,Math.floor(Math.max(a.x,b.x,c.x)/pitch));
   const z0=Math.max(-nz,Math.ceil(Math.min(a.z,b.z,c.z)/pitch)),z1=Math.min(nz,Math.floor(Math.max(a.z,b.z,c.z)/pitch));
   if(x1<x0||z1<z0)continue;
   const x=b.x-a.x,z=b.z-a.z,u=c.x-a.x,w=c.z-a.z,d=x*w-z*u;
   if(Math.abs(d)<1e-13)continue;
   for(let j=z0;j<=z1;j++)for(let k=x0;k<=x1;k++){
    const dx=k*pitch-a.x,dz=j*pitch-a.z,r=(dx*w-dz*u)/d,s=(dz*x-dx*z)/d;
    if(r>=-1e-8&&s>=-1e-8&&r+s<1.00000001)
     visit((j+nz)*width+k+nx,a.y+r*(b.y-a.y)+s*(c.y-a.y));
   }
  }
 }
 const inv=root.matrixWorld.clone().invert();
 node.traverseVisible(m=>{
  if(!m.isMesh||m.isSkinnedMesh)return;
  const pos=m.geometry.attributes.position;
  const local=inv.clone().multiply(m.matrixWorld);
  const points=Array.from({length:pos.count},(_,i)=>new V().fromBufferAttribute(pos,i).applyMatrix4(local).sub(center));
  raster(m.geometry.index.array,points,(i,y)=>{if(up*y<=ceiling)heights[i]=Math.max(heights[i],up*y);});
 });
 return (indices,points)=>{
  let min=Infinity;
  raster(indices,points,(i,y)=>{min=Math.min(min,up*y-heights[i]);});
  return min;
 };
}
function inspect(x){
 const {lab,p,ctx}=x,skin=lab.root.getObjectByName('Body'),sole=lab.root.getObjectByName('Sole');
 const joints=skin.skeleton.bones,cloth=lab.root.getObjectByName('Twill');
 let base,seat;
 const source=(mesh,i)=>{
  const {skinIndex,skinWeight}=mesh.geometry.attributes;
  let max=-1,joint;
  for(let k=i*4;k<i*4+4;k++)if(skinWeight.array[k]>max){max=skinWeight.array[k];joint=skinIndex.array[k];}
  return joints[joint].name;
 };
 const ids=(mesh,re)=>Array.from(new Set(mesh.geometry.index.array)).filter(i=>re.test(source(mesh,i)));
 const pants=ids(cloth,/Pelvis/),scalp=ids(skin,/Head/);
 const upperPants=Array.from(new Set(cloth.geometry.index.array)).filter(i=>cloth.geometry.attributes.position.getY(i)>.575);
 // The leg of the bullhorn curves over a short diagonal. Use the
 // centreline samples of the shipped 14-segment tube, including its bend.
 const horn=sign=>{
  const path=new T.CatmullRomCurve3([[.118,1.046,-.222],[.225,1.049,-.152],
   [.242,1.08,-.267],[.231,1.125,-.352],[.21,1.218,-.428]].map(([x,y,z])=>new V(sign*x,y,z)));
  const a=path.getSpacedPoints(14);
  return a.slice(1).map((b,i)=>new T.Line3(a[i],b));
 };
 const limbs=['L','R'].map((letter,i)=>({
  side:i?'Right':'Left',s:i?-1:1,handle:horn(i?1:-1),
  hands:ids(skin,new RegExp(letter+'_(Hand|Finger)')),
  feet:ids(sole,new RegExp(letter+'_(Foot|Toe)')),
  bone:key=>lab.root.getObjectByName('Bip01_'+letter+'_'+key)
 }));
 const v=new V();
 return ({name,t,dt,props:[root]})=>{
  const treadmill=name==='treadmill',spin=name==='spin-bike',press=name==='press-bench',coupe=name==='coupe',motor=name==='motorcycle';
  const cycle=(motor||name==='bicycle')&&ctx.CycleWorks.contacts(root),car=p.car;
  const inv=root.matrixWorld.clone().invert();
  const toLocal=pt=>pt.clone().applyMatrix4(inv);
  const wheel=car?.steeringWheel.matrixWorld.clone().invert();
  const results=[],angles=posture(lab);
  if(!treadmill){
   if(base!==root){
    // Limit this sample to the central pan. A high back, dashboard and
    // side bolsters would otherwise obscure the upholstery seen from above.
    const [part,cx,cy,cz,dx,dz]=({
     roadster:[null,car?.spec.W*.22,car?.spec.gc+.205,-.24,.13,.145],
     coupe:['Woven sport seats',.414,.263,-.2,.13,.145],
     bicycle:['Sprung saddle',0,.926,-.233,.092,.116],
     motorcycle:['Ribbed bench seat',0,.862,-.246,.116,.16],
     'spin-bike':['Saddle and height clamp',0,.912,.28,.086,.136],
     'press-bench':['Split vinyl pad and frame',0,.485,.02,.12,.19]
    })[name];
    const center=new V(cx,cy,cz);
    seat={center,measure:patch(part?root.getObjectByName(part):root.children[0],root,center,dx,dz,.045,.008)};
    if(coupe){
     seat.crown=new V(.414,1.2,-.45);
     seat.roof=patch(root.getObjectByName('Gaskets, wheelhouses, trim and grilles'),root,seat.crown,.17,.32,.15,.003,-1);
     seat.next=0;
    }
    base=root;
   }
   const points=[];
   for(const i of pants)points[i]=cloth.boneTransform(i,new V()).applyMatrix4(cloth.matrixWorld).applyMatrix4(inv).sub(seat.center);
   const pan=1000*seat.measure(cloth.geometry.index.array,points);
   for(const i of upperPants)if(!points[i])points[i]=cloth.boneTransform(i,new V()).applyMatrix4(cloth.matrixWorld).applyMatrix4(inv).sub(seat.center);
   results.push({seat:pan,upperPants:1000*seat.measure(cloth.geometry.index.array,points)});
  }
  if(coupe&&t>=seat.next-1e-8){
   const points=[];
   for(const i of scalp)points[i]=skin.boneTransform(i,new V()).applyMatrix4(skin.matrixWorld).applyMatrix4(inv).sub(seat.crown);
   results.push({roof:1000*seat.roof(skin.geometry.index.array,points)});
   seat.next+=.25;
  }
  for(const limb of limbs){
   const {side,s,hands,feet,bone,handle}=limb;
   const at=cycle?.[side], pedal=spin?toLocal(world(root.getObjectByName('Toe cage '+(-s)))):at?toLocal(at.support):null;
   const grip=at&&toLocal(at.grip),axis=at?.axis.clone().transformDirection(inv);
   const bar=press&&toLocal(world(root.getObjectByName('Linear carriage')));

   const point=new V();
   function radius(q){
    if(car)return Math.hypot(Math.hypot(q.x,q.y)-(coupe?.158:.153),q.z)-(coupe?.015:.012);
    if(at){
     q.sub(grip);
     const half=(motor?.137:.168)/2;
     return q.addScaledVector(axis,-T.MathUtils.clamp(q.dot(axis),-half,half)).length()-.019;
    }
    if(press)return Math.hypot(q.y-bar.y,q.z-bar.z)-.018;
    if(spin){
     let d=Infinity;
     for(const segment of handle)d=Math.min(d,q.distanceToSquared(segment.closestPointToPoint(q,true,point)));
     return Math.sqrt(d)-.022;
    }
   }
   let low=Infinity,gap=Infinity,hand=Infinity;
   if(limb.root!==root){
    limb.last=null;limb.root=root;
    if(pedal){
     const support=root.getObjectByName(spin?'Toe cage '+(-s):motor?'Single cylinder engine':side+' pedal');
     limb.patch=patch(support,root,pedal,spin?.076:.044,spin?.064:motor?.024:.036,spin?.0151:.002);
    }
   }
   const points=[],floor=car?(coupe?.2225:car.spec.gc+.095):treadmill?.231:0;
   let drift=0,best=Infinity,slide;
   for(const i of feet){
    sole.boneTransform(i,v).applyMatrix4(sole.matrixWorld).applyMatrix4(inv);
    low=Math.min(low,v.y);
    if(pedal)v.sub(pedal);
    else v.y-=floor;
    points[i]=v.clone();
    if(!limb.last)continue;
    const before=limb.last.points[i];
    // Compare each material point in the moving support's frame. On the
    // belt use the point with lowest paired heights during continued stance.
    const d=Math.hypot(v.x-before.x,v.z-before.z-(treadmill?1.8*dt:0));
    if(treadmill){
     if(Math.max(v.y,before.y)<.006&&v.y+before.y<best){
      best=v.y+before.y;slide=d;
     }
    }else drift=Math.max(drift,d);
   }
   if(pedal)gap=limb.patch(sole.geometry.index.array,points);
   else gap=low-floor;
   const [knee,elbow,wrist]=angles.splice(0,3);
   const result={gap:gap*1000,knee,elbow,wrist};
   const knuckle=toLocal(world(bone('Finger2')));
   const row=toLocal(world(bone('Finger4'))).sub(toLocal(world(bone('Finger1'))));
   if(limb.last){
    result.rowStep=degrees*row.angleTo(limb.last.row);
    result.knuckleStep=1000*knuckle.distanceTo(limb.last.knuckle);
    if(treadmill){
     if(slide!==undefined)result.beltSlip=1000*slide;
    }else result.shoeDrift=1000*drift;
   }
   limb.last={points,knuckle,row};
   if(!treadmill){
    for(const i of hands){
     skin.boneTransform(i,v).applyMatrix4(skin.matrixWorld).applyMatrix4(wheel||inv);
     hand=Math.min(hand,radius(v));
    }
    result.hand=hand*1000;
    result.knuckle=1000*radius(world(bone('Finger2')).applyMatrix4(wheel||inv));
   }
   results.push(result);
  }
  if(treadmill)results.push({support:Math.min(results[0].gap,results[1].gap)});
  return results;
 };
}

// Bounds detect regressions such as dropped support, inverted limbs and
// abrupt hand flips. Signed gaps remain diagnostics for visible intersection.
async function sweep(x,fps,stall,check){
 // Each direct fitting case starts from a distant station, never the
 // nearby previous approach. The local handoff is measured independently.
 x.study.detach();x.p.pos.set(0,0,0);x.p.yaw=0;
 const stats={};
 function record(name,values){
  const take=stats[name]??={frames:0,ranges:{}};
  for(const [key,d] of Object.entries(values)){
   assert(Number.isFinite(d),name+' nonfinite '+key);
   const r=take.ranges[key]??=[d,d];
   r[0]=Math.min(r[0],d);r[1]=Math.max(r[1],d);
  }
  return take;
 }
 const transition=(name,phase,a,b)=>record(name,{[phase]:Math.max(...a.map((d,i)=>Math.abs(d-b[i])))});
 for await(const f of equipment(x,fps,{stall,transition})){
  const {name,dt,center}=f;
  const take=record(name,{});
  take.frames++;
  assert(center.toArray().every(Number.isFinite));
  const pose=x.study.info();
  assert.equal(pose.motion,x.p.car?'driver':['bicycle','motorcycle'].includes(name)?'ride':name);
  for(const metrics of check(f)){
   record(name,metrics);
   if(dt>.1&&metrics.beltSlip!=null)record(name,{stalledBeltSlip:metrics.beltSlip});
  }
 }
 for(const name of clips){
  const {ranges:r,frames}=stats[name];
  assert(stall?frames<fps*2:frames===fps*2);
  const within=(key,min,max)=>{
   const [a,b]=r[key];
   assert(a>=min&&b<=max,name+' '+key+' '+a+' to '+b);
  };
  within('knee',25,179);within('elbow',20,179);within('wrist',0,60);
  within('rowStep',0,90);
  if(name==='treadmill'){
   within('support',-.1,1);
   within('beltSlip',0,5);
   assert(r.gap[1]>35,'treadmill motion absent');
  }else{
   within('gap',-2,2);
   within('shoeDrift',0,1);
   within('seat',-12,20);
   within('knuckle',-3,45);
   within('hand',-3,10);
  }
  if(name==='coupe')within('roof',18,135);
  if(name==='coupe'||name==='roadster')assert(r.knuckle[1]-r.knuckle[0]<1,'wrist drift on moving wheel');
  if(['bicycle','spin-bike'].includes(name))assert(r.knee[1]-r.knee[0]>55);
  if(name==='press-bench')assert(r.elbow[1]-r.elbow[0]>60);
 }
 return {fps,stall,stats};
}
async function checkApproaches(x,fps,stall){
 const stats={},joints=x.lab.root.getObjectByName('Body').skeleton.bones;
 const near=[0,6,36,37,38,55,56,57,73,74,75,77,78,79];
 const sole=x.lab.root.getObjectByName('Sole');
 const body=x.lab.root.getObjectByName('Body'),skin=body.geometry.attributes.position;
 const head=Array.from(new Set(body.geometry.index.array)).filter(i=>skin.getY(i)>1.475&&Math.abs(skin.getX(i))<.144);
 const trail=new Float64Array(2*head.length);
 let last=null,key=null;
 for await(const frame of approaches(x,fps,{stall})){
  const {name,phase,t,dt}=frame;
  if(key!==name){key=name;last=null;}
  const record=stats[name]??={frames:0,transferFrames:0,peakAngle:0,peakMM:0,lowMM:10000};
  record.frames++;
  if(x.study.info().transition)record.transferFrames++;
  if(name==='press-bench-transfer'){
   // Relative to the moving bar axis, in machine coordinates. The
   // closest point on the straight segment checks even a stalled tick.
   const root=frame.props[0];root.updateWorldMatrix(true,true);
   const inv=root.matrixWorld.clone().invert();
   const bar=world(root.getObjectByName('Linear carriage')).applyMatrix4(inv);
   let nearest=Infinity;
   const q=new V();
   for(let i=0;i<head.length;i++){
    body.boneTransform(head[i],q).applyMatrix4(body.matrixWorld).applyMatrix4(inv).sub(bar);
    const y=q.y,z=q.z;
    if(last){
     const dy=trail[2*i]-y,dz=trail[2*i+1]-z;
     const a=T.MathUtils.clamp(-(dy*y+dz*z)/(dy*dy+dz*dz||1),0,1);
     nearest=Math.min(nearest,(y+dy*a)**2+(z+dz*a)**2);
    }else nearest=Math.min(nearest,y*y+z*z);
    trail[2*i]=y;trail[2*i+1]=z;
   }
   const distance=1000*Math.sqrt(nearest)-18;
   if(distance<(record.headBarMM??Infinity)){record.headBarMM=distance;record.headAt=t;}
  }
  if(name.includes('cycle-')||name.startsWith('spin-bike')){
   const root=frame.props[0],inv=root.matrixWorld.clone().invert();
   for(const knee of [74,78]){
    const ankle=world(joints[knee+1]),joint=world(joints[knee]);
    for(const hand of [38,57]){
     const point=world(joints[hand]);
     record.wristToKneeMM=Math.min(record.wristToKneeMM??Infinity,point.distanceTo(joint)*1000);
     record.wristToAnkleMM=Math.min(record.wristToAnkleMM??Infinity,point.distanceTo(ankle)*1000);
    }
    ankle.applyMatrix4(inv);
    if(phase!=='before'&&Math.abs(ankle.x)<.10){
     record.axisHeightMM??=[Infinity,-Infinity];record.axisForwardMM??=[Infinity,-Infinity];
     for(const [k,y] of [['axisHeightMM',ankle.y],['axisForwardMM',ankle.z]]){
      record[k][0]=Math.min(record[k][0],y*1000);
      record[k][1]=Math.max(record[k][1],y*1000);
     }
    }
   }
  }
  const pose={positions:near.map(i=>world(joints[i])),angles:posture(x.lab)};
  const v=new V();
  for(const id of sole.userData.sole){
   const y=sole.boneTransform(id,v).applyMatrix4(sole.matrixWorld).y;
   record.lowMM=Math.min(record.lowMM,(y-(/^(bi|motor)cycle/.test(name)?0:.17))*1000);
  }
  if(last){
   const mm=1000*Math.max(...pose.positions.map((a,i)=>a.distanceTo(last.positions[i])));
   const angle=Math.max(...pose.angles.map((q,i)=>Math.abs(q-last.angles[i])));
   assert(Number.isFinite(mm)&&Number.isFinite(angle));
   if(angle>record.peakAngle){record.peakAngle=angle;record.angleAt=t;}
   if(mm>record.peakMM){record.peakMM=mm;record.peakAt=t;}
   if(phase!==last.phase)record[phase==='use'?'mount':'exit']={mm,angle};
  }
  last={...pose,phase};
 }
 for(const [name,r] of Object.entries(stats)){
  assert(r.transferFrames>fps,name+' missing mount or exit');
  assert(r.lowMM>=-2,name+' sole below floor '+r.lowMM);
  if(name==='press-bench-transfer')assert(r.headBarMM>80,'head crossed the bar');
  if(r.wristToKneeMM!==undefined){
   assert(r.wristToKneeMM>155,'knee crossed the hand');
   assert(r.wristToAnkleMM>300,'shoe lifted too close to the hand');
  }
  for(const boundary of ['mount','exit']){
   assert(r[boundary].angle<20,name+' joint snap on '+boundary);
   assert(r[boundary].mm<85,name+' landmark jump on '+boundary);
  }
 }
 return stats;
}
module.exports.checkApproaches=checkApproaches;
async function main(){
 const x=await fixture(),runs=[],json=process.argv.includes('--json');
 try{
  const check=inspect(x);
  for(const [fps,stall] of [[24,false],[30,false],[60,false],[30,true]]){
   const run=await sweep(x,fps,stall,check);
   run.approaches=await checkApproaches(x,fps,stall);
   runs.push(run);
   if(!json){
    const values=Object.values(run.stats);
    const frames=values.reduce((n,c)=>n+c.frames,0);
    const gap=Math.max(...clips.filter(k=>k!=='treadmill').flatMap(k=>run.stats[k].ranges.gap.map(Math.abs)));
    console.log(fps+' Hz'+(stall?' with 121 ms stall':''),frames+' frames, maximum shoe support error',
     gap.toFixed(2)+' mm, maximum belt slip',run.stats.treadmill.ranges.beltSlip[1].toFixed(2)+' mm');
   }
  }
  if(json)console.log(JSON.stringify({
   actor:x.lab.digest,seconds:2,stallSeconds:.121,
   notes:[
    'Min and max for both sides combined. Distances in mm. A negative gap means overlap.',
    'Gap uses visible soles to floor, belt, pedals or pegs. Treadmill support takes the lower sole each frame.',
    'Shoe drift tracks maximum tangential step in a moving support frame. Belt slip tracks a material point below 6 mm at both ends.',
    'Hand and middle knuckle to nominal grip profile. Hand uses minimum signed distance over skinned vertices.',
    'Seat uses pelvis-weighted trouser triangles above the central cushion. UpperPants includes the inner thigh below the saddle as well. Negative projected distances are not penetration depths. Roof uses head-weighted skin vs headliner every quarter second.',
    'Knee and elbow included angles, wrist deflection, knuckle row step, and maximum mount or exit joint angle change in degrees.',
    'HeadBarMM uses straight per-vertex sweeps of the displayed head and neck against an 18 mm radius bar. Single facing at each station.',
   'Approaches use 3.75 s, crossing from nearby standing to each apparatus and back. Peak displacements are between adjacent ticks over 14 landmarks.',
    'Steps are per tick. Direct fitting jumps between distant sites. The approaches include the animated station handoffs. No whole-city frame rate or visual certification.'
   ],runs
  },round,1));
 }finally{x.dispose();}
}
function round(key,value){return typeof value==='number'?Math.round(value*1000)/1000:value;}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});

// A near approach, separate from the jumps between test sites above.
// Keep cycles on the service stand throughout the mounting step and let
// the gym mechanism run on its ordinary clock. Include the return to idle.
async function* approaches(x,fps,{names=['bicycle','motorcycle','treadmill','spin-bike','press-bench'],stall=false}={}){
 setup(x);
 const {p,study,lab}=x;
 const step=1/fps;
 for(const [index,name] of names.entries()){
  const cycle=name==='bicycle'||name==='motorcycle',motor=name==='motorcycle';
  const approach=cycle?new V((motor?.91:.82)*(index%2?-1:1),0,-.13)
   .applyAxisAngle(new V(0,1,0),-.5).add(new V(968.8,0,607)):
   name==='treadmill'?new V(932.3,.17,338.48):name==='spin-bike'?new V(935.91,.17,337.18):new V(942.1,.17,338.34);
  const yaw=cycle?-.5+(index%2?.8:-.8):Math.PI;
  const position=()=>{p.pos.copy(approach);p.yaw=yaw;p.c.root.rotation.set(0,yaw,0,'YXZ');};
  study.detach();p.c.mixer.setTime(0);position();stand(x,step);
  const act=cycle?ride(x,name):exercise(x,name,step);
  const center=cycle?new V(968.8,.93,607):new V(act.root.position.x,1.15,337.56);
  const props=[act.root];
  let left=false;
  try{
   // Keep a stationary approach and departure in each take so both
   // handoffs are observable in the same camera and the same fixture.
   for(let i=0;i<Math.round(3.75*fps);i++){
    const t=i/fps;
    const dt=stall&&i===Math.round(fps*.78)?.121:step;
    const phase=t<.33?'before':t<2.10?'use':'after';
    if(phase==='before'){
     if(cycle){
      position();
      act.root.position.set(968.8,0,607);act.root.rotation.set(0,-.5,0,'YXZ');
      x.ctx.CycleWorks.pose(act.root,{distance:0,crank:0,steer:0,seatDrop:.052,fold:1});
     }
     stand(x,dt);
    }else if(phase==='use'){
     if(cycle)p.pos.set(968.8,0,607);
     const state=act.step(0,cycle?0:dt);
     study.tick(dt,p,state);act.root.updateMatrixWorld(true);
     if(!cycle&&study.info().entering)assert.equal(state.site.elapsed,0,'workout advanced before mounting');
     if(!cycle&&t>=2.05)assert(state.site.elapsed>0,'timer failed to resume');
    }else{
     // CycleRide.step can report it consumed input on the very tick
     // that parking cleared current. The fitted actor must survive.
     const releasing=cycle&&!left;
     if(!left){act.leave();left=true;position();}
     stand(x,dt,releasing);
    }
    assert(study.info().active&&!p.c.model.visible);
    assert(lab.root.parent===p.c.root);
    yield {name:name+'-transfer',phase,t,dt,props,center: center.clone(),heading:cycle?-.5:Math.PI};
   }
  }finally{if(!left)act.leave();}
 }
}
module.exports.approaches=approaches;
