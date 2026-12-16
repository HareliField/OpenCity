/* Verve High. Keep the live slot order between eyes, including each handle
 * used by moving hinges, street furniture and the shadow cache. */
globalThis.VerveFittingView=(()=>{
 const views=verveInstanceViews();
 const T=THREE,view=new T.Frustum(),vp=new T.Matrix4(),matrix=new T.Matrix4(),box=new T.Box3();
 const records=new WeakMap(),active=[],hidden=[],groups=[],washers=new WeakMap();
 let world,camera,sun,room;
 // The optional in-place comparison path dirties the original buffer
 // twice. Only gameplay revisions count towards the shade snapshot.
 function revision(mesh){
  const s=records.get(mesh);
  if(s)return (s.current?.a||mesh.instanceMatrix).version-s.uploads;
 }
 function submitted(mesh){
  if((globalThis.VerveSite||globalThis.CityView?.coastalReview||globalThis.CityView?.full)&&QUALITY.level===2)return records.get(mesh)?.submitted;
 }
 function copy(s,n,matrices,colors){
  const a=s.mesh.instanceMatrix.array,c=s.mesh.instanceColor?.array;
  for(let j=0;j<n;j++){
   const i=s.selected[j];
   if(matrices)for(let k=0;k<16;k++)matrices[j*16+k]=a[i*16+k];
   if(colors)for(let k=0;k<3;k++)colors[j*3+k]=c[i*3+k];
  }
 }
 function fit(m){
  if(m.parent!==world||!m.visible||!m.count||!m.layers.test(camera.layers))return;
  let s=records.get(m);
  if(s)s.submitted=m.count;
  if(sun&&m.castShadow||m.count===1||!m.frustumCulled||!view.intersectsObject(m))return;
  const g=m.geometry,a=m.instanceMatrix;
  if(!g.boundingBox||m.material.displacementMap||g.morphAttributes.position)return;
  if(!s){
   s={mesh:m,uploads:0,selected:new Uint32Array(a.count),bounds:[],world:new T.Matrix4(),local:new T.Box3()};
   m.addEventListener('dispose',()=>records.delete(m));
   records.set(m,s);
  }
  // A tint change cannot move a box. Recompute after a hinge moves,
  // a slot is streamed or a parent or template transform changes.
  const dirty=!views.enabled||s.source!==a||s.array!==a.array||s.version!==a.version||
   s.live!==m.count||!s.world.equals(m.matrixWorld)||!s.local.equals(g.boundingBox);
  if(s.selected.length<m.count)s.selected=new Uint32Array(a.count);
  let count=0;
  for(let i=0;i<m.count;i++){
   let b=views.enabled?s.bounds[i]:box;
   if(dirty){
    if(!b)b=s.bounds[i]=new T.Box3();
    m.getMatrixAt(i,matrix);matrix.premultiply(m.matrixWorld);
    b.copy(g.boundingBox).applyMatrix4(matrix).expandByScalar(.002);
   }
   if((!room||room.intersectsBox(b))&&view.intersectsBox(b))s.selected[count++]=i;
  }
  if(dirty&&views.enabled){
   s.source=a;s.array=a.array;s.version=a.version;s.live=m.count;
   s.world.copy(m.matrixWorld);s.local.copy(g.boundingBox);
  }
  s.submitted=count;
  if(count===m.count)return;
  if(!count){m.visible=false;hidden.push(m);return;}
  active.push(s);
  views.pack(s,count,count,copy);
 }

 // Wash House borrows identical GLB primitives. Cabinet and drum are
 // separate draws with a common placement scale. Keep the pane on its
 // original node for depth sorting. No fallback art or loose props here.
 function washer(m){
  const g=m.geometry,a=m.material;
  if(!m.isMesh||m.isSkinnedMesh||m.isInstancedMesh||m.morphTargetInfluences||
   m.children.length||m.renderOrder||!m.layers.test(camera.layers)||!a?.isMeshStandardMaterial||
   a.transparent||!a.visible||!a.depthWrite||a.displacementMap||!m.frustumCulled||!view.intersectsObject(m))return;
  let byMaterial=washers.get(g);
  if(!byMaterial){byMaterial=new WeakMap();washers.set(g,byMaterial);}
  let group=byMaterial.get(a);
  if(!group){
   group={items:[],inverse:new T.Matrix4()};
   byMaterial.set(a,group);
   g.addEventListener('dispose',()=>group.batch?.dispose());
  }
  if(!group.items.length)groups.push(group);
  group.items.push(m);
 }
 function combine(group){
  const {items,inverse}=group;
  if(items.length<2)return;
  const first=items[0];
  // Using the first placement as the model space keeps its non-uniform
  // scale in the ordinary normal matrix. The other placements differ only
  // by translation and the machines' individual drum rotations.
  inverse.copy(first.matrixWorld).invert();
  let batch=group.batch;
  if(!batch||batch.instanceMatrix.count<items.length){
   batch?.dispose();
   batch=group.batch=new T.InstancedMesh(first.geometry,first.material,Math.max(16,items.length));
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
   batch.frustumCulled=false;batch.matrixAutoUpdate=false;
   batch.userData.partKind='laundry-machine';
  }
  batch.matrix.copy(first.matrixWorld);batch.matrixWorld.copy(batch.matrix);
  batch.layers.mask=first.layers.mask;batch.receiveShadow=first.receiveShadow;
  for(let i=0;i<items.length;i++){
   const m=items[i];
   if(m.receiveShadow!==first.receiveShadow||m.layers.mask!==first.layers.mask)return;
   matrix.multiplyMatrices(inverse,m.matrixWorld);
   const p=matrix.elements;
   // Reject changes in handedness or a sheared relative transform. Three
   // r128's instanced normals assume perpendicular columns.
   if(Math.abs(matrix.determinant()-1)>1e-6||
    Math.abs(p[0]*p[4]+p[1]*p[5]+p[2]*p[6])>1e-6||
    Math.abs(p[0]*p[8]+p[1]*p[9]+p[2]*p[10])>1e-6||
    Math.abs(p[4]*p[8]+p[5]*p[9]+p[6]*p[10])>1e-6)return;
   batch.setMatrixAt(i,matrix);
  }
  batch.count=items.length;batch.instanceMatrix.needsUpdate=true;
  for(const m of items){m.visible=false;hidden.push(m);}
  world.add(batch);
 }
 function select(scene,c,standardSun=false){
  if(!(globalThis.VerveSite||globalThis.CityView?.coastalReview||globalThis.CityView?.full)||QUALITY.level!==2||scene.overrideMaterial)return;
  views.begin(c);
  world=scene;camera=c;sun=standardSun;
  room=!sun&&globalThis.NightShift?.volume(c);
  view.setFromProjectionMatrix(vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
  if(typeof BUILDING_FITTINGS!=='undefined')for(const m of BUILDING_FITTINGS.batches)fit(m);
  if(globalThis.StreetFurniture)for(const b of StreetFurniture.batches.values())if(b.count)
   for(const m of b.meshes)fit(m);
  if(globalThis.VerveSite&&!sun&&typeof INTERIORS!=='undefined'){
   for(const f of INTERIORS.fixtures)if(f.id==='laundry-machine'&&f.node.visible&&
    f.node.parent===world&&f.model?.parent===f.node)f.model.traverseVisible(washer);
   for(const group of groups)combine(group);
  }
 }
 function restore(){
  for(const s of active)views.restore(s);
  for(const group of groups){
   if(group.batch?.parent===world)world.remove(group.batch);
   group.items.length=0;
  }
  for(const m of hidden)m.visible=true;
  hidden.length=active.length=groups.length=0;
  world=camera=null;
 }
 return {select,restore,revision,submitted,report:views.report};
})();
