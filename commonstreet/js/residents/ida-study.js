/* Wash House fitting only. The ordinary shift still owns the resident ID.
 * Use one sampled clock for the body, the basket and the sewn outer layer.
 * The trolley and its brakes are part of the dressing-room take. */
globalThis.IdaStudy=(()=>{
 const id='AH-R0001',base='assets/residents/coastal-cast/'+id+'/';
 const station={id,name:'Ida Mercer · Basket fitting',visitorAngle:26,fixedAir:true,reacts:true};
 let active;
 const ramp=(a,b,t)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u);
 };
 const band=(a,b,c,d,t)=>ramp(a,b,t)*(1-ramp(c,d,t));
 // The last sleeve ring points down the forearm, but the scanned heel
 // of the palm points forward. Bend both copies of the rim in bind space,
 // fading to zero slope before the pads. The GLB owns private attributes.
 function fitWrist(mesh){
  const {position:p,normal:n}=mesh.geometry.attributes;
  const normal=new THREE.Vector3();
  for(let i=0;i<p.count;i++){
   // HandL/R bind pivots in metres, from AH-R0001/movement.py.
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)-.090;
   if(z>=.030||(Math.abs(x)-.279)**2+(y-.915)**2+z*z>=.058**2)continue;
   const u=(.030-z)/.052,dx=-.005*Math.sign(x),dy=.016;
   // Keep some fullness across the wrist. Taper to zero before the
   // finger pads and transform the normal with the same deformation.
   const side=Math.sign(x),rx=x-side*.279,ry=y-.915;
   const t=Math.min(1,Math.max(0,(.021-z)/.039)),full=t*t*(3-2*t),slope=6*t*(1-t)/.039;
   const wx=.09,wy=.19;
   p.setXY(i,x+dx*u*u+wx*full*rx,y+dy*u*u+wy*full*ry);
   // Inverse transpose of the quadratic shear, including UV duplicates.
   normal.fromBufferAttribute(n,i);
   normal.x/=1+wx*full;normal.y/=1+wy*full;
   normal.z+=2*u/.052*(dx*normal.x+dy*normal.y)+slope*(wx*rx*normal.x+wy*ry*normal.y);
   normal.normalize();
   n.setXYZ(i,normal.x,normal.y,normal.z);
  }
  p.needsUpdate=n.needsUpdate=true;
 }
 // Integrated smoothstep. A short brake and longer return lose the same
 // amount of work time at every playback rate, including a missed update.
 function integral(a,b,t){
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
  return Math.max(0,t-b)+(b-a)*u*u*u*(1-.5*u);
 }
 const delay=t=>.9*(integral(.04,.18,t)-integral(.31,.75,t));
 // The native projector re-seated the front of the jacket across the
 // unused ends of this particular take. A record includes the matching
 // unloaded hand rotations. Decode once, leaving the GLB and packet intact.
 function recovery(packet,tag,frames,cloth,n){
  const stride=n+frames[0].length;
  if(packet.byteLength!==16+40*stride*2)throw Error('Incomplete Ida recovery');
  const header=new DataView(packet);
  if(header.getUint32(0,true)!==0x31414449||header.getUint32(4,true)!==tag||
     header.getUint32(8,true)!==stride)throw Error('Mismatched Ida recovery');
  let sum=2166136261;
  for(const value of new Uint8Array(packet,16))sum=Math.imul(sum^value,16777619);
  if(sum>>>0!==header.getUint32(12,true))throw Error('Invalid Ida recovery checksum');
  const data=new Int16Array(packet,16);
  for(let i=0;i<40;i++){
   const frame=(151+i)%frames.length,offset=i*stride;
   for(let j=0;j<n;j++){
    const k=frame*n+j;
    const corrected=cloth[k]+data[offset+j];
    if(Math.abs(corrected)>32767)throw Error('Ida recovery exceeds jacket precision');
    cloth[k]=corrected;
   }
   const row=frames[frame];
   for(let j=0;j<row.length;j++)row[j]+=data[offset+n+j]/50000;
  }
 }
 function animate(actor,model,packet,extra){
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
  recovery(extra,tag,frames,cloth,n);
  fitWrist(face);fitWrist(find('Forearms'));
  p.setUsage(THREE.DynamicDrawUsage);
  coat.geometry.attributes.normal.setUsage(THREE.DynamicDrawUsage);
  model.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;}});
  let phase=0,attention=0,gaze=0,last=-1;
  let age=2,loud=false,bearing=0;
  let requested=false,working=false,restTime=0;
  function tick(dt,{near=false,yaw=0,startle=false,sourceYaw=yaw,work}={}){
   dt=Number.isFinite(dt)?Math.min(.12,Math.max(0,dt)):0;
   if(startle&&!loud&&age>=1.5){
    age=0;
    bearing=Number.isFinite(sourceYaw)?Math.max(-1,Math.min(1,sourceYaw/.69)):0;
   }
   loud=!!startle;
   const lost=age<.75?delay(age+dt)-delay(age):0;
   age=Math.min(2,age+dt);
   // The Workshop loops. An explicit work signal starts one transfer
   // on the rising edge. Always finish the placement before resting.
   if(work===undefined||work&&!requested)working=true;
   requested=!!work;
   if(working){
    phase+=dt-lost;
    if(phase>=duration-1e-8){
     working=work===undefined;
     phase=working?Math.max(0,phase-duration):0;
    }
   }
   restTime=working?0:restTime+dt;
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
   const visitor=near?(working?lift:1):0,turn=Number.isFinite(yaw)?Math.min(1,Math.max(-1,yaw/.69)):0;
   attention+=(visitor-attention)*-Math.expm1(-7*dt);
   gaze+=(turn-gaze)*-Math.expm1(-22*dt);
   // A door closing catches her eye. Keep the loaded arms, head and
   // collar on the same measured path through the interruption.
   const listen=band(.07,.21,.43,.94,age);
   // Replace a nearby scripted blink so braking cannot stretch it out
   // or cause a second closure as the basket starts moving again.
   const blinkDistance=working?Math.min(Math.abs(phase-.55),Math.abs(phase-3.09),Math.abs(phase-5.63)):
    Math.abs(restTime%4.31-2.27);
   const regular=1-ramp(.011,.102,blinkDistance);
   const blink=Math.max(band(.012,.068,.104,.196,age),regular*(1-band(.012,.068,.90,1.12,age)));
   const smile=.51*band(2.03,2.91,3.92,4.71,phase);
   const weights=face.morphTargetInfluences;
   weights[0]=blink;weights[1]=(smile+.19*attention)*(1-.76*listen);
   weights[2]=(.28+.44*band(.09,.87,5.55,6.71,phase))*(1-smile)*(1-blink)*(1-attention)*(1-listen);
   const look=.56*band(1.99,2.66,3.51,4.2,phase)*(1-attention)+gaze*attention;
   weights[3]=(look*(1-listen)+.86*bearing*listen)*(1-blink);
   actor.activity=age<.43?'Steady':age<.94?'Listen':!working?'Rest':phase<.93?'Reach':phase<1.48?'Grip':phase<2.51?'Lift':phase<4.12?'Hold':
    phase<5.26?'Lower':phase<5.9?'Release':'Recover';
  }
  tick(0,{work:false});return tick;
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
  const read=file=>fetch(base+file,{signal:abort.signal}).then(res=>{
   if(!res.ok)throw Error('Missing Ida windbreaker motion');return res.arrayBuffer();
  });
  actor.ready=Promise.all([model,read('jacket.bin'),read('recovery.bin')]).then(([,bytes,extra])=>{
   if(active!==actor)return null;
   animation=animate(actor,owner.scene,bytes,extra);root.add(owner.scene);
   return actor;
  }).catch(e=>{if(active!==actor)return null;actor.release();throw e;});
  return actor;
 }
 return {id,station,acquire};
})();
