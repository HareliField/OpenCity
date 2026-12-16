/* Reuse opaque shading between sun updates at a stationary High camera.
 * The foreground and every depth sample still use the current geometry.
 * The mirror and sun cameras always see the original materials and scene. */
globalThis.StreetLayer=(()=>{
 const T=THREE;
 if(!globalThis.CityView?.full||T.REVISION!=='128')return null;
 const priorView=new T.Matrix4(),priorLens=new T.Matrix4(),lights=[],moving=new Set();
 let owner=null,stored=null,panel=null,viewMask=-1,completed=false;
 let since=-1,last=-1,capturing=false,broken=false,wet=false,environment=null;
 const staticRows=[],liveRows=[],kept=[],members=new Set();
 let count=0,reuses=0,copies=0;
 const depth=[],safe=new WeakMap(),volatile=new WeakSet();
 function clear(){
  count=0;kept.length=0;since=-1;lights.length=0;members.clear();environment=null;
  moving.clear();staticRows.length=liveRows.length=0;
 }
 function dispose(){
  clear();
  stored?.dispose();panel?.geometry.dispose();panel?.material.dispose();
  for(const m of depth)m?.dispose();
  stored=panel=owner=null;depth.length=0;last=-1;
 }
 function init(rt){
  owner=rt;
  const release=()=>{rt.removeEventListener('dispose',release);if(owner===rt)dispose();};
  rt.addEventListener('dispose',release);
  stored=new T.WebGLRenderTarget(rt.width,rt.height,{type:T.HalfFloatType,
   depthBuffer:false,stencilBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
  const cover=new T.ShaderMaterial({
   uniforms:{prior:{value:stored.texture}},
   vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'uniform sampler2D prior;void main(){gl_FragColor=texelFetch(prior,ivec2(gl_FragCoord.xy),0);}',
   depthTest:false,depthWrite:false,blending:T.NoBlending
  });
  panel=new T.Mesh(new T.PlaneGeometry(2,2),cover);
  panel.frustumCulled=false;panel.name='Street colour';
 }
 function depthOnly(row){
  const o=row.object,side=row.material.side;
  const k=side+(o.isInstancedMesh?o.instanceColor?6:3:0);
  return depth[k]??=new T.ShaderMaterial({
   vertexShader:'void main(){vec3 transformed=position;\n#include <project_vertex>\n}',
   fragmentShader:'void main(){gl_FragColor=vec4(0.);}',
   side,colorWrite:false,depthTest:true,depthWrite:true,blending:T.NoBlending
  });
 }
 function movers(){
  moving.clear();
  if(typeof cars!=='undefined')for(const a of cars)moving.add(a.mesh);
  if(typeof player!=='undefined'&&player?.c)moving.add(player.c.root);
  if(typeof peds!=='undefined')for(const pool of [peds,cops,gang,guards,departmentPeople])
   for(const a of pool)if(a.c)moving.add(a.c.root);
  for(const s of globalThis.ShopShifts?.records||[])if(s.live?.actor?.root)moving.add(s.live.actor.root);
  if(typeof REFL!=='undefined')for(const o of REFL.hide)moving.add(o);
 }
 function allowed(o,m){
  if(typeof sky!=='undefined'&&o===sky)return true;
  if(volatile.has(o)||!o.isMesh||o.isSkinnedMesh||o.morphTargetInfluences||o.children.length||o.customDepthMaterial||
     o.geometry.attributes.position?.usage!==T.StaticDrawUsage||Array.isArray(o.material))return false;
  if(o.isInstancedMesh&&o.instanceMatrix.usage!==T.StaticDrawUsage)return false;
  if(o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||m.premultipliedAlpha||m.clippingPlanes?.length)return false;
  if(!m.isMeshStandardMaterial||m.transparent||m.alphaTest||!m.colorWrite||!m.depthTest||!m.depthWrite||
     m.depthFunc!==T.LessEqualDepth||m.stencilWrite||m.displacementMap||m.polygonOffset||
     m.userData?.planarWater||m.userData?.wet&&wet)return false;
  // Cover only the standard rigid vertex path. Animated surfaces, cutouts,
  // displaced pavement and screen-space coatings need their own depth.
  if(!safe.has(m))safe.set(m,!/discard|gl_Position|begin_vertex|transformed\s*[.+=*/-]|gl_FragDepth|uGust|uDrift/.test(String(m.onBeforeCompile)));
  if(!safe.get(m))return false;
  for(let q=o;q;q=q.parent)if(moving.has(q)||q.isBone||q.userData?.personId||q.userData?.displaced)return false;
  return true;
 }
 function stampLights(world,read){
  let i=0;
  for(const o of world.children){
   if(!o.visible||!o.intensity||!(o.isPointLight||o.isSpotLight))continue;
   const c=o.color,p=o.position;
   if(read){
    const s=lights[i];
    if(!s||s.o!==o||!s.p.equals(p)||!s.c.equals(c)||s.intensity!==o.intensity||s.distance!==o.distance||
      o.isSpotLight&&!s.target.equals(o.target.position))return false;
   }else{
    const s=lights[i]??={p:new T.Vector3(),c:new T.Color(),target:new T.Vector3()};
    s.o=o;s.p.copy(p);s.c.copy(c);s.intensity=o.intensity;s.distance=o.distance;
    if(o.isSpotLight)s.target.copy(o.target.position);
   }
   i++;
  }
  if(read)return lights.length===i;
  lights.length=i;return true;
 }
 function store(item){
  const o=item.object,m=item.material;
  const row=kept[count]??={matrix:new T.Matrix4(),colour:new T.Color(),emission:new T.Color()};
  count++;row.o=o;row.m=m;row.matrix.copy(o.matrixWorld);
  row.version=m.version;row.map=m.map;row.upload=m.map?.version;
  row.rough=m.roughness;row.metal=m.metalness;row.layers=o.layers.mask;row.n=o.count;
  if(m.color)row.colour.copy(m.color);
  if(m.emissive)row.emission.copy(m.emissive);
  row.power=m.emissiveIntensity;
  row.positions=o.geometry.attributes.position;row.vertices=row.positions.version;
  row.instances=o.instanceMatrix?.version;row.tints=o.instanceColor?.version;
  members.add(o);
 }
 function stable(world){
  let valid=true;
  for(let i=0;i<count;i++){
   const s=kept[i],o=s.o,m=s.m;
   if(!o.parent||o.geometry.attributes.position!==s.positions||s.vertices!==s.positions.version||
      o.instanceMatrix?.version!==s.instances||s.tints!==o.instanceColor?.version||o.material!==m||m.version!==s.version||!s.matrix.equals(o.matrixWorld)||
      s.rough!==m.roughness||s.metal!==m.metalness||s.layers!==o.layers.mask||s.n!==o.count||
      s.map!==m.map||s.upload!==m.map?.version||m.color&&!s.colour.equals(m.color)||
      m.emissive&&(!s.emission.equals(m.emissive)||m.emissiveIntensity!==s.power)||!m.visible){
    valid=false;volatile.add(o);continue;
   }
   let parent=o;
   while(parent&&parent!==world&&parent.visible)parent=parent.parent;
   if(parent!==world){valid=false;volatile.add(o);}
  }
  return valid;
 }
 function group(list){
  const rows=list.opaque;
  staticRows.length=liveRows.length=0;
  let marker;
  if(capturing){members.clear();count=0;movers();}
  for(const row of rows){
   const o=row.object;
   if(o===panel){marker=row;continue;}
   if(capturing){
    if(allowed(o,row.material)){store(row);staticRows.push(row);}
    else liveRows.push(row);
   }else if(members.has(o)){
    if(typeof sky!=='undefined'&&o===sky)continue;
    row.material=depthOnly(row);staticRows.push(row);
   }else liveRows.push(row);
  }
  if(!marker){broken=true;clear();return;}
  if(capturing)kept.length=count;
  let j=0;
  if(!capturing)rows[j++]=marker;
  for(const row of staticRows)rows[j++]=row;
  if(capturing)rows[j++]=marker;
  for(const row of liveRows)rows[j++]=row;
  rows.length=j;
 }
 function draw(r,world,c,rt,t){
  if(owner&&owner!==rt)dispose();
  if(broken||!rt?.isWebGLMultisampleRenderTarget||rt.samples!==4||rt.texture.type!==T.HalfFloatType||
     rt.texture.internalFormat||!r.autoClear||!r.sortObjects||r.localClippingEnabled||world.overrideMaterial||world.background||
     !r.capabilities?.isWebGL2||t<=0||t<=last||QUALITY.level!==2||!(c.layers.mask&1)||
     (typeof weather!=='undefined'&&weather.flash>.0001)){
   clear();last=-1;return false;
  }
  const movingEye=last<0||t-last>.16||viewMask!==c.layers.mask||!priorView.equals(c.matrixWorldInverse)||!priorLens.equals(c.projectionMatrix);
  last=t;
  if(movingEye){
   priorView.copy(c.matrixWorldInverse);priorLens.copy(c.projectionMatrix);viewMask=c.layers.mask;clear();return false;
  }
  if(!stored)init(rt);
  const list=r.renderLists.get(world,0),sort=list.sort,prior=r.getRenderTarget();
  if(!sort||!r.properties?.get)return false;
  const gl=r.getContext();
  try{
   if(!r.properties.get(stored).__webglFramebuffer){
    r.setRenderTarget(stored);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
     broken=true;dispose();return false;
    }
   }
   r.setRenderTarget(rt);
   const read=r.properties.get(rt).__webglMultisampledFramebuffer,write=r.properties.get(stored).__webglFramebuffer;
   if(!read||!write){broken=true;dispose();return false;}
   const surfaceWet=typeof climateUniforms!=='undefined'&&
    (climateUniforms.uWetness.value>0||climateUniforms.uSnowCover.value>0);
   capturing=since<0||r.shadowMap.needsUpdate||t-since>=.105||wet!==surfaceWet||
    environment!==world.environment||!stampLights(world,true)||!stable(world);
   wet=surfaceWet;environment=world.environment;
   completed=false;
   if(capturing)stampLights(world,false);
   // The marker separates opaque street colours from the live pass.
   // A zero-length marker still receives onBeforeRender in r128. Copy
   // only HDR colour. An actual depth draw keeps all four samples on
   // the following frame, including occlusion around moving figures.
   panel.geometry.setDrawRange(0,capturing?0:6);
   panel.onBeforeRender=()=>{
    if(!capturing)return;
    try{
     gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,write);
     const w=rt.width,h=rt.height;
     gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
     completed=true;
    }finally{gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,read);}
   };
   // r128 sorts once before its shadow draw. Edit only this eye's list.
   // Objects and their real materials still drive the shadow and mirrors.
   list.sort=function(...args){sort.apply(this,args);group(this);};
   world.children.push(panel);
   // Keep the previous frame invalid until this draw completes.
   if(capturing)since=-1;
   r.render(world,c);
   if(capturing){since=completed?t:-1;copies++;}
   else reuses++;
   return true;
  }finally{
   list.sort=sort;
   if(world.children.at(-1)===panel)world.children.pop();
   else{
    const i=world.children.indexOf(panel);if(i>=0)world.children.splice(i,1);
   }
   staticRows.length=liveRows.length=0;
   moving.clear();
   r.setRenderTarget(prior);
  }
 }
 function report(){return {reuses,copies,count,broken};}
 return {draw,dispose,report};
})();
