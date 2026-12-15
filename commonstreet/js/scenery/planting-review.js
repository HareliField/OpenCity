/* Verve sidewalk casting and Lighthouse Cove palm study. Only the existing
 * planting pass draws the trees. The terrain still supports feet and tyres. */
globalThis.PlantingReview=(()=>{
 const site=globalThis.location;
 if(!site||!['localhost','127.0.0.1','[::1]'].includes(site.hostname)||
    new URLSearchParams(site.search).get('planting')!=='review')return null;

 const seats=new WeakMap();
 // The last city lot and pier consume random numbers only in a full build.
 // Surveyed two-block layout in metres, rounded to millimetres. Keep the
 // 12 m planting stations and match by station before indexing collision.
 // The stair runs to x=1039.48 between z=832 and 846.
 const cove=[
  [1040.264,766.640,1.028],[1040.284,777.492,.902],[1040.207,787.820,.966],
  [1039.529,799.541,1.197],[1040.345,813.677,1.249],[1039.850,821.434,1.134],
  [1040.343,833.978,.984],[1040.291,845.592,1.234],[1039.898,860.857,1.221],
  [1039.895,874.741,.979]
 ];
 function alignPalm(p){
  if(globalThis.CompactFoliage){
   // Street palms need an opening on a level pavement too. Never cast
   // iron on the sand, plaza interiors, grade reserves or lawn.
   const [x,z]=p,b=x<W&&blockOf(x,z);
   if(b&&!b.omitted&&!b.park&&Math.min(x-b.x0,b.x1-x,z-b.z0,b.z1-z)<SW-1)
    fit(p,b,STREET.materials);
   return;
  }
  if(Math.abs(p[0]-1040)>.51)return;
  const slot=Math.round((p[1]-764)/12),row=cove[slot];
  if(!row||Math.abs(p[1]-764-12*slot)>3)return;
  [p[0],p[1],p[2]]=row;
  globalThis.PierReview?.planting(p);
 }
 let soil;
 function earth(){
  const mat=new THREE.MeshStandardMaterial({roughness:.96,envMapIntensity:.21});
  mat.name='Sycamore well · damp earth and grit';
  mat.customProgramCacheKey=()=>'verve-planting-earth';
  mat.onBeforeCompile=sh=>{
   const u=climateUniforms;
   Object.assign(sh.uniforms,{uCover:u.uCover,uShadedSoil:u.uShadedSoil,uWetness:u.uWetness,uSnowCover:u.uSnowCover});
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vEarth;')
    .replace('#include <project_vertex>',`#include <project_vertex>
     vEarth=(modelMatrix*vec4(transformed,1.)).xyz;`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 vEarth;
    uniform float uShadedSoil,uWetness,uSnowCover;
    ${COVER_SHADER}
    ${WETCODE}`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     vec2 soilXZ=vEarth.xz;
     float bed=fbm2(soilXZ*12.);
     float grain=vnoise(soilXZ*194.);
     float exposed=step(coverHeight(soilXZ)-.25,vEarth.y);
     float film=exposed*uWetness;
     float damp=clamp(uShadedSoil*.84+film*.33+(bed-.5)*.22,0.,1.);
     vec3 humus=mix(vec3(.041,.023,.014),vec3(.118,.066,.028),bed);
     humus*=.51+.74*grain+.62*smoothstep(.67,.89,grain);
     diffuseColor.rgb=mix(humus*(1.-.53*damp),vec3(.64,.70,.75),exposed*uSnowCover*.59);
     roughnessFactor=.98-.13*damp-film*.29*smoothstep(.38,.78,bed);`);
  };
  return mat;
 }
 // Remember the seat on the original placement, including a rejected fit.
 // Streamed ribs must never fill a rejected cut or overlie a second frame.
 function fit(tree,block,materials){
  const [x,z,size,type]=tree;
  if(!globalThis.CompactFoliage&&(Math.abs(Math.abs(x-256)-9.5)>.73||z<328||z>376))return false;
  seats.set(tree,null);
  const r=.66+size*.17,outer=r+.024;
  const intersects=q=>x+outer>q.x0&&x-outer<q.x1&&z+outer>q.z0&&z-outer<q.z1;
  if(nearDriveway(x,z,outer+.85)||STREET_OPENINGS.some(intersects)||
     block.bld?.some(q=>(q.y0||0)<.23&&q.h>.24&&intersects(q)))return true;
  const y=STREET_DESIGN.curb;
  for(const dx of [-outer,0,outer])for(const dz of [-outer,0,outer]){
   if(blockOf(x+dx,z+dz)!==block||Math.abs(groundY(x+dx,z+dz)-y)>.0005)return true;
  }
  // Allow for the fluted profiles of the two close trunk templates.
  // Leave at least 24 mm of soil between the widest buttress and the iron.
  const width=size*(type==='golden'?1.24:1);
  const required=((globalThis.CompactFoliage?.323:.315)*width*1.08+.024)/r;
  if(required>.52)return true;
  const variant=required>.485?2:1,base=y+.0016,top=y+.006;
  seats.set(tree,{r,base,variant});
  topQuad(soil??=earth(),x-r,x+r,base,z-r,z+r,2*r,null,false);
  const inner=r*.973;
  for(const s of [-1,1]){
   const a=s>0?inner:-outer,b=s>0?outer:-inner;
   plainBox(materials.iron,x-outer,x+outer,y,top,z+a,z+b,{shadow:false});
   plainBox(materials.iron,x+a,x+b,y,top,z-inner,z+inner,{shadow:false});
  }
  return true;
 }

 // The same position field bends branches, leaf ribs and shadows. The first
 // fork and the whole pedestrian envelope remain fixed under the growth bias.
 const palmRow='abs(az.x-1040.)<.51&&az.z>=760.&&az.z<=880.';
 function growth(palm){
  if(globalThis.CompactFoliage)return CompactFoliage.growth(palm);
  if(palm&&globalThis.PierReview)return '';
  const area=palm?palmRow:
   'abs(abs(az.x-256.)-9.5)<.73&&az.z>=328.&&az.z<=376.';
  return `
    if(${area}){
     vec2 bearing=vec2(normalize(instanceMatrix[0].xz).x,normalize(instanceMatrix[2].xz).x);
     float age=sin(az.z*1.397+az.x*.337);
     float rise=smoothstep(${palm?'4.25,10.49':'2.47,6.5'},position.y);
     vec2 limb=position.xz-${palm?'vec2(.51,-.16)':'vec2(.14,.02)'};
     float side=dot(limb,bearing);
     float reach=smoothstep(.4,3.15,length(limb))*rise;
     // A slow gust travels down the row. Fine leaf motion still uses the
     // per-vertex phase and sheltered wind sampled in forestSurface.
     float gust=sin(treeTime*.73-az.z*.036-az.x*.023);
     transformed.xz+=localWind*(.004*gust+.0019*age*sin(phase*1.17))*rise;
     ${palm?`transformed.xz+=bearing*rise*(.23+.16*age);
     transformed.xz+=limb*reach*(.075*age-.038*side);
     transformed.y+=rise*.46*age-reach*(.19+.067*side+.11*age);`:
    `float bias=sin(az.z*.82-az.x*.18);
     transformed.xz+=bearing*rise*.246*bias;
     transformed.xz+=limb*reach*(.082*age+.039*side*bias);
     transformed.y+=rise*(.43*age+.136*side*bias);`}
    }`;
 }
 // At the first palm LOD change the broad overlapping leaflets merge
 // into a solid sheet. Leave a continuous spine, open swept gaps towards
 // the margins, then close subpixel gaps before they begin to sparkle.
 function pinnae(sh){
  if(globalThis.PierReview&&!globalThis.CompactFoliage)return;
  const common='#include <common>\nvarying vec2 vCoveFan;';
  sh.vertexShader=sh.vertexShader.replace('#include <common>',common)
   .replace('#include <project_vertex>',`#include <project_vertex>
    vCoveFan=vec2(${globalThis.CompactFoliage?'1.':palmRow+'?1.:0.'},position.y);`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',common)
   .replace('#include <alphatest_fragment>',`
    float span=abs(vUv.x-.5)*2.;
    float blade=19.*(1.-vUv.y-.062*span-.022*span*span)+.17*step(.5,vUv.x);
    float resolved=1.-smoothstep(.28,.67,fwidth(blade));
    if(vCoveFan.x>.5){
     float split=smoothstep(.29,.39,abs(fract(blade)-.5));
     diffuseColor.a*=1.-split*resolved*smoothstep(.035,.38,span);
     float worn=1.-smoothstep(8.7,10.47,vCoveFan.y);
     diffuseColor.rgb*=mix(vec3(.60,.86,.58),vec3(.96,.69,.53),worn);
    }
    #include <alphatest_fragment>`);
 }
 return {seats,fit,growth,alignPalm,pinnae};
})();
