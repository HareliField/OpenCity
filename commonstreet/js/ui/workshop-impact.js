/* A guided, non-powered laboratory carriage. The wheels sit below the striking face.
 * Set its initial velocity, constrain all but the track axis, then let the shipped
 * solver decide impulse, travel, rebound and the receiving assembly's damage. */
globalThis.WorkshopImpact = (() => {
 const width=.35, depth=.36, lift=.085, mass=62;
 function launch(size,speed,rig) {
  const height=Math.min(.73,Math.max(.11,size.y*.74))-lift;
  const b=physDyn(new CANNON.Box(new CV(width/2,height/2,depth/2)),mass,
   0,lift+height/2,size.z/2+depth/2+.34);
  b.fixedRotation=true;
  b.updateMassProperties();
  b.linearFactor.set(0,0,1);
  b.angularFactor.setZero();
  b.linearDamping=0;
  b.velocity.z=-speed;
  const result={body:b,height,contacts:0,firstSpeed:null,peak:0};
  b.addEventListener('collide',e=>{
   if(e.body.assembly?.owner!==rig)return;
   const relative=Math.abs(e.contact.getImpactVelocityAlongNormal());
   result.contacts++;
   result.firstSpeed??=relative;
   result.peak=Math.max(result.peak,relative);
  });
  return result;
 }
 // Reuse between resets. The carriage has a cast slab, elastomer bumper,
 // painted jambs, a machined roller pair and two caution bands.
 const T=THREE;
 let visual=null,plate;
 function mesh(node,shape,material,x,y,z,w,h,d) {
  const m=new T.Mesh(shape,material);
  m.position.set(x,y,z);m.scale.set(w,h,d);
  m.castShadow=true;m.receiveShadow=true;node.add(m);
  return m;
 }
 function display(height) {
  if(!visual) {
   visual=new T.Group();plate=new T.Group();visual.add(plate);
   const steel=new T.MeshStandardMaterial({color:0x6b747a,metalness:.74,roughness:.44});
   const tread=new T.MeshStandardMaterial({color:0x141d20,metalness:.03,roughness:.71});
   const safety=new T.MeshStandardMaterial({color:0xe25b0d,roughness:.53,metalness:.18});
   const box=new T.BoxGeometry(1,1,1);
   mesh(plate,box,steel,0,0,0,width-.024,.96,depth-.036);
   mesh(plate,box,tread,0,0,-depth/2+.009,width,1,.018);
   for(const sign of [-1,1]) {
    mesh(plate,box,safety,0,sign*.28,(depth-.03)/2,width-.01,.16,.012);
    mesh(plate,box,safety,sign*(width-.012)/2,0,0,.012,.97,depth-.036);
    const roller=new T.CylinderGeometry(.048,.048,width-.028,24).rotateZ(Math.PI/2);
    mesh(visual,roller,tread,0,0,sign*.108,1,1,1);
    for(const side of [-1,1]){
     const hub=new T.CylinderGeometry(.027,.027,.010,16).rotateZ(Math.PI/2);
     mesh(visual,hub,steel,side*(width-.02)/2,0,sign*.108,1,1,1);
    }
   }
  }
  plate.scale.y=height;
  for(const m of visual.children) if(m!==plate)m.position.y=.048-lift-height/2;
  return visual;
 }
 return {launch,display};
})();
