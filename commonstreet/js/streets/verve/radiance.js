/* The review street has one environment atlas. Three r128 packs it as
 * RGBE in a nearest-filtered byte texture. Decode once at load into the
 * exact same 768² texels, keeping the mip layout and dynamic sky light.
 * Hardware now interpolates linear radiance in one fetch instead of
 * decoding four individual RGBE samples at every roughness level. */
globalThis.VerveRadiance=(()=>{
 const atlasOnly=!globalThis.VerveSite&&typeof linearSkyDistrict==='function'&&linearSkyDistrict();
 if(!atlasOnly&&(!globalThis.VerveSite||qp.get('probe')==='packed'))return null;
 const T=THREE;
 let converted=false,table=null,film=null,regenerate=null,pores;
 function chunk(original){
  const a=original.indexOf('vec2 f = fract( uv );'),b=original.indexOf('if ( face > 2.0 )',a);
  const c=original.indexOf('vec3 tl = envMapTexelToLinear(',b),d=original.indexOf('}',c);
  if(a<0||b<=a||c<=b||d<=c)return null;
  return original.slice(0,a)+'uv += 0.5;\n\t\t'+original.slice(b,c)+
   'return texture2D( envMap, uv ).rgb;\n\t'+original.slice(d);
 }
 // r128 stores all seven roughness levels above 0.21 as 16 × 16
 // faces. Their coordinates differ only by 32 atlas rows. Derive this
 // location once, including r128's face tie-breaks. A glossy reflection
 // continues down the variable-size levels. Nothing is downsampled.
 function roughProbe(shader){
  const header='vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {';
  if(!shader.includes(header)||!shader.includes('cubeUV_maxTileSize 256.0')||
    !shader.includes('cubeUV_minTileSize 16.0'))return shader;
  return shader.replace(header,header+`
   if (roughness >= .21) {
    vec3 p=sampleDir,weight=abs(p);
    vec2 face;
    vec2 uv;
    if(weight.y>=max(weight.x,weight.z)){
     face=vec2(1.,p.y>0.?0.:1.);
     uv=vec2(-p.x,p.y>0.?-p.z:p.z)/weight.y;
    }else if(weight.x>weight.z){
     face=vec2(0.,p.x>0.?0.:1.);
     uv=vec2(p.x>0.?p.z:-p.z,p.y)/weight.x;
    }else{
     face=vec2(2.,p.z>0.?0.:1.);
     uv=vec2(p.z>0.?-p.x:p.x,p.y)/weight.z;
    }
    float level=roughness>=.8?(1.-roughness)*5.-2.:
     roughness>=.4?(.8-roughness)*7.5-1.:
     (.4-roughness)*(1./.095)+2.;
    float lo=floor(level);
    vec2 at=vec2(672.,512.+(4.-lo)*32.)+face*16.+8.+7.5*uv;
    vec3 base=texture2D(envMap,at/768.).rgb;
    if(level==lo)return vec4(base,1.);
    vec3 nextLevel=texture2D(envMap,(at-vec2(0.,32.))/768.).rgb;
    return vec4(mix(base,nextLevel,level-lo),1.);
   }
  `);
 }
 function lampLoop(original){
  // r128 normally duplicates the entire physical BRDF for each point
  // lamp, even the inactive lights in the city's fixed pool. Use one
  // shared loop body for unshadowed points. Sampler arrays for spot and
  // point shadows still require compile-time indices in this WebGL build.
  const a=original.indexOf('#pragma unroll_loop_start'),b=original.indexOf('#pragma unroll_loop_end',a);
  if(a<0||b<=a||!original.slice(a,b).includes('NUM_POINT_LIGHTS'))return original;
  return original.slice(0,a)+`#if NUM_POINT_LIGHT_SHADOWS == 0
   for(int k=0;k<NUM_POINT_LIGHTS;k++){
    pointLight=pointLights[k];
    if(all(equal(pointLight.color,vec3(0.))))continue;
    vec3 deltaToBulb=pointLight.position-geometry.position;
    if(pointLight.decay>0.&&pointLight.distance>0.&&
     dot(deltaToBulb,deltaToBulb)>=pointLight.distance*pointLight.distance)continue;
    getPointDirectLightIrradiance(pointLight,geometry,directLight);
    if(directLight.visible){RE_Direct(directLight,geometry,material,reflectedLight);}
   }
   #else
   `+original.slice(a,b)+'#pragma unroll_loop_end\n #endif\n'+original.slice(b+'#pragma unroll_loop_end'.length);
 }
 function linear(source,renderer){
  if(regenerate)return regenerate(source);
  const shader=chunk(T.ShaderChunk.cube_uv_reflection_fragment);
  if(!POST||!shader||converted||source.texture.mapping!==T.CubeUVReflectionMapping||
     source.texture.encoding!==T.RGBEEncoding)return source.texture;
  if(atlasOnly&&(T.REVISION!=='128'||source.width!==768||source.height!==768))return source.texture;
  const rt=new T.WebGLRenderTarget(source.width,source.height,{minFilter:T.LinearFilter,
   magFilter:T.LinearFilter,type:T.HalfFloatType,depthBuffer:false,stencilBuffer:false});
  const mat=fsq(`uniform sampler2D radiance;
   varying vec2 vUv;
   void main(){
    vec4 texel=texture2D(radiance,vUv);
    gl_FragColor=vec4(texel.rgb*exp2(texel.a*255.-128.),1.);
   }`,{radiance:{value:source.texture}});
  const last=renderer.getRenderTarget(),prior=PP.quad.material;
  try{
   if(atlasOnly){
    renderer.setRenderTarget(rt);
    const gl=renderer.getContext();
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)
     throw Error('Incomplete linear sky target');
   }
   pass(mat,rt);
   rt.texture.name=(atlasOnly||'Verve')+' • linear sky atlas';
   rt.texture.mapping=source.texture.mapping;
   if(atlasOnly){
    // Keep the original material light loops, mip selection and weather.
    T.ShaderChunk.cube_uv_reflection_fragment=shader;
   }else{
    T.ShaderChunk.cube_uv_reflection_fragment=qp.get('rough')==='full'?shader:roughProbe(shader);
    if(qp.get('lamps')!=='separate'){
     T.ShaderChunk.lights_fragment_begin=lampLoop(T.ShaderChunk.lights_fragment_begin);
    }
    if(typeof skyMat!=='undefined')noise(skyMat);
    if(qp.get('filmMap')!=='0')film=bakePores();
   }
   if(globalThis.CompactCity){
    // Repaint the original targets, keeping uniforms and shader chunks
    // stable. Never pass packed RGBE through an already-linear sampler.
    regenerate=input=>{
     const prior=PP.quad.material,last=renderer.getRenderTarget();
     try{
      mat.uniforms.radiance.value=input.texture;
      pass(mat,rt);
      if(film)film=bakePores();
      return rt.texture
     }finally{
      renderer.setRenderTarget(last);PP.quad.material=prior;
      mat.uniforms.radiance.value=null;input.dispose();mat.dispose()
     }
    };
    mat.uniforms.radiance.value=null;
   }
   converted=true;source.dispose();
   return rt.texture;
  }catch(error){
   if(!atlasOnly||converted)throw error;
   rt.dispose();console.warn('Using packed '+atlasOnly+' sky atlas',error);
   return source.texture;
  }finally{renderer.setRenderTarget(last);PP.quad.material=prior;mat.dispose();}
 }
 // Mirror hash21's 32-bit operations, including the periodic lattice.
 // The four corners still have their original smooth interpolation.
 function lattice(){
  const f=Math.fround,fract=x=>f(x-Math.floor(x));
  const data=new Uint8Array(251*257);
  for(let z=0;z<257;z++)for(let x=0;x<251;x++){
   const a=fract(f(x*f(.10317))),b=fract(f(z*f(.11369)));
   const dot=f(f(a*f(a+f(45.32)))+f(b*f(b+f(45.32))));
   data[z*251+x]=Math.round(255*fract(f(f(a+dot)*f(b+dot))));
  }
  const tex=new T.DataTexture(data,251,257,T.RedFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex;
 }
 // The topography controlling rain, separate from snow/water amounts
 // and moving marks. Store only low spatial frequencies. A 31 mm texel
 // resolves even the pavement channels, with fine grain still evaluated
 // at its original resolution. Outside both shop rows use ordinary noise.
 function bakePores(){
  const rt=pores??=new T.WebGLRenderTarget(1024,2048,{depthBuffer:false,stencilBuffer:false,
   magFilter:T.LinearFilter,minFilter:T.LinearFilter});
  const m=fsq(`varying vec2 vUv;
   ${WETCODE}
   void main(){
    vec2 p=vUv*vec2(32.,64.)+vec2(240.,320.);
    vec2 grid=abs(mod(p+32.,64.)-32.);
    vec2 tangent=grid.x<grid.y?p.yx:p;
    float big=fbm2(p*.06);
    float pool=fbm2(tangent*vec2(.18,.39)+big*2.1)+big*.19;
    pool+=.026*vnoise(tangent*vec2(1.6,3.4));
    float ridges=vnoise(tangent*vec2(1.15,5.8));
    gl_FragColor=vec4(big,pool/1.25,ridges,1.);
   }`,{});
  noise(m);pass(m,rt);m.dispose();rt.texture.name='Verve • moisture basins';
  return rt.texture;
 }
 function moisture(sh,opt){
  if(!film)return;
  const original=sh.fragmentShader;
  const a=original.indexOf('float big=',original.indexOf('#include <roughnessmap_fragment>'));
  const b=original.indexOf('float grain=',a),c=original.indexOf('float pool=fbm2(',b),d=original.indexOf('exposed=step(coverHeight(',c);
  if(a<0||b<a||c<b||d<c)return;
  const before=original.slice(0,a).replace('#include <common>','#include <common>\nuniform sampler2D verveBasins;');
  const middle=original.slice(b,c).replace('big=fbm2(vWP.xz*.06);','big=onSite?basinField.r:fbm2(vWP.xz*.06);');
  const weather=original.slice(d).replace('aggregateRidges=vnoise(tangent*vec2(1.15,5.8));',
   'aggregateRidges=onSite?basinField.b:vnoise(tangent*vec2(1.15,5.8));');
  sh.uniforms.verveBasins={value:film};
  sh.fragmentShader=before+`
    vec2 atBasin=(vWP.xz-vec2(240.,320.))/vec2(32.,64.);
    bool onSite=max(abs(atBasin.x-.5),abs(atBasin.y-.5))<.499;
    vec3 basinField=texture2D(verveBasins,atBasin).rgb;
    float big=${opt.tint?'onSite?basinField.r:fbm2(vWP.xz*.06)':'.5'};
    `+middle+`
    float pool=basinField.g*1.25+gutter*.15;
    if(!onSite){
     pool=fbm2(tangent*vec2(.18,.39)+big*2.1)+big*.19+gutter*.15;
     pool+=.026*vnoise(tangent*vec2(1.6,3.4));
    }
    `+weather;
 }
 function noise(sh){
  if(atlasOnly||!GL2||qp.get('octaves')==='math')return;
  const s=sh.fragmentShader,a=s.indexOf('float vnoise(vec2 p){'),b=s.indexOf('float fbm2(vec2 p)',a);
  if(a<0||b<=a)return;
  table??=lattice();
  sh.uniforms.verveLattice={value:table};
  sh.fragmentShader=s.slice(0,a)+`
   uniform sampler2D verveLattice;
   float vnoise(vec2 p){
    vec2 u=fract(p);
    return texture2D(verveLattice,(floor(p)+u*u*(3.-2.*u)+.5)/vec2(251.,257.)).r;
   }
  `+s.slice(b);
 }
 return {linear,chunk,roughProbe,noise,lattice,lampLoop,moisture,report:()=>({linear:converted,lattice:!!table,basins:!!film})};
})();
