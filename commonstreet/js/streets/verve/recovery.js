/* Footing and a backward fall on the Verve repair. Metres, seconds, radians.
 * The body follows an authored balance response constrained to the live skin
 * and bed. Loads and recovery timing are animation estimates. */
globalThis.VerveRecovery=(()=>{
 const V=THREE.Vector3,Q=THREE.Quaternion,M=THREE.Matrix4;
 const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1);
 const world=b=>new V().setFromMatrixPosition(b.matrixWorld);
 const rot=b=>new Q().setFromRotationMatrix(b.matrixWorld);
 const turn=(axis,a)=>new Q().setFromAxisAngle(axis,a);
 const basis=(x,y,z)=>new Q().setFromRotationMatrix(new M().makeBasis(x,y,z));
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ramp=(a,b,t)=>{const k=clamp((t-a)/(b-a));return k*k*(3-2*k);};
 const end=3.48;
 // Hip lateral/forward travel and height, pelvis pitch, spine curl, lateral
 // lean, shoulder twist, chin tuck. At impact the pelvis arrests before
 // inertia brings the trunk down onto the spread arms and jacket.
 const trunk=[
  [0,0,0,.885,0,0,0,0,0],
  [.14,.034,-.038,.864,-.19,.21,.025,.04,.07],
  [.30,.038,-.204,.68,-.41,.18,.05,.06,.105],
  [.47,.012,-.466,.28,-.71,.14,.03,.09,.18],
  [.54,-.01,-.567,.121,-.94,.20,.02,.055,.26],
  [.63,-.012,-.634,.14,-1.28,.25,-.02,.015,.33],
  [.79,-.01,-.705,.116,-1.58,.058,-.015,-.04,.32],
  [.90,-.008,-.706,.116,-1.55,.065,-.016,-.02,.155],
  [1.09,-.01,-.706,.116,-1.58,.037,-.03,-.025,.09],
  [1.31,-.028,-.696,.132,-1.47,.29,.015,-.31,.41],
  [1.55,-.07,-.675,.155,-1.14,.49,.16,-.67,.44],
  [1.83,-.11,-.612,.19,-.58,.48,.26,-.67,.35],
  [2.04,-.117,-.522,.355,-.08,.51,.26,-.56,.22],
  [2.29,-.061,-.349,.437,.40,.43,.17,-.35,-.18],
  [2.48,.001,-.265,.473,.57,.28,.095,-.23,-.22],
  [2.73,.062,-.144,.643,.47,.21,-.05,-.16,-.22],
  [3.01,.067,-.043,.831,.217,.09,-.074,.06,-.10],
  [3.23,-.009,.017,.867,-.013,.075,-.024,.055,.06],
  [end,0,0,.885,0,0,0,0,0]
 ];
 // Right heel slips out, rolls onto its outside and draws back under the
 // right hip. The other sole stays put. Ankle x,z, lift, pitch, yaw, bank,
 // then the direction the knee opens relative to the hip.
 const skate=[
  [0,-.21,-.01,0,0,0,0,-.46,0,1],
  [.11,-.21,-.01,0,0,0,0,-.46,0,1],
  [.32,-.228,.099,0,-.41,-.035,0,-.48,.18,1],
  [.52,-.243,.12,0,-.97,-.12,-.14,-.60,.63,.76],
  [.81,-.236,.043,0,-1.36,-.17,-.18,-.93,.34,.32],
  [1.16,-.236,.043,0,-1.36,-.17,-.18,-.93,.34,.32],
  [1.52,-.134,-.102,.013,-.62,-.54,-.82,-1,.063,.17],
  [1.86,.089,-.455,.016,-.11,-.57,-1.22,-.80,-.23,.82],
  [2.11,-.083,-.608,.018,.37,-.32,-.83,-.51,-.61,.80],
  [2.33,-.278,-.87,0,1.05,.23,-.18,-.28,-1,.45],
  [2.57,-.278,-.87,0,1.05,.23,-.18,-.28,-1,.45],
  [2.79,-.223,-.616,.087,.86,.14,-.08,-.33,-.4,.96],
  [3.02,-.207,-.159,.067,.22,.06,0,-.41,0,1],
  [3.17,-.21,-.01,0,0,0,0,-.46,0,1]
 ];
 // Wrist targets relative to the trigger point. Each palm has its own
 // catch and release. The right stays down to push through the half turn.
 const brace=[
  [0,.31,.88,.03,-.31,.88,.03],
  [.19,.53,1.054,.20,-.51,.994,.094],
  [.32,.61,.937,-.055,-.564,.791,-.287],
  [.46,.512,.352,-.615,-.433,.281,-.704],
  [.54,.427,.045,-.797,-.402,.042,-.801],
  [.66,.427,.042,-.797,-.402,.042,-.801],
  [1.18,.427,.042,-.797,-.402,.042,-.801],
  [1.40,.39,.23,-.702,-.402,.042,-.801],
  [1.68,.259,.62,-.466,-.402,.042,-.801],
  [1.72,.246,.63,-.42,-.402,.042,-.801],
  [1.84,.206,.655,-.313,-.408,.154,-.806],
  [2,.173,.67,-.189,-.466,.289,-.694],
  [2.25,.251,.653,.10,-.50,.484,-.354],
  [2.52,.336,.68,.23,-.47,.70,-.095],
  [2.85,.472,.816,.269,-.496,.84,-.19],
  [3.18,.39,.93,.003,-.344,.853,.13],
  [end,.31,.88,.03,-.31,.88,.03]
 ];
 // Monotone Hermite interpolation. Zero slope at holds and reversals keeps
 // a support from drifting between two equal keys.
 function sample(keys,t){
  let i=0;
  while(i+1<keys.length&&keys[i+1][0]<=t)i++;
  const a=keys[i],b=keys[i+1];if(!b)return a;
  const h=b[0]-a[0],u=(t-a[0])/h,w=u*u*(3-2*u);
  function slope(i,k){
   const p=keys[i-1],c=keys[i],n=keys[i+1];
   if(!p||!n)return 0;
   const l=(c[k]-p[k])/(c[0]-p[0]),r=(n[k]-c[k])/(n[0]-c[0]);
   return l*r>0?2*l*r/(l+r):0;
  }
  return a.map((v,k)=>v+(b[k]-v)*w+h*u*(1-u)*((1-u)*slope(i,k)-u*slope(i+1,k)));
 }
 function orient(b,q){
  b.quaternion.copy(rot(b.parent).invert().multiply(q));b.updateWorldMatrix(false,false);
 }
 // The Rocketbox limbs run down local X. Align the hinge axis too, so
 // deep flexion folds a knee or elbow without twisting the trouser or cuff.
 function limb(a,b,c,target,pole){
  const from=world(a),u=target.clone().sub(from),l=b.position.length(),r=c.position.length();
  const d=Math.min(l+r-.0001,Math.max(.025,u.length())),h=(l*l-r*r+d*d)/(2*d);
  u.normalize();pole.projectOnPlane(u).normalize();
  const radius=Math.sqrt(Math.max(0,l*l-h*h));
  const x=u.clone().multiplyScalar(h).addScaledVector(pole,radius);
  const z=u.clone().cross(pole).normalize(),v=u.multiplyScalar(d).sub(x).normalize();
  x.normalize();
  orient(a,basis(x,z.clone().cross(x),z));
  orient(b,basis(v,z.clone().cross(v),z));
  c.updateWorldMatrix(false,false);
 }
 // Cache bind-space influences on the ordinary player's attached skin.
 // r128's boneTransform reads quantized attributes as integers. Decode the
 // normalized values as the vertex shader does, including all four weights.
 function fit(c){
  const regions={},bones={},saved=[];
  c.model.traverseVisible(b=>{
   if(/^Bip01($|_)/.test(b.name)){
    bones[b.name.slice(6)]=b;
    saved.push({b,p:new V(),q:new Q(),after:new Q(),at:new V()});
   }
   if(!b.isSkinnedMesh)return;
   const {position:p,skinWeight:w,skinIndex:j}=b.geometry.attributes,sk=b.skeleton;
   const ps=p.normalized?1/32767:1,ws=w.normalized?1/255:1;
   const point=new V(),v=new V();
   for(let i=0;i<p.count;i++){
    point.fromBufferAttribute(p,i).multiplyScalar(ps).applyMatrix4(b.bindMatrix);
    const influences=[];
    let best=0,key='';
    for(const get of ['getX','getY','getZ','getW']){
     const weight=w[get](i)*ws;if(!weight)continue;
     const k=j[get](i),bone=sk.bones[k];
     v.copy(point).applyMatrix4(sk.boneInverses[k]).multiplyScalar(weight);
     influences.push({m:bone.matrixWorld.elements,x:v.x,y:v.y,z:v.z,w:weight});
     if(weight>best){best=weight;key=bone.name.slice(6);}
    }
    key=key.replace(/Finger\d+/,'Hand').replace('Toe0','Foot').replace(/^Spine.*$/,'Spine2');
    if(!/^[LR]_(Foot|Calf|Thigh|UpperArm|Forearm|Hand)$|^(Spine2|Pelvis)$/.test(key))key='Head';
    (regions[key]??=[]).push(influences);
   }
  });
  return {regions,bones,saved,c,B:c.bones};
 }
 function lowest(rig,key,height,ceiling){
  let gap=Infinity,x,z;
  for(const influences of rig.regions[key]){
   let a=0,b=0,d=0;
   for(let k=0;k<influences.length;k++){
    const {m,x,y,z,w}=influences[k];
    a+=m[0]*x+m[4]*y+m[8]*z+m[12]*w;
    b+=m[1]*x+m[5]*y+m[9]*z+m[13]*w;
    d+=m[2]*x+m[6]*y+m[10]*z+m[14]*w;
   }
   // Once a deeper candidate is known, the field's top bound can
   // eliminate a sample even above the steepest edge of an excavation.
   if(b-ceiling>=gap)continue;
   const distance=b-height(a,d);
   if(distance<gap){gap=distance;x=a;z=d;}
  }
  return {key,gap,x,z};
 }
 function save(rig){
  for(const {b,p,q} of rig.saved){p.copy(b.position);q.copy(b.quaternion);}
  rig.posed=true;
 }
 function finish(rig){
  for(const {b,after,at} of rig.saved){after.copy(b.quaternion);at.copy(b.position);}
  rig.c.root.updateMatrixWorld(true);
 }
 function create(bed){
  let rig=null,s=null;
  const height=bed.height||((x,z)=>bed.sample(x,z)?.height??0);
  const low=key=>lowest(rig,key,height,bed.ceiling?.()??Infinity);
  const contacts=[];
  function unpose(){
   if(!rig?.posed)return;
   for(const {b,q,p,after,at} of rig.saved){
    if(b.quaternion.equals(after))b.quaternion.copy(q);
    if(b.position.equals(at))b.position.copy(p);
   }
   rig.posed=false;
  }
  function valid(p){
   const c=p?.c;
   return !!(c?.model?.visible&&c.root.visible&&c.bones?.LeftToe&&c.bones.RightToe&&
    !p.car&&!c.body&&(p.hp==null||p.hp>0));
  }
  function cancel(){
   unpose();contacts.length=0;
   if(s){s.p.down=0;s=null;}
   rig?.c.root.updateMatrixWorld(true);
  }
  function ground(p,cut){
   if(s||!valid(p))return;
   unpose();
   // Keep both ends of the shoe supported through the first full
   // stride off the repair. Fade the adjustment on intact pavement.
   let weight=1;
   if(cut){
    const {x,z}=p.pos;
    const distance=Math.hypot(Math.max(cut.x0-x,x-cut.x1,0),Math.max(cut.z0-z,z-cut.z1,0));
    weight=1-ramp(1.3,2,distance);
    if(!weight)return;
   }
   if(p.c!==rig?.c)rig=fit(p.c);
   const {B,c}=rig;
   c.root.updateMatrixWorld(true);
   save(rig);
   for(const side of ['Left','Right']){
    const a=B[side+'Thigh'],b=B[side+'Calf'],f=B[side+'Foot'];
    const gap=low(side[0]+'_Foot').gap;
    if(gap>.035&&p.spd>.1)continue;
    const target=world(f),q=rot(f),pole=world(b).sub(world(a));
    target.y+=weight*Math.min(.14,.001-gap);
    limb(a,b,f,target,pole);orient(f,q);
   }
   finish(rig);
  }
  function start(p,{speed=p?.spd||0,side=0}={}){
   if(s||!valid(p)||p.down>0||!Number.isFinite(speed+side+p.yaw))return false;
   if(p.c!==rig?.c)rig=fit(p.c);
   const {c,B}=rig;
   c.root.updateMatrixWorld(true);
   const facing=turn(Y,p.yaw);
   const slide=new V(Math.max(-.085,Math.min(.085,side*.078)),0,
    Math.max(-.10,Math.min(.27,speed*.079))).applyQuaternion(facing);
   s={p,time:0,origin:p.pos.clone(),facing,slide,entry:rig.saved.map(({b})=>({
    b,p:b.position.clone(),q:b.quaternion.clone()
   })),height:world(B.Root).y-p.pos.y};
   p.pace=p.spd=p.turn=0;p.down=end;
   return true;
  }
  function stamp({key,x,z,gap}){
   if(gap>.012||gap<-.035)return;
   const sample=bed.sample(x,z);if(!sample)return;
   const trunk=key==='Pelvis'||key==='Spine2';
   const pressure=clamp((trunk?.92:.68)+.27*ramp(.73,.52,s.time)-gap*16);
   contacts.push({key,x,z,sample,pressure,force:pressure*440,radius:trunk?.27:.19,
    side:key.startsWith('R_')?1:-1});
  }
  function body(t){
   const {B,bones,c}=rig,{p,facing}=s;
   const [,x,z,y,pitch,curl,lean,twist,tuck]=sample(trunk,t);
   const hip=new V(x,y,z).applyQuaternion(facing).add(p.pos);
   // Gravity after balance is lost. The last 5 cm of travel compress into
   // the seated pose and the fitted jacket stops at the current surface.
   if(t<.54){
    const fall=s.height-.18*t-4.905*Math.max(0,t-.119)**2;
    hip.y=p.pos.y+Math.max(y-.025,fall);
   }
   B.Root.position.copy(B.Root.parent.worldToLocal(hip.clone()));
   B.Root.updateWorldMatrix(false,false);
   const neutral=basis(Y,Z,X);
   for(const [name,factor,angle] of [
    ['Pelvis',0,.06],['Spine',.24,-.025],['Spine1',.69,-.073],['Spine2',1,-.127],
    ['Neck',1,.025+tuck*.42],['Head',1,.055+tuck]
   ]){
    const q=facing.clone().multiply(turn(X,pitch+curl*factor+angle))
     .multiply(turn(Z,lean)).multiply(turn(Y,twist*(.34+.66*factor))).multiply(neutral);
    orient(bones[name],q);
   }
   c.root.updateMatrixWorld(true);
   if(t>.44&&t<1.99){
    const support=Math.min(low('Pelvis').gap,low('Spine2').gap,world(B.Head).y-hip.y+y<.19?low('Head').gap:Infinity);
    if(support<.001){
     hip.y+=.001-support;
     B.Root.position.copy(B.Root.parent.worldToLocal(hip));
     B.Root.updateWorldMatrix(false,true);
    }
   }
  }
  function leg(side,t,standing){
   const {B}=rig,{p,facing}=s,left=side==='Left';
   const a=B[side+'Thigh'],b=B[side+'Calf'],f=B[side+'Foot'];
   const [,x,z,lift,pitch,yaw,bank,kx,ky,kz]=left?
    [0,.206,-.012,0,-.98*ramp(.24,.76,t)*ramp(1.99,1.26,t),0,0,.44,.23*ramp(.22,.7,t)*ramp(2.1,1.7,t),1]:
    sample(skate,t);
   const goal=new V(x,0,z).applyQuaternion(facing).add(p.pos);
   const q=facing.clone().multiply(turn(Y,yaw)).multiply(turn(X,pitch)).multiply(turn(Z,bank))
    .multiply(facing.clone().invert()).multiply(standing);
   const pole=new V(kx,ky,kz).applyQuaternion(facing);
   goal.y=height(goal.x,goal.z)+.113+lift;
   // The rolling foot follows its shin once the knee sweeps inward. A
   // fixed world orientation here would wrench the ankle through a half turn.
   const ankle=f.quaternion.clone();
   const solve=()=>{
    limb(a,b,f,goal,pole.clone());
    orient(f,q);
    const bend=f.quaternion.angleTo(ankle);
    const tuck=left?0:ramp(1.3,1.65,t)*ramp(2.4,2.13,t);
    f.quaternion.slerp(ankle,1-(1-tuck)*Math.min(1,.5/Math.max(.001,bend)));
    f.updateWorldMatrix(false,true);
   };
   solve();
   const correction=.001+lift-low(side[0]+'_Foot').gap;
   goal.y+=correction;solve();
   if(!left&&t>.55&&t<=1.45){
    const gap=low('R_Calf').gap;
    if(gap<0){goal.y+=.0015-gap;solve();}
   }
   // During the roll solve the two folding leg segments against their
   // horizontal arcs. The knee bears weight before the toe takes over.
   // Re-evaluate the trouser surface as both joint angles change.
   if(!left&&t>1.45&&t<2.37){
    const weight=ramp(1.45,1.75,t)*ramp(2.37,2.20,t);
    const [,angle,bend]=sample([
     [1.45,-.70,.73],[1.63,-.68,1.14],[1.85,-.52,1.62],
     [2,-.64,1.87],[2.11,-.87,2.1],[2.22,-1.46,2.65],[2.34,-2.42,3.32],[2.47,-2.5,3.16]
    ],t);
    const h=world(a),l=b.position.length(),r=f.position.length();
    const defaultFoot=goal.clone(),defaultKnee=world(b);
    const dx=Z.clone().applyAxisAngle(Y,angle).applyQuaternion(facing);
    const dz=Z.clone().applyAxisAngle(Y,bend).applyQuaternion(facing);
    let y=height(defaultKnee.x,defaultKnee.z)+.079;
    for(let i=0;i<5;i++){
     const knee=h.clone().addScaledVector(dx,Math.sqrt(Math.max(.0001,l*l-(y-h.y)**2)));
     knee.y=y;
     const desired=knee.clone().addScaledVector(dz,Math.sqrt(Math.max(.0001,r*r-(goal.y-y)**2)));
     desired.y=goal.y;
     goal.lerpVectors(defaultFoot,desired,weight);
     pole.lerpVectors(defaultKnee,knee,weight).sub(h);solve();
     y+=.002-Math.min(low('R_Calf').gap,low('R_Thigh').gap);
     goal.y+=.001+lift-low('R_Foot').gap;
    }
    const delta=Math.min(low('R_Calf').gap,low('R_Thigh').gap);
    if(delta<0){
     pole.copy(world(b)).sub(h);pole.y+=.004-1.5*delta;
     goal.y+=.001-delta;solve();
    }
   }
   const residual=low(side[0]+'_Foot').gap-lift;
   if(residual<0){goal.y+=.0015-residual;solve();}
  }
  function arm(side,t){
   const {B}=rig,{p,facing}=s,left=side==='Left',sign=left?1:-1;
   const a=B[side+'Arm'],b=B[side+'ForeArm'],f=B[side+'Hand'];
   const target=new V().fromArray(sample(brace,t),left?1:4).applyQuaternion(facing).add(p.pos);
   const planted=ramp(.24,.52,t)*ramp(left?1.60:2.08,left?1.2:1.69,t);
   const pole=new V(sign*.86,.19*planted-.24,-1).applyQuaternion(facing);
   const q=facing.clone().multiply(turn(Y,sign*.16)).multiply(basis(Z,Y.clone().negate(),X));
   const solve=()=>{
    limb(a,b,f,target,pole.clone());
    f.quaternion.slerp(rot(b).invert().multiply(q),planted);
    f.updateWorldMatrix(false,true);
   };
   const natural=f.quaternion.clone();
   solve();
   if(planted>.5){
    const gap=low(side[0]+'_Hand').gap;
    target.y+=Math.max(.001-gap,Math.min(0,.001-gap)*ramp(.52,.60,t)*ramp(left?1.23:1.73,left?1.18:1.68,t));
    f.quaternion.copy(natural);solve();
    const error=low(side[0]+'_Hand').gap;
    if(error<0){target.y+=.001-error;f.quaternion.copy(natural);solve();}
    if(t>.62&&t<1.39){
     const sleeve=Math.min(low(side[0]+'_Forearm').gap,low(side[0]+'_UpperArm').gap);
     if(sleeve<0){pole.y+=.013-8*sleeve;f.quaternion.copy(natural);solve();}
    }
   }
  }
  function step(dt,p){
   if(!s)return;
   if(p!==s.p||!valid(p)||rig.c!==p.c||!(p.down>0))return cancel();
   unpose();contacts.length=0;
   const {c}=rig;
   const t=s.time=Math.min(end,s.time+Math.max(0,dt));
   const u=clamp(t/.24);
   p.pos.copy(s.origin).addScaledVector(s.slide,u*(2-u));
   p.pos.y=height(p.pos.x,p.pos.z);
   c.root.position.copy(p.pos);
   c.root.updateMatrixWorld(true);
   if(t>=end-1e-8){cancel();ground(p);return;}
   p.down=end-t;
   save(rig);
   const soles={Left:rot(rig.B.LeftFoot),Right:rot(rig.B.RightFoot)};
   body(t);
   for(const side of ['Left','Right']){leg(side,t,soles[side]);arm(side,t);}
   const entry=ramp(0,.235,t),settle=ramp(3.15,end,t);
   if(entry<1)for(const {b,q,p} of s.entry){b.quaternion.slerp(q,1-entry);b.position.lerp(p,1-entry);}
   if(settle>0)for(const {b,q,p} of rig.saved){b.quaternion.slerp(q,settle);b.position.lerp(p,settle);}
   if(settle>0||entry<1){
    c.root.updateMatrixWorld(true);
    for(const side of ['Left','Right']){
     const a=rig.B[side+'Thigh'],b=rig.B[side+'Calf'],f=rig.B[side+'Foot'];
     const gap=low(side[0]+'_Foot').gap;
     if(entry<1&&gap>.001)continue;
     const target=world(f),q=rot(f),pole=world(b).sub(world(a));
     target.y+=.001-gap;
     limb(a,b,f,target,pole);orient(f,q);
    }
   }
   finish(rig);
   if(t>.435&&t<2.48){
    if(t<1.91)for(const key of ['Pelvis','Spine2','L_Thigh','L_Calf','R_Hand','R_Forearm'])stamp(low(key));
    if(t<1.42)for(const key of ['L_Hand','L_UpperArm','R_UpperArm','L_Forearm'])stamp(low(key));
    stamp(low('R_Thigh'));stamp(low('R_Calf'));
   }
  }
  function report(){
   if(!s)return null;
   const t=s.time,phase=t<.14?'slip':t<.54?'fall':t<.8?'catch':t<1.16?'rest':
    t<1.8?'roll':t<2.02?'brace':t<2.38?'kneel':t<3.13?'rise':'settle';
   return {time:t,duration:end,phase};
  }
  return {start,step,ground,unpose,cancel,report,contacts,get busy(){return !!s;}};
 }
 return {create};
})();
