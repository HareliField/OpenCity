/* Assembly for the development server. No ordinary district imports this
 * file. One phase owns the whole footprint for the life of the document. */
globalThis.VerveSite=(()=>{
 const plan=VerveWorksPlan,revision=qp.get('revision')||'survey';
 if(revision==='survey')return null;
 const cut=revision==='section'?VerveRoadbed.cutStation:null;
 const service=revision==='service';
 const trial=revision==='ground';
 const stage=cut||service||trial||revision==='street'?'markings':revision;
 if(!plan.stages.some(r=>r.id===stage))throw RangeError('Unknown Verve work phase');
 const closed=!!(cut||service||stage!=='markings');
 const owns=plan.owns,groundCut=[plan.bounds];
 const boundary=(i,j,dx,dz)=>i===4&&dx===0&&((j===5&&dz===-1)||(j===6&&dz===1));
 const extension=(i,j,dx,dz)=>!boundary(i,j,dx,dz)||!cut&&['edge','binder','wearing','frames','markings'].includes(stage);
 const west=x=>x>=192&&x<256?'west':x>=256&&x<320?'east':null;
 const feeds={west:{power:true,water:true},east:{power:true,water:true}};
 const where=(x,z)=>z>=320&&z<384&&west(x)||null;
 const powerAt=(x,z)=>feeds[where(x,z)]?.power??true;
 const pressureAt=(x,z)=>feeds[where(x,z)]?.water??true;
 let road,iron,runoff,barriers,contact,ground,hoist=null;
 function start(){
  if(road)throw Error('Verve street already assembled');
  const options={support:!closed,cutZ:cut??undefined,patches:trial?[VerveGround.soil,...VerveFracture.panels]:[]};
  road=VerveRoadbed.build(stage,options);
  iron=VerveIronwork.build(stage,options);scene.add(iron);
  if(closed)barriers=VerveBarriers.install();
  if(!closed&&globalThis.VerveRunoff){
   contact=VerveContact.install(VervePaving.materials(),iron);
   runoff=VerveRunoff.create({visual:true,tracks:qp.get('tracks')==='1'});
   scene.add(runoff.group);
   if(trial)ground=VerveGround.create(runoff);
  }
  for(const inlet of plan.drains)globalThis.CoastalGround?.drain(inlet.x,inlet.z);
 }
 // A stripe cannot float across a change of grade. Split along the same
 // rows, columns and triangle diagonal as the road, even for a short tick.
 function paint(){
  if(stage!=='markings')return;
  const sheet=paintSheet(VervePaving.materials().paint);
  const mark=(p,coords)=>sheet.face(coords.map(([x,z])=>[x,plan.surface(x,z)+p.thickness,z]),
    p.color==='yellow'?LINE_YELLOW:LINE_WHITE);
  function clip(poly,s){
   const out=[];
   for(let j=0;j<poly.length;j++){
    const a=poly[j],b=poly[(j+1)%poly.length],u=s(a),v=s(b);
    if(u>=0)out.push(a);
    if(u*v<0)out.push(a.map((c,i)=>c+(b[i]-c)*u/(u-v)));
   }
   return out;
  }
  const {stations:Z,widths:X}=plan;
  for(const p of plan.markings){
   for(let i=1;i<X.length;i++)for(let j=1;j<Z.length;j++){
    const l=Math.max(X[i-1],p.x0),r=Math.min(X[i],p.x1);
    const a=Math.max(Z[j-1],p.z0,cut??0),b=Math.min(Z[j],p.z1);
    if(r<=l||b<=a)continue;
    const points=[[l,a],[r,a],[r,b],[l,b]];
    const side=([x,z])=>(x-X[i-1])/(X[i]-X[i-1])-(z-Z[j-1])/(Z[j]-Z[j-1]);
    for(const sign of [1,-1]){
     const part=clip(points,q=>sign*side(q));
     if(part.length>2)mark(p,part);
    }
   }
  }
  sheet.finish();
 }
 function moveLift(dt){
  if(!hoist||hoist.done||!dt)return;
  if(hoist.cycle){
   const frame=VerveIronwork.cycleAt(hoist.elapsed+=dt);
   hoist.state=VerveIronwork.service(iron,hoist.id,frame.lift,true,{staged:true});
   hoist.phase=frame.phase;hoist.done=frame.done;
   return;
  }
  const next=Math.min(1,hoist.elapsed+dt/hoist.duration);
  hoist.elapsed=next;
  const t=next*next*(3-2*next);
  const height=hoist.from+(hoist.to-hoist.from)*t;
  hoist.state=VerveIronwork.service(iron,hoist.id,height,true);
  hoist.done=next>=1;
 }
 function step(dt){
  if(!road)return;
  moveLift(dt);runoff?.tick(dt,weather);ground?.step(dt,weather);
  globalThis.NightShift?.step(dt,weather);
  globalThis.VervePassage?.step(dt,weather);
 }
 // Each grate sits at zero datum. A tyre centred on a slot can also
 // bear on the closest crossbar, at most half a pitch away (46.5 mm).
 function grateOffset(x,z){
  if(!closed&&iron)for(const d of plan.drains){
   const g=d.grate;
   if(Math.abs(x-d.x)>g.barLength/2||Math.abs(z-d.z)>d.frame.length/2)continue;
   const i=Math.round((z-g.firstCenterZ)/g.pitch);
   if(i>=0&&i<g.count)return g.firstCenterZ+i*g.pitch-z;
  }
  return 0;
 }
 function wheelReport(){
  if(typeof player==='undefined'||!player.car?.veh)return [];
  return player.car.veh.wheelInfos.map((w,i)=>{
   const hit=w.raycastResult,p=hit.hitPointWorld;
   const tyre=globalThis.VerveTyreContact?.report(w);
   if(!hit.body)return {wheel:i,touching:false,tyre};
   return {wheel:i,touching:true,tyre,x:p.x,z:p.z,y:p.y,error:builtStreetHeight(p.x,p.z)-p.y,
    material:Object.keys(PH.mat).find(k=>PH.mat[k]===hit.body.material),slip:w.frictionSlip};
  });
 }
 // Log actual wheel hits at drawn poses, without ever changing the
 // vehicle. For a walking survey we can measure the ground reference
 // under the root only. Shoe contact still needs inspection in the film.
 let pass=null,fixture=null,lastSample=null;
 const probe=new THREE.Vector3();
 function beginPass(station,object){
  if(closed)throw Error('Observer passes require a finished surface');
  const row=object==='excavated-lane'&&ground?{...VerveFracture.route,impact:true}:
   [plan.cover,...plan.drains].find(d=>d.id===object);
  if(!row)throw RangeError('Unknown contact station');
  lastSample=null;fixture=row;
  if(row.impact)globalThis.VerveTyreContact?.reset?.();
  pass={station,object,frames:0,seen:[0,0,0,0],sampleErrors:0,worstMismatch:0,minSill:null,
   nearestGap:null,minZ:null,maxZ:null,touched:0,minSpeed:null,maxSpeed:null,
   mode:player.car?'car':'foot'};
 }
 function endPass(){pass=null;fixture=null;}
 function readPass(){
  if(!pass||lastSample===time)return;
  lastSample=time;
  const car=player.car,p=car?.pos||player.pos,m=pass;
  const D=fixture;
  function visit(x,z){
   const dx=Math.abs(x-D.x),dz=Math.abs(z-D.z);
   const gap=D.impact?Math.hypot(dx,dz)-.67:D===plan.cover?Math.hypot(dx,dz)-D.lid.radius:
    Math.max(dx-D.grate.barLength/2,dz-D.frame.length/2);
   m.nearestGap=Math.min(m.nearestGap??Infinity,gap);
   if(gap<=0)m.touched++;
   return gap<=0;
  }
  m.frames++;m.minZ=Math.min(m.minZ??Infinity,p.z);m.maxZ=Math.max(m.maxZ??-Infinity,p.z);
  const speed=Math.abs(car?.speed??player.spd??0);
  m.minSpeed=Math.min(m.minSpeed??Infinity,speed);m.maxSpeed=Math.max(m.maxSpeed??0,speed);
  if(!car){
   if(visit(p.x,p.z)){
    const miss=Math.abs(builtStreetHeight(p.x,p.z)-p.y);
    if(!Number.isFinite(miss)||miss>.006)m.sampleErrors++;
    if(Number.isFinite(miss))m.worstMismatch=Math.max(m.worstMismatch,miss);
   }
   return;
  }
  for(const hit of wheelReport()){
   if(D.impact&&hit.tyre){
    const r=hit.tyre;
    m.envelopes=(m.envelopes||0)+1;
    if(r.kind==='fragment')m.stoneContacts=(m.stoneContacts||0)+1;
    if(Number.isFinite(r.penetration))m.deepestIntrusion=Math.max(m.deepestIntrusion||0,r.penetration);
    if(Number.isFinite(r.roadGap))m.minRoadGap=Math.min(m.minRoadGap??Infinity,r.roadGap);
    if(Number.isFinite(r.fragmentGap))m.minStoneGap=Math.min(m.minStoneGap??Infinity,r.fragmentGap);
    const measure=globalThis.VerveTyreContact.measure(car.veh.wheelInfos[hit.wheel]);
    if(measure){
     m.drawnChecks=(m.drawnChecks||0)+1;
     m.drawnIntrusion=Math.max(m.drawnIntrusion||0,measure.penetration);
    }
   }
   if(!hit.touching){
    if(D.impact)m.freeTravel=(m.freeTravel||0)+1;else m.sampleErrors++;
    continue;
   }
   if(!visit(hit.x,hit.z))continue;
   m.seen[hit.wheel]++;
   if(D.impact)m.maxDrop=Math.max(m.maxDrop||0,plan.surface(hit.x,hit.z)-hit.y);
   if(D.impact&&hit.tyre?.kind==='fragment')continue;
   if(!Number.isFinite(hit.error)||Math.abs(hit.error)>.003)m.sampleErrors++;
   if(Number.isFinite(hit.error))m.worstMismatch=Math.max(m.worstMismatch,Math.abs(hit.error));
  }
  // Conservative sill envelope between the wheel arches (coastal-coupe.js
  // sill height and fleet ground clearance). Excludes front/rear bumpers.
  const s=car.spec;
  for(const side of [-1,1])for(let k=-5;k<=5;k++){
   probe.set(side*s.W*.5,s.gc,(s.wb-s.wr-.08)*k/5);
   probe.applyQuaternion(car.mesh.quaternion).add(car.mesh.position);
   const clearance=probe.y-builtStreetHeight(probe.x,probe.z);
   m.minSill=Math.min(m.minSill??Infinity,clearance);
  }
 }
 function report(){
  const lots={};
  if(typeof CITY_SERVICES!=='undefined'&&CITY_SERVICES.root){
   for(const [side,x] of [['west',244],['east',268]]){
    const lot=supplyAt(x,350);
    lots[side]={...feeds[side],volts:lot.volts,kPa:lot.pressure,
     draw:lot.localDraw,discharge:lot.localDischarge,
     transitDraw:lot.draw-lot.localDraw,transitDischarge:lot.discharge-lot.localDischarge};
   }
  }
  return {revision,stage,closed,section:cut,sun:globalThis.VerveShade?.report(),lens:globalThis.VerveLens?.report(),frontageLights:contact?.sources(),ground:ground?.report(),pass:pass&&{...pass,seen:pass.seen.slice(),loads:fixture?.impact?globalThis.VerveTyreContact?.evidence?.():undefined},geometry:road?.stats,barriers:barriers?.userData.count,
   installation:hoist?.state||null,travelPhase:hoist?.phase||null,travelDone:hoist?.done??true,lots,runoff:runoff?.report(),wheels:wheelReport(),
   passage:globalThis.VervePassage?.report(),bakery:globalThis.NightShift?.report()};
 }
 function supervise(c){
  if(!road)throw Error('Play the street before inspecting a service');
  switch(c.action||'read'){
   case 'read':break;
   case 'rolling':{
    const car=player.car;
    if(!ground||!car?.phys||car.dead||DistrictTest.meta.mode!=='quiet')
     throw Error('Use a working car in the quiet two-block ground review');
    if(Math.abs(car.pos.x-253.64)>.07||Math.abs(car.pos.z-324.9)>.15||Math.abs(wrapA(car.h))>.03)
     throw Error('Start at the Studio line, facing Foundry');
    // Rolling approach to the short test strip. From this point on,
    // wheel speed, coast losses and suspension are entirely simulated.
    const speed=16.67;
    car.body.velocity.set(Math.sin(car.h)*speed,0,Math.cos(car.h)*speed);
    for(const w of car.veh.wheelInfos)w.deltaRotation=speed*PHYS_DT/w.radius;
    car.body.wakeUp();physCarRead(car);moveCamera(0);
    break;
   }
   case 'impact':{
    if(!ground)throw Error('Open the ground review first');
    const x=c.x??VerveFracture.route.x,z=c.z??VerveFracture.route.z;
    if(!ground.impact(x,builtStreetHeight(x,z),z,c.delay??.6))
     throw Error('Choose an intact or damaged asphalt panel and a delay between 0 and 2 seconds');
    break;
   }
   case 'dig':
    if(!ground||!ground.startStroke(player))throw Error('Stand still facing the open soil, with free hands');
    break;
   case 'reset-ground':
    if(!ground||player.down>0||player.car)throw Error('Stand in the ground review to restore the sample');
    ground.reset();break;
   case 'slip':
    if(!ground||player.car||player.down>0||ground.busy||!ground.clay.grid.contains(player.pos.x,player.pos.z))
     throw Error('Stand on the exposed bed for a fall test');
    if(!ground.slip(player))throw Error('Stand with free hands in the repair bed');
    break;
   case 'cycle':
   case 'release':{
    if(!service||!closed)throw Error('Use the closed service inspection');
    if(hoist&&(!hoist.done||!hoist.state.seated))throw Error('Wait for the load to seat');
    const cycle=c.action==='cycle';
    if(hoist?.state.rigged&&hoist.id!==c.id)throw Error('Release the seated rig before relocating it');
    if(!cycle&&(!hoist?.state.rigged||hoist.id!==c.id))throw Error('No seated rig here');
    const state=VerveIronwork.service(iron,c.id,0,true,{staged:cycle});
    hoist={id:c.id,elapsed:0,done:!cycle,phase:cycle?'Attached':'Seated',cycle,state};
    break;
   }
   case 'lift':{
    if(!service||!closed)throw Error('Use the closed service inspection');
    if(hoist?.state.rigged&&hoist.state.seated)throw Error('Release the seated rig first');
    if(hoist&&(!hoist.done||(hoist.id!==c.id&&!hoist.state.seated)))throw Error('Seat the active assembly before changing the lift');
    if(!Number.isFinite(c.metres)||c.metres<0||c.metres>.56)throw Error('Choose travel from 0 to 0.56 m');
    const from=hoist?.id===c.id?hoist.state.lift:0;
    const state=VerveIronwork.service(iron,c.id,from,true);
    hoist={state,id:c.id,from,to:c.metres,elapsed:0,duration:Math.max(.65,Math.abs(c.metres)*4.4),done:false};break;
   }
   case 'supply':{
    if(!Object.hasOwn(feeds,c.side)||!['power','water'].includes(c.service)||typeof c.on!=='boolean')
     throw Error('Choose the west or east branch, water or power and a boolean on value');
    feeds[c.side][c.service]=c.on;
    CITY_SERVICES.next=0;updateServiceGraph(0);
    globalThis.NightShift?.step(0,weather);
    globalThis.VervePassage?.step(0,weather);
    if(c.service==='power'&&typeof updateInteriors==='function'&&typeof player!=='undefined'&&player){
     INTERIORS.clock=0;updateInteriors(0,player.pos.x,player.pos.z);
     if(typeof updateStreetLighting==='function'&&typeof PROPS!=='undefined'&&PROPS.glow){
      STREET.sample=0;updateStreetLighting(0,player.pos.x,player.pos.z);
     }
    }
    break;
   }
   case 'blockage':{
    if(!runoff||!Number.isFinite(c.ratio)||c.ratio<0||c.ratio>1||
       !['west-inlet','east-inlet','storm'].includes(c.id))throw Error('Choose a finished-street inlet and a fraction from 0 to 1');
    runoff.setBlockage(c.id,c.ratio);break;
   }
   default:throw Error('Unknown site operation');
  }
  return report();
 }
 return {closed,stage,revision,cut,owns,boundary,extension,groundCut,start,paint,report,step,supervise,powerAt,pressureAt,grateOffset,
  beginPass,readPass,endPass,get ground(){return ground;},landing:trial?VerveGround.start:null,
  lighting(){if(contact)contact.update(cars,camera.position,player?.car);},
  restore(){contact?.restore();},
  roadMeshes(){
   const surfaces=road?.group.children.filter(m=>m.isMesh&&m.visible)||[];
   if(ground)for(const tile of ground.road.tiles)surfaces.push(tile.mesh);
   return surfaces;
  },
  get tread(){return runoff?.tread;},
  sample(x,z){return runoff?.sample(x,z);}};
})();
