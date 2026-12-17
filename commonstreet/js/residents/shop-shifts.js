/* Resident workstations keep the roster ID while leasing just one new
 * wardrobe per worker. Coordinates use the same floor as the store model.
 * A loading or inactive worker has neither a collision body nor a mesh. */
globalThis.ShopShifts=(()=>{
 const records=[
  {id:'AH-R0046',name:'Miro Quade',approved:true,business:'Seabreeze Market',role:'Checking shelf prices',factory:'MiroQuade',
   windows:[[6.5,11.5],[15.5,19.5]],x:982.358,y:.17,z:606.449,yaw:Math.PI/2,
   visit:[981.67,608.41],width:.46,depth:.48,eyes:1.566,
   inspect:station=>ShoreShops.inspectRack(station),view:[-Math.PI*.65,.10,.89]},
  {id:'AH-R0384',name:'Ivy Knight',approved:true,business:'Coastal Vinyl',role:'Checking a sleeve',factory:'IvyKnight',
   windows:[[9,13],[14,18]],x:1006.535,y:.17,z:664.406,yaw:Math.PI,
   visit:[1005.74,662.18],width:.48,depth:.44,eyes:1.573,
   inspect:station=>ShoreShops.inspectTill(station),view:[.24,.14,1.1]},
  {id:'AH-R0101',name:'Suki Mossman',approved:true,business:'Verve Nail Studio',role:'Comparing colours',factory:'SukiMossman',
   windows:[[9.5,13.5],[14.5,18]],x:240.09,y:.174,z:339.7,yaw:0,
   visit:[238.8,339.50],cameraOffset:.625,width:.49,depth:.46,eyes:1.53,
   inspect:station=>VerveStudio.inspectStation(station),view:[-Math.PI*.475,.098,.89],visitorAngle:-35,turnLimit:.92},
  {id:'AH-R0061',name:'Mavis Yeo',approved:false,business:'Paper & Pine Books',role:'Tracing a coastal map',factory:'MavisYeo',
   windows:[[9,12.5],[13.5,18]],x:240.61,y:.174,z:347.405,yaw:Math.PI/2,
   visit:[242.43,347.10],width:.49,depth:.46,eyes:1.54,reacts:true,
   inspect:station=>AtlasDesk.inspectStation(station),view:[.38,.17,1.16]}
 ];
 // Waterfront storefronts face each other across Studio Boulevard in
 // the coastal edition. Shift the visitor marks with the two workstations.
 if(globalThis.CompactCity)for(const row of records.slice(0,2)){
  row.x-=9*64;row.z-=5*64;row.visit[0]-=9*64;row.visit[1]-=5*64;
 }
 const directory=new Map(records.map(row=>[row.id,row]));
 const solids=[];
 let elapsed=0;
 const schedule=(row,hour)=>row.windows.some(([a,b])=>hour>=a&&hour<b);
 function available(id){
  const row=directory.get(id);
  return !!(row&&globalThis[row.factory]?.acquire&&(!globalThis.DistrictTest||DistrictTest.inside(row.x,row.z))&&
   (row.approved||typeof qp!=='undefined'&&qp.get('staff')==='trial')&&schedule(row,weather.hour));
 }
 function retire(row,record){
  if(!record||record.released)return;
  if(row.live===record)row.live=null;
  record.released=true;
  if(record.bounds){
   const index=solids.indexOf(record.bounds);
   if(index>=0)solids.splice(index,1);
  }
  if(record.body)physRemove(record.body);
  if(record.actor?.root.parent)record.actor.root.parent.remove(record.actor.root);
  record.actor?.release();
  ResidentCast.releaseShift(record,row.id);
 }
 function fail(row,record,error){
  if(record.released)return;
  retire(row,record);
  row.retry=elapsed+20;
  console.warn('Shop shift unavailable',row.id,error);
 }
 function begin(row){
  const current={personId:row.id,shopShift:true};
  if(!ResidentCast.claimShift(current,row.id))return;
  row.live=current;
  try{
   current.actor=globalThis[row.factory].acquire();
   const actor=current.actor;
   if(!actor){retire(row,current);row.retry=elapsed+1;return;}
   Promise.resolve(actor.ready).then(result=>{
    if(row.live!==current||current.released)return;
    if(result===null){retire(row,current);return;}
    actor.root.position.set(row.x,row.y,row.z);
    actor.root.rotation.y=row.yaw;
    globalThis.ShopRecovery?.attach(actor);
    current.ready=true;
   }).catch(error=>fail(row,current,error));
  }catch(error){fail(row,current,error);}
 }
 function place(row,record,pos){
  if(Math.abs(pos.y-row.y)<1.8&&Math.hypot(pos.x-row.x,pos.z-row.z)<.95)return false;
  const x=row.x,z=row.z,w=row.width/2,d=row.depth/2;
  // The small fixed torso leaves hand reach and shoulder clearance separate.
  // Never install through a nearby visitor, cyclist or fallen carton.
  const ride=globalThis.CycleRide?.current;
  if(ride&&Math.hypot(ride.pos.x-x,ride.pos.z-z)<1.45&&Math.abs(ride.pos.y-row.y)<1.9)return false;
  if(typeof peds!=='undefined'&&peds.some(p=>!p.dead&&Math.abs(p.pos.y-row.y)<1.9&&
   Math.hypot(p.pos.x-x,p.pos.z-z)<.82))return false;
  if(typeof PROPS!=='undefined')for(const o of PROPS.active){
   const b=o.body;if(!b)continue;
   if(Math.abs(b.position.x-x)>4||Math.abs(b.position.z-z)>4)continue;
   if(b.aabbNeedsUpdate)b.updateAABB();
   const a=b.aabb;
   if(a.upperBound.x>x-w&&a.lowerBound.x<x+w&&a.upperBound.z>z-d&&a.lowerBound.z<z+d&&
    a.lowerBound.y<row.y+1.7&&a.upperBound.y>row.y+.02)return false;
  }
  const bounds={x0:x-w,x1:x+w,z0:z-d,z1:z+d,y0:row.y,h:row.y+1.71};
  const body=physBox(bounds.x0,bounds.x1,bounds.y0,bounds.h,bounds.z0,bounds.z1);
  record.bounds=bounds;record.body=body;solids.push(bounds);
  scene.add(record.actor.root);
  record.actor.root.updateMatrixWorld(true);
  if(globalThis.VerveSite)globalThis.VerveBounds?.worker(row.id,record.actor.root);
  return true;
 }
 function update(dt,pos){
  elapsed+=dt;
  for(const row of records){
   const live=row.live,dx=pos.x-row.x,dz=pos.z-row.z;
   const d2=dx*dx+dz*dz,dy=pos.y-row.y;
   // The review district is only two blocks. A fast crossing can pass
   // the far end of a shift radius and return before an outfit reloads.
   const reach=globalThis.VerveSite&&row.x>230&&row.x<270?(live?61:52):(live?35:24);
   if(!available(row.id)||d2>reach**2||Math.abs(dy)>(live?5.5:3.3)||ResidentCast.excluded(row.id)){
    retire(row,live);continue;
   }
   if(!live){
    if(!(elapsed<row.retry))begin(row);
    continue;
   }
   if(!live.ready)continue;
   if(!live.bounds&&!place(row,live,pos))continue;
   const yaw=Math.atan2(dx,dz)-row.yaw;
   const face=Math.atan2(Math.sin(yaw),Math.cos(yaw));
   const near=Math.abs(dy)<1.2&&d2<3.55**2&&Math.abs(face)<2&&
    rayWorld(row.x,row.z,pos.x,pos.z,row.y+row.eyes,pos.y+1.48,.025,true,true)>=.995;
   globalThis.ShopRecovery?.approach(live.actor,dt,near,d2,face);
   // Keep an uninterrupted close performance. Amortise distant breathing.
   live.pending=(live.pending||0)+dt;
   if(live.pending<.078&&d2>13**2)continue;
   const step=live.pending;live.pending=0;
   const wind=globalThis.CoastalGround?.air(row)?.wind||0,turn=row.turnLimit??.65;
   try{
    const startle=!!live.cue;
    live.cue=false;
    live.actor.update(Math.min(.12,step),{near,startle,yaw:near?Math.max(-turn,Math.min(turn,face)):0,wind});
   }catch(error){fail(row,live,error);}
  }
 }
 // A latch or a dropped load is a one-shot cue. Separate floors, walls
 // and an actor's own recovery interval all suppress spurious reactions.
 function disturb(x,y,z){
  if(!Number.isFinite(x+y+z))return;
  for(const row of records){
   const live=row.live;
   if(!row.reacts||!live?.bounds||elapsed<live.recoverAt||Math.abs(y-row.y-.9)>1.5)continue;
   const dx=x-row.x,dz=z-row.z,d2=dx*dx+dz*dz;
   if(d2>25||d2<.01)continue;
   // Stop short of the door itself when testing the arriving cue.
   const end=1-Math.min(.95,.15/Math.sqrt(d2));
   if(rayWorld(row.x,row.z,row.x+dx*end,row.z+dz*end,row.y+row.eyes,Math.max(row.y+1.38,y),.02,true,true)<.995)continue;
   live.cue=true;live.recoverAt=elapsed+2.25;
  }
 }
 function meet(id){
  if(!available(id))return false;
  const row=directory.get(id);
  const other=ResidentCast.active(id);
  if(other&&other!==row.live)return false;
  const [x,z]=row.visit;
  // Keep the player beside the line of sight so the person at the station
  // can be seen over a shoulder with the normal chase camera.
  relocatePlayer(new THREE.Vector3(x,row.y,z),Math.atan2(row.x-x,row.z-z)+(row.cameraOffset??.37));
  globalThis.commonstreetAgentEvent?.('met-resident',{personId:id,business:row.business});
  return true;
 }
 function roster(){
  const out=[];
  for(const row of records)if(row.live?.bounds){
   const identity=ResidentCast.get(row.id);
   out.push({id:'shift-'+row.id,personId:row.id,name:identity?.name,kind:identity?.occupation,
    appearance:'fitted',team:'civilian',position:{x:row.x,y:row.y,z:row.z},yaw:row.yaw,
    activity:row.live.actor.activity||row.role,at:row.business});
  }
  return out;
 }
 return {available,records,solids,update,meet,roster,disturb};
})();
