/* Seabright Court exercise review. Positions in metres from the machine's
 * floor datum. Only the stock suit uses these shoe and hand measurements. */
globalThis.ExerciseFit=(()=>{
 const T=THREE,V=T.Vector3,Q=T.Quaternion;
 const point=o=>o.getWorldPosition(new V()),rotation=o=>o.getWorldQuaternion(new Q());
 const frame=(x,y,z)=>new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
 const turn=(b,q)=>{
  b.quaternion.copy(rotation(b.parent).invert().multiply(q));
  b.updateWorldMatrix(false,true);
 };
 function review(){
  if(!['localhost','127.0.0.1','[::1]'].includes(globalThis.location?.hostname))return false;
  const query=new URLSearchParams(location.search);
  return query.get('exercise')==='review'&&query.get('study')!=='player';
 }
 function prepare(c){
  if(!review()||c.name!=='Male_Adult_07'||!c.model.getObjectByName('m013_hipoly_81_bones_opacity_1'))return null;
  const rest=nodeMap(TPL[c.name].scene),bones=nodeMap(c.model);
  const joints=Object.values(bones).filter(b=>b.isBone&&rest[b.name]&&
   /^Bip01_(Pelvis|Spine[12]?|Neck|Head|[LR]_.*)$/.test(b.name));
  return {rest,bones,joints,mount:0};
 }
 function grip(s,side,d,center,bike,reach){
  const {rest,bones}=s.fit,B=s.actor.c.bones;
  const hand=B[side+'Hand'],digit=i=>bones['Bip01_'+side[0]+'_Finger'+i];
  // Local X runs along the grip from index to little finger on the left.
  // The two swept horns rise toward the front. Mirror across the bike.
  const axis=bike?new V(-.174*d,-.776,.606).normalize():new V(1,0,0);
  const palm=bike?new V(0,-.606,-.776).normalize():new V(0,1,0);
  const q=frame(axis.clone().multiplyScalar(bike?d:1),palm,new V().crossVectors(axis,palm).multiplyScalar(bike?d:1));
  // Roll the closed hand around the shaft. Keep the wrist directly
  // beneath the contact while the elbow clears the stop at low travel.
  if(!bike)q.setFromAxisAngle(axis,-.633);
  const dir=(x,y,z)=>new V(d*x,y,z).applyQuaternion(q);
  const wrist=center.clone().add(bike?dir(0,-.074,-.0465):dir(0,-.070,-.0506));
  reach(B[side+'Arm'],B[side+'ForeArm'],hand,wrist,bike?new V(-d*.43,-1,.12):new V(d*.94,-.85,.63));
  const orient=frame(new V(0,d,0),new V(0,0,-1),new V(-d,0,0));
  const roll=new T.Euler(bike?-.04:.07,(bike?.117:.098)*d,(bike?.254:.232)*d,'YXZ');
  turn(hand,q.clone().multiply(new Q().setFromEuler(roll)).multiply(orient).multiply(rotation(rest[hand.name])));
  // Slopes of the three phalanges in the grip frame, index through pinky.
  // Fitted against the deformed skin on the 22 mm horn and 18 mm bar.
  const curl=bike?
   [[.633,.265,.632],[.370,-.139,.419],[.419,.034,.547],[.894,.149,1.023]]:
   [[.340,-.253,.422],[.128,-.499,-.032],[.196,-.424,.198],[.615,-.337,.720]];
  for(let i=0;i<5;i++){
   const a=digit(i),b=digit(i+'1'),c=digit(i+'2');
   const aim=(from,to,u,v,w)=>pointBone(from,to,dir(u,v,w).add(center).sub(point(from)));
   const flex=curl[i-1];
   if(i){
    pointBone(a,b,dir(0,flex[0],1));
    pointBone(b,c,dir(0,flex[1],1));
   }else{
    aim(a,b,-.044,-.041,-.015);
    aim(b,c,-.037,bike?-.0285:-.0273,.015);
   }
   const before=point(c).sub(point(b)).normalize();
   const tip=i?dir(0,-1,flex[2]):dir(.93,.36,1);
   turn(c,new Q().setFromUnitVectors(before,tip.normalize()).multiply(rotation(c)));
  }
 }
 function fixed(s,reach){
  const {site,actor:{c},fit:{rest,bones,joints}}=s,B=c.bones;
  const bike=site.id==='spin-bike',root=c.root;
  const at=(x,y,z)=>new V(x,y,z).add(site.model.position);
  // Start each solve from the aligned template to remove walking twist.
  // Fitness restores these live local rotations before every mixer tick.
  for(const b of joints){
   s.saved.push([b,b.quaternion.clone()]);
   b.quaternion.copy(rest[b.name].quaternion);
  }
  const phase=s.fit.pose*Math.PI*2;
  root.rotation.set(bike?.509+.016*Math.sin(2*phase):-1.516,bike?Math.PI:0,0,'YXZ');
  root.updateMatrixWorld(true);
  const hip=bike?at(.005*Math.cos(phase),1.029+.002*Math.sin(2*phase),.314):at(0,.628,.18);
  root.position.add(hip.sub(point(bones.Bip01_Pelvis)));
  root.updateMatrixWorld(true);
  if(bike)pointBone(bones.Bip01_Neck,B.Head,new V(0,1,-.12));
  else pointBone(bones.Bip01_Neck,B.Head,new V(0,.109,-1));
  for(const side of ['Left','Right']){
   const d=side==='Left'?1:-1;
   if(!bike)pointBone(bones['Bip01_'+side[0]+'_Clavicle'],B[side+'Arm'],new V(d,.012+.069*Math.cos(phase/2),-.11));
   const foot=B[side+'Foot'];
   // Rock about the ball of the foot. The high point
   // moves between the two pedal ribs as the heel rises and settles.
   const pitch=bike?d*.038*Math.sin(phase+.35):0;
   const ankle=at(d*.305,.103,.641);
   if(bike){
    const rise=Math.max(-.054*pitch,.038*pitch-.001);
    ankle.set(d*.006,.099,.140).applyAxisAngle(new V(1,0,0),pitch);
    ankle.y+=.015+rise;
    ankle.add(point(site.model.getObjectByName('Toe cage '+(-d))));
   }
   reach(B[side+'Thigh'],B[side+'Calf'],foot,ankle,bike?new V(-d*.18,.45,-1):new V(d*.34,1,0));
   // The stock sole has lateral and longitudinal tilt in its aligned
   // rest pose. Cancel both in world space after solving the knee.
   const shoe=new Q().setFromEuler(new T.Euler(-.048,bike?Math.PI-.10*d:-.09*d,.129*d,'YXZ'));
   if(bike)shoe.premultiply(new Q().setFromAxisAngle(new V(1,0,0),pitch));
   turn(foot,shoe.multiply(rotation(rest[foot.name])));
   const center=bike?at(-d*.222,1.167,-.386):point(site.model.getObjectByName('Linear carriage')).add(new V(d*.38,0,0));
   grip(s,side,d,center,bike,reach);
  }
 }
 // Keep the stock walk for the torso. Move each foot with the belt from
 // heel strike to toe off, then swing clear of the belt for the return.
 function walk(s,reach){
  const {site,actor:{c},fit:{rest,bones}}=s,B=c.bones;
  const stance=.438,swing=cycle-stance;
  const t=(site.elapsed+.019)%cycle;
  const origin=site.model.position.clone().add(new V(0,.231,.237));
  const smooth=t=>t*t*(3-2*t);
  const ramp=t=>smooth(T.MathUtils.clamp(t,0,1));
  const hip=origin.clone().add(new V(.017*Math.sin(2*Math.PI*t/cycle),.845-.028*Math.cos(4*Math.PI*(t+.007)/cycle),0));
  c.root.position.add(hip.sub(point(bones.Bip01_Pelvis)));
  c.root.updateMatrixWorld(true);
  for(const side of ['Left','Right']){
   const d=side==='Left'?1:-1;
   const [a,b,foot,toe]=['Thigh','Calf','Foot','Toe'].map(key=>B[side+key]);
   for(const bone of [a,b,foot,toe]){
    s.saved.push([bone,bone.quaternion.clone()]);
    bone.quaternion.copy(rest[bone.name].quaternion);
   }
   a.updateWorldMatrix(false,true);
   // The walk clip's forward hand swing passes through the side rail.
   // Keep the clip timing, with a narrower arc and the thumb turned in.
   const arm=B[side+'Arm'],elbow=B[side+'ForeArm'],hand=B[side+'Hand'];
   const wrist=point(hand),weight=1-ease(wrist.z-site.z,.238,.426);
   if(weight>0){
    for(const bone of [arm,elbow,hand])s.saved.push([bone,bone.quaternion.clone()]);
    const palm=rotation(hand),bend=point(elbow).sub(point(arm));
    wrist.x+=(site.x-d*.269-wrist.x)*weight;
    wrist.y+=.019*weight;
    reach(arm,elbow,hand,wrist,bend);
    const turnIn=.43*d*weight*ease(wrist.z-site.z,.08,.224);
    turn(hand,palm.premultiply(new Q().setFromAxisAngle(new V(0,1,0),turnIn)));
   }
   const clock=(t+(d>0?cycle/2:0))%cycle;
   const contact=sec=>{
    const pitch=-.24*(1-ramp(sec/.093))+.73*ramp((sec-.307)/.131);
    const pivot=pitch<0?-.059:.209;
    const sn=Math.sin(pitch),cs=Math.cos(pitch);
    // Support function of the heel, forefoot and curved toe in profile.
    const y=Math.max(.1028*cs-.059*sn,.102*cs+.125*sn,.100*cs+.192*sn,.093*cs+.219*sn);
    const z=1.8*sec-.379+pivot*(Math.cos(pitch)-1)-.103*Math.sin(pitch);
    return {pitch,y,z};
   };
   let {pitch,y,z}=contact(clock);
   if(clock>stance){
    const a=contact(stance),b=contact(0),f=(clock-stance)/swing,u=smooth(f);
    pitch=a.pitch+(b.pitch-a.pitch)*ramp((f-.13)/.72);
    y=a.y+(b.y-a.y)*u+.060*Math.sin(Math.PI*f)**2+.018*Math.sin(Math.PI*f);
    z=a.z+(b.z-a.z)*u+1.8*swing*f*(1-f)*(1-2*f);
   }
   reach(a,b,foot,origin.clone().add(new V(-d*.069,y,z)),new V(-d*.1,0,-1));
   const shoe=new Q().setFromEuler(new T.Euler(pitch-.048,Math.PI-.10*d,.129*d,'YXZ'));
   turn(foot,shoe.multiply(rotation(rest[foot.name])));
  }
 }
 function stop(s){
  const {fit,site}=s;
  if(fit.reason)return;
  fit.reason=site.elapsed>=site.duration-1e-8?'Set complete':'Stopped';
  // Return the loaded bar up its guides before opening the fingers. A
  // partial rep stays partial even while we return the carriage to its rest.
  const t=site.elapsed%2;
  fit.returning=site.id==='press-bench'?Math.min(t,2-t):0;
 }
 function step(s,dt,preview,ride,leave){
  const {fit,site,actor:p}=s;
  const seconds=site.id==='treadmill'?1.52:site.id==='spin-bike'?1.92:2.22;
  if(fit.reason){
   if(fit.returning>0)fit.returning=Math.max(0,fit.returning-dt*1.35);
   else fit.mount=Math.max(0,fit.mount-dt/seconds);
   if(!fit.mount){leave(p,fit.reason);return false;}
  }else if(fit.mount<1){
   fit.mount=Math.min(1,fit.mount+dt/seconds);
  }else{
   site.elapsed=Math.min(site.duration,site.elapsed+dt);
   if(site.elapsed>=site.duration-1e-8){site.elapsed=site.duration;stop(s);}
  }
  fit.pose=fit.reason&&site.id==='press-bench'?fit.returning:site.elapsed;
  preview(site.model,fit.pose);
  ride(s,dt);
  return true;
 }
 const ease=(t,a,b)=>{
  const u=T.MathUtils.clamp((t-a)/(b-a),0,1);
  return u*u*(3-2*u);
 };
 // 25 full gait cycles over the 20 s set, beginning in double support.
 const cycle=.8;
 function ride(s,reach,dt){
  const {site,actor:{c},fit:{mount}}=s;
  const belt=site.id==='treadmill';
  const speed=belt?1.8*ease(mount,.62,1):0;
  if(belt){
   // Synchronize the arm swing to the heel strike, independent of the
   // previous walk, clip length, variable frame rate and a stalled frame.
   const action=c.acts.walk,duration=action.getClip().duration;
   action.time=duration*((site.elapsed/cycle+.301)%1)-dt*T.MathUtils.clamp(speed/1.5,.6,1.7);
  }
  updChar(c,speed,dt,true);
  const standing=mount<1&&approach(s);
  if(!belt)s.actor.pos.z=site.z+(site.id==='spin-bike'?.314:.18);
  if(belt){c.root.rotation.set(0,Math.PI,0);walk(s,reach);}
  else fixed(s,reach);
  if(standing)transfer(s,standing,reach);
 }
 function approach(s){
  const {actor:{c},fit:{bones}}=s;
  c.root.rotation.set(0,s.yaw,0);
  c.root.position.copy(s.start);
  c.root.updateMatrixWorld(true);
  const start={hip:point(bones.Bip01_Pelvis)};
  for(const side of ['Left','Right']){
   const hand=c.bones[side+'Hand'],foot=c.bones[side+'Foot'];
   start[side]={hand:point(hand),wrist:rotation(hand),foot:point(foot),ankle:rotation(foot)};
  }
  return start;
 }
 function transfer(s,start,reach){
  const {site,actor:p,fit:{mount:t,bones,rest}}=s,c=p.c,B=c.bones;
  const press=site.id==='press-bench',bike=site.id==='spin-bike';
  const u=(a,b)=>ease(t,a,b),step=h=>Math.sin(Math.PI*h)**2;
  const end=point(bones.Bip01_Pelvis),tilt=c.root.rotation.x;
  const at=(x,y,z)=>new V(x,y,z).add(site.model.position);
  const hold={};
  for(const side of ['Left','Right']){
   const hand=B[side+'Hand'],foot=B[side+'Foot'];
   hold[side]={hand:point(hand),wrist:rotation(hand),foot:point(foot),ankle:rotation(foot)};
  }
  const target=press?0:Math.PI;
  const twist=Math.atan2(Math.sin(target-s.yaw),Math.cos(target-s.yaw));
  const yaw=s.yaw+twist*u(0,press?.32:.29);
  const body=press?u(.47,.79):bike?u(.04,.49):u(.52,1);
  const hip=start.hip.clone().lerp(end,u(.04,.87));
  if(press){
   // Turn in the aisle. Sit at the south end, recline well clear of
   // the crossbar and slide back only once the head is under the bar.
   hip.copy(start.hip).lerp(at(0,.628,.641),u(.16,.51)).lerp(end,u(.70,.94));
   hip.y=start.hip.y+(end.y-start.hip.y)*u(.25,.51);
  }else if(bike){
   hip.copy(start.hip).lerp(at(.364,.873,.245),u(0,.36)).lerp(at(.211,.862,.08),u(.38,.63)).lerp(end,u(.644,.803));
   hip.z+=((site.z+.08)+(end.z-site.z-.08)*u(.761,.938)-hip.z)*u(.6,.7);
   hip.y+=(end.y+.032*(1-u(.894,.98))-hip.y)*u(.66,.805);
  }else{
   hip.y=start.hip.y+(end.y-start.hip.y)*u(.28,.61)-.04*step(u(.1,.45));
  }
  // Keep the idle bend while turning. Close the fingers last and open
  // them first on the reverse path. Never interpolate a second actor.
  const gripWeight=press?u(.915,.995):u(.39,.473);
  for(const [b,q] of s.saved){
   if(/Finger/.test(b.name)){
    const far=bike&&b.name.startsWith('Bip01_L_');
    const thumb=press?u(.818,.92):far?u(.58,.712):u(.187,.314);
    const close=/Finger0/.test(b.name)?thumb:far?u(.76,.858):gripWeight;
    b.quaternion.slerp(q,1-close);
   }
   else b.quaternion.slerp(q,1-(press?u(.14,.43):bike?u(.07,.41):u(.12,.56)));
  }
  c.root.rotation.set(tilt*body,yaw,0,'YXZ');
  c.root.updateMatrixWorld(true);
  c.root.position.add(hip.clone().sub(point(bones.Bip01_Pelvis)));
  c.root.updateMatrixWorld(true);
  p.pos.lerp(s.start,1-u(.04,.9));
  for(const side of ['Left','Right']){
   const d=side==='Left'?1:-1,a=start[side],b=hold[side];
   const foot=B[side+'Foot'],hand=B[side+'Hand'];
   const rotate=v=>v.applyAxisAngle(new V(0,1,0),yaw);
   const level=new Q().setFromEuler(new T.Euler(-.048,yaw-.1*d,.129*d,'YXZ')).multiply(rotation(rest[foot.name]));
   let ankle,pole,shoe;
   if(press){
    const stride=u(d>0?.005:.15,d>0?.295:.40),settle=u(d>0?.44:.63,d>0?.64:.82);
    ankle=rotate(new V(d*(.124+.18*stride),0,.118*stride)).add(hip);
    ankle.lerp(a.foot,1-u(0,.11)).lerp(b.foot,settle);
    ankle.y=site.model.position.y+.103+.071*step(stride)+.042*step(settle);
    pole=rotate(new V(d*.34,u(.19,.77),1-u(.43,.81)));
    shoe=a.ankle.clone().slerp(level,u(0,.1)).slerp(b.ankle,settle);
   }else if(bike){
    // The far shoe passes through the open triangle in front of the
    // saddle. Transfer weight to the low pedal before crossing the seat.
    const far=d>0;
    const stride=far?u(.33,.557):u(.714,.943);
    if(far){
     ankle=a.foot.clone().lerp(at(.43,.105,.16),u(0,.25)).lerp(b.foot,stride);
     const cross=u(.21,.39)*(1-u(.51,.69));
     ankle.y+=(site.model.position.y+.851-ankle.y)*cross;
     ankle.z+=(site.z+.084-ankle.z)*cross;
     // Insert each shoe from the open rear of its cage. Reverse the
     // same insertion path before lifting the foot.
     ankle.z+=(b.foot.z+.126-ankle.z)*u(.49,.635)*(1-u(.676,.768));
    }else{
     ankle=a.foot.clone().lerp(at(.398,.103,.241),u(.06,.36)).lerp(b.foot,stride);
     ankle.y+=(b.foot.y+.046-ankle.y)*u(.683,.835)*(1-u(.867,.958))+.051*step(u(.06,.36));
     ankle.z+=.173*step(u(.62,1));
     ankle.z+=(b.foot.z+.126-ankle.z)*u(.758,.86)*(1-u(.904,.994));
     ankle.y+=(b.foot.y-ankle.y)*u(.83,.90);
    }
    pole=new V(-d*(.18+(far?1.42*step(u(.321,.705)):1.9*step(u(.383,.872)))),.45+(far?.89*step(u(.386,.673)):0),-1);
    shoe=a.ankle.clone().slerp(level,u(0,.21)).slerp(b.ankle,stride);
   }else{
    const lead=d<0,first=lead?u(.0,.40):u(.32,.77),next=lead?u(.59,1):u(.74,1);
    const stand=at(-d*.087,.334,lead?.70:.49);
    ankle=a.foot.clone().lerp(stand,first).lerp(b.foot,next);
    const lift=lead?u(.0,.18):u(.32,.5);
    ankle.y=a.foot.y+(stand.y-a.foot.y)*lift+.092*step(first);
    ankle.y+=(b.foot.y-ankle.y)*next+(lead?.093:.017)*step(next);
    shoe=a.ankle.clone().slerp(level,lift).slerp(b.ankle,next);
    pole=new V(-d*.1,0,-1);
   }
   const weight=u(0,bike?.21:press?.1:.18);
   ankle.y=Math.max(ankle.y,site.model.position.y+.103) + .014*(1-weight);
   // Turn the knees with the approaching visitor before steering them
   // towards the pedals or belt, including an approach from behind.
   if(!press)pole.lerp(rotate(new V(.08*d,.20,1)),1-u(.165,.302));
   reach(B[side+'Thigh'],B[side+'Calf'],foot,ankle,pole);
   turn(foot,shoe);
   if(!press&&!bike)continue;
   const attach=press?u(.65,.973):d>0?u(.29,.744):u(.07,.47);
   const target=press?rotate(new V(d*.32,.078,.182)).add(hip):a.hand.clone();
   if(press)target.lerp(a.hand,1-u(0,.37));
   const wrist=target.lerp(b.hand,attach);
   if(press){
    wrist.z+=(b.hand.z-.061-wrist.z)*u(.534,.898)*(1-u(.91,.994));
    // Swing clear of the jacket and upper thighs before reaching back.
    wrist.x+=d*.088*step(u(.392,.76));
    wrist.y+=.049*step(u(.39,.724));
    wrist.y-=.039*u(.835,.894)*(1-u(.92,.993));
    wrist.y+=.203*step(u(.545,.853))-.111*step(u(.662,.967))-.006*step(u(.92,.99));
   }
   if(bike&&d>0){
    wrist.x-=.197*step(u(.417,.847));
    wrist.y+=.196*step(u(.465,.862));
   }else if(bike){
    wrist.y+=.084*step(u(.251,.473));
   }
   const guide=press?rotate(new V(d*.94,-.85,.63)):new V(-d*.43,-1,.12);
   if(press)guide.z+=.43*step(u(.724,1));
   if(bike&&d>0)guide.lerp(new V(-.49,-.28,1),1-u(.625,.793));
   reach(B[side+'Arm'],B[side+'ForeArm'],hand,wrist,guide);
   turn(hand,a.wrist.clone().slerp(b.wrist,press?u(.49,.84):d>0?u(.36,.655):u(.14,.34)));
  }
 }
 // The two bands are fixed to the pedal and travel with its level frame.
 // A 30 mm instep strap and 22 mm toe retainer share the existing material.
 function cage(pedal,side){
  if(!review())return false;
  const n=pedal.lod?8:14;
  function band(knots,width,across){
   const curve=new T.CatmullRomCurve3(knots.map(p=>new V(...p)));
   const g=new T.TubeBufferGeometry(curve,n,.003,8);
   const k=width/.006;
   g.scale(across?k:1,1,across?1:k);
   if(!across)g.applyMatrix4(new T.Matrix4().set(1,0,0,0, 0,1,.155,0, 0,0,1,0, 0,0,0,1));
   pedal.add(g,[0,0,0],0x2e3539,2);
  }
  band([[-.072,0,0],[-.067,.045,0],[-.042,.068,0],[0,.077,0],[.042,.068,0],[.067,.045,0],[.072,0,0]],.030,false);
  band([[0,.078,0],[0,.069,-.044],[0,.061,-.074],[0,.046,-.085],[0,.019,-.085],[0,.004,-.080],[0,0,-.056]],.022,true);
  pedal.slab([side*.071,.039,0],[.009,.022,.035],0x8b9090,.002,1);
  return true;
 }
 return {prepare,ride,step,stop,cage};
})();
