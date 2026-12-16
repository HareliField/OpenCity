/* Three r128 tests geometry.boundingSphere for every eye and shadow camera.
 * Keep the full instance list, activation state and actor clocks independent
 * of those tests. All instance matrices here are relative to their batch. */
globalThis.VerveBounds=(()=>{
 const templates=new WeakMap(),world=new THREE.Box3(),box=new THREE.Box3(),matrix=new THREE.Matrix4();

 // Fitting primitives can share source buffers across different placements.
 // One lightweight geometry per template slot lives as long as its template,
 // including changes of instance capacity and streaming out and back.
 function fitting(template,index){
  let slots=templates.get(template);
  if(!slots){slots=[];templates.set(template,slots);}
  if(!slots[index]){
   const source=template.primitives[index].geo;
   const geo=geometryWithBounds(source,new THREE.Sphere());
   geo.setDrawRange(source.drawRange.start,source.drawRange.count);
   for(const g of source.groups)geo.addGroup(g.start,g.count,g.materialIndex);
   // A streamed source may be used again before its loan expires. Free the
   // shared attribute views only when the pool releases the source itself.
   if(globalThis.CityView?.full)source.addEventListener('dispose',function release(){
    source.removeEventListener('dispose',release);
    geo.dispose();
   });
   slots[index]=geo;
  }
  return slots[index];
 }
 function instances(mesh,leaves){
  const geo=mesh.geometry;
  if(!geo.boundingBox)geo.computeBoundingBox();
  world.makeEmpty();
  for(let i=0;i<mesh.count;i++){
   box.copy(geo.boundingBox);
   const leaf=leaves?.[i];
   if(leaf){
    // Enclose the entire horizontal sweep in hinge space before applying
    // the furnishing's tilt and nonuniform scale. No updates during motion.
    box.applyMatrix4(leaf.offset);
    const {min,max}=box,r=Math.hypot(Math.max(-min.x,max.x),Math.max(-min.z,max.z));
    min.x=min.z=-r;max.x=max.z=r;
    box.applyMatrix4(leaf.base);
   }else{
    mesh.getMatrixAt(i,matrix);
    box.applyMatrix4(matrix);
   }
   world.union(box);
  }
  if(world.isEmpty()){mesh.frustumCulled=false;return;}
  const sphere=world.getBoundingSphere(geo.boundingSphere||new THREE.Sphere());
  sphere.radius+=.001; // Matrix upload precision at the edge of the frustum.
  geo.boundingSphere=sphere;
  mesh.frustumCulled=Number.isFinite(sphere.radius);
 }

 // Both fitted performers use private embedded geometry in the station
 // frame. Allow the full reach of the hands, lacquer fan and turning pages.
 // Other rigs and joint-mounted props retain their original visibility.
 function worker(id,root){
  if(id!=='AH-R0101'&&id!=='AH-R0061')return;
  root.traverse(o=>{
   if(!o.isSkinnedMesh||!o.matrixWorld.equals(root.matrixWorld))return;
   o.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.86,0),1.45);
   o.frustumCulled=true;
  });
 }
 return {instances,fitting,worker};
})();
