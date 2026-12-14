/* Only for VerveShade's orthographic depth pass. A worker can cross a
 * doorway or reach into the light. Test each mesh in its current pose,
 * without touching visibility, the actor's update or any other view. */
globalThis.VerveRoofLight=(()=>{
 if(!globalThis.VerveSite)return null;
 const T=THREE,enabled=typeof qp==='undefined'||qp.get('shelter')!=='off';
 const hidden=[],slabs=[],cache=new WeakMap(),identity=new T.Matrix4();
 const frustum=new T.Frustum(),vp=new T.Matrix4(),project=new T.Matrix4();
 const pose=new T.Matrix4(),bone=new T.Matrix4(),footprint=new T.Box3(),part=new T.Box3();
 const lo=new T.Vector3(),hi=new T.Vector3(),standard=new T.BoxGeometry();
 let count=0,triangles=0,calls=0,budget=0,pending=0,dx,dz;

 // Shade draws FrontSide material as BackSide. The underside is one
 // complete rectangle of the stock box, including when seen obliquely.
 function same(a,b){
  return a&&a.itemSize===b.itemSize&&!a.normalized&&!a.version&&
   a.array?.length===b.array.length&&b.array.every((v,i)=>v===a.array[i]);
 }
 function roofs(world,eye){
  if(typeof CONSTRUCTION==='undefined'||typeof INTERIORS==='undefined'||typeof unitBox==='undefined')return;
  const m=INTERIORS.materials.ceiling,g=unitBox;
  if(!m?.visible||!m.depthWrite||m.transparent||m.opacity!==1||m.alphaTest||m.alphaMap||m.displacementMap||
   m.wireframe||m.clippingPlanes?.length||m.side!==T.FrontSide||m.shadowSide!=null||
   g.drawRange.start!==0||!(g.drawRange.count>=36)||g.morphAttributes.position||
   !same(g.index,standard.index)||!same(g.attributes.position,standard.attributes.position))return;
  for(const block of CONSTRUCTION.near)for(const o of block.partMeshes||[]){
   if(o.material!==m||o.geometry!==g||o.parent!==world||!o.visible||!o.castShadow||
    !o.layers.test(eye.layers)||!o.isInstancedMesh||o.customDepthMaterial||o.instanceMatrix.normalized||
    !o.matrixWorld.equals(identity)||o.frustumCulled&&!frustum.intersectsObject(o)||
    !Number.isInteger(o.count)||o.count>o.instanceMatrix.count)continue;
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,pose);
    const a=pose.elements;
    if(!a.every(Number.isFinite)||a[1]||a[2]||a[3]||a[4]||a[6]||a[7]||a[8]||a[9]||a[11]||a[15]!==1||
     !(a[0]>.2&&a[5]>.01&&a[10]>.2))continue;
    const x=a[12],z=a[14],w=a[0]/2,d=a[10]/2,y=a[13]-a[5]/2;
    // Require the entire underside inside every clip plane. The
    // stairwell splits the batch into separate instances. Never bridge
    // their edges, even when two slabs appear to touch.
    let inside=true;
    for(const plane of frustum.planes){
     const n=plane.normal;
     if(!(n.x*x+n.y*y+n.z*z+plane.constant>Math.abs(n.x)*w+Math.abs(n.z)*d+.02)){
      inside=false;break;
     }
    }
    if(!inside)continue;
    const s=slabs[count++]??={};
    s.x0=x-w-dx*y;s.x1=x+w-dx*y;s.z0=z-d-dz*y;s.z1=z+d-dz*y;s.y=y;
   }
  }
 }

 // A skinned vertex is a convex combination of transformed points.
 // Enclose each point in every joint with nonzero influence. Include
 // all relative morph deltas at weights in [-1,1], even if a particular
 // depth material ignores them. Read immutable vertex data once.
 function fixed(a,size){
  return a?.isBufferAttribute&&!a.isFloat16BufferAttribute&&!a.normalized&&a.itemSize===size&&a.usage===T.StaticDrawUsage;
 }
 function begin(o,p,j,w,morph){
  const size=o.skeleton.bones.length;
  if(!fixed(p,3)||!fixed(j,4)||!fixed(w,4)||p.count!==j.count||p.count!==w.count||
   morph.some(a=>!fixed(a,3)||a.count!==p.count))return;
  return {p,j,w,size,pv:p.version,jv:j.version,wv:w.version,
   morph:morph.slice(),versions:morph.map(a=>a.version),boxes:[],next:0};
 }
 // Limit cold work across all the workers combined. Keep submitting the
 // entire mesh until the last vertex has contributed to its bounds.
 const {abs}=Math,{isInteger}=Number;
 function build(data){
  const {p,j,w,size,morph,boxes}=data;
  const end=Math.min(data.next+budget,p.count);
  budget-=end-data.next;
  for(let i=data.next;i<end;i++){
   const k=i*3;
   let x=0,y=0,z=0;
   for(let m=0;m<morph.length;m++){
    const a=morph[m].array;
    x+=abs(a[k]);y+=abs(a[k+1]);z+=abs(a[k+2]);
   }
   lo.fromArray(p.array,k);hi.copy(lo);
   lo.x-=x;lo.y-=y;lo.z-=z;hi.x+=x;hi.y+=y;hi.z+=z;
   let sum=0;
   for(let b=i*4;b<i*4+4;b++){
    const id=j.array[b],weight=w.array[b];
    if(!isInteger(id)||id<0||id>=size||!(weight>=0))return false;
    if(!weight)continue;
    const box=boxes[id]??=new T.Box3();
    box.expandByPoint(lo);box.expandByPoint(hi);sum+=weight;
   }
   if(!(abs(sum-1)<1e-6))return false;
  }
  data.next=end;
  if(end===p.count){
   data.entries=[];
   boxes.forEach((box,id)=>data.entries.push({id,box}));
  }
  return true;
 }
 function affine(matrix){
  const a=matrix.elements;
  return a[3]===0&&a[7]===0&&a[11]===0&&abs(a[15]-1)<1e-9;
 }
 const none=[];
 function bounds(o){
  const g=o.geometry,{position:p,skinIndex:j,skinWeight:w}=g.attributes;
  const morph=g.morphAttributes.position||none,rig=o.skeleton;
  if(!rig||!p||!j||!w||!affine(o.matrixWorld)||!affine(o.bindMatrix)||!affine(o.bindMatrixInverse)||
   p.usage!==T.StaticDrawUsage||morph.length&&
   (!g.morphTargetsRelative||morph.length>8||morph.length!==o.morphTargetInfluences?.length||
    o.morphTargetInfluences.some(v=>!(Math.abs(v)<=1))))return false;
  let data=cache.get(g);
  if(!data||p!==data.p||j!==data.j||w!==data.w||rig.bones.length!==data.size||
   p.version!==data.pv||j.version!==data.jv||w.version!==data.wv||morph.length!==data.morph.length||
   morph.some((a,i)=>a!==data.morph[i]||a.version!==data.versions[i])){
   data=begin(o,p,j,w,morph);
   if(!data)return false;
   cache.set(g,data);
  }
  if(!data.entries){
   if(data.invalid)return false;
   if(budget&&!build(data)){data.invalid=true;return false;}
   if(!data.entries){pending++;return false;}
  }
  footprint.makeEmpty();
  pose.multiplyMatrices(project,o.matrixWorld).multiply(o.bindMatrixInverse);
  for(const {id,box} of data.entries){
   const joint=rig.bones[id],inverse=rig.boneInverses[id];
   if(!joint||!inverse||!affine(joint.matrixWorld)||!affine(inverse))return false;
   bone.multiplyMatrices(joint.matrixWorld,inverse).multiply(o.bindMatrix).premultiply(pose);
   footprint.union(part.copy(box).applyMatrix4(bone));
  }
  return !footprint.isEmpty();
 }
 function worker(root,world,eye){
  if(root?.parent!==world)return;
  root.traverseVisible(o=>{
   if(!o.isSkinnedMesh||!o.castShadow||!o.layers.test(eye.layers)||!o.material?.visible||
    o.material.wireframe||o.customDepthMaterial||o.frustumCulled&&!frustum.intersectsObject(o))return;
   const g=o.geometry,range=g.drawRange;
   const n=Math.floor(Math.min((g.index||g.attributes.position).count-range.start,range.count)/3);
   if(!(n>0)||!bounds(o))return;
   const {min,max}=footprint;
   // Keep a margin for float32 skinning, world transforms and edge
   // rasterization. The Y coordinate is unchanged in projection space.
   for(let i=0;i<count;i++){
    const s=slabs[i];
    if(max.y+.03<s.y&&min.x>s.x0+.04&&max.x<s.x1-.04&&min.z>s.z0+.04&&max.z<s.z1-.04){
     hidden.push(o);o.castShadow=false;triangles+=n;break;
    }
   }
  });
 }
 function select(world,c,eye=c){
  count=calls=triangles=pending=0;budget=4096;
  if(!enabled||!globalThis.VerveSite||QUALITY.level!==2||!world.visible||world.overrideMaterial||
   !c.isOrthographicCamera||!(c.layers.mask&1))return;
  const p=c.projectionMatrix.elements,a=c.matrixWorld.elements;
  if(!affine(c.matrixWorld)||!affine(c.projectionMatrix)||p[8]||p[9]||!(p[10]<0&&a[9]>.25))return;
  const rows=globalThis.ShopShifts?.records,ida=globalThis.WashHouse?.root;
  if(!ida?.visible&&!rows?.some(row=>row.live?.actor?.root?.visible))return;
  // Parallel rays toward the light share (x-dx*y, z-dz*y) all the way
  // up to the slab. Use the exact camera of the stationary depth map.
  dx=a[8]/a[9];dz=a[10]/a[9];
  project.set(1,-dx,0,0, 0,1,0,0, 0,-dz,1,0, 0,0,0,1);
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
  roofs(world,eye);
  if(!count)return;
  if(rows)for(const row of rows)worker(row.live?.actor?.root,world,eye);
  worker(ida,world,eye);
  calls=hidden.length;
 }
 function restore(){
  for(const o of hidden)o.castShadow=true;
  hidden.length=0;
 }
 function report(){return {enabled,slabs:count,calls,triangles,pending};}
 return {select,restore,report};
})();
