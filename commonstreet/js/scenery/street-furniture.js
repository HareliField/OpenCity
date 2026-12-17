/* One stable site per physical assembly. Undamaged, sleeping copies share a
 * material batch. Detached or moving parts keep their own transform even after
 * their local physics region is released. No distant AI or global solver here. */
globalThis.StreetFurniture=(()=>{
 const repairs=new Set();
 const sites=[],batches=new Map(),active=new Set();
 const matrix=new THREE.Matrix4(),one=new THREE.Vector3(1,1,1);
 const obstacles=new Map(),bikeBays=[];
 const rooms=new Map(),roomCounts={},capacity=new Map(),disturbed=new Set();
 let roomSerial=0,nearby=new Set(),lastHeight=Infinity;
 const tile=(x,z)=>Math.floor(x/32)*1000+Math.floor(z/32);
 const powerAt=(x,z)=>typeof cityPowerAt==='undefined'||cityPowerAt(x,z);
 let next=0,oldX=Infinity,oldZ=Infinity;
 function reserve(x,z,w,d,y=-1,h=12) {
  const a={x,z,w,d,y,h};
  for(let i=Math.floor((x-w)/8);i<=Math.floor((x+w)/8);i++)
   for(let j=Math.floor((z-d)/8);j<=Math.floor((z+d)/8);j++){
    const key=i*1000+j;
    if(!obstacles.has(key))obstacles.set(key,[]);
    obstacles.get(key).push(a);
   }
 }
 function free(x,z,w,d,y,h){
  for(let i=Math.floor((x-w)/8);i<=Math.floor((x+w)/8);i++)
   for(let j=Math.floor((z-d)/8);j<=Math.floor((z+d)/8);j++){
    const list=obstacles.get(i*1000+j);
    if(!list)continue;
    for(const a of list)if(y<a.h-.01&&y+h>a.y+.01&&
     Math.abs(a.x-x)<a.w+w&&Math.abs(a.z-z)<a.d+d)return false;
   }
  return true;
 }
 function footprint(x,z,yaw,size) {
  const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));
  return {x,z,w:(size[0]*c+size[2]*s)*.5,d:(size[0]*s+size[2]*c)*.5,h:size[1]};
 }
 function register(source,spot) {
  const {type:t,x,z,ry=0,variant=0}=spot;
  const item=source.items[t],y=spot.y??groundY(x,z);
  const p={x,y,z,t,ry,variant,source,room:!!spot.room,site:spot.site??t+'-'+sites.length,
   powered:true,dimensions:spot.dimensions,
   wired:['workstation','coffee-counter','patisserie-case'].includes(t),
   P:{mass:item.mass},body:null,kit:true,broken:false,moved:false,record:spot.record,
   renderPosition:new THREE.Vector3(x,y,z),
   renderQuaternion:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ry),
   mass:item.mass,rig:null,loose:[],visible:null,detail:-1};
  if(spot.dimensions?.some((n,i)=>n!==item.size[i])){
   p.scale=new THREE.Vector3(...spot.dimensions).divide(new THREE.Vector3(...item.size));
   p.P.mass=p.mass=item.mass*p.scale.x*p.scale.y*p.scale.z;
  }
  // The Palm review can clear a used place once. Reserve its clean
  // instance before the first batch is allocated at any distance.
  const review=globalThis.HospitalityReview;
  if(review&&t==='diner-table'&&variant===review.used){
   const clean=t+'/'+review.wiped;
   capacity.set(clean,(capacity.get(clean)||0)+1);
  }
  const key=t+'/'+variant;
  capacity.set(key,(capacity.get(key)||0)+1);
  if(p.room){
   const zone=tile(x,z);
   if(!rooms.has(zone))rooms.set(zone,[]);
   rooms.get(zone).push(p);
   roomCounts[t]=(roomCounts[t]||0)+1;
   return p;
  }
  PROPS.list.push(p);sites.push(p);
  const a=footprint(x,z,ry,item.size);
  reserve(x,z,a.w+.08,a.d+.08,y,y+a.h);
  return p;
 }

 // Store furnishings with their floor. Only nearby rooms enter the local
 // physics and drawing pools. A dormant upper flat has no scene graph.
 function furnish(source,type,x,y,z,ry,options={}){
  const seed=(Math.imul(Math.round(100*x),31)^Math.imul(Math.round(z*100),131)^Math.round(100*y))>>>0;
  const serial=++roomSerial;
  return register(source,{type,x,y,z,ry,room:true,variant:options.variant??seed%3,
   dimensions:options.dimensions,site:options.site??type+'-room-'+serial,record:options.record});
 }

 // Enforce edge and object clearance before allocating a single instance.
 // Curbs may have joined utility cover tiles. Sample the centre and all feet.
 function place(source,s,search) {
  const size=source.items[s.type].size;
  for(const [x,z] of search) {
   // A shop vehicle is registered from an address even when no props
   // were requested by the block. Skip candidates outside the test map.
   if(globalThis.DistrictTest&&!DistrictTest.inside(x,z))continue;
   const y=s.y??groundY(x,z);
   const {w,d,h}=footprint(x,z,s.ry||0,size);
   if(!free(x,z,w+.06,d+.06,y,h))continue;
   if(!s.elevated) {
    if(nearDriveway(x,z,Math.max(w,d)+.4))continue;
    const allowed=s.type==='motorcycle'?.017:.03;
    let flat=true;
    for(const sx of [-w,w])for(const sz of [-d,d])
     if(Math.abs(groundY(x+sx,z+sz,y)-y)>allowed)flat=false;
    if(!flat)continue;
   }
   return register(source,{...s,x,y,z});
  }
  return null;
 }
 function roadside(spots,source) {
  const existing=[],candidates=[];
  for(const spot of spots) {
   if(Object.hasOwn(source.items,spot.type))candidates.push(spot);
   else existing.push(spot);
  }
  // Tall statics and entrances are indexed once after building the whole block.
  for(const r of STATIC) {
   const w=(r.x1-r.x0)*.5,d=(r.z1-r.z0)*.5;
   if(r.walkIgnore||r.construction||w>40||d>40||!Number.isFinite(w+d)||(r.h??2)<.3)continue;
   reserve(r.x0+w,r.z0+d,w,d,r.y0??0,r.h??2);
  }
  for(const d of ACCESS.doors) {
   if(d.base>2)continue;
   const reach=d.w*.58+.55;
   reserve(d.ox,d.oz,reach,reach,d.base,d.base+d.h);
  }
  for(const q of existing) {
   const a=q.type==='fence'?1.24:q.type==='hydrant'?.28:.19;
   reserve(q.x,q.z,a,q.type==='fence'?.15:a);
  }
  for(const a of [TREES,PALMS])for(const [x,z,r] of a)reserve(x,z,.31*r+.18,.31*r+.18);
  reserve(STREET_START.x,STREET_START.z,.85,2.3);
  for(const s of candidates) {
   const h=(Math.imul(Math.round(s.x*100),3571)^Math.imul(Math.round(s.z*100),1679))>>>0;
   // Keep litter infrequent. Give adjacent fixtures their own finish without
   // disturbing the city's seeded building or traffic generators.
   const variant=s.variant??(s.type==='bin'?(h%17?1+h%2:0):h%3);
   const search=[[s.x,s.z]];
   if(!s.elevated&&!s.site)for(const step of [1.45,-1.45,2.9,-2.9]){
    const x=s.x+step*Math.cos(s.ry||0),z=s.z-step*Math.sin(s.ry||0);
    if(!obstructsStreet(x,z,s.type))search.push([x,z]);
   }
   place(source,{...s,variant},search);
  }
  return existing;
 }
 function addBikes(source) {
  const bicycle={id:'SB-C01',owner:'Seabreeze Market',keeper:null};
  const motorcycle={id:'CV-M01',plate:'CV M01',owner:'Coastal Vinyl',keeper:null};
  if(globalThis.CompactFacilities){
   for(const [type,record,ry,variant,options] of CompactFacilities.cycles()){
    const bike=place(source,{type,site:record.id,record,ry,variant},options);
    if(bike&&type==='motorcycle')bikeBays.push(bike);
   }
   return;
  }
  place(source,{type:'bicycle',site:bicycle.id,record:bicycle,ry:0},
   [609,607,605,610].map(z=>[968.8,z]));
  const bay=place(source,{type:'motorcycle',site:motorcycle.id,record:motorcycle,ry:Math.PI},
   [672,665,679].map(z=>[962.65,z]));
  if(bay)bikeBays.push(bay);
 }
 function install(spots) {
  const street=roadside(spots,Esplanade);
  if(globalThis.CycleWorks)addBikes(CycleWorks);
  obstacles.clear();
  return street;
 }

 // A batch contains only intact assemblies. Every visible element uses the same
 // root transformation. Merge across parts within a template, never across sites.
 function batchFor(p,lod) {
  const key=p.t+'/'+p.variant+'/'+lod+(p.powered?'':'/off');
  if(batches.has(key))return batches.get(key);
  const template=p.source.build(p.t,{lod,variant:p.variant,powered:p.powered});
  template.updateMatrixWorld(true);
  const groups=new Map();
  for(const part of template.children) {
   if(part.userData.litter)continue;
   part.traverse(node=>{
    if(!node.isMesh)return;
    const mat=node.material;
    if(!groups.has(mat))groups.set(mat,[]);
    groups.get(mat).push(node.geometry.clone().applyMatrix4(node.matrixWorld));
   });
  }
  const count=capacity.get(p.t+'/'+p.variant);
  const meshes=[];
  for(const [mat,geos] of groups){
   const geo=mergeGeos(geos);
   for(const g of geos)g.dispose();
   const mesh=new THREE.InstancedMesh(geo,mat,count);
   mesh.count=0;
   mesh.name='Street · '+key;
   mesh.frustumCulled=false;mesh.castShadow=!mat.transparent&&lod!==2;mesh.receiveShadow=true;
   if(LOWSHADOW&&lod!==0)mesh.layers.set(2);
   mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
   scene.add(mesh);meshes.push(mesh);
  }
  const batch={meshes,count:0};
  batches.set(key,batch);
  return batch;
 }
 function nearestDistance(p,x,z) {
  let d=(p.renderPosition.x-x)**2+(p.renderPosition.z-z)**2;
  if(p.rig)for(const c of p.rig.chunks){
   const pos=c.body?.position||c.root.position;
   d=Math.min(d,(pos.x-x)**2+(pos.z-z)**2);
  }
  return d;
 }
 function indoors(x,y,z,low){
  const nextRooms=new Set(),radius=low?21:31;
  for(let i=Math.floor((x-radius)/32);i<=Math.floor((x+radius)/32);i++)
   for(let j=Math.floor((z-radius)/32);j<=Math.floor((z+radius)/32);j++){
    const list=rooms.get(i*1000+j);
    if(!list)continue;
    for(const p of list){
     if(p.moved||Math.abs(y-p.y)>5.2)continue;
     if((p.x-x)**2+(p.z-z)**2<=radius**2)nextRooms.add(p);
    }
   }
  for(const p of disturbed){
   const near=nearestDistance(p,x,z)<=radius**2&&Math.abs(p.renderPosition.y-y)<5.2;
   if(p.rig)for(const c of p.rig.chunks)c.root.visible=near;
   if(near)nextRooms.add(p);
  }
  for(const p of nearby)if(!nextRooms.has(p)) {
   p.visible=null;
   if(p.body)suspend(p);
  }
  nearby=nextRooms;
  return nearby;
 }
 function refresh(x,z,y) {
  for(const b of batches.values())b.count=0;
  const low=QUALITY.level===0;
  for(const collection of [sites,indoors(x,y,z,low)])for(const p of collection) {
   p.visible=null;
   if(p.riding)continue;
   const height=Math.abs(p.renderPosition.y-y);
   const d=nearestDistance(p,x,z)+(p.room?height*height:0);
   const bike=p.source===globalThis.CycleWorks;
   const near=p.room?(low?5:9):bike?16:low?7:14;
   const medium=p.room?(low?12:19):bike?44:low?24:38;
   const lod=d<near**2?0:d<medium**2?1:2;
   if(p.wired) {
    p.powered=!p.broken&&powerAt(p.x,p.z)&&Math.hypot(p.x-p.renderPosition.x,p.z-p.renderPosition.z)<.55;
    if(p.rig&&p.lastPower!==p.powered){
     for(const c of p.rig.chunks)c.root.traverse(o=>{
      if(o.isMesh&&o.material.userData.roomPower)o.material=p.source.powerMaterial(o.material,p.powered);
     });
     p.lastPower=p.powered;
    }
   }
   const inside=p.room?d<12**2&&height<2.4:d<62**2;
   const outside=p.room?d>16**2||height>2.9:d>83**2;
   if(inside&&!p.body)activate(p);
   else if(outside&&p.body)suspend(p);
   if(p.rig&&(p.moved||p.broken)) {
    for(const c of p.rig.chunks)c.root.visible=d<(low?65:95)**2;
    continue;
   }
   if(d>(low?86:134)**2)continue;
   const batch=batchFor(p,lod);
   matrix.compose(p.renderPosition,p.renderQuaternion,p.scale||one);
   for(const mesh of batch.meshes)mesh.setMatrixAt(batch.count,matrix);
   p.visible=batch;p.idx=batch.count++;p.detail=lod;
  }
  for(const b of batches.values())for(const mesh of b.meshes) {
   mesh.visible=b.count>0;mesh.count=b.count;
   if(b.count){
    if(globalThis.VerveSite)globalThis.VerveBounds?.instances(mesh);
    mesh.instanceMatrix.updateRange.offset=0;
    mesh.instanceMatrix.updateRange.count=b.count*16;
    mesh.instanceMatrix.needsUpdate=true;
   }
  }
 }

 function attach(p,chunk) {
  const {body:b,owner}=chunk;
  const main=chunk===owner.chunks[0];
  if(!chunk.proxy) {
   chunk.proxy=main?p:{t:chunk.parts[0].name,kit:true,fragment:true,owner:p,
    renderPosition:chunk.root.position,renderQuaternion:chunk.root.quaternion,
    x:p.x,y:p.y,z:p.z,P:{mass:b.mass}};
   if(!main){
    scene.add(chunk.root);
    p.loose.push(chunk.proxy);
   }
  }
  const row=chunk.proxy;
  row.P.mass=b.mass;row.body=b;b.prop=row;
  PROPS.active.add(row);
  if(!main)return;
  b.addEventListener('collide',e=>{
   if(!e.body.car)return;
   const speed=Math.abs(e.contact.getImpactVelocityAlongNormal());
   if(speed>1&&p.lastVehicle!==e.body.id){
    p.lastVehicle=e.body.id;
    onPropHit(p,speed,e.body.car);
   }
  });
 }
 function activate(p) {
  active.add(p);
  if(p.rig){
   p.rig.resume();
   for (const c of p.rig.chunks)c.root.visible=true;
   return;
  }
  const root=p.source.build(p.t,{lod:0,variant:p.variant,powered:p.powered});
  StreetAssembly.fit(root,p.scale);
  p.lastPower=p.powered;
  root.position.copy(p.renderPosition);root.quaternion.copy(p.renderQuaternion);
  root.traverse(n=>{if(n.isMesh){n.castShadow=!n.material.transparent;n.receiveShadow=true;}});
  p.rig=StreetAssembly.create(root,{resting:true,onBody:c=>attach(p,c),onBreak:c=>{
   p.broken=true;repairs.add(p);p.restoreAfter=globalThis.CompactCity?1800:360;
   globalThis.commonstreetAgentEvent?.('fixture-break',{site:p.site,part:c.parts[0].name});
  }});
 }
 function suspend(p) {
  if(p.rig.main.pending||!p.rig.suspend())return;
  active.delete(p);
  for(const c of p.rig.chunks){
   PROPS.active.delete(c.proxy);
   c.proxy.body=null;
   c.root.visible=false;
  }
  // A never-disturbed site needs only its location and finish on return.
  if(!p.moved&&!p.broken&&!p.loose.length){p.rig.dispose();p.rig=null;}
 }
 function retire(p) {
  if(!p.visible)return;
  matrix.makeScale(0,0,0);
  for(const mesh of p.visible.meshes){
   mesh.setMatrixAt(p.idx,matrix);
   mesh.instanceMatrix.needsUpdate=true;
  }
  p.visible=null;
 }
 // A plate and its collision shape leave in the same simulation turn.
 // Never rebuild a displaced assembly or bypass the damage queue.
 function clearPlace(p){
  const review=globalThis.HospitalityReview;
  if(!review||!active.has(p)||!p.body||p.t!=='diner-table'||p.variant!==review.used||
     p.moved||p.broken||p.loose.length||p.rig.main.pending||p.body.sleepState!==CANNON.Body.SLEEPING)return false;
  suspend(p);
  if(p.body)return false;
  retire(p);
  p.variant=review.wiped;p.mass=p.P.mass=38;
  activate(p);next=0;
  return true;
 }
 // A mounted bicycle has one motion owner. Retain the assembly and its
 // fasteners, but take the parked compound out of both contact indexes.
 function claim(p) {
  if(!active.has(p)||!p.body||p.source!==globalThis.CycleWorks||p.broken||
   p.riding||p.rig.chunks.length!==1||p.rig.main.pending||
   p.body.sleepState!==CANNON.Body.SLEEPING)return false;
  const moved=p.moved;
  p.moved=true;
  suspend(p);
  if(p.body){p.moved=moved;return false;}
  retire(p);
  p.riding=true;
  if(p.rig.root.parent!==scene)scene.add(p.rig.root);
  p.rig.root.visible=true;
  next=0;
  return true;
 }
 function release(p) {
  if(!p?.riding||p.body||!p.rig)return false;
  p.riding=false;
  p.renderPosition.copy(p.rig.root.position);
  p.renderQuaternion.copy(p.rig.root.quaternion);
  p.x=p.renderPosition.x;p.y=p.renderPosition.y;p.z=p.renderPosition.z;
  activate(p);
  next=0;
  return true;
 }
 function tick(dt,x,z,y=0) {
  for(const p of repairs){
   p.restoreAfter-=dt;
   if(p.restoreAfter>0||p.riding||p.held||p.body||p.loose.some(c=>c.held||c.body)||
      Math.hypot(x-p.x,z-p.z)<96||nearestDistance(p,x,z)<96**2)continue;
   p.rig?.dispose();p.rig=null;p.loose.length=0;p.moved=p.broken=false;
   p.renderPosition.set(p.x,p.y,p.z);
   p.renderQuaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),p.ry);
   p.P.mass=p.mass;disturbed.delete(p);repairs.delete(p);next=0;
  }
  next-=dt;
  if(next<=0||(x-oldX)**2+(z-oldZ)**2>5**2||Math.abs(y-lastHeight)>.75){
   refresh(x,z,y);next=.24;oldX=x;oldZ=z;lastHeight=y;
  }
  for(const p of active) {
   const rig=p.rig;
   if(!p.moved && (p.body.sleepState!==CANNON.Body.SLEEPING||rig.main.pending)) {
    p.moved=true;
    if(p.room)disturbed.add(p);
    scene.add(rig.root);
    // Retire the intact instance in the same frame as an impact.
    next=0;
   }
   if(p.moved){
    rig.update();
    p.renderPosition.copy(rig.root.position);p.renderQuaternion.copy(rig.root.quaternion);
    retire(p);
    if(p.body.sleepState===CANNON.Body.SLEEPING)p.lastVehicle=null;
   }
   if(p.room&&!nearby.has(p)){suspend(p);continue;}
   if(p.loose.length) {
    for(const c of rig.chunks) {
     if(!c.parts[0].node.userData.litter)continue;
     const b=c.body;
     if(!b||b.prop?.held||b.prop?.inWater)continue;
     if((b.position.x-x)**2+(b.position.z-z)**2>30**2)continue;
     const wind=globalThis.CoastalGround?.air(b.position);
     if(wind&&wind.wind>3.2&&wind.exposed) {
      const k=Math.min(1.5,.045*wind.wind);
      const fx=Math.min(12,Math.max(-12,(wind.windX*.42-b.velocity.x)*k));
      const fz=Math.min(12,Math.max(-12,(wind.windZ*.42-b.velocity.z)*k));
      if(fx*fx+fz*fz>.02) {
       b.wakeUp();
       b.force.x+=b.mass*fx;b.force.z+=b.mass*fz;
      }
     }
    }
    if(!p.moved)rig.update();
   }
  }
 }
 function reservedBay(x,z) {return bikeBays.some(b=>Math.abs(b.x-x)<1.9&&Math.abs(b.z-z)<3.9);}
 function survey(){
  const counts={},landmarks=[];
  let visible=0,draws=0,triangles=0;
  for(const p of sites){
   counts[p.t]=(counts[p.t]||0)+1;
   if(p.record||p.t==='menu'||p.site==='market-roof')
    landmarks.push({site:p.site,x:p.x,y:p.y,z:p.z,owner:p.record?.owner});
  }
  for(const b of batches.values()){
   visible+=b.count;
   for(const mesh of b.meshes)if(mesh.visible){
    draws++;triangles+=mesh.geometry.index.count/3*mesh.count;
   }
  }
  return {counts,rooms:{...roomCounts},nearbyRooms:nearby.size,landmarks,active:active.size,batched:{visible,draws,triangles}};
 }
 return {install,tick,register,sites,batches,active,reservedBay,survey,furnish,claim,release,
  ...(globalThis.HospitalityReview?{clearPlace}:{}),nearbyRooms:()=>[...nearby]};
})();
