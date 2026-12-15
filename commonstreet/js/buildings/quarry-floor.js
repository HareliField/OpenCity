/* Near the market and laundry, the old tile includes a piece of an
 * entrance mat. Separate the clay from the setting bed and index the tile
 * joints in physical space so the stair and shaft cuts share one grid. */
globalThis.QuarryFloor=(()=>{
 const here=globalThis.location;
 if(!here||!['localhost','127.0.0.1','[::1]'].includes(here.hostname))return null;
 const q=new URLSearchParams(here.search),district=q.get('district');
 const market=district==='water'&&q.get('supply')==='review';
 const laundry=district==='verve'&&q.get('revision')==='street'&&
  q.get('laundry')==='trial'&&q.get('ida')==='review';
 if(!market&&!laundry||q.get('tile')==='off'||typeof GL2==='undefined'||!GL2)return null;
 const T=THREE;
 // A missing colour map should leave usable daylight and the same grout
 // dimensions. Only the two eligible scenes allocate this texture.
 const pixels=document.createElement('canvas');pixels.width=pixels.height=2;
 const g=pixels.getContext('2d');g.fillStyle='#a16541';g.fillRect(0,0,2,2);
 const map=new T.Texture(pixels);
 map.encoding=T.sRGBEncoding;map.anisotropy=4;map.needsUpdate=true;
 new T.ImageLoader().load('tex/tideline-clay.jpg',image=>{
  map.image=image;map.needsUpdate=true;
 },undefined,()=>console.warn('Quarry floor using solid glaze'));
 const pitch=market?.36:.30;
 const tile=new T.MeshStandardMaterial({map,roughness:market?.68:.51,envMapIntensity:market?.32:.48});
 tile.name=market?'Tideline fired clay':'Wash House pale glaze';
 tile.customProgramCacheKey=()=>market?'tideline-clay':'wash-house-glaze';
 tile.onBeforeCompile=sh=>{
  // roomLightMaterial also patches project_vertex and keeps the original
  // room field, light overrides and power response on these materials.
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 clayPosition;')
   .replace('#include <project_vertex>','#include <project_vertex>\nclayPosition=(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 clayPosition;')
   .replace('#include <map_fragment>',`
    const float tileWidth=${pitch.toFixed(2)};
    vec2 metres=clayPosition.xz;
    vec2 course=(metres-${market?'vec2(352.,373.)':'vec2(244.,367.3)'})/tileWidth;
    vec2 sector=floor(course),face=fract(course)-.5;
    vec3 key=fract(sector.xyx*vec3(.1031,.11369,.13787));
    key+=dot(key,key.yzx+31.32);
    vec3 firing=fract((key.xxy+key.yzz)*key.zyx);
    vec2 area=metres/1.55;
    vec2 inside=vec2(.02)+firing.xy*.71+(face+.5)*(tileWidth/1.55);
    // No derivative across a random atlas jump. A neighbouring square
    // can come from the other end of the scan at the same mip level.
    vec3 clay=mapTexelToLinear(textureGrad(map,inside,dFdx(area),dFdy(area))).rgb;
    vec2 gap=(.5-abs(face))*tileWidth;
    vec2 footprint=max(vec2(.00045),.5*fwidth(metres));
    const float joint=.0023;
    vec2 line=clamp((joint+footprint-gap)/(2.*footprint),0.,1.);
    line=min(line,vec2(joint)/footprint);
    float mortar=max(line.x,line.y);
    float dust=dot(clay,vec3(.30,.55,.15));
    vec3 glaze=${market?'mix(clay,vec3(dust),.33)':'vec3(.428,.485,.460)*clamp(.62+1.99*dust,.68,1.4)'};
    glaze*=mix(.88,1.095,firing.z);
    vec3 grout=${market?'vec3(.102,.078,.051)':'vec3(.24,.225,.187)'};
    float onTop=1.-smoothstep(.001,.004,abs(clayPosition.y-${market?'.170':'.174'}));
    diffuseColor.rgb*=mix(0.64*glaze,mix(glaze,grout,mortar),onTop);`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+.19*mortar+.085*(firing.x-.5)+.07*(dust-.2),.35,.96);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec2 rim=smoothstep(vec2(.0004),vec2(.0026),gap)*(1.-smoothstep(vec2(.0026),vec2(.0065),gap));
    vec2 slope=sign(face)*rim*(1.-smoothstep(vec2(.001),vec2(.008),footprint));
    normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y)*(.115*onTop));`);
 };
 return {market:market?tile:null,laundry:laundry?tile:null};
})();
