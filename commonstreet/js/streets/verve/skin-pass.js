/* Install before r128 builds its first skinned program. Patch the built-in
 * templates once, including Shade's moving depth pass. Custom shaders keep
 * the stock chunks and their boneMatX/Y/Z/W variables. No material variants,
 * alternate skeletons or frame callbacks. Reload with skinPass=off to compare. */
globalThis.VerveSkinPass=globalThis.VerveSkinPass||(()=>{
 if(!globalThis.VerveSite)return null;
 const disabled=fallback=>({report:()=>({active:false,fallback,templates:[]})});
 if(qp.get('skinPass')==='off')return disabled('off');
 if(typeof GL2==='undefined'||!GL2)return disabled('WebGL1');
 const T=THREE;
 if(T.REVISION!=='128')return disabled('Three revision');
 const templates=['basic','lambert','phong','standard','physical','toon','matcap','normal','depth','distanceRGBA'];
 // r128 allocates square, power-of-two RGBA float textures at least four
 // texels wide. Four columns per bone never cross a row. The highp scale
 // is an exact power of two for every supported width and joint index.
 const parts={
  skinning_pars_vertex:`
   uniform mat4 bindMatrix;
   uniform mat4 bindMatrixInverse;
   uniform highp sampler2D boneTexture;
   uniform int boneTextureSize;
   mat4 verveBone(int x,int y){
    return mat4(texelFetch(boneTexture,ivec2(x,y),0),
                texelFetch(boneTexture,ivec2(x+1,y),0),
                texelFetch(boneTexture,ivec2(x+2,y),0),
                texelFetch(boneTexture,ivec2(x+3,y),0));
   }`,
  skinbase_vertex:`
   ivec4 verveRow=ivec4(skinIndex*(4.0/float(boneTextureSize)));
   ivec4 verveCol=ivec4(skinIndex)*4-verveRow*boneTextureSize;
   mat4 vervePose=mat4(0.0);
   if(skinWeight.x!=0.0)vervePose+=skinWeight.x*verveBone(verveCol.x,verveRow.x);
   if(skinWeight.y!=0.0)vervePose+=skinWeight.y*verveBone(verveCol.y,verveRow.y);
   if(skinWeight.z!=0.0)vervePose+=skinWeight.z*verveBone(verveCol.z,verveRow.z);
   if(skinWeight.w!=0.0)vervePose+=skinWeight.w*verveBone(verveCol.w,verveRow.w);`,
  // Bind vectors on both sides of the weighted pose. Keep w through
  // the inverse bind even when quantized weights don't sum to one.
  skinnormal_vertex:`
   objectNormal=(bindMatrixInverse*(vervePose*(bindMatrix*vec4(objectNormal,0.0)))).xyz;
   #ifdef USE_TANGENT
    objectTangent=(bindMatrixInverse*(vervePose*(bindMatrix*vec4(objectTangent,0.0)))).xyz;
   #endif`,
  skinning_vertex:`
   transformed=(bindMatrixInverse*(vervePose*(bindMatrix*vec4(transformed,1.0)))).xyz;`
 };
 const guard='#if defined(USE_SKINNING) && defined(BONE_TEXTURE) && defined(HIGH_PRECISION) && __VERSION__ >= 300';
 const changes=[];
 for(const name of templates){
  const shader=T.ShaderLib[name];
  let source=shader?.vertexShader;
  for(const [chunk,body] of Object.entries(parts)){
   const include='#include <'+chunk+'>';
   if(!source?.includes(include))return disabled('shader layout');
   source=source.replace(include,guard+'\n'+body+'\n#else\n'+include+'\n#endif');
  }
  changes.push([shader,source]);
 }
 for(const [shader,source] of changes)shader.vertexShader=source;
 return {report:()=>({active:true,fallback:null,templates:templates.slice()})};
})();
