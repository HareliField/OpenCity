/* Live adjustments to the fitted player's recorded performance. The ordinary
 * actor supplies contact landmarks. All corrections are in the display
 * parent's metre frame, so the same pose works on a moving tilted vehicle.
 * No actions, physics bodies, original clips or source transforms are changed. */
globalThis.PlayerActions=(()=>{
 const V=THREE.Vector3,Q=THREE.Quaternion,M=THREE.Matrix4,clamp=THREE.MathUtils.clamp;
 const point=m=>new V().setFromMatrixPosition(m);
 const mapped=(m,v)=>v.clone().applyMatrix4(m);
 const axis=(a,b)=>b.clone().sub(a).normalize();
 const smooth=(a,b,t)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x);};
 function swing(a,b){
  return new Q().setFromUnitVectors(a.clone().normalize(),b.clone().normalize());
 }
 function turn(q,from,to){
  return new M().makeRotationFromQuaternion(q).setPosition(to.clone().sub(from.clone().applyQuaternion(q)));
 }
 function align(a,b,c,d){return turn(swing(axis(a,b),axis(c,d)),a,c);}
 // Solve a triangle at the loaded limb lengths, in the half-plane occupied
 // by the gameplay knee or elbow. Avoid a fully straight or inverted joint.
 function link(a,b,c,start,target,pole,min){
  const u=a.distanceTo(b),v=b.distanceTo(c),d=axis(start,target);
  const reach=clamp(start.distanceTo(target),Math.max(min,Math.abs(u-v)+.001),u+v-.00025);
  const h=(u*u-v*v+reach*reach)/(2*reach);
  pole.projectOnPlane(d).normalize();
  return [start.clone().addScaledVector(d,h).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-h*h))),
   start.clone().addScaledVector(d,reach)];
 }
 // Gloves use exactly the same posed hand surface and finger weights. This
 // keeps each joint clear of a rigid ball attached to the old wrist.
 function gloves(mesh,on){
  if(mesh.material.vertexColors===on)return;
  if(on&&!mesh.geometry.attributes.color){
   const {skinIndex:j,skinWeight:w}=mesh.geometry.attributes;
   const color=new Uint8Array(j.count*3).fill(255);
   for(let i=0;i<j.count;i++)for(let k=0;k<4;k++){
    const id=j.array[4*i+k];
    if(((id>=38&&id<=53)||(id>=57&&id<=72))&&w.array[4*i+k]>.01){
     color.set([8,13,21],3*i);break;
    }
   }
   mesh.geometry.setAttribute('color',new THREE.BufferAttribute(color,3,true));
  }
  mesh.material.vertexColors=on;mesh.material.needsUpdate=true;
 }
 function bind(lab,driver){
  const body=lab.root.getObjectByName('Body'),sk=body.skeleton,sole=lab.root.getObjectByName('Sole');
  const bones=sk.bones,parents=bones.map(b=>bones.indexOf(b.parent));
  const base=bones.map(()=>new M()),result=bones.map(()=>new M());
  const sourceMaps=new WeakMap();
  const hems=lowerLegs(lab),hands=palmContact(body),seatFit=saddleContact(lab.root.getObjectByName('Twill')),transfers=PlayerTransfers.bind(lab);
  const cuffs=wristLines(body),settle=materialEdges(lab.actionLayers.find(l=>l.name==='Field'));
  const kneePad=trouserContact(lab.root.getObjectByName('Twill'));
  const supports=['Body','Sole','Field','Twill'].map(name=>{
   const m=lab.root.getObjectByName(name);
   // Body has a dense face scan. Keep a sample of the visible skin only.
   const ids=[...new Set(m.geometry.index.array)].filter((_,k)=>name!=='Body'||k%10===0);
   return {m,ids};
  });
  let mode='',elapsed=0,oneHand=false,lift=0,gripOffset=0,bottle=false;
  let guard=0;
  let seatedAngle=NaN,waiting=0,seatPose=null;
  function reset(){driver?.reset();seatFit.reset();transfers.reset();kneePad.reset();hems(false);hands.reset();mode='';elapsed=0;oneHand=false;lift=guard=0;gripOffset=0;bottle=false;seatedAngle=NaN;waiting=0;seatPose=null;}
  function step(dt,p,model,options={}){
   const c=p.c,h=globalThis.Handling;
   const site=options.site||globalThis.Fitness?.currentSite;
   const station=options.exercising&&(options.station||site?.id);
   const cycle=options.cycle||globalThis.CycleRide?.current?.root;
   lift=clamp(lift+(c.hands?1:-1)*Math.min(.12,dt)/.47,0,1);
   const ground=options.groundMotion==='slip'||options.groundMotion==='spade';
   const unarmed=c.punch>=0?'punch':c.guard>0?'guard':c.aim>0?'aim':'';
   guard=clamp(guard+(unarmed?1:-1)*Math.min(.12,dt)/.12,0,1);
   const next=p.car?'driver':c.body?'fall':options.riding&&cycle?'ride':station||
    (ground?options.groundMotion:h?.held||h?.busy?'handle':lift?'hands':unarmed||(guard?'guard':c.talk?'agree':''));
   // The chassis already carries the driver through the world. Sample
   // breathing at the recorded 24 Hz when the steering pose is unchanged.
   // Any actual movement of the rim still receives an immediate update.
   const angle=p.car?.steeringWheel?.rotation.z;
   if(!driver&&next==='driver'&&mode===next&&angle===seatedAngle&&seatPose&&
      waiting+dt<1/24&&body.material.vertexColors===!!p.gloves){
    waiting+=dt;
    lab.root.updateWorldMatrix(true,true);
    return {...seatPose,time:elapsed+waiting};
   }
   dt+=waiting;waiting=0;seatedAngle=angle;
   hands.reset();seatFit.reset();kneePad.reset();
   const treadmill=next==='treadmill',belt=treadmill&&site?.elapsed>0?1.8:0;
   const mounted=['driver','ride','press-bench','spin-bike','fall','slip','spade'].includes(next);
   const walking=!mounted&&!treadmill;
   if(mode!==next){
    if(mounted||treadmill||mode&&!['handle','hands','agree','guard','punch'].includes(mode))lab.resetDrive();
    elapsed=0;mode=next;
   }
   elapsed+=Math.min(.12,dt);
   gloves(body,!!p.gloves);
   lab.root.position.setScalar(0);
   if(treadmill)lab.root.position.y=p.pos.y-c.root.position.y;
   const transferring=transfers.begin(dt,next,p.pos.y,cycle?.userData.id);
   hems(mounted||transferring||next==='handle'&&h?.busy,next==='driver'?2:next==='ride'||next==='spin-bike'?1:0);
   if(driver){
    if(next==='driver'&&driver.apply(p.car,elapsed))return {motion:next,time:elapsed,recordedDriver:true};
    driver.reset();
   }
   const sample=lab.advance(dt,belt||walking&&p.pace||0,belt);
   if(!next||treadmill){
    if(transferring){
     const local=lab.root.matrixWorld.clone().invert();
     const origin=bones.map((joint,i)=>point(base[i].multiplyMatrices(local,joint.matrixWorld)));
     apply(local,origin,bones.map(()=>new M()),[],null);
    }
   }else if(next==='agree'){
    lab.pose('agree',elapsed);
   }else{
    if(h?.held){
     oneHand=h.held.t!=='receiving-carton';
     bottle=h.held.t==='sealed-bottle';
     const clearance=bottle?.024:h.held.t==='Receipt'?.025:.041;
     gripOffset=clearance*smooth(0,.32,elapsed);
    }else gripOffset=Math.max(0,gripOffset-dt*.23);
    fit(model,next,p,cycle,site);
   }
   transfers.save();
   if(!next)return {...sample,transition:transferring||sample.transition};
   const state={...sample,motion:next,time:elapsed,entering:transferring,transition:transferring||sample.transition};
   seatPose=next==='driver'?state:null;
   return state;
  }

  function fit(model,action,p,cycle,site){
   const handle=action==='handle',gesture=action==='hands',fall=action==='fall';
   const ride=action==='ride',spin=action==='spin-bike',press=action==='press-bench',driver=action==='driver';
   const riding=ride&&cycle&&globalThis.CycleWorks?.contacts(cycle);
   const local=lab.root.matrixWorld.clone().invert();
   if(press||spin)site.model.updateWorldMatrix(true,true);
   if(driver)p.car.steeringWheel.updateWorldMatrix(true,false);
   let map=sourceMaps.get(model);
   if(!map){map=nodeMap(model);sourceMaps.set(model,map);}
   model.updateWorldMatrix(true,true);
   const up=new V(0,1,0).transformDirection(local);
   const motor=cycle?.userData.id==='motorcycle';
   const seatUp=ride?new V(0,1,0).transformDirection(cycle.matrixWorld).transformDirection(local):
    driver?new V(0,1,0):up;
   const coupe=driver&&p.car.hero?.coastal;
   const target=i=>point(map[bones[i].name].matrixWorld).applyMatrix4(local);
   const origin=bones.map((bone,i)=>point(base[i].multiplyMatrices(local,bone.matrixWorld)));
   const delta=Array(bones.length),touch=[];
   if(action==='spade'||action==='slip'||action==='guard'||action==='punch'||action==='aim'){
    const support=streetPose(action,p,map,local,origin,delta,touch);
    apply(local,origin,delta,touch,null,support);
    return;
   }
   const at=(i,m)=>mapped(m,origin[i]);
   const hips=origin[73].clone().lerp(origin[77],.5);
   const seat=target(73).lerp(target(77),.5);
   // Fitted hip-to-seat depth differs from the source driver's. Settle
   // against the seat pad in its own up direction, including on a slope.
   seat.addScaledVector(seatUp,driver?(coupe?.041:.029):ride?(motor?.044:.040):press?-.042:spin?-.051:0);
   let bend=0;
   if(handle){
    bend=clamp((.885-target(0).y)/.52,0,1);
    seat.copy(hips).add(new V(0,-.524*bend,-.097*bend));
   }else if(gesture)seat.copy(hips);
   const spine=handle?new Q().setFromAxisAngle(new V(1,0,0),1.12*bend):
    gesture?new Q():swing(axis(origin[2],origin[5]),axis(target(2),target(5)));
   let floor,drop,rise,stand;
   if(fall){
    floor=groundY(p.pos.x,p.pos.z,p.pos.y)-lab.root.parent.position.y;
    // The collision proxy can briefly reverse its torso vector as the
    // shoulders hit. Use its height for the supported roll. The ordinary
    // down timer also supplies a short tuck, sit-up and weight transfer.
    // The original proxy pelvis starts about seven centimetres lower
    // than this fitted hip. Introduce its drop over the first few ticks.
    const takeWeight=smooth(0,.245,elapsed);
    const height=hips.y+(clamp(seat.y-floor,.186,hips.y)-hips.y)*takeWeight;
    drop=Math.acos(clamp((height-.186)/(hips.y-.186),0,1));
    rise=p.down>0?smooth(.90,.38,p.down):0;
    stand=p.down>0?smooth(.43,0,p.down):0;
    const lean=(-drop*(1-rise)+rise*.59)*(1-stand);
    spine.setFromAxisAngle(new V(1,0,0),lean);
    seat.y=floor+(height*(1-stand)+hips.y*stand)+.157*rise*(1-stand);
    seat.z+=.086*rise*(1-stand);
   }
   const trunk=turn(spine,hips,seat);
   delta[0]=delta[1]=delta[2]=trunk;
   if(!gesture&&!fall){
    const neck=at(5,trunk);
    delta[5]=handle?turn(new Q().setFromAxisAngle(new V(1,0,0),.75*bend),origin[5],neck):
     align(origin[5],origin[6],neck,neck.clone().add(axis(target(5),target(6))));
    if(driver){
     const nod=new Q().setFromRotationMatrix(trunk).slerp(new Q().setFromRotationMatrix(delta[5]),.42);
     delta[5]=turn(nod,origin[5],neck);
     const head=at(6,delta[5]);
     delta[6]=turn(new Q().setFromAxisAngle(new V(1,0,0),-.04),origin[6],head);
    }
   }
   // In the source hierarchy thighs branch from Spine and clavicles from
   // Neck. Both are independently located so looking up cannot pull a grip.
   for(const [s,arm,leg] of [[1,36,73],[-1,55,77]]){
    delta[arm-1]=trunk;
    if(fall){
     // Feet roll onto the heels and back. Fit the real outsole to
     // the current storey before solving the hip / knee triangle.
     const roll=drop*(1-rise),foot=new Q().setFromAxisAngle(new V(1,0,0),-roll*.91);
     const v=new V(),ids=sole.userData.sole,half=ids.length/2;
     let bottom=Infinity;
     for(let j=s>0?0:half;j<(s>0?half:ids.length);j++){
      sole.boneTransform(ids[j],v).applyMatrix4(sole.matrixWorld).applyMatrix4(local);
      bottom=Math.min(bottom,v.sub(origin[leg+2]).applyQuaternion(foot).y);
     }
     const start=at(leg,trunk),ankle=origin[leg+2].clone();
     const reach=(.742+seat.z-ankle.z)*Math.sin(drop)*(1-rise)+.206*rise*(1-stand);
     ankle.z+=reach;ankle.y=floor-bottom;
     ankle.x+=s*.073*(1-stand);
     const pole=new V(s*.35,Math.sin(drop),Math.cos(drop)+rise);
     const [knee,end]=link(origin[leg],origin[leg+1],origin[leg+2],start,ankle,pole,.27);
     delta[leg]=align(origin[leg],origin[leg+1],start,knee);
     delta[leg+1]=align(origin[leg+1],origin[leg+2],knee,end);
     delta[leg+2]=turn(foot,origin[leg+2],end);
     const localPose=trunk.clone().invert();
     for(let i=arm;i<=arm+1;i++){
      const guide=axis(target(i),target(i+1)).transformDirection(localPose);
      const resting=i===arm?new V(s*(.26+.26*roll),-1,.03):new V(s*.24,-1,.31);
      const direction=resting.lerp(guide,.17*(1-stand)).transformDirection(trunk);
      const pivot=at(i,i===arm?trunk:delta[i-1]);
      delta[i]=align(origin[i],origin[i+1],pivot,pivot.clone().add(direction));
     }
     continue;
    }
    if(!handle||bend>.0001){
     let ankle=target(leg+2),foot;
     const start=at(leg,trunk);
     const pole=target(leg+1).sub(start);
     if(driver){
      // Make room for the lower steering rim and the turning hands.
      pole.set(s*.51,1,.10);ankle.z+=.045;
     }else if(ride){
      pole.set(s*(motor?.79:.32),.35,1).transformDirection(cycle.matrixWorld).transformDirection(local);
     }
     if(handle){
      ankle.copy(origin[leg+2]);
      // Deep crouches need the feet on the same side as their knees even
      // after a stop has left the two world-space contacts staggered.
      ankle.x+=bend*(s*.229-ankle.x);
      ankle.z+=bend*(.088-ankle.z);
      pole.set(s*.45,.18,1);
      foot=new Q();
     }else{
      if(spin){
       const pedal=site.model.getObjectByName('Toe cage '+(-s));
       const height=point(pedal.matrixWorld).applyMatrix4(local).sub(ankle).dot(up);
       ankle.addScaledVector(up,height+(s>0?.1371:.1364));
      }
      ankle.addScaledVector(seatUp,driver?(coupe?.006:-.002):ride?(motor?.0088:.0103):press?-.004:0);
      const dir=axis(target(leg+2),target(leg+3));
      foot=swing(axis(origin[leg+2],origin[leg+3]),dir);
     }
     const [knee,end]=link(origin[leg],origin[leg+1],origin[leg+2],start,ankle,pole,.255);
     delta[leg]=align(origin[leg],origin[leg+1],start,knee);
     delta[leg+1]=align(origin[leg+1],origin[leg+2],knee,end);
     delta[leg+2]=turn(foot,origin[leg+2],end);
    }else delta[leg]=new M();
    if(handle&&oneHand&&s===1)continue;
    const start=at(arm,trunk),hand=arm+2,middle=hand+7;
    if(gesture){
     // Lift the elbow outward first. Straight-line interpolation to a
     // raised hand would drive both forearms through the chest.
     const t=smooth(0,1,lift);
     const liftBone=(i,pivot,direction)=>{
      const q=new Q().slerp(swing(axis(origin[i],origin[i+1]),direction),t);
      return turn(q,origin[i],pivot);
     };
     delta[arm]=liftBone(arm,start,new V(s*.97,.24,.28));
     delta[arm+1]=liftBone(arm+1,at(arm+1,delta[arm]),new V(s*.085,1,.27));
     delta[hand]=delta[arm+1];
     continue;
    }
    const palm=axis(target(hand),target(middle));
    const grip=target(middle);
    if(handle){
     grip.x+=s*gripOffset;
     if(bottle){
      // Support the cylindrical label with the right palm. A full bottle
      // is a standalone prop, not a bin fragment or a two-hand carton.
      const reach=smooth(.1,.94,grip.y)*smooth(0,.024,gripOffset);
      grip.y-=.041*reach;grip.z-=.007*reach;
      const bottleBody=globalThis.Handling?.held?.body;
      if(bottleBody&&reach>.5)touch.push({s,center:mapped(local,new V().copy(bottleBody.position)),
       axis:up,radius:bottleBody.shapes[0].halfExtents.x});
     }else if(!oneHand){
      // Carry on the lower side edges, with room to bend the elbows.
      const settle=smooth(.68,1.11,grip.y)*smooth(.06,.41,grip.z)*clamp(gripOffset/.041,0,1);
      grip.y-=.084*settle;grip.z-=.103*settle;
     }
    }
    let normal,along;
    if(riding){
     const bar=riding[s===1?'Left':'Right'];
     const barAxis=bar.axis.clone().transformDirection(local);
     normal=seatUp.clone().projectOnPlane(barAxis).normalize();
     along=barAxis.clone().cross(normal).multiplyScalar(s);
     grip.copy(mapped(local,bar.grip)).addScaledVector(normal,motor?.051:.046).addScaledVector(along,.016);
     palm.copy(along).addScaledVector(normal,-.12).normalize();
     touch.push({s,center:mapped(local,bar.grip),axis:barAxis,radius:.019});
    }else if(driver){
     const wheel=p.car.steeringWheel;
     const radial=mapped(wheel.matrixWorld.clone().invert(),mapped(lab.root.matrixWorld,grip));
     radial.z=0;radial.normalize();
     normal=radial.clone().transformDirection(wheel.matrixWorld).transformDirection(local);
     along=new V(0,0,1).transformDirection(wheel.matrixWorld).transformDirection(local);
     grip.copy(point(wheel.matrixWorld).applyMatrix4(local)).addScaledVector(normal,coupe?.181:.174).addScaledVector(along,-.006);
     palm.copy(along).addScaledVector(normal,-.06).normalize();
     touch.push({s,theta:Math.atan2(radial.y,radial.x),wheel:wheel.matrixWorld.clone().invert().multiply(lab.root.matrixWorld),
      rim:coupe?.158:.153,radius:coupe?.015:.012});
    }else if(press){
     normal=new V(0,0,-1).transformDirection(local);
     along=up.clone();
     grip.copy(point(site.model.getObjectByName('Linear carriage').matrixWorld).applyMatrix4(local));
     grip.x+=s*.304;
     touch.push({s,center:grip.clone(),axis:new V(1,0,0),radius:.018});
     grip.addScaledVector(normal,.054).addScaledVector(along,.012);
     palm.copy(along).addScaledVector(normal,-.23).normalize();
    }else if(spin){
     normal=new V(-s,0,0).transformDirection(local);
     along=up.clone().multiplyScalar(-1);
     grip.copy(new V(-s*.234,1.066,-.215).applyMatrix4(site.model.matrixWorld).applyMatrix4(local));
     touch.push({s,center:new V(-s*.225,1.049,-.152).applyMatrix4(site.model.matrixWorld).applyMatrix4(local),
      axis:new V(-s*.017,.031,-.115).transformDirection(site.model.matrixWorld).transformDirection(local),radius:.022});
     grip.addScaledVector(normal,.062).addScaledVector(along,.011);
     palm.copy(along).addScaledVector(normal,.12).normalize();
    }
    const pole=target(arm+1).sub(start);
    if(driver)pole.set(s*.65,-1,-.10);
    if(press)pole.set(s*.57,-.52,-.78);
    const length=origin[hand].distanceTo(origin[middle]);
    if(normal){
     // The wrist is not a second elbow. Estimate a straight hand using the
     // extended forearm, then allow a small bend toward the handle tangent.
     const distal=origin[hand].clone().addScaledVector(axis(origin[arm+1],origin[hand]),length);
     const [hinge]=link(origin[arm],origin[arm+1],distal,start,grip,pole.clone(),.2);
     palm.lerp(axis(hinge,grip),.71).normalize();
     if(driver){
      const tangent=normal.clone().cross(along);
      palm.addScaledVector(tangent,-.35*palm.dot(tangent)).normalize();
     }
    }
    const wrist=grip.clone().addScaledVector(palm,-length);
    if(handle)pole.set(s*.71,-1,0);
    const [elbow,end]=link(origin[arm],origin[arm+1],origin[hand],start,wrist,pole,.165);
    delta[arm]=align(start,at(arm+1,trunk),start,elbow).multiply(trunk);
    delta[arm+1]=align(elbow,at(hand,delta[arm]),elbow,end).multiply(delta[arm]);
    const q=swing(axis(origin[hand],origin[middle]),palm);
    const across=axis(origin[hand+4],origin[hand+13]).applyQuaternion(q).projectOnPlane(palm).normalize();
    const row=axis(target(hand+4),target(hand+13)).projectOnPlane(palm).normalize();
    if(normal){
     const line=normal.clone().cross(along);
     row.copy(line.multiplyScalar(driver?s:line.dot(row)<0?-1:1)).projectOnPlane(palm).normalize();
    }
    const roll=Math.atan2(palm.dot(across.clone().cross(row)),across.dot(row));
    q.premultiply(new Q().setFromAxisAngle(palm,roll));
    delta[hand]=turn(q,origin[hand],end);
    for(let finger=hand+1;finger<=hand+13;finger+=3){
      for(let i=finger;i<finger+2;i++){
       const d=i===finger?delta[hand]:delta[i-1],root=at(i,d);
       let dir=axis(target(i),target(i+1));
       if(driver){
        // Keep the thumb on the driver side. Follow each knuckle's
        // own rim tangent and close its fingertips over the far face.
        const wheel=touch[touch.length-1],hub=mapped(wheel.wheel,root);
        const theta=Math.atan2(hub.y,hub.x),thumb=finger===hand+1;
        const r=wheel.rim+(thumb?(i===finger?-.002:-.036):(i===finger?.013:-.018));
        const z=thumb?(i===finger?-.031:-.012):(i===finger?.033:.022);
        dir=new V(r*Math.cos(theta),r*Math.sin(theta),z).applyMatrix4(wheel.wheel.clone().invert()).sub(root);
       }else if(normal){
        // At 32 and 24 mm segment lengths the two phalanges span
        // roughly 1.7 rad of a padded 35 mm grip arc. Oppose the thumb.
        const thumb=finger===hand+1;
        const a=thumb?(i===finger?1.95:1.72):(i===finger?.53:1.21);
        dir=along.clone().multiplyScalar(Math.cos(a)).addScaledVector(normal,-Math.sin(a));
       }
       delta[i]=align(root,at(i+1,d),root,root.clone().add(dir)).multiply(d);
      }
      if(driver){
       const tip=finger+2,last=delta[tip-1],pivot=at(tip,last);
       const wheel=touch[touch.length-1],hub=mapped(wheel.wheel,pivot);
       const a=Math.atan2(hub.y,hub.x),r=wheel.rim-.025;
       const curled=new V(r*Math.cos(a),r*Math.sin(a),.001).applyMatrix4(wheel.wheel.clone().invert());
       const previous=axis(at(tip-1,last),pivot);
       delta[tip]=turn(swing(previous,axis(pivot,curled)),pivot,pivot).multiply(last);
      }
    }
   }
   apply(local,origin,delta,touch,fall?floor:null);
   if(ride||spin){
    const machine=ride?cycle:site.model;
    const saddle=machine.getObjectByName(spin?'Saddle and height clamp':motor?'Ribbed bench seat':'Sprung saddle');
    seatFit.adjust(saddle,lab.root.matrixWorld,result);
    if(motor)seatFit.adjust(machine.getObjectByName('Steel cradle and tank'),lab.root.matrixWorld,result);
   }
  }
  // Verve has already posed the action skeleton. Its local joint axes,
  // shoulder span and shoe last differ from the fitted player's. Work from
  // the actual world landmarks, including the roll about each contact.
  function streetPose(action,p,map,local,origin,delta,touch){
   const slip=action==='slip',spade=action==='spade',fist=!slip&&!spade;
   const target=i=>point(map[bones[i].name].matrixWorld).applyMatrix4(local);
   const at=(i,m)=>mapped(m,origin[i]);
   const rotation=m=>new Q().setFromRotationMatrix(m).normalize();
   const frame=i=>rotation(new M().multiplyMatrices(local,map[bones[i].name].matrixWorld));
   const match=i=>frame(i).multiply(rotation(base[i]).invert());
   const ground=globalThis.VerveSite?.ground,surface=ground?.bed?.height||ground?.height;
   const world=lab.root.matrixWorld,pt=new V();
   const floor=v=>{
    pt.copy(v).applyMatrix4(world);
    return (surface?.(pt.x,pt.z)??p.pos.y)-world.elements[13];
   };
   // Carry segment roll through the bend. A shortest swing from the
   // standing pose alone can reverse the leg halfway through the roll.
   function bone(i,a,b){
    const q=match(i),d=axis(origin[i],origin[i+1]).applyQuaternion(q);
    return turn(q.premultiply(swing(d,axis(a,b))),origin[i],a);
   }
   let chest;
   if(fist)chest=delta[0]=new M();
   else{
    // Most of the difference in standing height sits below the belt.
    // Advance the fitted pelvis toward the neck along the curved spine.
    const root=target(0);
    for(let i=1;i<5;i++){
     const a=target(i),b=target(i+1);
     root.addScaledVector(axis(a,b),a.distanceTo(b)-origin[i].distanceTo(origin[i+1]));
    }
    root.y+=.017*smooth(.26,.8,root.y);
    // Settle the waistband first. The jacket and folded collar carry
    // the shoulders a little higher when the back takes the load.
    if(slip)root.y=Math.max(root.y,floor(root)+.182);
    for(let i=1;i<=5;i++){
     const start=i===1?root:at(i,delta[i-1]);
     delta[i]=bone(i,start,start.clone().add(axis(target(i),target(i+1))));
    }
    delta[0]=delta[1];
    delta[6]=turn(match(6),origin[6],at(6,delta[5]));
    if(slip){
     const neck=at(5,delta[5]),lift=Math.max(0,floor(neck)+.18-neck.y);
     if(lift){
      const pad=align(root,neck,root,neck.clone().add(new V(0,lift,0)));
      for(let i=1;i<=6;i++)delta[i].premultiply(pad);
     }
    }
    chest=delta[4];
   }
   const tool=spade&&p.c.root.getObjectByName('Verve garden spade');
   const toTool=tool&&new M().multiplyMatrices(tool.matrixWorld.clone().invert(),world);
   for(const [s,arm,leg] of [[1,36,73],[-1,55,77]]){
    if(!fist){
     const hip=at(leg,delta[2]),foot=leg+2,ankle=target(foot);
     const roll=match(foot);
     const solePose=turn(roll,origin[foot],ankle).multiply(base[foot]).multiply(sk.boneInverses[foot]);
     const pos=sole.geometry.attributes.position,v=new V();
     let low=Infinity;
     for(let i=0;i<pos.count;i++)if(s*pos.getX(i)>0){
      v.fromBufferAttribute(pos,i).applyMatrix4(solePose);
      low=Math.min(low,v.y-floor(v));
     }
     ankle.y+=spade?.001-low:Math.max(.001-low,0);
     const pole=target(leg+1).sub(target(leg));
     const [knee,end]=link(origin[leg],origin[leg+1],origin[foot],hip,ankle,pole,.086);
     if(slip&&knee.y<floor(knee)+.13){
      // The supporting knee can sweep around the hip-ankle line without
      // moving the heel. Keep space for the folded trouser and shin.
      const line=axis(hip,end),r=knee.clone().sub(hip).projectOnPlane(line);
      const clearance=.019*smooth(.13,.08,knee.y-floor(knee));
      const rise=new V(0,1,0).projectOnPlane(line).projectOnPlane(r.normalize());
      if(rise.lengthSq()>.00001){
       knee.addScaledVector(rise,clearance/Math.max(.48,rise.length()));
       const pair=link(origin[leg],origin[leg+1],origin[foot],hip,end,knee.clone().sub(hip),.086);
       knee.copy(pair[0]);
      }
     }
     delta[leg]=bone(leg,hip,knee);
     delta[leg+1]=bone(leg+1,knee,end);
     delta[foot]=turn(roll,origin[foot],end);
    }
    if(action==='aim'&&arm===36)continue;
    const hand=arm+2,clav=arm-1;
    const wrist=target(hand),palm=frame(hand);
    if(slip)wrist.y+=.008*smooth(.12,.06,wrist.y-floor(wrist));
    const start=at(clav,chest);
    const shoulder=target(arm);
    // Allow the clavicle to reach forward before the elbow straightens.
    const span=origin[arm].distanceTo(origin[arm+1])+origin[arm+1].distanceTo(origin[hand]);
    const reach=shoulder.distanceTo(wrist);
    if(reach>span-.008)shoulder.addScaledVector(axis(shoulder,wrist),reach-span+.008);
    delta[clav]=bone(clav,start,shoulder);
    const pivot=at(arm,delta[clav]);
    const pole=target(arm+1).sub(target(arm));
    const [elbow,end]=link(origin[arm],origin[arm+1],origin[hand],pivot,wrist,pole,.12);
    delta[arm]=bone(arm,pivot,elbow);
    delta[arm+1]=bone(arm+1,elbow,end);
    // Calibrate from metacarpals. In the action hand X runs forward,
    // Y points into the palm, Z runs along the shaft or the crossbar.
    const x=axis(origin[hand],origin[hand+7]);
    const z=axis(origin[hand+4],origin[hand+13]).multiplyScalar(s).projectOnPlane(x).normalize();
    const basis=rotation(new M().makeBasis(x,z.clone().cross(x),z));
    const q=palm.clone().multiply(basis.invert());
    delta[hand]=turn(q,origin[hand],end);
    const along=new V(1,0,0).applyQuaternion(palm),normal=new V(0,1,0).applyQuaternion(palm);
    const bar=new V(0,0,1).applyQuaternion(palm);
    if(tool){
     const center=wrist.clone().addScaledVector(along,.081).addScaledVector(normal,.029);
     const v=mapped(toTool,center),top=v.y>1.02;
     const gap=Math.hypot(top?v.y-1.095:v.x,v.z+.058);
     if(gap<.012){
      if(top)v.y=1.095;else v.x=0;
      v.z=-.058;
      const fromTool=toTool.clone().invert();
      touch.push({s,center:v.applyMatrix4(fromTool),axis:(top?new V(1,0,0):new V(0,1,0)).transformDirection(fromTool),
       radius:top?.020:.0185,spade:true,support:wrist.y-floor(wrist)<.22?floor:null});
     }
    }
    for(let finger=hand+1;finger<=hand+13;finger+=3){
     for(let i=finger;i<=finger+2;i++){
      const prev=i===finger?delta[hand]:delta[i-1],root=at(i,prev);
      const thumb=finger===hand+1;
      const angle=thumb?[.8,1.48,1.92]:[1.12,2.31,3.14];
      const dir=fist?along.clone().applyAxisAngle(bar,angle[i-finger]):
       new V(1,0,0).applyQuaternion(frame(i));
      const from=i<finger+2?axis(origin[i],origin[i+1]):axis(origin[i-1],origin[i]);
      const moved=from.transformDirection(prev);
      delta[i]=turn(swing(moved,dir),root,root).multiply(prev);
     }
    }
    if(fist&&guard<1){
     const w=smooth(0,1,guard);
     for(let i=clav;i<=hand+15;i++){
      const pivot=i===clav?start:at(i,delta[parents[i]]);
      delta[i]=turn(new Q().slerp(rotation(delta[i]),w),origin[i],pivot);
     }
    }
   }
   return slip&&target(0).y-floor(target(0))<.56?floor:null;
  }
  function apply(local,origin,delta,touch,floor,support){
   for(let i=0;i<bones.length;i++)if(!delta[i])delta[i]=delta[parents[i]];
   transfers.blend(base,origin,parents,delta,link,align,turn);
   // Compose the current sample only once. None of the corrections feed
   // back into the gait clock, its floor anchors or the next animation key.
   const inverse=new M();
   for(let i=0;i<bones.length;i++){
    result[i].multiplyMatrices(delta[i],base[i]);
    const b=bones[i];
    b.matrix.multiplyMatrices(inverse.copy(i?result[parents[i]]:new M().multiplyMatrices(local,b.parent.matrixWorld)).invert(),result[i]);
    b.matrix.decompose(b.position,b.quaternion,b.scale);
    b.matrixWorldNeedsUpdate=true;
   }
   if(touch.length)hands.fit(touch,result);
   if(support)kneePad.fit(result,support);
   layers(delta,base[0],result[0],sk.boneInverses[0],lab.actionLayers,origin,result,cuffs,settle,mode==='driver',support);
   lab.root.updateMatrixWorld(true);
   if(floor!==null){
    const up=new V(0,1,0).transformDirection(local);
    // A one-way correction keeps the visible shell clear of the floor.
    // The rigid bodies continue to settle and determine the recovery point.
    const ground=floor+lab.root.parent.position.y,v=new V();
    let low=Infinity;
    for(const {m,ids} of supports)for(const i of ids)
     low=Math.min(low,m.boneTransform(i,v).applyMatrix4(m.matrixWorld).y);
    if(low<ground){
     lab.root.position.addScaledVector(up,Math.min(1.25,ground-low));
     lab.root.updateMatrixWorld(true);
    }
   }
  }
  return {step,reset};
 }

 // The trouser panel can fold against the bed during the kneel. Compress
 // that small patch against the local surface, then restore the cut on
 // the very next sample. Leave the foot, hip and knee transforms intact.
 function trouserContact(mesh){
  const {geometry:g,skeleton:sk}=mesh,old=new Map(),v=new V(),mat=new M();
  let pos;
  function reset(){
   if(!old.size)return;
   for(const [i,q] of old)pos.setXYZ(i,q.x,q.y,q.z);
   old.clear();pos.needsUpdate=true;
  }
  function fit(result,floor){
   const {position:p,skinWeight:w,skinIndex:j}=g.attributes;
   const changes=result.map((m,i)=>new M().multiplyMatrices(m,sk.boneInverses[i]));
   pos=p;
   for(let i=0;i<p.count;i++){
    const a=mat.elements;a.fill(0);
    for(let k=4*i;k<4*i+4;k++)if(w.array[k]){
     const b=changes[j.array[k]].elements;
     for(let t=0;t<16;t++)a[t]+=w.array[k]*b[t];
    }
    v.fromBufferAttribute(p,i).applyMatrix4(mat);
    if(v.y>.1)continue;
    const gap=v.y-floor(v);
    if(gap>.004||Math.abs(mat.determinant())<.06)continue;
    old.set(i,new V().fromBufferAttribute(p,i));
    v.y+=.001-gap+.003*Math.exp((gap-.004)/.003);
    v.applyMatrix4(mat.invert());p.setXYZ(i,v.x,v.y,v.z);
   }
   if(old.size)p.needsUpdate=true;
  }
  return {reset,fit};
 }

 // A lifted leg needs a route around the saddle, including the narrow
 // nose. Sample support lines of the actual upholstery in cross-sections
 // normal to its long axis. The cache belongs to the assembled seat node.
 function saddleContact(mesh){
  const step=.004,directions=Array.from({length:13},(_,i)=>[Math.cos(i*Math.PI/24),Math.sin(i*Math.PI/24)]);
  const profiles=new WeakMap(),old=new Map();
  const {position:rest}=mesh.geometry.attributes;
  const ids=[];
  for(let i=0;i<rest.count;i++)if(rest.getY(i)>.45&&Math.abs(rest.getX(i))<.195)ids.push(i);
  function profile(node){
   const inverse=node.matrixWorld.clone().invert(),rows=new Map();
   node.traverseVisible(m=>{
    if(!m.isMesh)return;
    const frame=inverse.clone().multiply(m.matrixWorld);
    const pos=m.geometry.attributes.position,faces=m.geometry.index.array;
    const points=Array.from({length:pos.count},(_,i)=>new V().fromBufferAttribute(pos,i).applyMatrix4(frame));
    for(let i=0;i<faces.length;i+=3)for(let j=0;j<3;j++){
     const a=points[faces[i+j]],b=points[faces[i+(j+1)%3]];
     if(a.z>=b.z)continue;
     for(let q=Math.ceil(a.z/step);q<=Math.floor(b.z/step);q++){
      const t=(q*step-a.z)/(b.z-a.z);
      const x=Math.abs(a.x+(b.x-a.x)*t),y=a.y+(b.y-a.y)*t;
      if(!rows.has(q))rows.set(q,new Float32Array(directions.length).fill(-Infinity));
      const row=rows.get(q);
      for(let n=0;n<directions.length;n++)
       row[n]=Math.max(row[n],x*directions[n][0]+y*directions[n][1]);
     }
    }
   });
   profiles.set(node,rows);return rows;
  }
  function reset(){
   if(!old.size)return;
   const p=mesh.geometry.attributes.position;
   for(const [i,v] of old)p.setXYZ(i,v.x,v.y,v.z);
   old.clear();p.needsUpdate=true;
  }
  function adjust(node,parent,result){
   if(!node)return;
   node.updateWorldMatrix(true,true);
   const rows=profiles.get(node)||profile(node);
   const frame=node.matrixWorld.clone().invert().multiply(parent);
   const side=Math.sign(frame.elements[0]);
   const matrices=result.map((m,i)=>new M().multiplyMatrices(frame,m).multiply(mesh.skeleton.boneInverses[i]));
   const {position:p,skinIndex:j,skinWeight:w}=mesh.geometry.attributes;
   const mat=new M(),q=new V(),v=new V(),gap=new Float64Array(directions.length);
   for(const i of ids){
    const a=mat.elements;a.fill(0);
    for(let k=4*i;k<i*4+4;k++)if(w.array[k]){
     const b=matrices[j.array[k]].elements;
     for(let n=0;n<16;n++)a[n]+=w.array[k]*b[n];
    }
    v.fromBufferAttribute(p,i);q.copy(v).applyMatrix4(mat);
    const row=rows.get(Math.round(q.z/step));
    if(!row||q.y>row[12]+.012||q.y<row[12]-.268||Math.abs(q.x)>row[0]+.016)continue;
    let separation=-Infinity;
    for(let n=0;n<directions.length;n++){
     gap[n]=Math.abs(q.x)*directions[n][0]+q.y*directions[n][1]-row[n];
     separation=Math.max(separation,gap[n]);
    }
    if(separation>.002)continue;
    let dx=0,dy=0;
    for(let n=0;n<directions.length;n++){
     const influence=Math.exp((gap[n]-separation)/.009);
     dx+=influence*directions[n][0];dy+=influence*directions[n][1];
    }
    const amount=clamp(.0016-separation,0,.057)/Math.hypot(dx,dy);
    const sign=Math.abs(rest.getX(i))>.001?side*Math.sign(rest.getX(i)):0;
    if(sign)q.x=sign*(Math.max(sign*q.x,.0005)+amount*dx);
    q.y+=amount*(sign?dy:Math.hypot(dx,dy));
    if(Math.abs(mat.determinant())<.06)continue;
    q.applyMatrix4(mat.invert()).sub(v).clampLength(0,.064).add(v);
    if(!old.has(i))old.set(i,v.clone());
    p.setXYZ(i,q.x,q.y,q.z);
   }
   if(old.size)p.needsUpdate=true;
  }
  return {reset,adjust};
 }

 // Skinning alone can send a small part of a curved thumb through a
 // handle. Project just that contact patch against the actual turned rim
 // or shaft, mapping the result back through the same blended skin matrix.
 // The bind data is restored on the following tick, including interruption.
 function palmContact(body){
  const {position:p,skinIndex:j,skinWeight:w}=body.geometry.attributes;
  const lists=[[],[]],profiles=new Map();
  let old,count=0;
  const bind=body.skeleton.boneInverses.map(m=>point(m.clone().invert()));
  const planes=[38,57].map(i=>{
   const reach=axis(bind[i],bind[i+7]);
   const across=axis(bind[i+4],bind[i+13]).projectOnPlane(reach).normalize();
   return {start:bind[i],reach,across,normal:reach.clone().cross(across).multiplyScalar(i===38?1:-1)};
  });
  for(const id of new Set(body.geometry.index.array)){
   for(let k=4*id;k<4*id+4;k++){
    if(w.array[k]<.01)continue;
    const b=j.array[k];
    if((b>=38&&b<=53)||(b>=57&&b<=72)){
     const side=b<54?0:1,plane=planes[side],v=new V().fromBufferAttribute(p,id).sub(plane.start);
     const u=v.dot(plane.across),length=v.dot(plane.reach),depth=v.dot(plane.normal);
     lists[side].push({id,u,length,depth});break;
    }
   }
  }
  old=new Float64Array(4*(lists[0].length+lists[1].length));
  function reset(){
   if(!count)return;
   for(let i=0;i<count;i+=4)p.setXYZ(old[i],old[i+1],old[i+2],old[i+3]);
   count=0;p.needsUpdate=true;
  }
  // Work in a cross-section of the rim, before its steering angle is
  // applied. A material point's roll and spread are constant in this frame.
  function wrap(s,rim,radius,list){
   if(profiles.has(s*rim))return profiles.get(s*rim);
   const data=new Float32Array(4*list.length);
   for(let i=0;i<list.length;i++){
    const {u,length,depth:skin}=list[i];
    const thumb=smooth(-.027,-.043,u)*smooth(-.006,-.027,skin);
    const amount=smooth(.011,.062-.006*thumb,length);
    if(amount<=0)continue;
    const fingerAngle=-.47+3.19*clamp((length-.062)/.095,-.28,1.08);
    const thumbPhase=clamp((length-.021)/.065,0,1);
    const angle=fingerAngle*(1-thumb)+(-.52-1.97*thumbPhase)*thumb;
    const spread=(.017-.65*u)*(1-thumb)+(.033-.028*thumbPhase-.98*(u+.052))*thumb;
    const shell=(1-2*thumb)*(skin+thumb*(.018+.025*thumbPhase));
    const rho=clamp(radius+.016+.89*shell,radius+.001,radius+.032);
    const a=s*spread/rim,r=rim+rho*Math.cos(angle);
    data[4*i]=amount;
    data[4*i+1]=r*Math.cos(a);
    data[4*i+2]=r*Math.sin(a);
    data[4*i+3]=rho*Math.sin(angle);
   }
   profiles.set(s*rim,data);return data;
  }
  function fit(touch,result){
   const mat=new M(),raw=new V(),at=new V(),d=new V();
   const sqrt=Math.sqrt,abs=Math.abs;
   for(const {s,radius,rim,wheel,center,axis,theta,spade,support} of touch){
    const changes=result.map((m,i)=>{
     const bind=m.clone().multiply(body.skeleton.boneInverses[i]);
     return wheel?bind.premultiply(wheel):bind;
    });
    const list=lists[s===1?0:1];
    const roll=wheel?wrap(s,rim,radius,list):null;
    const cos=wheel?Math.cos(theta):0,sin=wheel?Math.sin(theta):0;
    for(let j0=0;j0<list.length;j0++){
     const i=list[j0].id;
     const a=mat.elements;
     a.fill(0);
     for(let k=4*i;k<4*i+4;k++)if(w.array[k]){
      const b=changes[j.array[k]].elements;
      for(let t=0;t<16;t++)a[t]+=b[t]*w.array[k];
     }
     raw.fromBufferAttribute(p,i);
     at.copy(raw).applyMatrix4(mat);
     let wrapping=false;
     if(wheel){
      const index=4*j0,amount=roll[index];
      if(amount>0){
       const x=roll[index+1],y=roll[index+2];
       at.x+=amount*(cos*x-sin*y-at.x);
       at.y+=amount*(sin*x+cos*y-at.y);
       at.z+=amount*(roll[index+3]-at.z);
       wrapping=true;
      }
      const t=1-rim/sqrt(at.x*at.x+at.y*at.y+1e-12);
      d.set(at.x*t,at.y*t,at.z);
     }else{
      d.subVectors(at,center);d.addScaledVector(axis,-d.dot(axis));
     }
     const lift=support&&at.y<.075?support(at)+.001-at.y:0;
     if(lift>0){
      at.y+=lift;
      d.subVectors(at,center);d.addScaledVector(axis,-d.dot(axis));
      wrapping=true;
     }
     const depth=radius+.0004-d.length();
     if(!wrapping&&depth<=0)continue;
     if(depth>0)at.addScaledVector(d.normalize(),depth);
     // Solve the three affine rows of the weighted skin transform
     // directly. Avoid allocating or inverting a 4x4 per contact point.
     const x=at.x*a[15]-a[12],y=at.y*a[15]-a[13],z=at.z*a[15]-a[14];
     const r=a[5]*a[10]-a[6]*a[9],s1=a[6]*a[8]-a[4]*a[10],t=a[4]*a[9]-a[5]*a[8];
     const determinant=a[0]*r+a[1]*s1+a[2]*t;
     if(abs(determinant)<.035)continue;
     const dx=(r*x+s1*y+t*z)/determinant-raw.x;
     const dy=((a[9]*a[2]-a[10]*a[1])*x+(a[10]*a[0]-a[8]*a[2])*y+(a[8]*a[1]-a[9]*a[0])*z)/determinant-raw.y;
     const dz=((a[1]*a[6]-a[2]*a[5])*x+(a[2]*a[4]-a[0]*a[6])*y+(a[0]*a[5]-a[1]*a[4])*z)/determinant-raw.z;
     const limit=wrapping?.106:spade?.029:.018,square=dx*dx+dy*dy+dz*dz;
     const k=square>limit*limit?limit/sqrt(square):1;
     old[count++]=i;old[count++]=raw.x;old[count++]=raw.y;old[count++]=raw.z;
     p.setXYZ(i,raw.x+k*dx,raw.y+k*dy,raw.z+k*dz);
    }
   }
   if(count)p.needsUpdate=true;
  }
  return {reset,fit};
 }

 // Recorded cloth is expressed relative to joint zero. Carry each displayed
 // material point through its own original joint influences, then put it
 // back into the adjusted root frame for the ordinary GPU skinning pass.
 function layers(delta,base,posed,bind,layers,origin,result,cuffs,settle,driver,support){
  const before=new M().multiplyMatrices(base,bind);
  const after=new M().multiplyMatrices(posed,bind).invert();
  const changes=delta.map(m=>new M().multiplyMatrices(after,m).multiply(before));
  // Shoulders and the field coat yoke are sewn to the torso. The collar
  // turns with its attachment points even when the head looks up.
  for(const i of [5,6,73,77])changes[i]=changes[0];
  const rise=[73,77].map(i=>{
   const a=axis(origin[i],origin[i+1]).transformDirection(delta[0]);
   const b=axis(point(result[i]),point(result[i+1]));
   return smooth(.45,1.95,a.angleTo(b));
  });
  const v=new V(),sum=new V(),part=new V();
  for(const {mesh,skinIndex:j,skinWeight:w,count} of layers){
   const g=mesh.geometry,pos=g.attributes.position;
   const jacket=mesh.name==='Field';
   const sleeve=jacket?pos.array.slice():null;
   for(let i=0;i<count;i++){
    v.fromBufferAttribute(pos,i);sum.setScalar(0);
    for(let k=i*4;k<i*4+4;k++)if(w.array[k])
     sum.addScaledVector(part.copy(v).applyMatrix4(changes[j.array[k]]),w.array[k]);
    if(i<(jacket?539:mesh.name==='Crew'?528:0)){
     const side=smooth(-.07,.07,v.x);
     const lift=(rise[0]*side+rise[1]*(1-side))*smooth(-.112,.095,v.z);
     const t=clamp((1.142-v.y)/.257,0,1)*lift;
     sum.y+=.175*t;
     sum.z+=.006*t;
     // Ease the deep rear fold over the waistband as the wearer sits.
     if(jacket)sum.z+=.049*smooth(-.09,-.185,v.z)*smooth(1.17,.905,v.y)*Math.max(rise[0],rise[1]);
    }
    pos.setXYZ(i,sum.x,sum.y,sum.z);
   }
   if(jacket)for(const [side,hoop] of mesh.userData.hoops.entries())
    sleeveFit(pos,sleeve,hoop,side?55:36,origin,result,before,after,delta[0],cuffs,driver);
   if(jacket)settle(pos.array);
   if(support){
    // Fleeced seams give under load. Apply the small residual compression
    // to this cloth sample only, in its actual root-bound material frame.
    const frame=after.clone().invert();
    for(let i=0;i<count;i++){
     v.fromBufferAttribute(pos,i).applyMatrix4(frame);
     if(v.y>.1)continue;
     const gap=v.y-support(v);
     if(gap>=.004)continue;
     v.y+=.001-gap+.003*Math.exp((gap-.004)/.003);
     v.applyMatrix4(after);pos.setXYZ(i,v.x,v.y,v.z);
    }
   }
   pos.needsUpdate=true;g.computeVertexNormals();
  }
 }
 // Project the visible forearm into the sleeve's own cross-section.
 // Only nearby skin contributes at each row. An offset scan landmark
 // must not turn a narrow cuff into an exposed patch of wrist.
 function wristLines(body){
  const {position:p,skinIndex:j,skinWeight:w}=body.geometry.attributes;
  const source=[new Map(),new Map()];
  const bind=body.skeleton.boneInverses.map(m=>point(m.clone().invert()));
  // Keep the outer point in each angular and axial bin. The whole
  // hand scan contains thousands of densely tessellated fingertips.
  const axes=[38,57].map(i=>{
   const dir=axis(bind[i-1],bind[i]),front=new V(0,0,1).projectOnPlane(dir).normalize();
   return {wrist:bind[i],dir,front,side:dir.clone().cross(front)};
  });
  const v=new V();
  for(const id of new Set(body.geometry.index.array)){
   if(Math.abs(p.getX(id))<.21||p.getY(id)>1.16)continue;
   const index=p.getX(id)>0?0:1;
   const {wrist,dir,front,side}=axes[index];
   v.fromBufferAttribute(p,id).sub(wrist);
   const t=v.dot(dir);
   if(t<-.175||t>.063)continue;
   const a=v.dot(front),b=v.dot(side),r=a*a+b*b;
   const key=Math.floor(t/.012)*32+Math.floor(Math.atan2(a,b)*10/Math.PI);
   if(!source[index].has(key)||source[index].get(key).r<r)
    source[index].set(key,{id,v:new V(),r});
  }
  const raw=new V(),tmp=new V();
  return (arm,wrist,dir,result,driver)=>{
   const matrix=result.map((m,i)=>new M().multiplyMatrices(m,body.skeleton.boneInverses[i]));
   const widths=new Float64Array(24);
   if(driver)widths.points=Array.from({length:24},()=>[]);
   for(const {id,v} of source[arm===36?0:1].values()){
    raw.fromBufferAttribute(p,id);v.setScalar(0);
    for(let k=id*4;k<id*4+4;k++)if(w.array[k])
     v.addScaledVector(tmp.copy(raw).applyMatrix4(matrix[j.array[k]]),w.array[k]);
    v.sub(wrist);
    const distance=v.dot(dir);
    if(distance<-.17||distance>(driver?.044:.008))continue;
    const radius=v.addScaledVector(dir,-distance).length();
    for(let j=18;j<24;j++){
     const offset=Math.abs(distance+.025+(23-j)*.021-(driver?.054*smooth(9,23,j):0));
     if(driver&&offset<.021)widths.points[j].push(v);
     if(offset<.02)widths[j]=Math.max(widths[j],radius+.003-.32*Math.max(0,offset-.008));
    }
   }
   return widths;
  };
 }
 // A few bounded seam projections distribute the pull of a raised
 // shoulder through its neighbouring rows. Keep the yoke, neckline and
 // terminal wrist rings stationary, retaining the surface fit there.
 function materialEdges({mesh,cut}){
  const ids=mesh.geometry.index.array,seen=new Set(),links=[];
  const free=i=>{
   if(i>=1357)return 1-smooth(12,18,Math.floor((i-1357)%960/40));
   return smooth(.113,.163,Math.abs(cut.getX(i)))*smooth(1.5,1.39,cut.getY(i));
  };
  const v=new V(),q=new V();
  for(let j=0;j<ids.length;j+=3)for(let k=0;k<3;k++){
   const a=ids[j+k],b=ids[j+(k+1)%3],x=free(a),y=free(b);
   const id=Math.min(a,b)*cut.count+Math.max(a,b);
   if(!x&&!y||seen.has(id))continue;
   seen.add(id);
   const length=v.fromBufferAttribute(cut,a).distanceTo(q.fromBufferAttribute(cut,b));
   links.push(3*a,3*b,length,x/(x+y),y/(x+y));
  }
  // Bridge several rows of the gusset so a high reach is shared by the
  // full cap and side seam instead of concentrating on one low ring.
  const long=[];
  for(const {start,count} of mesh.userData.hoops)for(let col=0;col<count;col++){
   for(let j=0;j<13;j++){
    const a=start+count*j+col;
    let length=0;
    for(let k=1;k+j<=16;k++){
     const b=a+count*k;
     length+=v.fromBufferAttribute(cut,b-count).distanceTo(q.fromBufferAttribute(cut,b));
     if(k!==3&&k!==6&&k!==10)continue;
     const x=free(a)*smooth(-.5,4,j),y=free(b);
     long.push(3*a,3*b,length,x/(x+y),y/(x+y));
    }
   }
  }
  const first=long.length,data=new Float64Array(long.concat(links));
  const sqrt=Math.sqrt,min=Math.min;
  return p=>{
   for(let pass=0;pass<9;pass++)for(let k=pass<3?0:first;k<data.length;k+=5){
    const a=data[k],b=data[k+1],length=data[k+2];
    const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
    const square=x*x+y*y+z*z,limit=1.26*length;
    if(square<=limit*limit)continue;
    const d=sqrt(square),ratio=.87*min(k<first?.020:.019,d-limit)/d;
    const u=data[k+3]*ratio,w=data[k+4]*ratio;
    p[a]+=u*x;p[a+1]+=u*y;p[a+2]+=u*z;
    p[b]-=w*x;p[b+1]-=w*y;p[b+2]-=w*z;
   }
  };
 }
 // Reorient each original welded sleeve ring through the joint bend,
 // preserving its radial detail and avoiding a collapsing cuff at the wrist.
 function sleeveFit(pos,raw,{start,count,rows},arm,origin,result,before,after,trunk,cuffs,driver){
  const a=point(result[arm]),b=point(result[arm+1]),c=point(result[arm+2]);
  const d=axis(a,b),e=axis(b,c),u=a.distanceTo(b),v=b.distanceTo(c);
  const old=axis(origin[arm],origin[arm+1]),oldFore=axis(origin[arm+1],origin[arm+2]);
  const torso=new Q().setFromRotationMatrix(trunk);
  const oldD=old.clone().applyQuaternion(torso);
  const strength=smooth(.02,.33,Math.max(d.angleTo(oldD),e.angleTo(oldFore.clone().applyQuaternion(torso))));
  const bend=d.angleTo(e),inward=e.clone().projectOnPlane(d).normalize();
  const extent=Math.min(.187,.074*Math.tan(.5*bend));
  const radius=extent/Math.max(1e-7,Math.tan(.5*bend));
  if(!strength)return;
  const wrist=cuffs(arm,c,e,result,driver);
  const radial=new V(),q=new V(),center=new V(),roll=new Q();
  for(let j=3;j<rows;j++){
   const offset=start+j*count;
   const amount=strength*smooth(3,9,j);
   const s=.045+(u+v-.070)*j/(rows-1)-u+(driver?.054*smooth(9,23,j):0);
   // Fit a circular bend, tangent to both straight sections. The
   // inside of a sharp quadratic bend can turn back on itself when
   // its radius falls below the radius of the sleeve.
   const t=clamp((s+.08)/.16,0,1);
   const at=b.clone(),tangent=d.clone();
   if(s<=-extent)at.addScaledVector(d,s);
   else if(s>=extent){at.addScaledVector(e,s);tangent.copy(e);}
   else{
    const angle=bend*(s+extent)/(2*extent);
    at.addScaledVector(d,radius*Math.sin(angle)-extent).addScaledVector(inward,radius*(1-Math.cos(angle)));
    tangent.multiplyScalar(Math.cos(angle)).addScaledVector(inward,Math.sin(angle)).normalize();
   }
   const source=old.clone().lerp(oldFore,t).normalize();
   const upper=swing(oldD,d).multiply(torso);
   roll.setFromUnitVectors(source.clone().applyQuaternion(upper),tangent).multiply(upper);
   center.setScalar(0);
   for(let i=offset;i<offset+count;i++)center.add(q.fromArray(raw,3*i).applyMatrix4(before));
   center.divideScalar(count);
   for(let i=offset;i<offset+count;i++){
    radial.fromArray(raw,3*i).applyMatrix4(before).sub(center).projectOnPlane(source).applyQuaternion(roll);
    const length=radial.length();
    let width=clamp(length,.056-.008*smooth(15,22,j),.078);
    if(driver&&j>=18){
     // A driving sleeve extends to the heel of the palm. Follow its
     // measured cross-section rather than inflating the entire opening
     // to the single widest dimension of the hand.
     const near=smooth(17,22,j);
     let support=.036;
     radial.normalize();
     for(const point of wrist.points[j]){const needed=point.dot(radial)+.0032;if(needed>support)support=needed;}
     width=width*(1-near)+Math.min(.069,support)*near;
    }else if(j>=18)width=Math.max(width,Math.min(.063,wrist[j]));
    radial.setLength(Math.min(width,.081)).add(at).applyMatrix4(after);
    q.fromBufferAttribute(pos,i).lerp(radial,amount);
    pos.setXYZ(i,q.x,q.y,q.z);
   }
  }
 }
 // Retain the existing cuff fit relative to the shoe while flexing a
 // seated ankle. Gradually transfer the load back to the calf above it.
 function lowerLegs(lab){
  const pieces=['Twill','Socks','Leather','Laces','Eyelets'].map(name=>{
   const g=lab.root.getObjectByName(name).geometry;
   const {position:p,skinIndex:j,skinWeight:w}=g.attributes;
   const seated=g.userData.seatedCut||p;
   const k=j.clone(),u=w.clone(),rise=seated.clone(),saddle=name==='Twill'?seated.clone():null;
   for(let i=0;i<p.count;i++){
    const y=seated.getY(i),x=seated.getX(i),z=seated.getZ(i);
    if(name==='Twill'&&i>=2165){
     // Six exposed waistband rows. Leave the common inseam welded and
     // raise the last loop under the shirt even when the thigh folds up.
     const t=(Math.floor((i-2165)/44)+1)/6;
     const h=t*(.043+.127*smooth(-.155,.112,z));
     rise.setXYZ(i,x*(1-.171*t),y+h,z*(1-t*(.17+.35*smooth(.012,.11,z))));
     saddle.setXYZ(i,x*(1-.134*t),y+.68*h,z*(1-t*(.15+.45*smooth(.012,.085,z))));
    }
    if(name==='Twill'&&y>.684){
     // At a deep hip bend, spread the turning angle across the whole
     // front panel. Both thigh tubes share the central crotch seam.
     const front=smooth(-.105,.065,z),t=clamp((.995-y)/.422,0,1);
     const l=smooth(-.085,.085,x);
     if(t*front>0){
      const influence=smooth(.684,.786,y)*front;
      const flex=smooth(.978,.637,y)*(1-influence)+t*influence;
      k.setXYZW(i,73,77,1,0);
      u.setXYZW(i,l*flex,(1-l)*flex,1-flex,0);
     }
    }
    if(name==='Socks'&&y>.168){
     const leg=p.getX(i)>0?73:77;
     const ankle=lab.root.getObjectByName('Sole').skeleton.boneInverses[leg+2].clone().invert();
     const a=point(ankle),factor=.21*smooth(.168,.234,y);
     rise.setXYZ(i,x+(a.x-x)*factor,y,z+(a.z-z)*factor);
    }
    if(y>.355)continue;
    const leg=p.getX(i)>0?73:77,t=name==='Twill'||name==='Socks'?smooth(.177,.355,y):0;
    k.setXYZW(i,leg+2,leg+1,0,0);
    u.setXYZW(i,1-t,t,0,0);
   }
   return {g,k,u,j,w,rise,p,name,saddle};
  });
  let held=false,waist=0;
  return (active,cut=0)=>{
   if(active===held&&cut===waist)return;
   held=active;waist=cut;
   for(const {g,k,u,j,w,rise,p,name,saddle} of pieces){
    const shape=name==='Socks'||cut===2?rise:cut===1&&saddle?saddle:g.userData.seatedCut||p;
    g.setAttribute('position',active?shape:p);
    g.setAttribute('skinIndex',active?k:j);g.setAttribute('skinWeight',active?u:w);
   }
  };
 }
 return Object.freeze({bind});
})();
