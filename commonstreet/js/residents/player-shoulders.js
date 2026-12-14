/* Bind-space correction for the exposed Coastal Player shoulders. The
 * recorded fabric was solved on the original chest and neckline. */
globalThis.PlayerShoulders=(()=>{
 const digest='3a0cd7acba3c46cc2aad7fb1771bdb4ce3e2bc014404d4b36589c637510920b7';
 function ease(a,b,x){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
 }
 // Scan millimetres. The rear ridge runs from the side of the nape to
 // the top of the scapula. Keep the hollow just medial to the deltoid
 // from deepening as the shoulder rotates forward. Mirror the adjustment,
 // preserving the individual contours of the two sides.
 // Stop below both head ramps in Coastal Player/rig.py. The jaw sits
 // lower than the back of the skull, especially on the front midline.
 function limit(z){return 1570-37*ease(-82,40,z);}
 function drop(u,y,z){
  const x=Math.abs(u),back=ease(50,-58,z),nape=ease(-16,-68,z);
  const lateral=ease(14,76,x)*ease(255,123,x);
  const height=ease(1340,1500,y)*ease(limit(z),1480+47*nape,y);
  const hollow=Math.exp(-(((x-160)/22)**2+((z+78)/14)**2));
  return height*lateral*(9+13*back-6*hollow);
 }
 function surface(source){
  const {position:p,normal:n}=source,normal=n.clone(),position=p.clone();
  const ids=[],heights=[],v=new THREE.Vector3();
  let maxDrop=0,version=p.version;
  for(let i=0;i<p.count;i++){
   const y=p.getY(i)*1000;
   if(y<=1340||y>=1570)continue;
   const x=p.getX(i)*1000,z=p.getZ(i)*1000,d=drop(x,y,z);
   if(!d)continue;
   maxDrop=Math.max(maxDrop,d);
   position.setY(i,(y-d)*.001);
   ids.push(i);heights.push(position.getY(i));
   // Inverse transpose of (x,y-drop,z) by central differences over
   // one millimetre. This preserves the scan normals across UV seams.
   const dx=drop(x+.5,y,z)-drop(x-.5,y,z);
   const dy=drop(x,y+.5,z)-drop(x,y-.5,z);
   const dz=drop(x,y,z+.5)-drop(x,y,z-.5);
   v.fromBufferAttribute(n,i);
   v.y/=1-dy;
   v.x+=v.y*dx;v.z+=v.y*dz;
   v.normalize().toArray(normal.array,3*i);
  }
  return {position,normal,maxDrop,vertices:ids.length,
   refresh(){
    // The eye and grip solvers can change the original position buffer.
    // Normal playback without a source edit needs no vertex updates.
    if(version===p.version)return;
    position.array.set(p.array);
    for(let k=0;k<ids.length;k++)position.setY(ids[k],heights[k]);
    position.needsUpdate=true;version=p.version;
   }};
 }
 function binding({position:p,skinIndex:j,skinWeight:w}){
  const skinIndex=j.clone(),skinWeight=w.clone();
  let count=0;
  for(let i=0;i<p.count;i++){
   const y=p.getY(i)*1000,x=Math.abs(p.getX(i))*1000;
   if(y<=1415||y>=1555||x<=30||x>=258)continue;
   const clav=p.getX(i)>0?35:54;
   // The donor uses a narrow clavicle band between strong neck and arm
   // weights. Spread load across the chest and keep some native rotation.
   const top=Math.min(1555,limit(1000*p.getZ(i)));
   if(y>=top)continue;
   const amount=.69*ease(1415,1485,y)*ease(top,top-45,y)*ease(258,212,x)*ease(30,90,x);
   const arm=ease(90,263,x),shoulder=ease(45,235,x)*(1-arm);
   const neck=ease(1490,1580,y)*ease(166,58,x)*(1-arm-shoulder);
   const joints=[4,5,clav,clav+1],share=[1-arm-shoulder-neck,neck,shoulder,arm];
   let keep=false;
   for(let k=4*i;k<4*i+4;k++)if(w.array[k]&&!joints.includes(j.array[k]))keep=true;
   if(keep)continue; // Leave the complete jaw and head transition intact.
   for(let k=0;k<4;k++){
    let weight=share[k]*amount;
    for(let a=4*i;a<4*i+4;a++)if(j.array[a]===joints[k])weight+=(1-amount)*w.array[a];
    skinIndex.array[4*i+k]=joints[k];skinWeight.array[4*i+k]=weight;
   }
   count++;
  }
  return {skinIndex,skinWeight,count};
 }
 function fit(lab){
  if(lab.digest!==digest)throw new Error('Shoulders require the verified Coastal Player');
  const get=name=>lab.root.getObjectByName(name);
  const g=get('Body').geometry,shirt=get('Crew'),coat=get('Field');
  const cache=new WeakMap();
  let shape,original,disposed=false,weighted=0;
  function restore(){
   if(!original)return;
   for(const key of Object.keys(original))g.setAttribute(key,original[key]);
   original=null;
  }
  function update(){
   if(disposed)throw new Error('Disposed player shoulders');
   restore();
   if(shirt.visible||coat.visible)return;
   const {position,normal,skinIndex,skinWeight}=g.attributes;
   original={position,normal,skinIndex,skinWeight};
   if(!shape)shape=surface(original);
   shape.refresh();
   // Anatomy has separate hand bindings for free and contact poses.
   if(!cache.has(skinWeight))cache.set(skinWeight,binding(original));
   const skin=cache.get(skinWeight);
   weighted=skin.count;
   g.setAttribute('position',shape.position).setAttribute('normal',shape.normal);
   g.setAttribute('skinIndex',skin.skinIndex).setAttribute('skinWeight',skin.skinWeight);
  }
  function report(){
   return {active:!!original,vertices:original?shape.vertices:0,weighted:original?weighted:0,
    maxDropMM:original?shape.maxDrop:0};
  }
  return {restore,update,report,dispose(){restore();disposed=true;}};
 }
 return Object.freeze({fit});
})();
