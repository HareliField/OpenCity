/* The editing layer works on a fresh sample. A pair shares anatomical
 * control values, with the axes reflected in the player's bind frame. */
globalThis.JointEditor=(()=>{
 const {Matrix4:M,Vector3:V,MathUtils:{clamp,degToRad}}=THREE;
 const directions={x:new V(1,0,0),y:new V(0,1,0),z:new V(0,0,1)};
 const modes=['rotate','move','pivot','arm'];
 const armControls=[{key:'lift',label:'Arm lift',min:-15,max:135},{key:'reach',label:'Forward reach',min:-20,max:80}];
 const otherName=name=>name.replace(/^Bip01_([LR])/,(_,side)=>'Bip01_'+(side==='L'?'R':'L'));
 const edited=j=>modes.some(mode=>Object.keys(j[mode]).length);
 function create(root,skeleton,joints,bind){
  const skins=new Set(),bindings=new Map();
  root.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton.bones[0]===skeleton.bones[0])skins.add(o.skeleton);});
  const inverse=bind.map(b=>b.clone().invert());
  const base=joints.slice(),extra=ExtraJoints.create(joints,bind);
  const saved=joints.map(()=>new M()),rot=new M(),shifts=joints.map(()=>new V());
  let active=false,mirror=true;
  for(const [i,j] of joints.entries()){
   j.index=i;
   j.parent=({35:4,54:4,36:81,55:82,81:35,82:54,83:37,84:56,38:83,57:84})[i]??skeleton.bones.indexOf(j.bone.parent);
   j.pair=j.side?base.find(x=>x.bone.name===otherName(j.bone.name)):null;
   if(j.side&&(!j.pair||j.side!==-j.pair.side))throw Error('Missing joint partner for '+j.title);
   j.rotate=j.values;
   j.move={};j.pivot={};j.arm={};
   const limit=j.detail?12:65;
   j.positionAxes=['x','y','z'].map((key,n)=>({
    key,label:[j.side?'Outward':'Across','Up','Forward'][n],min:-limit,max:limit
   }));
  }
  // Treat angular axes as pseudovectors. Reflection in X reverses Y and
  // Z, unlike a position vector. Using the two rest bases compensates for
  // the small asymmetries of the imported wrist and shoulder frames.
  for(const j of joints)if(j.side>=0)for(const axis of j.axes){
   const v=directions[axis.key].clone().multiplyScalar(axis.sign);
   if(j.rollAxis)v.copy(j.rollAxis);
   else if(axis.label==='Twist'){
    // A Biped local X axis misses the next joint on this scan. Use the
    // actual rest link so a twist does not also steer the wrist or elbow.
    v.setFromMatrixPosition(bind[j.index+1]).applyMatrix4(skeleton.boneInverses[j.index]).normalize();
   }else if(/_Calf$|_Thigh$/.test(j.bone.name)&&axis.key==='z'){
    v.set(j.bone.name.endsWith('_Calf')?1:-1,0,0).transformDirection(skeleton.boneInverses[j.index]);
   }else if(j.bone.name.endsWith('_Forearm')&&axis.label==='Bend'){
    const elbow=new V().setFromMatrixPosition(bind[j.index]);
    const axisIn=new V().setFromMatrixPosition(bind[j.parent]).sub(elbow);
    const axisOut=new V().setFromMatrixPosition(bind[j.index+1]).sub(elbow);
    v.crossVectors(axisOut,axisIn).transformDirection(skeleton.boneInverses[j.index]);
   }
   axis.direction=v;
   if(j.pair){
    const opposite=v.clone().transformDirection(bind[j.index]);
    opposite.y*=-1;opposite.z*=-1;
    j.pair.axes.find(a=>a.key===axis.key).direction=opposite.transformDirection(inverse[j.pair.index]);
   }
  }
  function targets(j){return mirror&&j.pair?[j,j.pair]:[j];}
  function armFor(j){
   const i=j.custom?j.end:j.index;
   if(i===83||i===84)return base[i===83?36:55];
   if(i===81||i===82)return base[i===81?36:55];
   return i>=35&&i<=53?base[36]:i>=54&&i<=72?base[55]:null;
  }
  function limits(j,mode){
   if(mode==='arm')return armFor(j)===j?armControls:[];
   return mode==='rotate'?j.axes:j.positionAxes;
  }
  function set(j,mode,key,value){
   const axis=limits(j,mode).find(k=>k.key===key);
   if(!modes.includes(mode)||!axis||!Number.isFinite(value))throw Error('Invalid joint adjustment');
   const n=clamp(value,axis.min,axis.max);
   for(const target of targets(j)){
    if(n)target[mode][key]=n;
    else delete target[mode][key];
   }
  }
  function reset(j){
   for(const target of j?targets(j):joints)for(const mode of modes)
    for(const key of Object.keys(target[mode]))delete target[mode][key];
  }
  function snapshot(){
   const values=[];
   for(const j of joints)for(const mode of modes)for(const [k,v] of Object.entries(j[mode]))
    values.push([j.bone.name,mode,k,v]);
   return values;
  }
  function read(values){
   if(!Array.isArray(values)||values.length>11*joints.length)throw Error('Invalid player adjustments');
   const edits=values.map(row=>{
    if(!Array.isArray(row)||row.length!==4)throw Error('Invalid adjustment');
    const [name,mode,key,n]=row,j=joints.find(x=>x.bone.name===name);
    if(!j||!modes.includes(mode)||!Number.isFinite(n)||
       !limits(j,mode).some(a=>a.key===key&&n>=a.min&&n<=a.max))throw Error('Unknown joint setting');
    return [j,mode,key,n];
   });
   reset();
   for(const [j,mode,k,n] of edits)if(n)j[mode][k]=n;
  }
  function put(b,m){
   b.matrix.copy(m);
   b.matrix.decompose(b.position,b.quaternion,b.scale);
   b.matrixWorldNeedsUpdate=true;
  }
  function restore(){
   if(!active)return;
   extra.clear();
   shifts.forEach(v=>v.setScalar(0));
   for(const j of base)put(j.bone,saved[j.index]);
   for(const [sk,inverses] of bindings)sk.boneInverses=inverses;
   bindings.clear();
   active=false;
  }
  function displacement(j,values,v){
   return v.set((values.x||0)*(j.side||1),values.y||0,values.z||0).multiplyScalar(.001);
  }
  function apply(){
   const m=new M(),delta=new V(),basis=new THREE.Matrix3();
   for(const j of base){
    saved[j.index].copy(j.bone.matrix);
    displacement(j,j.pivot,shifts[j.index]);
   }
   active=true;
   // Moving a pivot changes the inverse bind as well as the link. Its
   // direct children compensate, so every rest-space skin point stays put.
   if(shifts.some(v=>v.lengthSq())){
    const cache=new Map();
    for(const sk of skins){
     const source=sk.boneInverses;
     bindings.set(sk,source);
     if(!cache.has(source))cache.set(source,source.map((inv,i)=>{
      const v=shifts[i];
      return v.lengthSq()?inv.clone().multiply(m.makeTranslation(-v.x,-v.y,-v.z)):inv;
     }));
     sk.boneInverses=cache.get(source);
    }
   }
   for(const j of base){
    const {bone,index:i,parent}=j;
    displacement(j,j.move,delta).add(shifts[i]);
    if(parent>=0)delta.sub(shifts[parent]).applyMatrix3(basis.setFromMatrix4(bind[parent]).invert());
    if(delta.lengthSq())bone.matrix.premultiply(m.makeTranslation(delta.x,delta.y,delta.z));
    for(const axis of j.axes)if(j.rotate[axis.key]){
     bone.matrix.multiply(rot.makeRotationAxis(axis.direction,degToRad(j.rotate[axis.key])));
    }
    put(bone,bone.matrix);
   }
   // Layer a coordinated gesture over the current sample. The upper
   // arm shares elevation with the clavicle as the hand rises. Flexion
   // peaks at mid-lift and eases as the arm extends overhead.
   for(const upper of [base[36],base[55]]){
    const {lift=0,reach=0}=upper.arm;
    if(!lift&&!reach)continue;
    const i=upper.index,height=Math.hypot(Math.max(lift,0),Math.max(reach,0));
    const shoulder=clamp((height-12)*.11,0,13);
    const blade=clamp((height-10)*.245,0,34);
    const elbow=17*Math.sin(Math.PI*Math.min(1,height/155));
    function bend(j,key,degrees){
     const axis=j.axes.find(a=>a.key===key);
     put(j.bone,j.bone.matrix.multiply(rot.makeRotationAxis(axis.direction,degToRad(degrees))));
    }
    bend(base[i-1],'y',shoulder);
    bend(base[i-1],'z',reach*.16);
    const ac=base[upper.parent];
    bend(ac,'z',blade);
    bend(ac,'x',blade*.38);
    bend(ac,'y',reach*.1);
    bend(upper,'y',lift-shoulder-blade);
    bend(upper,'z',reach*.74);
    bend(base[i+1],'z',elbow);
    bend(base[i+2],'z',elbow*.38);
    bend(base[i+2],'y',-lift*.065);
   }
   if(extra.size)extra.apply(displacement);
   root.updateMatrixWorld(true);
  }
  // Convert an orthographic screen drag back to the same rest directions
  // as the millimetre controls. Capture once to avoid drift on a long drag.
  function drag(j,mode){
   const basis=new THREE.Matrix3(),p=j.parent;
   basis.setFromMatrix4(p<0?j.bone.parent.matrixWorld:joints[p].bone.matrixWorld).invert();
   if(p>=0)basis.premultiply(new THREE.Matrix3().setFromMatrix4(bind[p]));
   const start=displacement(j,j[mode],new V());
   return world=>{
    const v=world.clone().applyMatrix3(basis).add(start).multiplyScalar(1000);
    v.x*=j.side||1;
    for(const k of ['x','y','z'])set(j,mode,k,Math.round(v[k]));
   };
  }
  function save(){return {links:extra.snapshot(),edits:snapshot()};}
  function load(data){
   const old=save();
   restore();
   try{extra.load(data.links);read(data.edits);}
   catch(e){extra.load(old.links);read(old.edits);throw e;}
  }
  function add(j,end,label=''){
   const links=extra.add(j,end,mirror,label);
   const id=links[extra.size].id;
   load({links,edits:snapshot()});
   return joints.find(x=>x.id===id);
  }
  function remove(j){
   if(!j.custom)throw Error('Choose an added joint');
   const drop=targets(j),ids=drop.map(t=>t.id);
   const links=extra.snapshot().filter(r=>!ids.includes(r.id));
   for(const r of links)if(ids.includes(r.partner))r.partner=null;
   load({links,edits:snapshot().filter(row=>!drop.some(x=>x.bone.name===row[0]))});
  }
  return {extra,shifts,save,load,add,remove,armFor,apply,restore,limits,edited,reset,set,targets,drag,snapshot,read,
   get mirror(){return mirror;},set mirror(value){mirror=!!value;}};
 }
 return Object.freeze({create});
})();
