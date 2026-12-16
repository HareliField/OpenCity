/* Visibility in each fitted shop's local metres. The first ShopGeometry
 * batch is the shell. Use only complete, actually drawn rectangles in
 * its opaque triangles. A door, a pane and a collider never stand in for
 * a wall. Run after CityView.prepare and restore in each eye's finally. */
globalThis.VerveOcclusion=(()=>{
 const T=THREE,cache=new WeakMap(),hidden=[],trimmed=[],walls=[];
 const view=new T.Frustum(),world=new T.Frustum(),vp=new T.Matrix4(),inverse=new T.Matrix4(),relative=new T.Matrix4();
 const eye=new T.Vector3(),scratch=new T.Box3(),corner=new T.Vector3(),page=128*3;
 let camera,root,sun;
 const cityWalls=[],cityEye=new T.Vector3();
 // Use actual shop faces which have passed the opacity, depth, active
 // range and clipping tests below. Only a cardinal, upright shop can use
 // the same axis-aligned visibility tests in street coordinates.
 function streetFace(face){
  const e=root.matrixWorld.elements;
  if(e[5]!==1||e[1]||e[4]||e[6]||e[9]||
     !(Math.abs(e[0])+Math.abs(e[2])<1.00000001&&Math.abs(e[8])+Math.abs(e[10])<1.00000001&&
       Math.abs(e[0]*e[10]-e[2]*e[8]-1)<1e-9))return;
  const score=(face.r-face.l)*(face.t-face.b);
  if(score<.003)return;
  const f=face.street??={box:new T.Box3()};
  const {min,max}=f.box.copy(face.box).applyMatrix4(root.matrixWorld);
  const axis=f.axis=max.x-min.x<.00001?'x':'z',u=axis==='x'?'z':'x';
  if(max[axis]-min[axis]>.00001)return;
  const d=f.d=Math.abs(cityEye[axis]-min[axis]);
  if(d<.12)return;
  f.across=u;f.score=score;f.sign=cityEye[axis]>min[axis]?1:-1;
  f.l=(min[u]+.025-cityEye[u])/d;f.r=(max[u]-.025-cityEye[u])/d;
  f.b=(min.y+.025-cityEye.y)/d;f.t=(max.y-.025-cityEye.y)/d;
  cityWalls.push(f);
 }
 // A posed vertex with normalized, nonnegative weights lies inside the
 // union's bounding box of its joint transforms. Precompute each joint's
 // contributing rest points once. This also encloses facial blend shapes
 // for any combination of weights between -1 and 1, including blinks.
 const skins=new WeakMap(),rigid=new WeakMap(),joint=new T.Matrix4(),bind=new T.Matrix4();
 const actorBox=new T.Box3();
 const staff=typeof qp==='undefined'||qp.get('staffView')!=='off';
 function jointBounds(g){
  const {skinIndex:i,skinWeight:w,position:p}=g.attributes;
  if(!i||!w||p.itemSize!==3||i.itemSize!==4||w.itemSize!==4||
     p.usage!==T.StaticDrawUsage||i.normalized||w.normalized||p.normalized||
     i.isInterleavedBufferAttribute||w.isInterleavedBufferAttribute||p.isInterleavedBufferAttribute)return null;
  const morph=g.morphAttributes.position||[],boxes=[];
  if(morph.some(a=>a.itemSize!==3||a.isInterleavedBufferAttribute||a.normalized||a.usage!==T.StaticDrawUsage))return null;
  const positions=p.array,joints=i.array,weights=w.array;
  const relative=g.morphTargetsRelative;
  for(let k=0;k<p.count;k++){
   const a=3*k,x=positions[a],y=positions[a+1],z=positions[a+2];
   let ex=0,ey=0,ez=0,total=0;
   for(let m=0;m<morph.length;m++){
    const shape=morph[m].array;
    ex+=Math.abs(shape[a]-(relative?0:x));
    ey+=Math.abs(shape[a+1]-(relative?0:y));
    ez+=Math.abs(shape[a+2]-(relative?0:z));
   }
   for(let j=4*k;j<4*k+4;j++){
    const influence=weights[j];if(!influence)continue;
    if(influence<0)return null;
    total+=influence;
    const id=joints[j],box=boxes[id]??=new T.Box3(),lo=box.min,hi=box.max;
    if(lo.x>x-ex)lo.x=x-ex;if(hi.x<x+ex)hi.x=x+ex;
    if(lo.y>y-ey)lo.y=y-ey;if(hi.y<y+ey)hi.y=y+ey;
    if(lo.z>z-ez)lo.z=z-ez;if(hi.z<z+ez)hi.z=z+ez;
   }
   if(Math.abs(total-1)>.00001)return null;
  }
  return {boxes,p:p.version,i:i.version,w:w.version,morph:morph.map(a=>a.version)};
 }
 function posed(m,g){
  if(!skins.has(g))skins.set(g,jointBounds(g));
  const s=skins.get(g),a=g.attributes;
  if(!s||!m.skeleton||a.position.version!==s.p||a.skinIndex.version!==s.i||a.skinWeight.version!==s.w||
     s.morph.some((version,k)=>version!==g.morphAttributes.position[k].version)||
     m.morphTargetInfluences?.some(t=>Math.abs(t)>1))return false;
  const {bones,boneInverses}=m.skeleton;
  actorBox.makeEmpty();bind.multiplyMatrices(m.matrixWorld,m.bindMatrixInverse);
  for(let i=0;i<s.boxes.length;i++){
   const b=s.boxes[i];if(!b)continue;
   if(!bones[i]||!boneInverses[i])return false;
   joint.multiplyMatrices(bind,bones[i].matrixWorld).multiply(boneInverses[i]).multiply(m.bindMatrix);
   actorBox.union(scratch.copy(b).applyMatrix4(joint));
  }
  return !actorBox.isEmpty();
 }
 function performer(m){
  if(!m.isMesh||m.children.length||m.isInstancedMesh||!m.layers.test(camera.layers)||
     Array.isArray(m.material)||m.material.displacementMap||m.material.isShaderMaterial)return;
  const g=m.geometry,p=g.attributes.position;
  if(m.isSkinnedMesh){
   if(!posed(m,g))return;
  }else{
   if(g.morphAttributes.position||!p||p.normalized)return;
   // A jacket or page may have an authored position track. Its current
   // vertices are authoritative, including between mirror and street draws.
   let b=rigid.get(p);
   if(!b){b={box:new T.Box3()};rigid.set(p,b);}
   if(b.version!==p.version){b.box.setFromBufferAttribute(p);b.version=p.version;}
   actorBox.copy(b.box).applyMatrix4(m.matrixWorld);
  }
  if(outside(actorBox.expandByScalar(.08))){m.visible=false;hidden.push(m);}
 }
 function streetWorkers(scene){
  // No simulation or skeleton nodes change visibility. A held book and
  // every article of clothing are tested individually, including on return.
  const visit=o=>{if(o?.parent===scene&&o.visible)o.traverseVisible(performer);};
  for(const o of scene.children)if(o.userData.personId==='AH-R0001')visit(o);
  if(typeof ShopShifts!=='undefined')for(const row of ShopShifts.records)visit(row.live?.actor?.root);
  if(typeof departmentPeople!=='undefined')for(const u of departmentPeople)visit(u.c?.root);
 }

 // ShopGeometry.add writes the two triangles of a box face as ABC, BDC.
 // Check the shared diagonal, exact coordinates and winding. Any other
 // topology, tilted surface or gap simply leaves more of the room visible.
 function rectangles(g){
  const faces=[],p=g.attributes.position.array,i=g.index.array;
  for(let j=0;j+5<i.length;j+=6){
   if(i[j+1]!==i[j+3]||i[j+2]!==i[j+5])continue;
   const a=i[j]*3,b=i[j+1]*3,c=i[j+2]*3,d=i[j+4]*3;
   const y=p[a+1],h=p[b+1]-y;
   if(Math.abs(h)<1||y!==p[c+1]||p[b+1]!==p[d+1])continue;
   const k=p[a]===p[c]?0:2,u=2-k,q=p[a+k],x=p[a+u],w=p[c+u]-x;
   if(Math.abs(w)<.6||p[b+u]!==x||p[c+u]!==p[d+u]||
    q!==p[b+k]||q!==p[c+k]||q!==p[d+k])continue;
   const box=new T.Box3();
   box.expandByPoint(corner.fromArray(p,a));
   box.expandByPoint(corner.fromArray(p,d));
   faces.push({box,axis:k?'z':'x',across:k?'x':'z',q,sign:Math.sign(k?-h*w:h*w)});
  }
  return faces;
 }
 // Keep contiguous runs of 128 triangles, independent of shape. Tight
 // bounds at both ends let us reduce the submitted range with no uploads.
 function partition(g){
  const i=g.index.array,p=g.attributes.position.array,parts=[];
  for(let j=0;j<i.length;j+=page){
   const end=Math.min(j+page,i.length);
   let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
   for(let n=j;n<end;n++){
    const t=3*i[n],x=p[t],y=p[t+1],z=p[t+2];
    if(x<x0)x0=x;if(x>x1)x1=x;
    if(y<y0)y0=y;if(y>y1)y1=y;
    if(z<z0)z0=z;if(z>z1)z1=z;
   }
   parts.push(new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1)).expandByScalar(.01));
  }
  return parts;
 }
 function data(m,shell){
  const g=m.geometry,p=g.attributes.position,i=g.index;
  if(!i||!p||p.itemSize!==3||p.isInterleavedBufferAttribute||p.normalized||
   p.usage!==T.StaticDrawUsage||i.usage!==T.StaticDrawUsage||p.version||i.version||
   g.groups.length||g.morphAttributes.position||g.drawRange.start||g.drawRange.count<i.count)return;
  let s=cache.get(m);
  if(!s||s.source!==g||s.shell!==shell||s.position!==p||s.index!==i){
   const box=shell?null:new T.Box3().setFromBufferAttribute(p).expandByScalar(.01);
   const parts=!shell&&i.count>=8*page?partition(g):null;
   s={source:g,position:p,index:i,box,shell,parts,faces:shell?rectangles(g):null};
   cache.set(m,s);
  }
  return s;
 }
 function eligible(m){
  const a=m.material;
  return m.visible&&m.isMesh&&!m.isSkinnedMesh&&!m.isInstancedMesh&&m.children.length===0&&
   m.frustumCulled&&m.layers.test(camera.layers)&&a?.visible&&a.depthTest&&a.depthFunc===T.LessEqualDepth&&
   !a.polygonOffset&&!a.wireframe&&!a.displacementMap&&(a.isMeshStandardMaterial||a.isMeshBasicMaterial);
 }
 function collect(m){
  if(!eligible(m)||!m.matrixWorld.equals(root.matrixWorld))return;
  const a=m.material;
  if(a.transparent||a.alphaTest||a.alphaMap||a.opacity!==1||a.transmission||a.clippingPlanes?.length||
   a.side!==T.FrontSide||!a.depthWrite||!a.colorWrite||a.stencilWrite||!world.intersectsObject(m))return;
  const s=data(m,true);
  if(!s)return;
  for(const face of s.faces){
   const {box,axis,across,q,sign}=face,d=(eye[axis]-q)*sign;
   if(d<=.12||!view.intersectsBox(box))continue;
   // Oblique mirror clip planes need not coincide with camera.near.
   // The entire occluder must survive both depth planes.
   let clipped=false;
   for(let i=4;i<6;i++){
    const plane=view.planes[i],n=plane.normal;
    corner.set(n.x>0?box.min.x:box.max.x,n.y>0?box.min.y:box.max.y,n.z>0?box.min.z:box.max.z);
    if(!(plane.distanceToPoint(corner)>.02))clipped=true;
   }
   if(clipped)continue;
   face.d=d;
   face.l=(box.min[across]+.015-eye[across])/d;
   face.r=(box.max[across]-.015-eye[across])/d;
   face.b=(box.min.y+.015-eye.y)/d;
   face.t=(box.max.y-.015-eye.y)/d;
   walls.push(face);
   if(globalThis.CityView?.bounded||globalThis.CityView?.full)streetFace(face);
  }
 }
 // Linear half-space tests over the full box. Beyond the front face,
 // both ends must fit the cone horizontally and vertically. For each
 // plane only the more restrictive end needs testing.
 function outside(box){
  if(!view.intersectsBox(box))return true;
  const {min,max}=box;
  for(const f of walls){
   const {axis,sign,across,l,r,b,t}=f;
   const near=(eye[axis]-(sign>0?max:min)[axis])*sign;
   if(near<=f.d+.10)continue;
   const far=(eye[axis]-(sign>0?min:max)[axis])*sign;
   if(min[across]-eye[across]>l*(l>0?far:near)&&max[across]-eye[across]<r*(r>0?near:far)&&
    min.y-eye.y>b*(b>0?far:near)&&max.y-eye.y<t*(t>0?near:far))return true;
  }
  return false;
 }
 function test(m){
  if(!eligible(m)||sun&&m.castShadow)return;
  const s=data(m,false);
  if(!s)return;
  const aligned=m.matrixWorld.equals(root.matrixWorld);
  if(!aligned)relative.multiplyMatrices(inverse,m.matrixWorld);
  if(!outside(aligned?s.box:scratch.copy(s.box).applyMatrix4(relative))){
   if(!aligned||!s.parts)return;
   const parts=s.parts;
   let lo=0,hi=parts.length;
   while(lo<hi&&outside(parts[lo]))lo++;
   while(hi>lo&&outside(parts[hi-1]))hi--;
   if(lo<hi){
    if(lo===0&&hi===parts.length)return;
    // A private range shares the original GPU buffers. Even a second
    // mesh using the same geometry retains its full range and order.
    if(!s.window){
     const g=s.source;
     s.window=geometryWithBounds(g,g.boundingSphere);
     g.addEventListener('dispose',()=>s.window.dispose());
    }
    s.window.setDrawRange(lo*page,Math.min(hi*page,s.source.index.count)-lo*page);
    trimmed.push(m);m.geometry=s.window;
    return;
   }
  }
  hidden.push(m);m.visible=false;
 }
 // Query only after the separate sun draw. If r128 will build shadow
 // maps inside this render, pass true to leave all casters untouched.
 function select(scene,c,standardSun=false){
  if(!(globalThis.VerveSite||globalThis.CityView?.full)||QUALITY.level!==2||typeof SHOP_ROOMS==='undefined'||
   !c.isPerspectiveCamera||scene.overrideMaterial||Math.abs(c.projectionMatrix.elements[14])<(c.userData?.pedestrianEye?.08:.10))return;
  camera=c;sun=standardSun;
  if(globalThis.CityView?.bounded||globalThis.CityView?.full)cityEye.setFromMatrixPosition(c.matrixWorld);
  if(!standardSun)globalThis.NightShift?.cull(scene,c,hidden);
  world.setFromProjectionMatrix(vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
  for(const room of SHOP_ROOMS){
   root=room.verve||room.ferris||room.juniper||room.mare;
   if(!root?.visible||root.parent!==scene)continue;
   const shell=root.children[0];
   if(!shell?.visible)continue;
   view.setFromProjectionMatrix(vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse).multiply(root.matrixWorld));
   inverse.copy(root.matrixWorld).invert();
   eye.setFromMatrixPosition(c.matrixWorld).applyMatrix4(inverse);
   walls.length=0;
   for(const m of shell.children)collect(m);
   for(const node of root.children)if(node!==shell&&node.visible)node.traverseVisible(test);
   const d=root.userData;
   for(const parts of [d.chairs,d.leaves])if(parts)for(const node of parts)if(node.parent===scene)node.traverseVisible(test);
   if(d.chair?.parent===scene)d.chair.traverseVisible(test);
  }
  if(globalThis.CityView?.bounded||globalThis.CityView?.full){
   view.copy(world);eye.copy(cityEye);walls.length=0;
   cityWalls.sort((a,b)=>b.score-a.score);
   for(let i=0;i<Math.min(cityWalls.length,8);i++)walls.push(cityWalls[i]);
   CityView.selectEye(c,standardSun,outside);
   if(staff&&!standardSun)streetWorkers(scene);
  }
 }
 function restore(){
  if(globalThis.CityView?.bounded||globalThis.CityView?.full)CityView.restoreEye();
  cityWalls.length=0;
  for(const m of hidden)m.visible=true;
  for(const m of trimmed)m.geometry=cache.get(m).source;
  hidden.length=trimmed.length=walls.length=0;
  root=camera=null;
 }
 return {select,restore,hiddenBox:(c,box)=>camera===c&&(globalThis.CityView?.bounded||globalThis.CityView?.full)&&!sun&&outside(box)};
})();
