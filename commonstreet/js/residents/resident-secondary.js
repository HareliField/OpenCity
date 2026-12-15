/* Follow animated joints with anchored hair and garment shapes from the resident factory. */
globalThis.ResidentSecondary = (() => {
 class Spring {
  constructor(model, bone, offset, frequency, reach) {
   this.bone = bone;
   this.frequency = frequency;
   this.reach = reach;
   this.marker = offset.clone();
   this.rotation = new THREE.Quaternion();
   this.rest = new THREE.Quaternion();
   const modelRotation = model.getWorldQuaternion(new THREE.Quaternion());
   bone.getWorldQuaternion(this.rest);
   this.marker.applyQuaternion(modelRotation).applyQuaternion(this.rest.clone().invert());
   this.rest.premultiply(modelRotation.invert());
   this.point = new THREE.Vector3();
   this.anchor = new THREE.Vector3();
   this.previous = new THREE.Vector3();
   this.velocity = new THREE.Vector3();
   this.lag = new THREE.Vector3();
   this.reset();
  }
  reset() {
   this.anchor.copy(this.marker);
   this.bone.localToWorld(this.anchor);
   this.previous.copy(this.anchor);
   this.point.copy(this.anchor);
   this.velocity.set(0,0,0);
   this.lag.set(0,0,0);
  }
  step(dt) {
   this.anchor.copy(this.marker);
   this.bone.localToWorld(this.anchor);
   if(dt <= 0 || dt > .12 || this.previous.distanceToSquared(this.anchor) > .16) {
    this.reset();
    return this.lag;
   }
   // Per-axis analytic solution for a critically damped follower under a moving
   // anchor. Partial air drag creates a small trailing offset at walking speed.
   const omega = this.frequency;
   const decay = Math.exp(-omega * dt);
   for(const axis of ['x','y','z']) {
    const speed = (this.anchor[axis] - this.previous[axis]) / dt;
    const equilibrium = -.30 * speed / omega;
    const offset = this.point[axis] - this.previous[axis] - equilibrium;
    const relative = this.velocity[axis] - speed;
    const coefficient = relative + omega * offset;
    this.point[axis] = this.anchor[axis] + equilibrium + (offset + coefficient * dt) * decay;
    this.velocity[axis] = speed + (relative - omega * coefficient * dt) * decay;
   }
   this.previous.copy(this.anchor);
   this.lag.copy(this.point).sub(this.anchor);
   this.lag.clampLength(0,this.reach);
   this.point.copy(this.anchor).add(this.lag);
   this.bone.getWorldQuaternion(this.rotation);
   this.lag.applyQuaternion(this.rotation.invert()).applyQuaternion(this.rest);
   return this.lag.divideScalar(this.reach);
  }
 }

 // Lionel's factory coat is three separate skinned pieces. The hem
 // translates as one piece in the source morphs. Add independent lift
 // over each advancing thigh on a private copy of the fitted shell.
 // This is a runtime approximation, with no sewn-sheet contact solver.
 function canvasCoat(model, walk) {
  let coat;
  model.traverse(o=>{if(o.morphTargetDictionary?.['Hem drag'] !== undefined)coat=o;});
  if(!coat?.geometry.morphTargetsRelative) return;
  const geometry = coat.geometry = coat.geometry.clone();
  const p = geometry.attributes.position, {smoothstep,clamp} = THREE.MathUtils;
  const weights = coat.morphTargetInfluences;
  const panels = walk.sides.map(side => {
   // Ease the sleeve over the end of the exposed wrist. Move along
   // the fitted forearm rather than scaling the hand or the UV island.
   const sleeve=model.getObjectByName(side.sign>0?'Sleeve_l':'Sleeve_r');
   const cuff=sleeve.geometry=sleeve.geometry.clone(), pos=cuff.attributes.position;
   const end=cuff.boundingBox.min.y;
   for(let i=0;i<pos.count;i++) {
    const fall=1-smoothstep(pos.getY(i),end,end+.12);
    pos.setXYZ(i,pos.getX(i)+side.sign*.004*fall,pos.getY(i)-.019*fall,pos.getZ(i)+.009*fall);
   }
   cuff.computeBoundingBox();
   const shape = new THREE.BufferAttribute(new Float32Array(p.count*3),3);
   for(let i=0;i<p.count;i++) {
    const x=p.getX(i)*side.sign, y=p.getY(i), z=p.getZ(i);
    const across=smoothstep(x,-.06,.08), loose=1-smoothstep(y,.79,1.02);
    const lift=across*loose*smoothstep(z,-.03,.12);
    shape.setXYZ(i,side.sign*lift*.003,lift*.008,lift*.022);
   }
   const index=geometry.morphAttributes.position.push(shape)-1;
   weights[index]=0;
   return {side,index,cuff};
  });
  const wind = new THREE.Vector3(), keys=coat.morphTargetDictionary;
  let cross=0,draft=0;
  return {dispose(){
   geometry.dispose();
   for(const {cuff} of panels)cuff.dispose();
  }, update(dt,sleeves) {
   if(!walk.active || walk.reset) {
    for(const {index,side} of panels) { weights[index]=0; side.fold=0; }
    cross=draft=0;
    return;
   }
   wind.set(weather.windX,0,weather.windZ);
   const response=1-Math.exp(-dt*10);
   cross+=(clamp(wind.dot(walk.left)*.14,-1,1)-cross)*response;
   draft+=(clamp(wind.dot(walk.front)*.14,-1,1)-draft)*response;
   // This export has +Z drag displacement. Forward travel should
   // leave the free edge behind, even in a steady walk.
   weights[keys['Hem drag']]=draft-1.55*weights[keys['Hem drag']];
   weights[keys['Hem side']]=cross+1.65*weights[keys['Hem side']];
   for(const {side,index} of panels) {
    const lift=smoothstep(side.advance,.025,.20);
    // The leg raises the leading panel faster than canvas falls back.
    weights[index]+=(lift-weights[index])*(1-Math.exp(-dt*(lift>weights[index]?32:12)));
    for(const t of sleeves[side.sign>0?'l':'r']) {
     // The existing elbow fold peaks at 2.9 mm. Form the crease earlier
     // in the walking range, with a little delay as the elbow opens.
     const fold=smoothstep(t.weights[t.index],.025,.78);
     side.fold=(side.fold||0)+(fold-(side.fold||0))*(1-Math.exp(-dt*21));
     t.weights[t.index]=side.fold*1.3;
    }
   }
  }};
 }

 function bind(model, bones, walk) {
  const coat=walk ? canvasCoat(model,walk) : undefined;
  const groups = {Groom:[], Hood:[], Hem:[]};
  const sleeves = {l:[], r:[]};
  model.traverse(mesh => {
   const keys = mesh.morphTargetDictionary;
   if(!keys) return;
   for(const name of Object.keys(groups)) {
    if(keys[name+' side'] !== undefined && keys[name+' drag'] !== undefined) {
     groups[name].push({weights:mesh.morphTargetInfluences, side:keys[name+' side'], drag:keys[name+' drag']});
    }
   }
   for(const side of ['l','r']) {
    const index = keys['Sleeve fold '+side];
    if(index !== undefined) sleeves[side].push({weights:mesh.morphTargetInfluences,index});
   }
  });
  const followers = [];
  function follow(group, joint, offset, frequency, reach) {
   if(groups[group].length && bones[joint]) {
    followers.push({targets:groups[group], spring:new Spring(model,bones[joint],offset,frequency,reach)});
   }
  }
  follow('Groom','head',new THREE.Vector3(.03,.045,.12),14,.024);
  follow('Hood','spine_03',new THREE.Vector3(0,.18,-.11),17,.017);
  follow('Hem','pelvis',new THREE.Vector3(0,-.075,.09),20,.012);
  const elbow = new THREE.Vector3(), upper = new THREE.Vector3(), lower = new THREE.Vector3();
  return {dispose:coat?.dispose,update(dt) {
   for(const {targets,spring} of followers) {
    const lag = spring.step(dt);
    for(const t of targets) {
     t.weights[t.side] = lag.x;
     t.weights[t.drag] = -lag.z;
    }
   }
   for(const side of ['l','r']) {
    if(!sleeves[side].length) continue;
    bones['lowerarm_'+side].getWorldPosition(elbow);
    bones['upperarm_'+side].getWorldPosition(upper);
    bones['hand_'+side].getWorldPosition(lower);
    upper.subVectors(elbow,upper).normalize();
    lower.sub(elbow).normalize();
    const angle = Math.acos(THREE.MathUtils.clamp(upper.dot(lower),-1,1));
    const crease = THREE.MathUtils.smoothstep(angle,.25,1.8);
    for(const t of sleeves[side]) t.weights[t.index] = crease;
   }
   coat?.update(dt,sleeves);
  }};
 }
 return {bind};
})();
