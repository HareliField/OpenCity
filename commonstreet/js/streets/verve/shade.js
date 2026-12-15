/* Sun depth for the two-block preview. A wall and a walking person share
 * one light space and one packed PCF map. Build the stationary part once
 * per light pose, then depth-test the current moving silhouettes against
 * it. Keep the standard renderer for other lights and unsupported cases. */
globalThis.VerveShade=(()=>{
 if(!(globalThis.VerveSite||globalThis.CityView?.coastalReview))return null;
 const T=THREE,white=new T.Color(),scratch=new T.Vector3(),axis=new T.Vector3(),centre=new T.Vector3();
 const hidden=new T.MeshDepthMaterial({visible:false});
 const states=new WeakMap(),finishes=new Map(),seen=new Set(),still=new Set();
 const fixed=new T.Scene(),moving=new T.Scene();
 fixed.autoUpdate=moving.autoUpdate=false;
 const pass=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{base:{value:null},scale:{value:new T.Vector2()}},
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`#include <packing>
   uniform sampler2D base;
   uniform vec2 scale;
   void main(){
    vec4 resolved=texture2D(base,gl_FragCoord.xy*scale);
    gl_FragDepth=unpackRGBAToDepth(resolved);
    gl_FragColor=resolved;
   }`,
  depthTest:true,depthWrite:true,depthFunc:T.LessEqualDepth,blending:T.NoBlending
 }));
 pass.frustumCulled=false;pass.renderOrder=10000;
 let last=-Infinity,base=null,output=null,dirty=true,serial=0,fallback=null;
 function target(w,h,name){
  const rt=new T.WebGLRenderTarget(w,h,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,
   format:T.RGBAFormat,type:T.UnsignedByteType,stencilBuffer:false,depthBuffer:true});
  rt.texture.name=name;return rt;
 }
 function depth(o,m){
  if(Array.isArray(m))return m.map(entry=>entry?.visible?depth(o,entry):hidden);
  if(!m)return null;
  if(o.customDepthMaterial)return o.customDepthMaterial;
  const side=m.shadowSide??(m.side===T.DoubleSide?T.DoubleSide:m.side===T.BackSide?T.FrontSide:T.BackSide);
  const morph=!!m.morphTargets&&!!o.geometry.morphAttributes.position?.length;
  const key=side+(o.isSkinnedMesh?4:0)+(o.isInstancedMesh?8:0)+(morph?16:0);
  if(!finishes.has(key))finishes.set(key,new T.MeshDepthMaterial({
   depthPacking:T.RGBADepthPacking,side,skinning:!!o.isSkinnedMesh,morphTargets:morph,blending:T.NoBlending
  }));
  return finishes.get(key);
 }
 // Draw-only nodes borrow buffers and skeletons. They own no gameplay
 // transforms, parents or animation callbacks. A worker leaving her shop
 // removes the proxy from both lists at the very next shadow update.
 function accept(o){
  const m=o.material,g=o.geometry;
  let s=states.get(o);
  if(!s){
   const node=new T.Mesh(g,depth(o,m));
   node.matrixAutoUpdate=false;node.matrixWorld=o.matrixWorld;
   node.frustumCulled=o.frustumCulled;
   if(o.isSkinnedMesh){
    node.isSkinnedMesh=true;
    node.skeleton=o.skeleton;node.bindMatrix=o.bindMatrix;node.bindMatrixInverse=o.bindMatrixInverse;
   }
   if(o.isInstancedMesh){node.isInstancedMesh=true;node.instanceColor=null;}
   s={node,world:new T.Matrix4(),live:false};states.set(o,s);
  }
  const node=s.node;
  node.geometry=g;node.material=depth(o,m);node.frustumCulled=o.frustumCulled;
  if(o.isSkinnedMesh)node.skeleton=o.skeleton;
  if(o.morphTargetInfluences)node.morphTargetInfluences=o.morphTargetInfluences;
  if(o.isInstancedMesh){node.instanceMatrix=o.instanceMatrix;node.count=o.count;}
  const revision=globalThis.VerveShells?.revision?.(o)??globalThis.VerveFittingView?.revision?.(o)??o.instanceMatrix?.version;
  const changed=s.first&&(s.geo!==g||s.source!==m||s.index!==g.index?.version||
   s.vertices!==g.attributes.position?.version||s.revision!==revision||s.count!==o.count||
   s.start!==g.drawRange.start||s.length!==g.drawRange.count||!s.world.equals(o.matrixWorld));
  if(changed||o.isSkinnedMesh||o.customDepthMaterial||o.morphTargetInfluences||Array.isArray(m)||g.attributes.position?.usage===T.DynamicDrawUsage)s.live=true;
  if(!s.live){
   seen.add(s);
   if(!still.has(s))dirty=true;
   s.world.copy(o.matrixWorld);s.first=true;s.geo=g;s.source=m;s.index=g.index?.version;
   s.vertices=g.attributes.position?.version;s.revision=revision;s.count=o.count;
   s.start=g.drawRange.start;s.length=g.drawRange.count;
   fixed.children.push(node);
  }else moving.children.push(node);
 }
 function draw(t,r,world,eye,light,mark){
  const sh=light.shadow;
  fallback=!r.capabilities.isWebGL2?'WebGL1':!light.castShadow?'sun disabled':QUALITY.level!==2?'quality':r.shadowMap.type!==T.PCFSoftShadowMap?'map type':null;
  if(fallback){last=-Infinity;return false;}
  const w=sh.mapSize.x,h=sh.mapSize.y;
  const anchor=light.target.position;
  scratch.copy(light.position).sub(anchor).normalize();
  const pose=t<=last||t-last>.235||centre.distanceToSquared(anchor)>6**2||axis.distanceToSquared(scratch)>1.1e-6;
  dirty=pose||!base||!sh.map||output!==sh.map||base.width!==w||base.height!==h;
  seen.clear();fixed.children.length=moving.children.length=0;
  const refit=dirty;
  if(refit){sh.camera.updateProjectionMatrix();sh.updateMatrices(light);}
  try{
   globalThis.VerveCrowd?.select(world,sh.camera);
   if(!r.clippingPlanes?.length&&!r.localClippingEnabled)
    globalThis.VerveRoofLight?.select(world,sh.camera,eye);
   globalThis.CompactRender?.select?.(world,sh.camera,false,true);
   world.traverseVisible(o=>{
   if(!o.castShadow||!o.layers.test(eye.layers)||o===light)return;
   if(o.isLight){fallback=o.type;return;}
   if(!o.isMesh)return;
   if(o.material.wireframe){fallback='wireframe';return;}
   if(o.material.visible||Array.isArray(o.material))accept(o);
   });
  }finally{globalThis.CompactRender?.restore?.();globalThis.VerveRoofLight?.restore();globalThis.VerveCrowd?.restore();}
  if(fallback){last=-Infinity;return false;}
  if(still.size!==seen.size)dirty=true;
  if(!base||base.width!==w||base.height!==h){
   base?.dispose();base=target(w,h,'Verve / stationary sun depth');
   pass.material.uniforms.base.value=base.texture;pass.material.uniforms.scale.value.set(1/w,1/h);
  }
  if(!sh.map)sh.map=target(w,h,'Verve / sun depth');
  output=sh.map;
  const prev=r.getRenderTarget(),alpha=r.getClearAlpha(),requested=r.shadowMap.needsUpdate;
  r.getClearColor(white);
  r.shadowMap.needsUpdate=false;
  try{
   r.setClearColor(0xffffff,1);
   if(dirty){
    still.clear();for(const s of seen)still.add(s);
    // The city advances one minute per second. Refit well before a
    // two-storey cornice's projected shift reaches one texel.
    // A change to static geometry during selection can require a
    // rebuild in the previously fitted eye. Its pose must still match
    // the caster eligibility test for this entire draw.
    r.setRenderTarget(base);r.render(fixed,sh.camera);
    if(refit){centre.copy(anchor);axis.copy(scratch);last=t;}
    serial++;
   }
   mark?.('sunStatic');
   moving.children.push(pass);
   r.setRenderTarget(sh.map);r.render(moving,sh.camera);
   mark?.('sunMoving');
   return true;
  }catch(error){
   // A partial framebuffer is not a reusable map. Force both passes on retry.
   last=-Infinity;output=null;still.clear();
   r.shadowMap.needsUpdate=requested;
   throw error;
  }finally{
   r.setClearColor(white,alpha);r.setRenderTarget(prev);
  }
 }
 function report(){
  const parts={};
  if(typeof qp!=='undefined'&&qp.get('profile')==='1')for(const o of moving.children){
   if(o===pass)continue;
   const g=o.geometry,n=(g.index||g.attributes.position).count;
   const k=o.isSkinnedMesh?'skin':o.isInstancedMesh?'instances':g.attributes.position.usage===T.DynamicDrawUsage?'dynamic':'other';
   const item=parts[k]??={calls:0,triangles:0,max:0};
   const count=Math.floor(Math.min(n,g.drawRange.count)/3)*(o.isInstancedMesh?o.count:1);
   item.calls++;item.triangles+=count;item.max=Math.max(item.max,count);
  }
  return {serial,fallback,fixed:still.size,live:Math.max(0,moving.children.length-1),shelter:globalThis.VerveRoofLight?.report(),parts};
 }
 return {draw,report};
})();
