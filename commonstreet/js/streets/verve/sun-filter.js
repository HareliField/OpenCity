/* Keep r128's nearest depth atlas for ordinary materials and inspection.
 * For eligible WebGL2 materials, the same pass also records depth as a
 * hardware comparison texture. Factor the 16 comparison weights of the
 * existing soft-shadow filter into four bilinear comparisons. */
globalThis.VerveSunFilter=(()=>{
 if(!globalThis.VerveSite||qp.get('pcf')==='packed'||typeof GL2==='undefined'||!GL2)return null;
 const T=THREE;
 const source=`
 #if defined(VERVE_COMPARE) && defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS == 1
  uniform highp sampler2DShadow verveSunDepth;
  float verveShadow(vec2 size,float bias,vec4 shadow){
   vec3 pos=shadow.xyz/shadow.w;
   pos.z+=bias;
   if(any(lessThan(pos.xy,vec2(0.)))||any(greaterThan(pos.xy,vec2(1.)))||pos.z>1.)return 1.;
   vec2 texel=1./size;
   vec2 f=fract(pos.xy*size+.5);
   vec2 p=pos.xy-f*texel;
   vec2 a=2.-f,b=1.+f;
   vec2 lo=p-texel*(1.-f)/a,hi=p+texel*(1.+f/b);
   float top=texture(verveSunDepth,vec3(lo.xy,pos.z))*a.x+
    texture(verveSunDepth,vec3(hi.x,lo.y,pos.z))*b.x;
   float bottom=texture(verveSunDepth,vec3(lo.x,hi.y,pos.z))*a.x+
    texture(verveSunDepth,vec3(hi.xy,pos.z))*b.x;
   return (top*a.y+bottom*b.y)/9.;
  }
 #endif
 `;
 const code=T.ShaderChunk.lights_fragment_begin;
 const line=code.split('\n').find(s=>s.includes('getShadow( directionalShadowMap[ i ]'));
 if(!line)return null;
 const filtered=line.replace(/getShadow\( directionalShadowMap\[ i \].+?vDirectionalShadowCoord\[ i \] \)/,
  'verveShadow(directionalLightShadow.shadowMapSize,directionalLightShadow.shadowBias,vDirectionalShadowCoord[ i ])');
 if(filtered===line)return null;
 T.ShaderChunk.lights_fragment_begin=code.replace(line,
  '#if defined(VERVE_COMPARE) && NUM_DIR_LIGHT_SHADOWS == 1\n'+filtered+'\n#else\n'+line+'\n#endif');
 T.ShaderChunk.shadowmap_pars_fragment+=source;
 const depth={value:null},seen=new WeakSet();
 let count=0,last=null;
 function bind(m){
  if(!m?.isMeshStandardMaterial||seen.has(m))return;
  seen.add(m);count++;
  const prev=m.onBuild;
  m.defines={...m.defines,VERVE_COMPARE:1};
  m.onBuild=function(shader,r){
   prev?.call(this,shader,r);
   shader.uniforms.verveSunDepth=depth;
  };
  m.needsUpdate=true;
 }
 function prime(r,world,light){
  const sh=light.shadow;
  if(last&&last===sh.map)return;
  const api=r.getContext(),before=r.getRenderTarget();
  const {x:w,y:h}=sh.mapSize;
  const rt=new T.WebGLRenderTarget(w,h,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:true,stencilBuffer:false});
  const tex=new T.DepthTexture(w,h,T.UnsignedIntType);
  tex.minFilter=tex.magFilter=T.LinearFilter;
  rt.depthTexture=tex;
  r.setRenderTarget(rt);
  try{
   const handle=r.properties.get(tex).__webglTexture;
   if(!handle)throw Error('Unavailable comparison depth');
   const prior=api.getParameter(api.TEXTURE_BINDING_2D);
   api.bindTexture(api.TEXTURE_2D,handle);
   api.texParameteri(api.TEXTURE_2D,api.TEXTURE_COMPARE_MODE,api.COMPARE_REF_TO_TEXTURE);
   api.texParameteri(api.TEXTURE_2D,api.TEXTURE_COMPARE_FUNC,api.LEQUAL);
   api.bindTexture(api.TEXTURE_2D,prior);
   r.clear();
  }finally{r.setRenderTarget(before);}
  sh.map?.dispose();last=sh.map=rt;depth.value=tex;
  world.traverse(o=>{
   if(Array.isArray(o.material))o.material.forEach(bind);else bind(o.material);
  });
 }
 return {prime,bind,count:()=>count};
})();
