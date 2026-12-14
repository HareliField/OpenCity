/* Studio adapter for the 81-track capture. Landmark estimates in the
 * player's rest frame, in metres. The scapula is carried from its AC
 * articulation. Thoracic glide is a result of that chain, not a hinge. */
globalThis.ShoulderGirdle=(()=>{
 const {Vector3:V,Matrix4:M,Quaternion:Q,MathUtils:{clamp}}=THREE;
 const point=m=>new V().setFromMatrixPosition(m);
 const local=(parent,child)=>parent.clone().invert().multiply(child);
 function put(b,m){
  b.matrix.copy(m);m.decompose(b.position,b.quaternion,b.scale);b.matrixWorldNeedsUpdate=true;
 }
 function create(root,body,joints,describe){
  const sk=body.skeleton,base=sk.bones,bind=sk.boneInverses.map(m=>m.clone().invert());
  const skins=new Set(),old=new Map(),cache=new WeakMap();
  root.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton.bones[0]===base[0])skins.add(o.skeleton);});
  const sides=[1,-1].map((sign,n)=>{
   const i=n?54:35,idx=81+n,sc=base[i],gh=base[i+1],ac=new THREE.Bone();
   ac.matrixAutoUpdate=false;ac.name='Bip01_'+(n?'R':'L')+'_Acromion';
   const sternum=new V(sign*.017,1.465,.027);
   const tip=new V(sign*.178,1.476,-.050);
   const blade=new V(sign*.095,1.323,-.119);
   const label=sign===1?'Left ':'Right ';
   const j=describe(ac);
   j.title=label+'AC joint · shoulder blade';
   j.axes=[{key:'z',label:'Upward rotation',min:-18,max:46,sign:1},
    {key:'y',label:'Protraction',min:-25,max:32,sign:-1},
    {key:'x',label:'Posterior tilt',min:-16,max:22,sign:-1}];
   j.blade=[new V(sign*.067,1.447,-.125).sub(tip),blade.sub(tip),new V(sign*.155,1.414,-.074).sub(tip)];
   joints.push(j);
   joints[i].title=label+'SC joint · collarbone';
   joints[i+1].title=label+'shoulder socket';
   bind[i].setPosition(sternum);
   bind[idx]=new M().setPosition(tip);
   const forearm=base[i+2],hand=base[i+3],roll=new THREE.Bone();
   roll.name='Bip01_'+(n?'R':'L')+'_Radius';roll.matrixAutoUpdate=false;
   const elbow=point(bind[i+2]),wrist=point(bind[i+3]),direction=wrist.clone().sub(elbow).normalize();
   bind[83+n]=new M().setPosition(wrist.clone().addScaledVector(direction,-.024));
   return {i,idx,sign,sc,gh,ac,sternum,tip,sc0:new M(),gh0:new M(),
    roll,forearm,hand,direction,hand0:new M()};
  });
  for(const s of sides){
   const j=describe(s.roll);
   j.title=(s.sign>0?'Left':'Right')+' forearm roll · radius';
   j.axes=[{key:'x',label:'Pronation / supination',min:-80,max:80,sign:1}];
   j.rollAxis=s.direction;
   joints.push(j);
  }
  const extended=new THREE.Skeleton([...base,...sides.map(s=>s.ac),...sides.map(s=>s.roll)],bind.map(m=>m.clone().invert()));
  const chest=base[4],neck=base[5];
  let bound=false,original=null;
  function fit(rest){
   const thorax=chest.matrixWorld.clone().multiply(sk.boneInverses[4]);
   const basis=new Q().setFromRotationMatrix(thorax);
   for(const {i,idx,sign,sc,gh,ac,sternum,tip,sc0,gh0} of sides){
    sc0.copy(sc.matrix);gh0.copy(gh.matrix);
    const anchor=sternum.clone().applyMatrix4(thorax);
    const goal=tip.clone().applyMatrix4(sk.boneInverses[i]).applyMatrix4(sc.matrixWorld);
    const start=tip.clone().applyMatrix4(thorax).sub(anchor).normalize();
    const swing=new Q().setFromUnitVectors(start,goal.sub(anchor).normalize());
    const socket=gh.matrixWorld.clone();
    const arm=point(base[i+2].matrixWorld).sub(point(socket)).normalize().applyQuaternion(basis.clone().invert());
    const elevation=rest?0:clamp(Math.acos(clamp(-arm.y,-1,1))-.48,-.12,2.4);
    const scWorld=new M().makeRotationFromQuaternion(swing.clone().multiply(basis))
     .multiply(bind[i]).setPosition(anchor);
    const acLocal=local(bind[i],bind[idx]);
    acLocal.multiply(new M().makeRotationZ(sign*elevation*.24))
     .multiply(new M().makeRotationX(-elevation*.09));
    chest.add(sc);sc.add(ac);ac.add(gh);
    put(sc,local(chest.matrixWorld,scWorld));put(ac,acLocal);
    put(gh,local(scWorld.clone().multiply(acLocal),socket));
   }
   // Split recorded axial wrist rotation across the distal forearm.
   // Preserve the exact sampled hand transform and every finger grip.
   for(const {i,idx,roll,forearm,hand,direction,hand0} of sides){
    hand0.copy(hand.matrix);
    const wrist=hand.matrixWorld.clone(),fore=forearm.matrixWorld.clone().multiply(sk.boneInverses[i+2]);
    const relative=local(fore,wrist).multiply(sk.boneInverses[i+3]);
    const q=new Q().setFromRotationMatrix(relative);
    const twist=2*Math.atan2(q.x*direction.x+q.y*direction.y+q.z*direction.z,q.w);
    const part=rest?0:clamp(Math.atan2(Math.sin(twist),Math.cos(twist)),-1.25,1.25)*.68;
    const pose=fore.multiply(bind[idx+2]).multiply(new M().makeRotationAxis(direction,part));
    forearm.add(roll);roll.add(hand);
    put(roll,local(forearm.matrixWorld,pose));put(hand,local(pose,wrist));
   }
   for(const skin of skins){
    const inv=skin.boneInverses;
    old.set(skin,inv);
    skin.boneInverses=inv.slice();
    for(const {i} of sides)skin.boneInverses[i]=bind[i].clone().invert();
   }
   root.updateMatrixWorld(true);
   bound=true;
  }
  // Transfer a smooth portion of the original thoracic weights over the
  // scapular surface. Preserve the four-influence limit and all UV seams.
  function weights(attrs){
   const {position:p}=attrs,j=attrs.skinIndex.clone(),w=attrs.skinWeight.clone();
   const v=new V(),elbow=point(bind[37]),axis=sides[0].direction;
   for(let k=0;k<p.count;k++){
    const x=Math.abs(p.getX(k)),y=p.getY(k),z=p.getZ(k);
    if(x>.263&&y>.89&&y<1.19){
     const side=p.getX(k)>0?0:1;
     const distance=v.set(x,y,z).sub(elbow).dot(axis);
     const t=clamp((distance-.024)/.216,0,1);
     const share=t*t*(3-2*t);
     let src=-1,empty=-1;
     for(let q=k*4;q<k*4+4;q++){
      if(w.array[q]===0)empty=q;
      else if(j.array[q]===sides[side].i+2)src=q;
     }
     if(src>=0&&empty>=0&&share>0){
      j.array[empty]=83+side;
      w.array[empty]=w.array[src]*share;w.array[src]-=w.array[empty];
     }
    }
    if(z>-.083||y<1.285||y>1.505||x>.2||x<.038)continue;
    const r=((x-.112)/.078)**2+((y-1.407)/.118)**2;
    const share=.40*Math.max(0,1-r)**2*clamp((-.083-z)/.045,0,1);
    if(share<.0001)continue;
    let src=-1,empty=-1;
    for(let q=k*4;q<k*4+4;q++){
     if(w.array[q]===0)empty=q;
     else if(j.array[q]===4)src=q;
    }
    if(src<0||empty<0)continue;
    j.array[empty]=p.getX(k)>0?81:82;
    w.array[empty]=w.array[src]*share;w.array[src]-=w.array[empty];
   }
   return {j,w};
  }
  function skin(shifts){
   const g=body.geometry,a=g.attributes;
   original={j:a.skinIndex,w:a.skinWeight};
   if(!cache.has(a.skinWeight))cache.set(a.skinWeight,weights(a));
   const {j,w}=cache.get(a.skinWeight);
   g.setAttribute('skinIndex',j).setAttribute('skinWeight',w);
   extended.boneInverses=sk.boneInverses.concat([81,82,83,84].map(idx=>
    bind[idx].clone().setPosition(point(bind[idx]).add(shifts[idx])).invert()));
   body.skeleton=extended;
  }
  function restore(){
   if(!bound)return;
   if(original){
    body.geometry.setAttribute('skinIndex',original.j).setAttribute('skinWeight',original.w);
    body.skeleton=sk;original=null;
   }
   for(const [s,inv] of old)s.boneInverses=inv;
   old.clear();
   for(const {sc,gh,ac,sc0,gh0,forearm,hand,roll,hand0} of sides){
    forearm.add(hand);forearm.remove(roll);put(hand,hand0);
    neck.add(sc);sc.add(gh);sc.remove(ac);
    put(sc,sc0);put(gh,gh0);
   }
   bound=false;
  }
  return {fit,skin,restore,bind,dispose(){restore();extended.dispose();}};
 }
 return Object.freeze({create});
})();
