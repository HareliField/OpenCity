/* Post-pose binding for the Coastal Player. The cache and contact solvers
 * use the authored skeleton. Restore it before taking the next sample. */
globalThis.PlayerAnatomy=(()=>{
 const digest='3a0cd7acba3c46cc2aad7fb1771bdb4ce3e2bc014404d4b36589c637510920b7';
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
 function ease(a,b,v){
  const t=clamp((v-a)/(b-a),0,1);
  return t*t*(3-2*t);
 }
 // Millimetres in scan space. The first chain is the opposed thumb. At
 // 830 mm the four independent shells occupy Z [47,69], [16,40], [-17,6]
 // and [-46,-30]. The little finger terminates 29 mm above the middle one.
 const fingers=[
  [[429,926,44],[425,900,66],[425,877,77]],
  [[472,883,49],[480,847,56],[483,824,58]],
  [[481,883,23],[494,842,26],[495,817,29]],
  [[480,880,-6],[488,842,-6],[490,818,-5]],
  [[474,881,-32],[479,854,-36],[480,836,-38]]
 ];
 // Landmark, centre of surface patch, radii and peak. Eye pivots are
 // behind the surface. The mesh has a painted mouth and no oral cavity,
 // so the tongue control can only drive the central lower lip surface.
 const face=[
  [7,-32,1696,69,13,6,15,.82],[8,32,1696,69,13,6,15,.82],
  [10,0,1616,95,9,6,10,.76],[11,0,1622,94,9,4,10,.62],
  [16,0,1633,98,9,6,11,.8],[31,0,1715,86,11,10,15,.67],
  [34,0,1660,109,14,18,17,.77]
 ];
 for(const side of [-1,1]){
  const right=side<0;
  for(const [i,x,y,z,rx,ry,rz,peak] of [
   [right?13:12,15,1619,91,10,7,12,.77],[right?14:15,49,1622,55,19,24,24,.62],
   [right?17:18,25,1645,78,11,12,12,.58],[right?19:20,32,1687,69,16,7,15,.67],
   [right?21:22,15,1632,94,10,6,12,.74],[right?23:24,27,1625,84,11,9,12,.8],
   [right?25:26,44,1664,70,18,16,17,.6],[right?27:28,32,1704,74,16,6,15,.68],
   [right?29:30,21,1716,86,13,9,13,.75],[right?32:33,46,1714,74,15,9,17,.76]
  ])face.push([i,side*x,y,z,rx,ry,rz,peak]);
 }

 function write(attrs,k,weights){
  weights.sort((a,b)=>b[1]-a[1]);
  const n=Math.min(weights.length,4);
  let sum=0;
  for(let j=0;j<n;j++)sum+=weights[j][1];
  for(let j=0;j<4;j++){
   attrs.skinIndex.array[k+j]=j<n?weights[j][0]:0;
   attrs.skinWeight.array[k+j]=j<n?weights[j][1]/sum:0;
  }
 }
 function skinFace(attrs,k,x,y,z){
  // Preserve the head/neck transition. Fade the chin into the masseter,
  // and let mandibular landmarks inherit jaw rotation through the hierarchy.
  const jaw=ease(1629,1616,y)*ease(4,67,z)*ease(1560,1580,y);
  if(y<=1580){
   const entries=[];
   for(let j=k;j<k+4;j++){
    const bone=attrs.skinIndex.array[j],w=attrs.skinWeight.array[j];
    if(!w)continue;
    if(bone===6)entries.push([6,w*(1-jaw)],[9,w*jaw]);
    else entries.push([bone,w]);
   }
   write(attrs,k,entries);
   return;
  }
  const marks=[];
  for(const [i,u,v,w,a,b,c,peak] of face){
   const d=((x-u)/a)**2+((y-v)/b)**2+((z-w)/c)**2;
   if(d<2.56)marks.push([i,peak*(1-d/2.56)**2]);
  }
  if(!marks.length&&!jaw){
   // Remove distant influences from the donor's broad facial kernels.
   for(let j=k;j<k+4;j++)if(attrs.skinIndex.array[j]>6){write(attrs,k,[[6,1]]);break;}
   return;
  }
  marks.sort((a,b)=>b[1]-a[1]);
  const n=jaw>0?2:3,cut=marks[n]?.[1]||0;
  marks.length=Math.min(n,marks.length);
  let sum=0;
  for(const row of marks){
   row[1]-=cut;
   sum+=row[1];
  }
  const rest=Math.max(.1,1-sum);
  marks.push([6,rest*(1-jaw)],[9,rest*jaw]);
  write(attrs,k,marks);
 }
 function skinHand(attrs,k,x,y,z){
  const hand=x>0?38:57;
  x=Math.abs(x);
  let wrist=0;
  for(let j=k;j<k+4;j++)if(attrs.skinIndex.array[j]===hand-1)wrist+=attrs.skinWeight.array[j];
  // Delimit by the webbing at each depth. Taper the overlap to zero
  // beyond each web, including where the thumb is close to the index.
  const thumb=ease(459,436,x)*ease(21,59,z);
  const radial=ease(834,870,y),central=ease(826,861,y),ulnar=ease(842,882,y);
  const index=ease(41-12*radial,42+11*radial,z);
  const middle=ease(9-13*central,10+13*central,z);
  const ring=ease(-22-8*ulnar,-20+15*ulnar,z);
  const shares=[thumb,...[index,middle-index,ring-middle,1-ring].map(t=>t*(1-thumb))];
  const weights=[[hand-1,wrist]];
  let palm=0;
  for(let f=0;f<5;f++){
   const mass=shares[f]*(1-wrist);
   if(!mass)continue;
   const base=hand+1+3*f,[a,b,c]=fingers[f];
   const knuckle=ease(a[1]+21,a[1]-19,y),hinge=ease(b[1]+13,b[1]-13,y),tip=ease(c[1]+11,c[1]-11,y);
   palm+=mass*(1-knuckle);
   weights.push([base,mass*knuckle*(1-hinge)],[base+1,mass*knuckle*hinge*(1-tip)],[base+2,mass*knuckle*hinge*tip]);
  }
  weights.push([hand,palm]);
  write(attrs,k,weights);
 }
 function skinFoot(attrs,k,x,z){
  const foot=x>0?75:79;
  // Same oblique bend line through the ball of the foot, sock, upper,
  // laces and outsole. Transfer only ankle influence. Keep calf blending.
  const bend=ease(57,123,z+.25*(Math.abs(x)-165));
  if(!bend)return;
  for(let j=k;j<k+4;j++)if(attrs.skinIndex.array[j]===foot){
   const w=attrs.skinWeight.array[j];
   attrs.skinWeight.array[j]=w*(1-bend);
   attrs.skinIndex.array[k+3]=foot+1;
   attrs.skinWeight.array[k+3]=w*bend;
   break;
  }
 }
 function binding(mesh){
  const {skinIndex,skinWeight,position}=mesh.geometry.attributes;
  const body=mesh.name==='Body',raw={skinIndex,skinWeight};
  const contact={skinIndex:skinIndex.clone(),skinWeight:skinWeight.clone()};
  for(let i=0;i<position.count;i++){
   const y=position.getY(i)*1000;
   if(y<160)skinFoot(contact,i*4,position.getX(i)*1000,position.getZ(i)*1000);
   if(body&&y>1560&&position.getZ(i)>.004)
    skinFace(contact,i*4,position.getX(i)*1000,y,position.getZ(i)*1000);
  }
  const free=body?{skinIndex:contact.skinIndex.clone(),skinWeight:contact.skinWeight.clone()}:contact;
  if(body)for(let i=0;i<position.count;i++){
   if(Math.abs(position.getX(i))>.4&&position.getY(i)<.948)
    skinHand(free,i*4,position.getX(i)*1000,position.getY(i)*1000,position.getZ(i)*1000);
  }
  return {mesh,raw,free,contact,inverses:mesh.skeleton.boneInverses};
 }

 function fit(lab){
  if(lab.digest!==digest)throw new Error('Anatomy requires the verified Coastal Player');
  const V=THREE.Vector3,M=THREE.Matrix4;
  const layers=['Body','Socks','Sole','Leather','Laces','Eyelets'].map(name=>binding(lab.root.getObjectByName(name)));
  const body=layers[0],bones=body.mesh.skeleton.bones,parents=bones.map(b=>bones.indexOf(b.parent));
  const bind=body.inverses.map(m=>m.clone().invert());
  const local=(world,i)=>parents[i]<0?world[i].clone():world[parents[i]].clone().invert().multiply(world[i]);
  const original=bind.map((_,i)=>local(bind,i));
  const faceAndFeet=bind.map(m=>m.clone());
  for(const [i,x,y,z] of face)faceAndFeet[i].setPosition(x*.001,y*.001,(z-(i<=8?13:5))*.001);
  faceAndFeet[9].setPosition(0,1.637,.003);
  for(const i of [76,80])faceAndFeet[i].setPosition(i===76?.165:-.165,.048,.09);
  const full=faceAndFeet.map(m=>m.clone());
  for(const hand of [38,57])fingers.flat().forEach(([x,y,z],j)=>
   full[hand+j+1].setPosition(x*(hand===38?.001:-.001),y*.001,z*.001));
  const inverses=full.map(m=>m.clone().invert()),contactInverses=faceAndFeet.map(m=>m.clone().invert());
  const neutral=full.map((_,i)=>local(full,i));
  const changed=bones.map((_,i)=>i).filter(i=>i>=7&&i<=34||i>=39&&i<=53||i>=58&&i<=72||i===76||i===80);
  const saved=bones.map(()=>new M()),delta=new M(),rotation=new M();
  const support=layers[2].mesh,point=new V(),fromRoot=new M();
  // The root is weighted on the native sampled clothing only. Report
  // the fitted body separately, including when the original grips return.
  function coverage(attrs){
   const {skinWeight:w,skinIndex:j}=attrs,unique=new Set();
   for(let k=0;k<w.array.length;k++)if(w.array[k]>.01)unique.add(j.array[k]);
   return unique.size;
  }
  const freeCount=coverage(body.free),contactCount=coverage(body.contact);
  const rootBound=lab.actionLayers?.some(({mesh})=>{
   const {skinWeight,skinIndex}=mesh.geometry.attributes;
   return skinWeight.getX(0)===1&&skinIndex.getX(0)===0;
  });
  let active=false,disposed=false,contact=false,controls={};
  function commit(i,m){
   const b=bones[i];
   b.matrix.copy(m);
   b.matrix.decompose(b.position,b.quaternion,b.scale);
   b.matrixWorldNeedsUpdate=true;
  }
  function apply(layer,attrs,inv){
   layer.mesh.geometry.setAttribute('skinIndex',attrs.skinIndex).setAttribute('skinWeight',attrs.skinWeight);
   layer.mesh.skeleton.boneInverses=inv;
  }
  function restore(){
   if(!active)return;
   for(const layer of layers)apply(layer,layer.raw,layer.inverses);
   for(const i of changed)commit(i,saved[i]);
   active=false;
  }
  function update(dt,pose={},options={}){
   if(disposed)throw new Error('Disposed player anatomy');
   restore();
   const manual=!!options.manual;
   contact=!manual&&(['driver','ride','handle','press-bench','spin-bike','fall','slip','spade','guard','punch'].includes(pose.motion)||!!pose.entering);
   for(const i of changed)saved[i].copy(bones[i].matrix);
   active=true;
   for(const layer of layers)apply(layer,contact?layer.contact:layer.free,contact?contactInverses:inverses);
   const number=(v,a,b)=>Number.isFinite(v)?clamp(v,a,b):0;
   const jaw=number(options.jaw,0,1),gazeX=number(options.gazeX,-1,1),gazeY=number(options.gazeY,-1,1);
   controls={jaw,gazeX,gazeY,leftToe:0,rightToe:0};
   // Carry only the recorded relative rotation onto the measured pivots.
   // Hands fitted to an object retain the exact calibrated joint matrices.
   for(const i of changed){
    if(contact&&i>=39&&i<=72)continue;
    const m=delta.copy(neutral[i]);
    if(i===76||i===80){
     const key=i===76?'leftToe':'rightToe';
     let angle=number(options[key],-.22,.44);
     if(!manual&&!contact&&options[key]===undefined&&/walk|run|treadmill/.test(pose.motion)){
      // Use the actual sampled toe hinge on swing. Preserve the solver's
      // exact support point and flight at toe-off, including on a treadmill.
      const rel=rotation.copy(original[i]).invert().multiply(saved[i]);
      const curl=Math.atan2(rel.elements[1],rel.elements[0]);
      const parent=lab.root.matrixWorld;
      fromRoot.copy(parent).invert().multiply(bones[i-1].matrixWorld).multiply(body.inverses[i-1]);
      const p=support.geometry.attributes.position;
      let low=Infinity;
      for(let j=0;j<p.count;j++)if((p.getX(j)>0)===(i===76))
       low=Math.min(low,point.fromBufferAttribute(p,j).applyMatrix4(fromRoot).y);
      angle=clamp(curl,0,.23)*ease(.002,.067,low);
     }
     controls[key]=angle;
     m.multiply(rotation.makeRotationZ(angle));
    }else if(i===9)m.multiply(rotation.makeRotationZ(jaw*.045));
    else if(i===7||i===8){
     if(options.gazeX!==undefined||options.gazeY!==undefined)
      m.multiply(rotation.makeRotationY(-gazeX*.14)).multiply(rotation.makeRotationZ(-gazeY*.11));
     else if(!manual)m.multiply(rotation.copy(original[i]).invert().multiply(saved[i]));
    }else if(!manual&&i>=39)m.multiply(rotation.copy(original[i]).invert().multiply(saved[i]));
    commit(i,m);
   }
   lab.root.updateMatrixWorld(true);
  }
  return {
   restore,update,neutral:i=>neutral[i].clone(),
   report(){
    const bodyWeighted=contact?contactCount:freeCount;
    return {joints:bones.length,weighted:bodyWeighted+(rootBound?1:0),bodyWeighted,
     refined:changed.length-(contact?30:0),active,contact,controls:{...controls}};
   },
   dispose(){restore();lab.root.updateMatrixWorld(true);disposed=true;}
  };
 }
 return Object.freeze({fit});
})();
