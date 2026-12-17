/* A stationary reflective eye can retain the opaque distant architecture
 * in an HDR color and depth buffer. Always render the street, the people,
 * every transparent pane and the vehicle as live geometry over that depth. */
globalThis.VerveBackdrop=(()=>{
 if(!globalThis.VerveSite||!GL2||!['all','on'].includes(qp.get('backdrop')))return null;
 const primary=qp.get('backdrop')==='all';
 const T=THREE,states=new WeakMap(),eye=new T.Frustum(),projection=new T.Matrix4();
 const keep=new WeakMap(),hide=[],room=new T.Scene();
 room.autoUpdate=false;
 let hits=0,builds=0,ignored=0;
 function reset(target){
  const s=states.get(target);if(!s)return;
  s.rt?.dispose();states.delete(target);
 }
 function init(target){
  let s=states.get(target);
  if(!s){
   s={view:new T.Matrix4(),projection:new T.Matrix4(),last:-Infinity,items:[],streak:0,invalid:true};
   states.set(target,s);
   target.addEventListener('dispose',()=>reset(target));
  }
  return s;
 }
 function staticItem(o){
  const m=o.material,g=o.geometry;
  if(!g||!o.isMesh||!m?.isMeshStandardMaterial||m.transparent||!m.depthTest||!m.depthWrite||
   !m.colorWrite||m.stencilWrite||m.polygonOffset||m.wireframe||m.displacementMap||m.userData.wet||
   o.children.length||o.isSkinnedMesh||o.morphTargetInfluences||o.renderOrder||
   g.attributes.position.usage!==T.StaticDrawUsage||o.customDepthMaterial)return false;
  if(o.isInstancedMesh&&o.instanceMatrix.usage!==T.StaticDrawUsage&&
     globalThis.VerveShells?.revision(o)===undefined)return false;
  // Watch the owner's actual placement. A car or a held object may also
  // have ordinary opaque materials, but must remain on the live list.
  if(o.parent?.name==='Verve • beyond the crossings')return true;
  if(o.isInstancedMesh&&o.geometry.attributes.position.count<=36)return true;
  for(let q=o;q&&q.parent;q=q.parent){
   if(q.userData?.personId||q.isBone)return false;
   if(q.userData?.partKind||q.name==='Juniper Tailor'||q.name==='Ferris Market'||
      q.name==='Paper & Pine Books'||q.name==='Verve Nail Studio'||q.name==='Maré Coffee Co.')return true;
   if(q.userData?.dimensions&&q!==o)return true;
  }
  return !o.matrixAutoUpdate&&o.parent?.isScene&&o.userData?.displaced!==true;
 }
 function store(o){
  let a=keep.get(o);
  if(!a){a={};keep.set(o,a);}
  return a;
 }
 function gather(world,c,s){
  let count=0,old=0;
  room.fog=world.fog;room.environment=world.environment;room.children.length=0;
  const list=s.items;
  eye.setFromProjectionMatrix(projection.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
  world.traverseVisible(o=>{
   if(!o.layers.test(c.layers))return;
   if(o.isLight){room.children.push(o);return;}
   if(!staticItem(o)||o.frustumCulled&&!eye.intersectsObject(o))return;
   const g=o.geometry,m=o.material,inst=o.isInstancedMesh?o.instanceMatrix:null;
   const t=store(o);
   if(t.live)return;
   let p=list[count];
   if(!p)p=list[count]={matrix:new T.Matrix4()};
   const prior=p.owner===o&&p.g===g&&p.m===m;
   const changed=!prior||p.inst!==inst||p.revision!==inst?.version||p.tint!==o.instanceColor?.version||
    p.count!==o.count||p.index!==g.index?.version||p.from!==g.drawRange.start||p.size!==g.drawRange.count||
    p.v!==g.attributes.position.version||p.materialVersion!==m.version||!p.matrix.equals(o.matrixWorld);
   if(changed&&prior&&!p.matrix.equals(o.matrixWorld)){t.live=true;s.invalid=true;return;}
   if(changed){
    s.invalid=true;p.owner=o;p.g=g;p.m=m;p.inst=inst;p.revision=inst?.version;p.tint=o.instanceColor?.version;
    p.count=o.count;p.index=g.index?.version;p.from=g.drawRange.start;p.size=g.drawRange.count;
    p.v=g.attributes.position.version;p.materialVersion=m.version;p.matrix.copy(o.matrixWorld);
   }
   room.children.push(o);
   count++;
  });
  if(count!==list.length)s.invalid=true;
  list.length=count;
  return count;
 }
 function transfer(r,from,to){
  const gl=r.getContext(),read=r.properties.get(from).__webglFramebuffer,write=r.properties.get(to).__webglFramebuffer;
  if(!read||!write||read===write)return false;
  const {width:w,height:h}=to;
  try{
   r.state.bindFramebuffer(gl.READ_FRAMEBUFFER,read);
   gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
  }finally{r.state.bindFramebuffer(gl.READ_FRAMEBUFFER,write);}
  return true;
 }
 function draw(r,world,c,target,t,main=false){
  if(main&&!primary)return false;
  if(!r.autoClear||!r.state?.bindFramebuffer||world.overrideMaterial||target.isWebGLMultisampleRenderTarget||
    !target.depthBuffer||target.stencilBuffer||r.shadowMap.needsUpdate)return false;
  const s=init(target);
  if(!s.view.equals(c.matrixWorldInverse)||!s.projection.equals(c.projectionMatrix)){
   s.view.copy(c.matrixWorldInverse);s.projection.copy(c.projectionMatrix);s.invalid=true;
   s.streak=0;s.items.length=0;ignored++;return false;
  }
  if(s.last>=t||t-s.last>(main?.25:.8)||weather.flash>.005)s.invalid=true;
  if(gather(world,c,s)<8){s.invalid=true;room.children.length=0;ignored++;return false;}
  const old=r.getRenderTarget(),was=r.autoClear;
  try{
   if(s.invalid){
    if(!s.rt)s.rt=new T.WebGLRenderTarget(target.width,target.height,{
     type:target.texture.type,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false
    });
    if(target.depthTexture&&!s.rt.depthTexture)s.rt.depthTexture=new T.DepthTexture(target.width,target.height,target.depthTexture.type);
    s.rt.viewport.copy(target.viewport);
    r.setRenderTarget(s.rt);r.render(room,c);
    s.last=t;builds++;s.invalid=false;
   }else hits++;
   r.setRenderTarget(target);
   if(!transfer(r,s.rt,target))return false;
   for(const {owner} of s.items){owner.visible=false;hide.push(owner);}
   r.autoClear=false;r.render(world,c);
   return true;
  }catch(error){s.invalid=true;throw error;}
  finally{
   room.children.length=0;
   for(const o of hide)o.visible=true;
   hide.length=0;
   r.autoClear=was;r.setRenderTarget(old);
  }
 }
 return {draw,report:()=>({hits,builds,ignored})};
})();
