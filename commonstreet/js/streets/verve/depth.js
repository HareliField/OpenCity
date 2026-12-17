/* Early depth only for solid, opaque faces that already occupy the
 * view. Use their original vertex buffers, transforms, index ranges and
 * projection, with no material override on the actual city. */
globalThis.VerveDepth=(()=>{
 if(!globalThis.VerveSite||qp.get('depth')==='single')return null;
 const T=THREE,pre=new T.Scene(),check=new T.Frustum(),m=new T.Matrix4(),ball=new T.Sphere();
 const view=new WeakMap();
 const surface=new T.MeshBasicMaterial({colorWrite:false,depthTest:true,depthWrite:true});
 pre.autoUpdate=false;pre.overrideMaterial=surface;
 function eligible(o){
  const mat=o.material;
  // r128 cannot share an override program between instance layouts
  // with and without a colour attribute. Keep those in the main pass.
  if(o.isInstancedMesh&&o.instanceColor)return false;
  if(!o.isMesh||!mat||!mat.isMeshStandardMaterial||!mat.visible||mat.side!==T.FrontSide||
   mat.transparent||mat.alphaTest||mat.alphaMap||mat.wireframe||mat.displacementMap||
   !mat.depthTest||!mat.depthWrite||!mat.colorWrite||mat.polygonOffset||mat.stencilWrite||
   mat.clippingPlanes||o.customDepthMaterial||o.isSkinnedMesh||o.morphTargetInfluences||
   mat.defines?.VERVE_PAINT||mat.userData?.wet?.paint||o.children.length)return false;
  // Deforming vertex programs and cutout fragments must always own their
  // own depth test. Only use plain transform paths or the surveyed course.
  if(o.userData?.verveMaterial||mat.name==='Verve road / exposed pavement courses')return true;
  if(!view.has(mat)){
   const f=String(mat.onBeforeCompile);
   view.set(mat,!/discard|gl_Position|transformed[. ]|begin_vertex|project_vertex|\bskinning\b|gl_FragDepth/.test(f));
  }
  return view.get(mat);
 }
 function collect(world,eye){
  const meshes=pre.children;
  meshes.length=0;
  check.setFromProjectionMatrix(m.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
  world.traverseVisible(o=>{
   if(!eligible(o)||!o.layers.test(eye.layers))return;
   if(o.frustumCulled){
    const g=o.geometry;
    if(!g.boundingSphere)g.computeBoundingSphere();
    ball.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
    if(!check.intersectsSphere(ball)||ball.radius**2<.009*eye.position.distanceToSquared(ball.center))return;
   }
   meshes.push(o);
  });
  return meshes.length;
 }
 const wide=qp.get('depth')==='all'?0:2100000;
 const enabled=main=>!!main&&!main.isWebGLMultisampleRenderTarget&&main.width*main.height>wide;
 function draw(r,world,eye,main){
  if(!enabled(main)||!r.autoClear||world.overrideMaterial||
    !globalThis.VerveSite||QUALITY.level!==2||!collect(world,eye))return false;
  const shadow=r.shadowMap.needsUpdate;
  try{
   r.shadowMap.needsUpdate=false;
   r.setRenderTarget(main);r.render(pre,eye);
   r.shadowMap.needsUpdate=shadow;
   r.autoClear=false;r.render(world,eye);
   return true;
  }finally{r.autoClear=true;r.shadowMap.needsUpdate=shadow;pre.children.length=0;}
 }
 return {draw,eligible,collect,enabled};
})();
