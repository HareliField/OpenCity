/* Construction and fracture for named rigid parts. A part is one child of a
 * ground-anchored model. All physical measurements are relative to that anchor.
 * The workshop and street use the same bodies, joints, contacts and time step. */
globalThis.StreetAssembly = (() => {
 const vec = a => new CV(...a);
 const finite3 = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);

 // Keep the visual and physical fit of a shop bay in sync. A rotated box
 // beneath a nonuniform scale becomes a skewed parallelepiped. Bound its
 // eight corners in its original local frame instead of scaling half-extents
 // along the wrong axes.
 function fit(root,scale) {
  if(!scale || scale.x===1&&scale.y===1&&scale.z===1)return root;
  if(!scale.toArray().every(x=>Number.isFinite(x)&&x>0))throw Error('Invalid assembly scale');
  const volume=scale.x*scale.y*scale.z;
  for(const part of [...root.children]){
   const p=part.userData.physics;
   const boxes=p.boxes.map(b=>{
    const center=new THREE.Vector3(...b.center).multiply(scale).toArray();
    let size;
    if(!b.rotation)size=new THREE.Vector3(...b.size).multiply(scale).toArray();
    else{
     const r=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...b.rotation));
     const m=r.clone().transpose().multiply(new THREE.Matrix4().makeScale(scale.x,scale.y,scale.z)).multiply(r).elements;
     size=[0,1,2].map(i=>Math.abs(m[i])*b.size[0]+Math.abs(m[i+4])*b.size[1]+Math.abs(m[i+8])*b.size[2]);
    }
    return {...b,center,size};
   });
   const scaled=new THREE.Group();
   scaled.name=part.name;
   scaled.userData={...part.userData,physics:{...p,boxes,mass:p.mass*volume,strength:p.strength*volume**(2/3)}};
   scaled.scale.copy(scale);scaled.add(part);root.add(scaled);
  }
  return root;
 }

 function describe(root) {
  const names = new Set();
  return root.children.map(node => {
   const p = node.userData.physics;
   if (!node.name || names.has(node.name) || !p || !Number.isFinite(p.mass) ||
       p.mass <= 0 || !(p.strength >= 0) || !p.boxes?.length)
    throw Error('Invalid assembly part ' + node.name);
   names.add(node.name);
   const center = new CV();
   let volume = 0;
   for (const box of p.boxes) {
    if (!finite3(box.center) || !finite3(box.size) || box.size.some(v => v <= 0) ||
        (box.rotation && !finite3(box.rotation))) throw Error('Invalid collider for ' + node.name);
    const v = box.size.reduce((a,b) => a*b, 1);
    center.addScaledVector(v, vec(box.center), center);
    volume += v;
   }
   center.scale(1/volume, center);
   return {node, name:node.name, center, volume, mass:p.mass, strength:node.userData.litter ? 0 : p.strength, boxes:p.boxes};
  });
 }

 function makeBody(chunk, parent) {
  const {parts,root,offset} = chunk;
  const mass = parts.reduce((sum,part) => sum+part.mass, 0);
  offset.setZero();
  for (const part of parts) offset.addScaledVector(part.mass/mass, part.center, offset);
  const b = new CANNON.Body({mass, material:PH.mat.prop, collisionFilterGroup:PHYS_GROUP.prop,
   allowSleep:true, sleepSpeedLimit:.12, sleepTimeLimit:.85, angularDamping:.24, linearDamping:.035});
  for (const part of parts) for (const box of part.boxes) {
   const shape = new CANNON.Box(vec(box.size).scale(.5));
   const rotation = new CANNON.Quaternion();
   if (box.rotation) rotation.setFromEuler(...box.rotation, 'XYZ');
   shape.assemblyPart = part;
   b.addShape(shape, vec(box.center).vsub(offset), rotation);
  }
  b.quaternion.copy(root.quaternion);
  b.quaternion.vmult(offset, b.position);
  b.position.vadd(root.position, b.position);
  b.previousPosition.copy(b.position);
  b.previousQuaternion.copy(b.quaternion);
  b.updateInertiaWorld(true);
  b.aabbNeedsUpdate = true;
  b.assembly = chunk;
  if (parent) {
   parent.getVelocityAtWorldPoint(b.position,b.velocity);
   b.angularVelocity.copy(parent.angularVelocity);
  }
  PH.w.addBody(b);
  chunk.body = b;
  b.addEventListener('collide', e => {
   if (chunk.parts.length < 2 || e.body.assembly?.owner === chunk.owner) return;
   const c = e.contact;
   const speed = Math.abs(c.getImpactVelocityAlongNormal());
   const energy = .5 * speed * speed / (b.invMass + e.body.invMass);
   const struck = (c.bi === b ? c.si : c.sj)?.assemblyPart;
   const local = c.bi === b ? c.ri : c.rj;
   // A hit at a fixed frame can still overload a nearby attached joint.
   const at = b.quaternion.conjugate().vmult(local).vadd(chunk.offset);
   let best = null;
   for (const part of chunk.parts) {
    if (!(part.strength > 0) || !Number.isFinite(part.strength)) continue;
    const load = part === struck ? energy : energy*.35/(1+6*part.center.distanceSquared(at));
    if (load >= part.strength && (!best || load/part.strength > best.ratio))
     best = {part, energy:load, ratio:load/part.strength};
   }
   if (best && (!chunk.pending || best.ratio > chunk.pending.ratio)) chunk.pending = best;
  });
  return b;
 }

 const scratch = new CV();
 function sync(chunk) {
  const {body:b,root,offset} = chunk;
  if (!b) return;
  b.quaternion.vmult(offset,scratch);
  root.position.set(b.position.x-scratch.x,b.position.y-scratch.y,b.position.z-scratch.z);
  root.quaternion.copy(b.quaternion);
 }

 function create(root, {resting=false, onBody, onBreak} = {}) {
  const parts = describe(root);
  if (!parts.length) throw Error('An assembly must contain physical parts');
  const owner = {chunks:[], broken:[], root};
  function spawn(group, list, parent) {
   const chunk = {owner, root:group, parts:list, offset:new CV(), body:null, pending:null};
   owner.chunks.push(chunk);
   const b = makeBody(chunk,parent);
   if (resting && !parent) b.sleep();
   onBody?.(chunk, null);
   return chunk;
  }
  function removeBody(chunk) {
   if (chunk.body) physRemove(chunk.body);
   chunk.body = null;
   chunk.pending = null;
  }
  function separate(part, energy) {
   const chunk = owner.main;
   if (chunk.parts.length < 2 || !chunk.parts.includes(part) || !chunk.body) return false;
   const parent = chunk.body;
   sync(chunk);
   removeBody(chunk);
   chunk.parts = chunk.parts.filter(p => p !== part);
   const loose = new THREE.Group();
   loose.name = root.name + '/' + part.name;
   loose.position.copy(root.position);
   loose.quaternion.copy(root.quaternion);
   loose.add(part.node);
   root.parent?.add(loose);
   makeBody(chunk,parent);
   onBody?.(chunk,parent);
   const detached = spawn(loose,[part],parent);
   owner.broken.push(part.name);
   onBreak?.(detached,energy);
   return true;
  }
  const loose = parts.filter(p => p.strength === 0);
  const joined = parts.filter(p => p.strength !== 0);
  if (!joined.length) throw Error('An assembly needs a core');
  owner.main = spawn(root,joined);
  for (const part of loose) {
   const group = new THREE.Group();
   group.name = root.name + '/' + part.name;
   group.position.copy(root.position);
   group.quaternion.copy(root.quaternion);
   group.add(part.node);
   root.parent?.add(group);
   spawn(group,[part]);
  }
  // Always drain damage AFTER physics. Mutating the world from a collide callback
  // invalidates Cannon's contact-pair indices and may duplicate business events.
  owner.update = () => {
   const hit = owner.main.pending;
   owner.main.pending = null;
   if (hit) separate(hit.part,hit.energy);
   for (const c of owner.chunks) sync(c);
  };
  owner.suspend = () => {
   if (owner.chunks.some(c => c.body && c.body.sleepState !== CANNON.Body.SLEEPING)) return false;
   for (const c of owner.chunks) {sync(c); removeBody(c);}
   return true;
  };
  owner.resume = () => {
   for (const c of owner.chunks) if (!c.body) {
    makeBody(c).sleep();
    onBody?.(c,null);
   }
  };
  owner.dispose = () => {
   for (const c of owner.chunks) {removeBody(c); c.root.parent?.remove(c.root);}
   owner.chunks.length = 0;
  };
  return owner;
 }
 return {describe,create,fit};
})();
