/* Wash House fitting only. The ordinary shift still owns the resident ID.
 * Use one sampled clock for the body, the basket and the sewn outer layer.
 * The trolley and its brakes are part of the dressing-room take. */
globalThis.IdaStudy=(()=>{
 const id='AH-R0001',base='assets/residents/coastal-cast/'+id+'/';
 const station={id,name:'Ida Mercer · Basket fitting',visitorAngle:26,fixedAir:true};
 let active;
 const ramp=(a,b,t)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u);
 };
 const band=(a,b,c,d,t)=>ramp(a,b,t)*(1-ramp(c,d,t));
 function animate(actor,model,packet){
  const find=k=>model.getObjectByName(k);
  const coat=find('Windbreaker'),basket=find('Basket'),face=find('Ida');
  if(!coat||!basket?.isBone||![4,5].includes(face?.morphTargetInfluences?.length))throw Error('Incomplete Ida fitting');
  const {frames,basket:offsets,hz,order,tag,units}=coat.userData;
  const pelvis=find('Pelvis'),handles=find('Grips');
  const {pelvis:shift,squeeze,pressure}=coat.userData;
  if(shift&&(!pelvis?.isBone||shift.length!==frames.length||shift.some(v=>v.length!==3||!v.every(Number.isFinite)))||
     squeeze&&(!handles?.morphTargetInfluences?.length||squeeze.length!==frames.length||!squeeze.every(Number.isFinite))||
     pressure&&(face.morphTargetInfluences.length!==5||pressure.length!==frames.length||!pressure.every(Number.isFinite)))
   throw Error('Invalid Ida contact tracks');
  const pelvisRest=pelvis?.position.clone();
  const joints=order.map(find),p=coat.geometry.attributes.position,rest=p.array.slice(),n=rest.length;
  if(!frames.length||!Number.isFinite(hz)||hz<=0||!Number.isFinite(units)||units<=0||
   offsets.length!==frames.length||offsets.some(v=>v.length!==3||!v.every(Number.isFinite))||
   frames.some(v=>v.length!==joints.length*3||!v.every(Number.isFinite))||joints.some(j=>!j?.isBone)||
   packet.byteLength!==4+2*n*frames.length||new DataView(packet).getUint32(0,true)!==tag)
   throw Error('Ida needs the matching body and windbreaker track');
  const cloth=new Int16Array(packet,4),origin=basket.position.clone(),duration=frames.length/hz;
  p.setUsage(THREE.DynamicDrawUsage);
  coat.geometry.attributes.normal.setUsage(THREE.DynamicDrawUsage);
  model.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;}});
  let phase=0,attention=0,gaze=0,last=-1;
  function tick(dt,{near=false,yaw=0}={}){
   dt=Number.isFinite(dt)?Math.min(.12,Math.max(0,dt)):0;
   phase=(phase+dt)%duration;
   if(duration-phase<1e-8)phase=0;
   actor.phase=phase;
   const frame=phase*hz,a=Math.floor(frame),b=(a+1)%frames.length,k=frame-a;
   if(last!==frame){
    const left=frames[a],right=frames[b],x=offsets[a],y=offsets[b];
    const angle=i=>left[i]+k*(right[i]-left[i]);
    for(let i=0;i<joints.length;i++)joints[i].rotation.set(angle(3*i),angle(3*i+1),angle(3*i+2),'XYZ');
    basket.position.set(x[0]+k*(y[0]-x[0]),x[1]+k*(y[1]-x[1]),x[2]+k*(y[2]-x[2])).add(origin);
    if(shift){
     const from=shift[a],to=shift[b];
     pelvis.position.set(from[0]+k*(to[0]-from[0]),from[1]+k*(to[1]-from[1]),from[2]+k*(to[2]-from[2])).add(pelvisRest);
    }
    if(squeeze)handles.morphTargetInfluences[0]=squeeze[a]+k*(squeeze[b]-squeeze[a]);
    if(pressure)face.morphTargetInfluences[4]=pressure[a]+k*(pressure[b]-pressure[a]);
    for(let i=0;i<n;i++){
     const u=cloth[a*n+i],v=cloth[b*n+i];
     p.array[i]=rest[i]+(u+k*(v-u))/units;
    }
    p.needsUpdate=true;coat.geometry.computeVertexNormals();last=frame;
   }
   const lift=band(1.48,2.51,4.12,5.26,phase);
   // Acknowledge only after securing the load. The head and shoulders
   // retain the physically verified take. The eyes can lead the return.
   const visitor=near?lift:0,turn=Number.isFinite(yaw)?Math.min(1,Math.max(-1,yaw/.69)):0;
   attention+=(visitor-attention)*-Math.expm1(-7*dt);
   gaze+=(turn-gaze)*-Math.expm1(-22*dt);
   const blink=1-ramp(.011,.102,Math.min(Math.abs(phase-.55),Math.abs(phase-3.09),Math.abs(phase-5.63)));
   const smile=.51*band(2.03,2.91,3.92,4.71,phase);
   const weights=face.morphTargetInfluences;
   weights[0]=blink;weights[1]=smile+.19*attention;
   weights[2]=(.28+.44*band(.09,.87,5.55,6.71,phase))*(1-smile)*(1-blink)*(1-attention);
   weights[3]=(.56*band(1.99,2.66,3.51,4.2,phase)*(1-attention)+gaze*attention)*(1-blink);
   actor.activity=phase<.93?'Reach':phase<1.48?'Grip':phase<2.51?'Lift':phase<4.12?'Hold':
    phase<5.26?'Lower':phase<5.9?'Release':'Recover';
  }
  tick(0);return tick;
 }
 function acquire(){
  if(active)return null;
  const root=new THREE.Group(),abort=new AbortController();
  root.name='Ida Mercer';root.userData.residentId=id;
  let animation,owner;
  const actor=active={root,activity:'Loading',phase:0,
   update(dt,cue){animation?.(dt,cue);},
   release(){
    if(active!==actor)return;
    active=null;abort.abort();root.parent?.remove(root);root.clear();
    owner?.dispose();owner=animation=null;actor.activity='Released';
   }};
  const model=ResidentAssets.load(base+'ida.glb').then(asset=>{
   if(active!==actor)asset.dispose();else owner=asset;
  });
  const packet=fetch(base+'jacket.bin',{signal:abort.signal}).then(res=>{
   if(!res.ok)throw Error('Missing Ida windbreaker motion');return res.arrayBuffer();
  });
  actor.ready=Promise.all([model,packet]).then(([,bytes])=>{
   if(active!==actor)return null;
   animation=animate(actor,owner.scene,bytes);root.add(owner.scene);
   return actor;
  }).catch(e=>{if(active!==actor)return null;actor.release();throw e;});
  return actor;
 }
 return {id,station,acquire};
})();
