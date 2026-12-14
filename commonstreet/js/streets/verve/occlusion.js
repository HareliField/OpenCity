/* Visibility in each fitted shop's local metres. The first ShopGeometry
 * batch is the shell. Use only complete, actually drawn rectangles in
 * its opaque triangles. A door, a pane and a collider never stand in for
 * a wall. Run after CityView.prepare and restore in each eye's finally. */
globalThis.VerveOcclusion=(()=>{
 const T=THREE,cache=new WeakMap(),hidden=[],trimmed=[],walls=[];
 const view=new T.Frustum(),world=new T.Frustum(),vp=new T.Matrix4(),inverse=new T.Matrix4(),relative=new T.Matrix4();
 const eye=new T.Vector3(),scratch=new T.Box3(),corner=new T.Vector3(),page=128*3;
 let camera,root,sun;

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
  if(!globalThis.VerveSite||QUALITY.level!==2||typeof SHOP_ROOMS==='undefined'||
   !c.isPerspectiveCamera||scene.overrideMaterial||Math.abs(c.projectionMatrix.elements[14])<.10)return;
  camera=c;sun=standardSun;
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
 }
 function restore(){
  for(const m of hidden)m.visible=true;
  for(const m of trimmed)m.geometry=cache.get(m).source;
  hidden.length=trimmed.length=walls.length=0;
  root=camera=null;
 }
 return {select,restore};
})();
