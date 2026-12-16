/* Per-eye work in the compact preview, after the existing shell and fitting
 * selectors. Each call reads the current projection, including the oblique
 * near plane of a cropped mirror. The simulation owns every source buffer. */
globalThis.CompactRender=(()=>{
 if((!globalThis.CompactCity&&!globalThis.CityView?.full)||typeof qp!=='undefined'&&qp.get('compactRender')==='off')return null;
 const T=THREE,view=new T.Frustum(),projection=new T.Matrix4(),identity=new T.Matrix4();
 const eye=new T.Vector3(),ray=new T.Vector3(),box=new T.Box3(),pose=new T.Matrix4();
 const hidden=[],shortened=[],saved=[],slabs=[],reports={},localBounds=new WeakMap(),storage=new WeakMap();
 const standard=new T.BoxGeometry();
 let world,cam,shadow,count=0,stats,low,high;
 function hide(mesh){
  if(!mesh.visible)return;
  mesh.visible=false;hidden.push(mesh);stats.hidden++;
 }
 function same(a,b){
  return a&&a.itemSize===b.itemSize&&!a.normalized&&!a.version&&
   a.array?.length===b.array.length&&b.array.every((v,i)=>v===a.array[i]);
 }
 // Only whole, actually submitted opaque boxes can cover anything. A split
 // over a stair is a real hole. Never use a bounding box for a room as a wall.
 function ceilings(){
  count=0;low=Infinity;high=-Infinity;
  if(typeof CONSTRUCTION==='undefined'||typeof INTERIORS==='undefined'||typeof unitBox==='undefined')return;
  const mat=INTERIORS.materials?.ceiling,g=unitBox;
  if(!mat?.isMeshStandardMaterial||!mat.visible||mat.side!==T.FrontSide||mat.shadowSide!=null||
    mat.onBeforeCompile!==T.Material.prototype.onBeforeCompile||mat.transparent||mat.alphaTest||mat.alphaMap||
    mat.wireframe||mat.opacity!==1||mat.clippingPlanes?.length||mat.displacementMap||mat.polygonOffset||
    !mat.depthWrite||!mat.depthTest||!mat.colorWrite||mat.stencilWrite||mat.depthFunc!==T.LessEqualDepth||
    g.drawRange.start||g.drawRange.count<36||g.morphAttributes.position||
    !same(g.attributes.position,standard.attributes.position)||!same(g.index,standard.index))return;
  const dy=ray.y;
  if(shadow&&Math.abs(dy)<.08)return;
  for(const b of CONSTRUCTION.near)for(const o of b.partMeshes||[]){
   if(!o.visible||o.parent!==world||o.geometry!==g||o.material!==mat||!o.isInstancedMesh||
    o.customDepthMaterial||!o.matrixWorld.equals(identity)||!o.layers.test(cam.layers)||
    shadow&&(!o.castShadow||typeof camera!=='undefined'&&!o.layers.test(camera.layers))||
    o.frustumCulled&&!view.intersectsObject(o)||o.instanceMatrix.normalized||
    !(o.count>0&&o.count<=o.instanceMatrix.count))continue;
   const a=o.instanceMatrix.array;
   for(let i=0;i<o.count*16;i+=16){
    if(a[i+1]||a[i+2]||a[i+3]||a[i+4]||a[i+6]||a[i+7]||a[i+8]||a[i+9]||a[i+11]||a[i+15]!==1)continue;
    const x=a[i+12],y=a[i+13],z=a[i+14],w=a[i]*.5,h=a[i+5]*.5,d=a[i+10]*.5;
    if(!(w>.22&&d>.22&&h>0&&h<.5&&Number.isFinite(x+y+z+w+h+d)))continue;
    const sign=shadow?Math.sign(dy):Math.sign(y-eye.y);
    const distance=(y-eye.y)*sign;
    if(!shadow&&distance<h+.12)continue;
    box.min.set(x-w,y-h,z-d);box.max.set(x+w,y+h,z+d);
    if(!view.intersectsBox(box))continue;
    // A ray through the interior rectangle intersects both faces. Require
    // both to survive depth clipping, even when the sun draws back faces.
    let valid=true;
    for(let j=4;j<6;j++){
     const plane=view.planes[j],n=plane.normal;
     if(!(n.x*x+n.y*y+n.z*z+plane.constant>Math.abs(n.x)*w+Math.abs(n.y)*h+Math.abs(n.z)*d+.035))valid=false;
    }
    if(!valid)continue;
    const s=slabs[count++]??={};
    s.y=y;s.sign=sign;s.edge=h+.08;
    if(sign>0)low=Math.min(low,y);else high=Math.max(high,y);
    if(shadow){
     const u=ray.x/dy,v=ray.z/dy;
     s.l=x-w+.04-y*u;s.r=x+w-.04-y*u;s.b=z-d+.04-y*v;s.t=z+d-.04-y*v;
    }else{
     s.l=(x-w+.04-eye.x)/distance;s.r=(x+w-.04-eye.x)/distance;
     s.b=(z-d+.04-eye.z)/distance;s.t=(z+d-.04-eye.z)/distance;
    }
   }
  }
 }
 function covered(bounds){
  const a=bounds.min,b=bounds.max;
  if(!shadow&&globalThis.VerveOcclusion?.hiddenBox?.(cam,bounds))return true;
  if(a.y<=low&&b.y>=high)return false;
  for(let j=0;j<count;j++){
   const s=slabs[j];
   const n=s.sign>0?a.y:b.y,f=s.sign>0?b.y:a.y;
   if((n-s.y)*s.sign<=s.edge)continue;
   if(shadow){
    const dx=ray.x/ray.y,dz=ray.z/ray.y;
    if(a.x-dx*(dx>0?b.y:a.y)>s.l&&b.x-dx*(dx>0?a.y:b.y)<s.r&&
       a.z-dz*(dz>0?b.y:a.y)>s.b&&b.z-dz*(dz>0?a.y:b.y)<s.t)return true;
   }else{
    const near=(n-eye.y)*s.sign,far=(f-eye.y)*s.sign;
    if(a.x-eye.x>s.l*(s.l>0?far:near)&&b.x-eye.x<s.r*(s.r>0?near:far)&&
       a.z-eye.z>s.b*(s.b>0?far:near)&&b.z-eye.z<s.t*(s.t>0?near:far))return true;
   }
  }
  return false;
 }
 function local(g){
  const p=g.attributes.position;
  if(!p||p.normalized||p.isInterleavedBufferAttribute||p.isFloat16BufferAttribute||
    p.itemSize!==3||p.usage!==T.StaticDrawUsage||g.morphAttributes.position)return null;
  let rec=localBounds.get(p);
  if(!rec){rec={box:new T.Box3()};localBounds.set(p,rec);}
  if(rec.version!==p.version){
   rec.box.setFromBufferAttribute(p).expandByScalar(.008);rec.version=p.version;
  }
  return rec.box;
 }
 function eligible(o){
  const m=o.material;
  return !o.children.length&&o.isMesh&&!o.isSkinnedMesh&&o.layers.test(cam.layers)&&
   !o.customDepthMaterial&&!o.morphTargetInfluences&&(!shadow||o.castShadow)&&
   (m?.isMeshStandardMaterial||m?.isMeshBasicMaterial)&&m.visible&&m.depthTest&&
   !m.wireframe&&!m.polygonOffset&&!m.displacementMap&&!m.stencilWrite&&
   m.depthFunc===T.LessEqualDepth&&(shadow||m.onBeforeCompile===T.Material.prototype.onBeforeCompile);
 }
 function fixture(o){
  if(!eligible(o)||o.isInstancedMesh)return;
  const b=local(o.geometry);if(!b)return;
  box.copy(b).applyMatrix4(o.matrixWorld).expandByScalar(.018);
  if(!view.intersectsBox(box)||covered(box))hide(o);
 }
 function visit(group){
  if(group?.parent===world&&group.visible)group.traverseVisible(fixture);
 }
 // Do not reorder shared matrices or touch the original draw range.
 // Shade borrows count by value when it creates its depth proxy.
 function trim(mesh,n){
  if(n===mesh.count)return;
  if(!n){hide(mesh);return;}
  stats.trimmed+=mesh.count-n;
  shortened.push([mesh,mesh.count]);mesh.count=n;
 }
 function fittings(m){
  if(!m?.visible||m.parent!==world||!m.isInstancedMesh||!m.count||!eligible(m))return;
  const b=local(m.geometry);if(!b)return;
  let n=m.count;
  while(n){
   m.getMatrixAt(n-1,pose);pose.premultiply(m.matrixWorld);
   box.copy(b).applyMatrix4(pose).expandByScalar(.018);
   if(view.intersectsBox(box)&&!covered(box))break;
   n--;
  }
  trim(m,n);
 }
 // Four independently steered road wheels share a tile lookup with the
 // rim batch. Compact both matrices and that lookup together. The sun
 // borrows references after restore, so only trim its trailing slots.
 let indices=new Uint32Array(128);
 const wheelBox=new T.Box3();
 function pack(a,n){
  let slot=storage.get(a);
  if(!slot||slot.data.length!==a.array.length){
   slot={data:new a.array.constructor(a.array.length)};
   storage.set(a,slot);
  }
  const w=a.itemSize,src=a.array,dst=slot.data;
  for(let i=0;i<n;i++){
   const from=indices[i]*w;
   for(let k=0;k<w;k++)dst[i*w+k]=src[from+k];
  }
  slot.attribute=a;slot.original=src;saved.push(slot);
  a.array=dst;a.updateRange.offset=0;a.updateRange.count=n*w;a.needsUpdate=true;
 }
 function wheels(){
  if(typeof wheelTire==='undefined'||typeof wheelRim==='undefined'||!wheelTire||!wheelRim)return;
  const tire=wheelTire,rim=wheelRim,n=tire.count;
  if(!n||n!==rim.count||!tire.visible||!rim.visible||!tire.layers.test(cam.layers))return;
  wheelBox.makeEmpty();
  for(const m of [tire,rim]){
   const g=m.geometry;
   if(m.parent!==world||m.children.length||!m.isInstancedMesh||!m.matrixWorld.equals(identity)||m.instanceColor||
     m.instanceMatrix.normalized||n>m.instanceMatrix.count||m.material.displacementMap||
     m.customDepthMaterial||m.morphTargetInfluences||!m.material.isMeshStandardMaterial)return;
   const b=local(g);if(!b)return;
   wheelBox.union(b);
  }
  const a=tire.instanceMatrix,b=rim.instanceMatrix,tile=rim.geometry.attributes.wheelTile;
  if(!tile?.isInstancedBufferAttribute||tile.itemSize!==1||tile.meshPerAttribute!==1||tile.count<n||
    tire.geometry.attributes.wheelTile&&tire.geometry.attributes.wheelTile!==tile)return;
  if(indices.length<n)indices=new Uint32Array(n);
  let selected=0;
  for(let i=0;i<n;i++){
   tire.getMatrixAt(i,pose);
   box.copy(wheelBox).applyMatrix4(pose).expandByScalar(.024);
   if(view.intersectsBox(box)&&!covered(box))indices[selected++]=i;
  }
  if(selected===n)return;
  // Both wheel batches normally receive the same transform. Decline the
  // optimization if another wheel renderer has moved either independently.
  if(!shadow&&a!==b)for(let i=0;i<16*n;i++)if(a.array[i]!==b.array[i])return;
  const last=selected?indices[selected-1]+1:0;
  const kept=shadow?last:selected;
  if(kept<last){
   pack(a,kept);if(b!==a)pack(b,kept);pack(tile,kept);
  }
  trim(tire,kept);if(!shadow)trim(rim,kept);
  stats.wheels+=n-kept;
 }
 // Forest batches keep a broad field around the main eye for shadows.
 // The other eyes need only plants within their own projection. Handle
 // only low growth with the known rose wind field. Keep every articulated
 // tree and palm on its normal pass. No branch or facade data is altered.
 const sphere=new T.Sphere();
 function groundcover(){
  if(typeof CITY_FOREST==='undefined'||typeof climateUniforms==='undefined')return;
  const wind=climateUniforms.uWind?.value?.length();
  if(!Number.isFinite(wind))return;
  for(const s of CITY_FOREST.sectors){
   if(!['roses','understory','mulch','grate'].includes(s.kind))continue;
   for(const t of s.tiers){
    const g=t.group;
    if(!g.visible||g.parent!==world||!g.matrixWorld.equals(identity)||!t.count)continue;
    const meshes=g.children,n=t.count;
    if(meshes.some(m=>!m.isInstancedMesh||m.children.length||m.count!==n||
     m.instanceMatrix!==t.matrices||m.instanceColor!==t.colors||!m.matrixWorld.equals(identity)||
     m.material.displacementMap||m.morphTargetInfluences))continue;
    if(indices.length<n)indices=new Uint32Array(n);
    let used=0;
    for(let i=0;i<n;i++){
     const p=t.slots[i];
     if(!p?.sphere){used=n;break;}
     sphere.copy(p.sphere);
     // Sway + flutter in forestSurface is bounded by .008 times local
     // wind speed. Allow extra travel for rotated non-uniform instances.
     sphere.radius+=.04+wind*.017*p.matrix.getMaxScaleOnAxis();
     if(view.intersectsSphere(sphere))indices[used++]=i;
    }
    if(used===n)continue;
    const last=used?indices[used-1]+1:0;
    if(!shadow&&used<last){pack(t.matrices,used);pack(t.colors,used);}
    for(const m of meshes)if(m.visible&&(!shadow||m.castShadow))trim(m,shadow?last:used);
   }
  }
 }
 function select(worldScene,c,standardSun=false,sunPass=false){
  if(standardSun||world||QUALITY.level!==2||worldScene.overrideMaterial||
    (sunPass?!c.isOrthographicCamera:!c.isPerspectiveCamera)||
    typeof renderer!=='undefined'&&(renderer.clippingPlanes?.length||renderer.localClippingEnabled))return;
  world=worldScene;cam=c;shadow=sunPass;
  view.setFromProjectionMatrix(projection.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
  eye.setFromMatrixPosition(c.matrixWorld);ray.setFromMatrixColumn(c.matrixWorld,2).negate();
  const key=shadow?'sun':typeof camera!=='undefined'&&c===camera?'main':'mirror';
  stats=reports[key]??={};stats.hidden=stats.trimmed=stats.wheels=0;
  ceilings();stats.slabs=count;
  wheels();
  groundcover();
  if(typeof INTERIORS!=='undefined')for(const f of INTERIORS.fixtures||[])visit(f.node);
  if(typeof OUTDOOR_MODELS!=='undefined')for(const q of OUTDOOR_MODELS)visit(q.display);
  if(typeof BUILDING_FITTINGS!=='undefined')for(const m of BUILDING_FITTINGS.batches)fittings(m);
  if(globalThis.StreetFurniture)for(const b of StreetFurniture.batches.values())if(b.count)
   for(const m of b.meshes)fittings(m);
 }
 function restore(){
  for(const slot of saved){
   const a=slot.attribute;
   a.array=slot.original;a.updateRange.offset=0;a.updateRange.count=-1;a.needsUpdate=true;
   slot.attribute=slot.original=null;
  }
  saved.length=0;
  for(const o of hidden)o.visible=true;
  for(const [o,n] of shortened)o.count=n;
  hidden.length=shortened.length=0;
  world=cam=null;
 }
 return {select,restore,report:()=>reports};
})();

/* Context recovery for a long visit. r128 recreates the WebGL handles and
 * program cache, while the renderer-independent scene, actors and clocks
 * are still live. Refill generated targets before revealing another frame. */
globalThis.CoastalDisplay=(()=>{
 if((!globalThis.CompactCity&&!globalThis.CityView?.full)||typeof canvas==='undefined'||!canvas.addEventListener)return null;
 let phase='ready',generation=0,lostAt=0,notice=null,allowRestart=0,test=null;
 const now=()=>performance.now();
 function status(text,error=false){
  if(!notice){
   notice=document.createElement('div');notice.className='coastal-recovery';
   notice.setAttribute('role','status');document.body.append(notice)
  }
  notice.textContent=text;
  if(error){
   const restart=document.createElement('button');restart.type='button';
   restart.textContent='Reload and restart this visit';
   restart.addEventListener('click',()=>location.reload());
   notice.append(restart)
  }
 }
 function event(action,ms=0){
  globalThis.commonstreetAgentEvent?.('coastal-display',{action,generation,ms:Math.round(ms)});
  if(test)test.disabled=phase!=='ready'
 }
 function interrupted(e){
  e.preventDefault();
  if(phase==='lost')return;
  clearTimeout(releaseTimer);releaseTimer=null;released=false;
  phase='lost';generation++;lostAt=now();
  globalThis.commonstreetFrameProfile?.pause?.();
  status('Graphics interrupted. Restoring the city…');
  event('lost');
  const current=generation;
  clearTimeout(allowRestart);
  allowRestart=setTimeout(()=>{
   if(phase==='lost'&&current===generation)
    status('The graphics device has not recovered. This visit is paused.',true)
  },20000)
 }
 function restored(){
  if(phase!=='lost')return;
  phase='rebuilding';clearTimeout(allowRestart);
  const current=generation;
  try{
   // Invalidating the actual target identity makes both the packed sun
   // cache and hardware depth comparison install fresh texture settings.
   sun.shadow.map?.dispose();sun.shadow.map=null;
   SHOP_REFLECTION.rt?.dispose();SHOP_REFLECTION.rt=null;SHOP_REFLECTION.front=null;
   SHOP_REFLECTION.last=-Infinity;SHOP_REFLECTION.uniforms.shopMirrorOn.value=0;
   SHOP_REFLECTION.uniforms.shopMirror.value=null;
   const fov=camera.fov;
   resize();camera.fov=fov;camera.updateProjectionMatrix();
   if(typeof replayCitySky==='function')replayCitySky();
   if(renderer.getContext().isContextLost())throw Error('Device became unavailable during recovery');
   phase='priming';
   // Yield to the renderer's restore callbacks. A paused controller may
   // otherwise never paint the repaired image until its next command.
   let offeredRestart=false;
   requestAnimationFrame(function prime(){
    if(current!==generation||phase!=='priming')return;
    // The full city may have discarded CPU copies of uploaded ASTC
    // mipmaps. No material may use them until every refill is complete.
    if(globalThis.CityTextures?.blocked){
     if(now()-lostAt>20000&&!offeredRestart){
      status('The city is waiting for its textures. This visit is paused.',true);
      offeredRestart=true;
     }
     requestAnimationFrame(prime);return;
    }
    try{
     if(typeof player!=='undefined'&&player&&state!=='building'&&state!=='loading')renderFrame(time);
     if(current!==generation||renderer.getContext().isContextLost())return;
     clock.getDelta();phase='ready';notice?.remove();notice=null;
     event('restored',now()-lostAt)
    }catch(error){fail(error)}
   })
  }catch(error){fail(error)}
 }
 function fail(error){
  phase='failed';event('failed',now()-lostAt);
  console.error('Unable to restore city graphics',error);
  status('The city view could not be restored. This visit is paused.',true)
 }
 function diagnostic(){
  if(typeof qp==='undefined'||qp.get('agent')!=='1'||qp.get('frameBudget')!=='restore')return;
  // Explicit local diagnostic on this canvas alone. Never lose a
  // context during normal play, installation, or a recorded frame run.
  const parent=document.querySelector('#agent-frame')?.parentNode;
  if(!parent)return;
  test=document.createElement('button');test.type='button';test.textContent='Test graphics recovery';
  test.addEventListener('click',()=>{
   if(phase!=='ready'||!globalThis.commonstreetAgent?.paused)return;
   const ext=renderer.getContext().getExtension('WEBGL_lose_context');
   if(!ext){test.textContent='Recovery test unavailable';test.disabled=true;return}
   canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),125),{once:true});
   ext.loseContext();
  });
  parent.append(test)
 }
 // Only the browser's hidden state qualifies. An unfocused window may
 // still be visible beside another application and must keep drawing.
 let releaseTimer=null,released=false;
 function releaseFrames(){
  releaseTimer=null;
  if(!document.hidden||phase!=='ready'||(state!=='play'&&state!=='dead')||
     !PP.main||renderer.getRenderTarget()||renderer.getContext().isContextLost())return;
  // r128 recreates these targets on the next setRenderTarget call. Leave
  // the descriptors, current camera, assets, program cache and all gameplay
  // alone. Invalidate mirrors and the sun so no empty result can be sampled.
  for(const name of ['main','occlusion','b0','b1a','b1b','b2a','b2b','b3a','b3b'])PP[name]?.dispose();
  REFL.rt?.dispose();REFL.last=-Infinity;REFL.uniforms.reflOn.value=0;
  SHOP_REFLECTION.rt?.dispose();SHOP_REFLECTION.last=-Infinity;SHOP_REFLECTION.front=null;
  SHOP_REFLECTION.uniforms.shopMirrorOn.value=0;SHOP_REFLECTION.uniforms.shopMirror.value=null;
  sun.shadow.map?.dispose();sun.shadow.map=null;
  released=true;
 }
 function visibility(){
  clearTimeout(releaseTimer);releaseTimer=null;
  if(document.hidden){
   if(!released)releaseTimer=setTimeout(releaseFrames,12000);
   return;
  }
  if(phase!=='ready')return;
  // Do not turn time spent working in another tab into a physics backlog.
  clock.getDelta();
  released=false;
 }
 if(globalThis.CityView?.full&&typeof document!=='undefined'&&document.addEventListener)
  document.addEventListener('visibilitychange',visibility);
 canvas.addEventListener('webglcontextlost',interrupted,false);
 canvas.addEventListener('webglcontextrestored',restored,false);
 return {diagnostic,get blocked(){return phase!=='ready'},get lost(){return phase==='lost'||phase==='failed'},get phase(){return phase}};
})();
