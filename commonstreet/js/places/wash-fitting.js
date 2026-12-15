/* One local fitting at No. 107. Reuse the Wash House's shelves, light,
 * directory and shop actions, but never acquire its normal shift here. */
globalThis.WashFitting=(()=>{
 const url=globalThis.location;
 if(!url||!['localhost','127.0.0.1','[::1]'].includes(url.hostname))return null;
 const q=new URLSearchParams(url.search);
 if(q.get('district')!=='verve'||q.get('revision')!=='street'||q.get('laundry')!=='trial'||
    q.get('ida')!=='review'||!globalThis.WashTrial||!globalThis.IdaStudy)return null;
 const V=THREE.Vector3,floor=.174;
 const bearing=(p,at,yaw=0)=>wrapA(Math.atan2(p.x-at.x,p.z-at.z)-yaw);

 // One kinematic compound, sampled from the same skeleton as the visible
 // mesh. The deck and four legs leave space beneath for a rolling object.
 function contacts(root){
  const body=new CANNON.Body({mass:0,type:CANNON.Body.KINEMATIC,material:PH.mat.prop,
   collisionFilterGroup:PHYS_GROUP.prop,collisionFilterMask:PHYS_GROUP.car|PHYS_GROUP.prop|PHYS_GROUP.ragdoll});
  body.position.copy(root.position);
  const parts=[];
  function part(name,bone,offset,size){
   const joint=root.getObjectByName(bone);
   if(!joint?.isBone)throw Error('Missing Ida joint '+bone);
   const r=typeof size==='number'?size:0;
   const half=r?null:new V(...size);
   body.addShape(r?new CANNON.Sphere(r):new CANNON.Box(new CANNON.Vec3(...size)));
   parts.push({name,joint,offset:new V(...offset),half,r,p:new V(),rotation:new THREE.Quaternion()});
  }
  part('Deck','Root',[0,.4775,.389],[.421,.0225,.226]);
  for(const side of [-1,1]){
   for(const end of [-1,1])part('Castor','Root',[side*.353,.228,.389+end*.168],[.027,.228,.049]);
   part('Brake','Root',[side*.353,.094,.176],[.039,.009,.030]);
   part('Brace','Root',[side*.353,.151,.389],[.011,.011,.168]);
   part('Crossbar','Root',[0,.15,.389+side*.168],[.353,.011,.011]);
  }
  part('Basket','Basket',[0,-.24,0],[.321,.132,.194]);
  for(const side of [-1,1])part('Grip','Basket',[side*.344,-.058,-.013],[.047,.066,.017]);
  part('Pelvis','Pelvis',[],.212);
  part('Chest','Chest',[0,.09,0],.222);
  part('Head','Head',[0,.067,0],.157);
  for(const s of ['L','R']){
   for(const [name,y,r] of [['Arm',-.063,.109],['Elbow',0,.095],['Hand',0,.085],
    ['Hip',-.19,.15],['Knee',0,.11],['Knee',-.187,.103],['Ankle',0,.093],['Toe',.029,.065]])
    part(name+s,name+s,[0,y,0],r);
  }
  function sync(){
   root.updateMatrixWorld(true);
   for(let i=0;i<parts.length;i++){
    const a=parts[i],{p,r,half,rotation,joint}=a,m=joint.matrixWorld;
    p.copy(a.offset).applyMatrix4(m);
    body.shapeOffsets[i].set(p.x-root.position.x,p.y-floor,p.z-root.position.z);
    if(r){a.hx=a.hz=a.yaw=0;a.hy=r;continue;}
    rotation.setFromRotationMatrix(m);
    body.shapeOrientations[i].copy(rotation);
    // Enclose the turning and slightly tipping load in its yaw plane.
    const e=m.elements;
    a.yaw=Math.atan2(e[8],e[10]);
    const c=Math.cos(a.yaw),s=Math.sin(a.yaw);
    const extent=(x,z)=>Math.abs(x*e[0]+z*e[2])*half.x+Math.abs(x*e[4]+z*e[6])*half.y+Math.abs(x*e[8]+z*e[10])*half.z;
    a.hx=extent(c,-s);a.hz=extent(s,c);
    a.hy=Math.abs(e[1])*half.x+Math.abs(e[5])*half.y+Math.abs(e[9])*half.z;
   }
   body.updateBoundingRadius();body.aabbNeedsUpdate=true;
  }
  sync();
  return {body,parts,sync};
 }

 const overlaps=(a,y)=>y+.08<=a.p.y+a.hy&&y+1.72>=a.p.y-a.hy;
 function walk(parts,p,r,y,motion){
  let x=motion?.startX??p.x-(motion?.dx||0),z=motion?.startZ??p.z-(motion?.dz||0);
  let dx=p.x-x,dz=p.z-z,normal=null;
  // Resolve the earliest contact first even if the attempted endpoint
  // lies beyond the whole station. Slide only along a free tangent.
  for(let pass=0;pass<4&&dx*dx+dz*dz>1e-15;pass++){
   let hit;
   for(const a of parts)if(overlaps(a,y)){
    const h=sweepFootprint(x,z,dx,dz,r+a.r,a.p.x,a.p.z,a.hx,a.hz,a.yaw);
    if(h&&(!hit||h.t<hit.t))hit=h;
   }
   if(!hit){x+=dx;z+=dz;break;}
   const {t,nx,nz}=hit,dot=dx*nx+dz*nz;
   x+=dx*t;z+=dz*t;normal=[nx,nz];
   dx=(dx-nx*dot)*(1-t);dz=(dz-nz*dot)*(1-t);
  }
  // Late model completion or respawning inside the compound. Settle
  // against all parts rather than pinning a player between two joints.
  for(let pass=0;pass<5;pass++){
   let moved=false;
   for(const a of parts)if(overlaps(a,y)){
    const c=Math.cos(a.yaw),s=Math.sin(a.yaw),px=x-a.p.x,pz=z-a.p.z;
    const local={x:c*px-s*pz,z:s*px+c*pz};
    const n=pushOut(local,r+a.r,{x0:-a.hx,x1:a.hx,z0:-a.hz,z1:a.hz});
    if(n){
     x=a.p.x+c*local.x+s*local.z;z=a.p.z-s*local.x+c*local.z;
     normal=[c*n[0]+s*n[1],-s*n[0]+c*n[1]];moved=true;
    }
   }
   if(!moved)break;
  }
  if(normal){p.x=x;p.z=z;}
  return normal;
 }

 // Minimum horizontal clearance to the same rounded walking footprints.
 function clearance(parts,start,end,r,y){
  let distance=Infinity,joint=null;
  for(const a of parts)if(overlaps(a,y)){
   const c=Math.cos(a.yaw),s=Math.sin(a.yaw);
   const x=c*(start.x-a.p.x)-s*(start.z-a.p.z),z=s*(start.x-a.p.x)+c*(start.z-a.p.z);
   const dx=c*(end.x-start.x)-s*(end.z-start.z),dz=s*(end.x-start.x)+c*(end.z-start.z);
   const edge=(u,v)=>Math.hypot(Math.max(0,Math.abs(u)-a.hx),Math.max(0,Math.abs(v)-a.hz));
   let d=Math.min(edge(x,z),edge(x+dx,z+dz));
   if(dx||dz){
    for(const i of [-1,1])for(const j of [-1,1]){
     const u=x-i*a.hx,v=z-j*a.hz;
     const t=THREE.MathUtils.clamp(-(u*dx+v*dz)/(dx*dx+dz*dz),0,1);
     d=Math.min(d,Math.hypot(u+t*dx,v+t*dz));
    }
    if(dx)for(const side of [-a.hx,a.hx]){
     const t=(side-x)/dx;
     if(t>=0&&t<=1)d=Math.min(d,edge(side,z+t*dz));
    }
    if(dz)for(const side of [-a.hz,a.hz]){
     const t=(side-z)/dz;
     if(t>=0&&t<=1)d=Math.min(d,edge(x+t*dx,side));
    }
   }
   const gap=d-r-a.r;
   if(gap<distance){distance=gap;joint=a.name;}
  }
  return {distance,joint};
 }

 function sight(parts,start,delta,pad){
  const from=new V(),step=new V(),inverse=new THREE.Quaternion(),lo=new V();
  const length=delta.lengthSq();if(!length)return 1;
  let best=1;
  for(const a of parts){
   from.subVectors(start,a.p);
   if(a.r){
    const b=from.dot(delta),d=from.lengthSq()-(a.r+pad)**2;
    if(d<=0)return 0;
    if(b<0&&b*b>=length*d)best=Math.min(best,(-b-Math.sqrt(b*b-length*d))/length);
   }else{
    inverse.copy(a.rotation).invert();
    best=Math.min(best,traceBox(from.applyQuaternion(inverse),step.copy(delta).applyQuaternion(inverse),
     lo.copy(a.half).negate(),a.half,pad));
   }
  }
  return best;
 }

 return function setup({isShop,shelfStock,lightResident,...actions}){
  const id=IdaStudy.id,ambient={value:1},local=new V();
  let site,actor,pending,rig,error=null,retry=0;
  let present=false,away=0,greeting=0,offer=0,cooldown=0;
  function register(room,lighting){
   if(!isShop(room))return;
   const mid=(room.u0+room.u1)/2;
   const point=(u,v)=>lpt(room.M,mid+u,v).setY(floor);
   const home=point(-1.65,3.62),guest=point(-.35,1.70),entry=point(0,.027);
   const door=ACCESS.doors.find(d=>d.kind==='glass'&&Math.abs(d.base-floor)<.04&&Math.hypot(d.ox-entry.x,d.oz-entry.z)<.03);
   site={room,lighting,home,guest,entry,door,doorPhase:door?.phase,inv:room.M.clone().invert(),
    yaw:Math.atan2(room.M.elements[8],room.M.elements[10])+.30};
  }
  function destination(){
   if(!site)return;
   const {guest,home}=site;
   return {id:'wash-house',name:'Wash House · Ida Mercer',x:guest.x,y:floor,z:guest.z,yaw:bearing(home,guest)};
  }
  function release(){
   if(rig)PH.w.removeBody(rig.body);
   actor?.release();actor=pending=rig=null;
   present=false;away=greeting=offer=0;
  }
  function prime(){
   if(!site||actor||retry>0)return pending;
   const a=IdaStudy.acquire();
   if(!a)return;
   actor=a;
   pending=a.ready.then(ready=>{
    if(actor!==a||!ready)return;
    const {root}=a;
    root.userData.personId=id;root.position.copy(site.home);root.rotation.y=site.yaw;
    lightResident(root,ambient);
    if(site.lighting)ambient.value=roomLightAt(site.lighting,root.position);
    rig=contacts(root);
    PH.w.addBody(rig.body);scene.add(root);
    site.doorPhase=site.door?.phase;
    // Baseline the loads afresh on arrival. A drum that finished during
    // streaming should not fire a belated cue as the customer comes in.
    site.loads=CITY_MACHINES.washers.filter(m=>m.laundry).map(m=>({
     state:m.laundry.state,done:m.laundry.state.finished
    }));
    error=null;
    globalThis.commonstreetAgentEvent?.('residentReady',{personId:id,shop:'Wash House'});
   }).catch(e=>{
    if(actor!==a)return;
    release();retry=10;error=String(e);console.warn('Wash House fitting',e);
   });
   return pending;
  }
  function tick(dt){
   if(!site)return;
   dt=Number.isFinite(dt)?Math.max(0,Math.min(.12,dt)):0;
   retry=Math.max(0,retry-dt);cooldown=Math.max(0,cooldown-dt);
   const p=player.car?.pos||player.pos,{room,home,door,yaw}=site;
   const dist=Math.hypot(p.x-home.x,p.z-home.z);
   // Keep a transfer alive to its resting pose on departure. No reloading
   // during a brief return across the streaming boundary.
   if(dist>56&&!actor?.phase){if(actor)release();return;}
   if(!rig){if(dist<48)prime();return;}
   const turn=bearing(p,home,yaw);
   local.copy(p).applyMatrix4(site.inv);
   const seen=!player.car&&!player.down&&Math.abs(p.y-floor)<.5&&dist<3.45&&Math.abs(turn)<1.16&&
    local.x>room.u0&&local.x<room.u1&&local.z<-.18&&local.z>-room.depth&&
    rayWorld(home.x,home.z,p.x,p.z,floor+1.54,p.y+1.53,0,true,true)>=1;
   // Give a customer one acknowledgement. Briefly turning out of sight
   // must not repeatedly summon the basket or reset an ongoing action.
   if(seen){
    if(!present){greeting=4.35;if(!cooldown&&!actor.phase)offer=.65;}
    present=true;away=0;
   }else{
    offer=0;
    if((away+=dt)>.85)present=false;
   }
   greeting=Math.max(0,greeting-dt);
   const opening=door&&door.phase>site.doorPhase&&site.doorPhase===0;
   const closing=door&&door.phase===0&&site.doorPhase>0;
   site.doorPhase=door?.phase;
   // Only WashTrial marks the machines inside this room. A completed
   // spin is different from a stop request or a paused supply.
   let finished=false;
   for(const load of site.loads){
    if(!load.done&&load.state.finished)finished=true;
    load.done=load.state.finished;
   }
   const work=dist<12&&!actor.phase&&!cooldown&&(finished||offer>0&&offer<=dt);
   offer=Math.max(0,offer-dt);
   if(work)cooldown=14;
   const before=actor.phase;
   actor.update(dt,{work,near:seen&&greeting>0,yaw:turn,startle:!!(opening||closing),
    sourceYaw:bearing(site.entry,home,yaw)});
   if(site.lighting)ambient.value=roomLightAt(site.lighting,home);
   if(before!==actor.phase)rig.sync();
  }
  function nearby(x,z,u,v,r){
   const p=site.home;
   return p.x>=Math.min(x,u)-r&&p.x<=Math.max(x,u)+r&&p.z>=Math.min(z,v)-r&&p.z<=Math.max(z,v)+r;
  }
  function push(p,r,y,motion){
   if(!rig||y>floor+1.8||y<floor-1.72||
      !nearby(p.x,p.z,motion?.startX??p.x-(motion?.dx||0),motion?.startZ??p.z-(motion?.dz||0),r+1))return null;
   return walk(rig.parts,p,r,y,motion);
  }
  function ray(start,delta,pad=0){
   if(!rig||!nearby(start.x,start.z,start.x+delta.x,start.z+delta.z,1+pad))return 1;
   return sight(rig.parts,start,delta,pad);
  }
  function record(){
   if(!rig)return [];
   const {x,y,z}=site.home;
   return [{id,personId:id,name:'Ida Mercer',team:'civilian',kind:'Laundromat operator',position:{x,y,z},
    yaw:site.yaw,activity:actor.activity,animationTime:actor.phase,clip:'Basket fitting',
    basketHeld:actor.phase>=1.48&&actor.phase<5.26,colliders:rig.parts.length}];
  }
  return {...actions,isShop,shelfStock,register,destination,prime,tick,push,ray,record,
   movementClearance:(start,end,r,y)=>clearance(rig?.parts||[],start,end,r,y),
   get root(){return rig&&actor.root;},get error(){return error;}};
 };
})();
