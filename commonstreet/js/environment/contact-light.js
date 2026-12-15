/* Reconstruct from the current eye's opaque depth. A few short occluders
 * close to a surface matter more than a large or distant silhouette. Sampling
 * a second, smaller image keeps this independent of the geometry count. */
globalThis.ContactLight=(()=>{
 // Keep the full street kernel for distant surfaces. From less than a
 // metre away it was sampling a neighbouring fixture on every small
 // change of slope. Use a shorter world-space falloff and search radius
 // together, without a new pass or any extra depth taps.
 const url=globalThis.location;
 const local=url&&['localhost','127.0.0.1','[::1]'].includes(url.hostname);
 const params=local&&new URLSearchParams(url.search);
 const closeStudy=local&&(params.get('contact')==='review'||
  (!params.has('contact')&&params.get('supply')==='review'));
 function ambient(taps){
  return `uniform sampler2D sceneDepth;
  uniform mat4 inverseProjection;
  uniform vec2 projScale, texel;
  varying vec2 vUv;
  vec3 positionAt(vec2 uv){
   vec2 q=(floor(uv/texel)+.5)*texel;
   // Main depth is perspective. Reconstruct the projected ray with
   // the nonzero coefficients, including an off-axis principal point.
   float d=texture2D(sceneDepth,q).r*2.-1.;
   float w=inverseProjection[2].w*d+inverseProjection[3].w;
   vec2 scale=vec2(inverseProjection[0].x,inverseProjection[1].y);
   return vec3((q*2.-1.)*scale+inverseProjection[3].xy,inverseProjection[3].z)/w;
  }
  void main(){
   // Round once before sampling adjacent pixels. Exact half-texel ties at
   // certain target ratios otherwise produce a seam down a flat street.
   vec2 center=(floor(vUv/texel)+.5)*texel;
   vec3 p=positionAt(center);
   float z=-p.z;
   if(z>64.){gl_FragColor=vec4(1.,min(z,120.),0.,1.);return;}
   // Select the slope facing the same surface on either side of a depth edge.
   vec2 dx=vec2(texel.x,0.),dy=vec2(0.,texel.y);
   vec3 a=positionAt(center+dx)-p,b=p-positionAt(center-dx);
   vec3 c=positionAt(center+dy)-p,d=p-positionAt(center-dy);
   vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d)+vec3(0.,0.,1e-10));
   float angle=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   vec2 dir=vec2(cos(angle),sin(angle));
   ${closeStudy?'float radius=mix(clamp(.16*z,.068,.90),.90,smoothstep(1.,4.,z));':'const float radius=.90;'}
   vec2 reach=radius*projScale/max(.12,z);
   float total=0.;
   for(int i=0;i<${taps};i++){
    float f=(float(i)+.5)/${taps}.;
    vec2 uv=center+dir*(.014+.986*f*f)*reach;
    vec3 v=positionAt(clamp(uv,texel,1.-texel))-p;
    float l=length(v);
    float horizon=max(0.,(dot(v,n)-.0011)/max(.001,l)-.067);
    total+=horizon*(1.-smoothstep(radius/15.,radius,l));
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
   }
   float fade=1.-smoothstep(30.,64.,z);
   gl_FragColor=vec4(max(.18,exp(-fade*total*7.4/${taps}.)),z,0.,1.);
  }`;
 }
 // Use the depth from the original pixel to reject the far side of an edge.
 // Blend across compatible neighbours to keep half-size noise off flat walls.
 const resolve=`
 uniform vec2 imageTexel;
 uniform float edgeBlend;
 float sampleAO(){
  if(aoOn<.5)return 1.;
  float raw=texture2D(depthMap,vUv).r,z=nearFar.x*nearFar.y/(nearFar.y-raw*(nearFar.y-nearFar.x));
  if(z>64.)return 1.;
  vec2 base=(floor(vUv/aoTexel)+.5)*aoTexel;
  vec2 d=(base-vUv)/aoTexel;
  vec3 ax=d.x+vec3(-1.,0.,1.),ay=d.y+vec3(-1.,0.,1.);
  vec3 wx=exp(-.78*ax*ax),wy=exp(-.78*ay*ay);
  float slope=144./max(z,1.);
  float value=0.,weight=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
   vec2 q=base+vec2(float(x),float(y))*aoTexel;
   vec2 result=texture2D(aoMap,q).rg;
   float w=wx[x+1]*wy[y+1]/(1.+abs(result.g-z)*slope);
   value+=result.r*w;
   weight+=w;
  }
  return value/max(.00001,weight);
 }
 // Reduce single-pixel stair steps on unmultisampled streets. Follow the
 // dominant local edge. Keep low-contrast texture, lettering and detail.
 float lightAt(vec2 uv){return dot(texture2D(t,uv).rgb,vec3(.25,.66,.09));}
 vec3 resolvedPixel(){
  vec3 center=texture2D(t,vUv).rgb;
  if(edgeBlend<.5)return center;
  vec2 d=imageTexel*.68;
  float a=lightAt(vUv-d),b=lightAt(vUv+vec2(d.x,-d.y));
  float c=lightAt(vUv+vec2(-d.x,d.y)),e=lightAt(vUv+d);
  float lo=min(min(a,b),min(c,e)),hi=max(max(a,b),max(c,e));
  if(hi-lo<max(.021,hi*.16))return center;
  vec2 along=vec2(a+b-c-e,c+a-b-e);
  along.y=-along.y;
  along/=max(.001,max(abs(along.x),abs(along.y)));
  vec2 du=along*imageTexel*.82;
  vec3 neighbour=.5*(texture2D(t,vUv-du).rgb+texture2D(t,vUv+du).rgb);
  return mix(center,neighbour,.54);
 }`;
 // Keep the fixed pool of lights so a switch never changes the compiled
 // light count. A zero-power source has no direct term. A positive falloff
 // exponent and a finite cutoff also give exactly zero outside the radius.
 function guardLamps(chunks){
  let source=chunks.lights_fragment_begin;
  if(!source||source.includes('withinLamp'))return;
  for(const name of ['Point','Spot']){
   const light=name.toLowerCase()+'Light';
   const call='get'+name+'DirectLightIrradiance( '+light+', geometry, directLight );';
   const direct='RE_Direct( directLight, geometry, material, reflectedLight );';
   const i=source.indexOf(call),j=source.indexOf(direct,i);
   if(i<0||j<0)continue;
   source=source.slice(0,i)+`if(any(notEqual(${light}.color,vec3(0.)))){
    vec3 withinLamp=${light}.position-geometry.position;
    if(${light}.distance<=0.||${light}.decay<=0.||dot(withinLamp,withinLamp)<${light}.distance*${light}.distance){
     `+source.slice(i,j)+`if(directLight.visible){${direct}}
    }
   }`+source.slice(j+direct.length);
  }
  chunks.lights_fragment_begin=source;
 }
 return {ambient,resolve,guardLamps};
})();
