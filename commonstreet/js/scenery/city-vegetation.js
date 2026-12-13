/* Every placement keeps its original trunk collision. Both Blender LODs share the same root and bearings. */
const CITY_FOREST={species:[],sectors:[],next:0,prototypes:new WeakMap()};
function plantVergeGrasses(){
 const grass=CoastalGround.bladeMaterial();
 CITY_FOREST.verge=CoastalGround.nearVerge();
 scene.add(CITY_FOREST.verge.mesh);
 for(const b of blocks){
  const meadow=b.i===13&&b.j>=9&&b.j<=11;
  if(!meadow&&!b.park)continue;
  const patch=CoastalGround.clumps(),half=(b.x1-b.x0)/2-SW-.72;
  const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
  let seed=7711+b.i*673+b.j*139;
  const sample=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let k=0;k<(meadow?188:46);k++){
   const dx=(2*sample()-1)*half,dz=(2*sample()-1)*half;
   if(!meadow&&(Math.abs(dx)<4||Math.abs(dz)<4||Math.abs(Math.abs(dx)-Math.abs(dz))<2.5||Math.hypot(dx,dz)<11))continue;
   const x=cx+dx,z=cz+dz,h=(meadow?.10:.056)*(1+sample()*1.7);
   patch.tuft(x,meadow?.16:.17,z,h,sample,meadow?1:.7);
  }
  const g=patch.build();
  if(!g)continue;
  const mesh=new THREE.Mesh(g,grass);mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;scene.add(mesh);
 }
}
function snowOnLeaves(sh){
 if(!sh.fragmentShader.includes('#include <lights_fragment_end>'))return;
 sh.uniforms.uSnowCover=climateUniforms.uSnowCover;sh.uniforms.uCover=climateUniforms.uCover;
 sh.uniforms.uDay=climateUniforms.uDay;
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec4 vCanopy;')
  .replace('#include <project_vertex>','#include <project_vertex>\nvCanopy=vec4((modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz,position.y);');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vCanopy;uniform float uSnowCover,uDay;'+COVER_SHADER+WETCODE)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   if(uSnowCover>.01 && vCanopy.y>=coverHeight(vCanopy.xz)-.25){
    float top=smoothstep(3.1,7.2,vCanopy.w),up=abs(inverseTransformDirection(normal,viewMatrix).y);
    float flecks=fbm2(vCanopy.xz*2.9+vCanopy.y*.78);
    float caught=smoothstep(.22,.84,uSnowCover*(.33+.52*top+.33*up)+(flecks-.5)*.85);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.82,.87)*(.82+.21*flecks),caught*.91);
   }`);
}
function forestWind(material,palm){
 material.onBeforeCompile=sh=>{
  sh.uniforms.uCover=climateUniforms.uCover;sh.uniforms.treeTime=WATERT;sh.uniforms.uWind=climateUniforms.uWind;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float treeTime;'+COVER_SHADER+CoastalGround.windGLSL).replace(
   '#include <begin_vertex>',`#include <begin_vertex>
    vec3 az=instanceMatrix[3].xyz+modelMatrix[3].xyz;
    float sway=sin(treeTime*1.52+az.x*.071+az.z*.093+position.x*.61);
    float weight=smoothstep(${palm?'8.30,10.65':'2.80,5.85'},position.y);
    vec2 breeze=windAt(az+vec3(0.,${palm?'9.4':'4.2'},0.));
    vec2 localWind=vec2(dot(breeze,normalize(instanceMatrix[0].xz)),dot(breeze,normalize(instanceMatrix[2].xz)));
    transformed.xz+=localWind*(.012+.015*sway)*weight;`);
  snowOnLeaves(sh);
 };
 material.customProgramCacheKey=()=>palm?'palm-wind':'sycamore-wind';
}
// Beyond the second Blender LOD, reuse its vertices, normals, UVs and materials.
// Reindex only recognized card / frond / branch layouts. A new export can safely
// keep its authored mesh until its topology is checked.
function distantForestGeometry(geo,palm,foliage){
 const uv=geo.attributes.uv,indices=[];
 if(!uv||!geo.index)return geo;
 const quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
 if(foliage){
  const stride=palm?24:5;
  if(uv.count%stride||geo.index.count!==uv.count/stride*(palm?84:12))return geo;
  for(let i=0;i<uv.count;i+=stride){
   if(uv.getX(i)!==0||uv.getY(i)!==1||uv.getX(i+2)!==1)return geo;
   if(palm){
    // Keep the full curve and tips of every frond with three spans.
    if(uv.getY(i+23)!==0)return geo;
    for(const [a,b] of [[0,6],[6,15],[15,21]])quad(i+a,i+a+2,i+b+2,i+b);
   }else{
    if(uv.getX(i+4)!==.5||uv.getY(i+4)!==.5)return geo;
    quad(i,i+1,i+2,i+3);
   }
  }
 }else{
  // Blender unwraps one cylinder per limb, with a duplicated UV seam. Retain
  // the trunk and main forks. Fine terminal twigs sit inside the leaf cards.
  for(let i=0;i<uv.count;){
   if(uv.getX(i)!==0||uv.getY(i)!==1)return geo;
   let end=i+1;
   while(end<uv.count&&(uv.getX(end)!==0||uv.getY(end)!==1))end++;
   const width=i===0?9:end-i===35?7:5;
   if(end-i!==(width===9?(palm?72:54):width===7?35:15))return geo;
   for(let j=i;j<end;j+=width){
    if(uv.getX(j)!==0||uv.getX(j+width-1)!==1)return geo;
    if(width===5||j+width===end||(j-i)%(2*width))continue;
    const next=Math.min(j+2*width,end-width);
    for(let k=0;k<width-1;k+=2)quad(j+k,j+k+2,next+k+2,next+k);
   }
   i=end;
  }
 }
 if(!indices.length)return geo;
 const far=geometryWithBounds(geo,geo.boundingSphere);
 far.setIndex(indices);
 return far;
}
function forestPrototype(root,palm,distant){
 const cached=CITY_FOREST.prototypes.get(root);
 if(cached)return cached;
 const src=root.children[0],pieces=[],inverse=new THREE.Matrix4(),identity=new THREE.Matrix4();
 src.updateWorldMatrix(true,true);inverse.copy(src.matrixWorld).invert();
 src.traverse(node=>{
  if(!node.isMesh)return;
  // Flatten Blender's hierarchy into the modelling origin, at the centre of the trunk's foot.
  const transform=new THREE.Matrix4().multiplyMatrices(inverse,node.matrixWorld);
  const geo=transform.equals(identity)?node.geometry:node.geometry.clone().applyMatrix4(transform);
  if(!geo.boundingBox)geo.computeBoundingBox();
  const mat=node.material.clone();
  const foliage=mat.alphaTest>0||mat.name.includes('palm leaf')||mat.name.includes('palm skirt');
  if(palm&&foliage&&mat.alphaTest===0)mat.color.multiplyScalar(.81);
  let depth=null;
  if(foliage){
   forestWind(mat,palm);
   if(mat.alphaTest>0)mat.alphaTest=palm?.36:.42;
   const wind=mat.onBeforeCompile;
   mat.onBeforeCompile=sh=>{
    wind(sh);
    sh.uniforms.leafSun=climateUniforms.uSun;sh.uniforms.leafSunlight=climateUniforms.uSunlight;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCrownNormal;')
     .replace('#include <project_vertex>',`#include <project_vertex>
      vec3 radial=vec3(position.x, (position.y-${palm?'10.30':'4.80'})*1.42, position.z);
      vCrownNormal=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*(radial+vec3(.01,.06,.01)));`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCrownNormal;uniform vec3 leafSun,leafSunlight;')
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 crownN=normalize(vCrownNormal);
      normal=normalize(normal*.67+(mat3(viewMatrix)*crownN)*.33);`)
     .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      float facing=.5+.5*dot(crownN,leafSun);
      float through=pow(max(0.,dot(normalize(vCanopy.xyz-cameraPosition),leafSun)),2.);
      vec3 skyFill=vec3(.17,.20,.107)*(.46+.54*max(crownN.y,0.))*uDay;
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*(skyFill+leafSunlight*vec3(.32,.39,.13)*facing*(.27+.73*through));`);
   };
   depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:mat.map,alphaTest:mat.alphaTest,side:THREE.DoubleSide});
   forestWind(depth,palm);
  }
  const far=distant?distantForestGeometry(geo,palm,foliage):geo;
  pieces.push({geo,mat,depth,far});
 });
 CITY_FOREST.prototypes.set(root,pieces);
 return pieces;
}
function startForestSpecies(points,fallback,palm){
 CITY_FOREST.species.push({points,fallback,palm,ready:false,loading:false,retry:0});
}
function loadForestSpecies(species){
 const {palm,points}=species;
 const ids=palm?['coastal-date-palm','palm-distant']:['avenue-sycamore','sycamore-distant','park-sycamore','park-sycamore-distant'];
 const requests=ids.map(requestScenery);
 if(requests.some(p=>!p))return;
 species.loading=true;
 Promise.all(requests).then(models=>{
  if(models.some(m=>!m)){species.retry=performance.now()+6000;return;}
  const prototypes=models.map((m,i)=>forestPrototype(m,palm,i%2===1));
  const groups=new Map();
  for(const p of points){
   const sx=Math.floor(p[0]/64),sz=Math.floor(p[1]/64);
   const mature=!palm&&(p[3]==='mature'||p[3]==='golden'||Math.sin(p[0]*.83+p[1]*1.27)>(blockOf(p[0],p[1])?.park?-.74:.27));
   const key=sx+','+sz+','+Number(mature);
   if(!groups.has(key))groups.set(key,{x:sx*64+32,z:sz*64+32,items:[],mature});
   groups.get(key).items.push(p);
  }
  const placement=new THREE.Object3D(),shade=new THREE.Color();
  for(const {x,z,items,mature} of groups.values()){
   const terrainY=items[0][4]??0;
   const roots=new THREE.Box3(),box=new THREE.Box3(),transformed=new THREE.Box3();
   const levels=prototypes.slice(mature?2:0,mature?4:2),switches=[];
   const local=new THREE.Box3();
   for(const parts of levels)for(const part of parts)local.union(part.geo.boundingBox);
   const matrices=new THREE.InstancedBufferAttribute(new Float32Array(items.length*16),16);
   const colors=new THREE.InstancedBufferAttribute(new Float32Array(items.length*3),3);
   for(let i=0;i<items.length;i++){
    const [px,pz,scale]=items[i],v=Math.sin(px*7.513+pz*3.19);
    placement.position.set(px-x,(items[i][4]??groundY(px,pz))-terrainY,pz-z);
    placement.rotation.y=(px*.157+pz*.371)%6.283;
    const crown=items[i][3]==='golden'?1.24:1;
    placement.scale.set(crown*scale*(1+.08*v),scale*(1-.065*v),crown*scale*(1+.06*v));
    placement.updateMatrix();placement.matrix.toArray(matrices.array,i*16);
    roots.expandByPoint(placement.position);
    box.union(transformed.copy(local).applyMatrix4(placement.matrix));
    if(items[i][3]==='golden')shade.setRGB(1.48,1.13,.68);else shade.setRGB(.94+v*.089,.98+v*.051,.86+v*.066);
    shade.toArray(colors.array,i*3);
   }
   // Include relief, mature crowns and room for weather-driven movement.
   const sphere=box.expandByScalar(1).getBoundingSphere(new THREE.Sphere());
   roots.translate(new V3(x,terrainY,z));
   const lods=levels.map(parts=>{
    const group=new THREE.Group();group.position.set(x,terrainY,z);group.visible=false;
    group.updateMatrix();group.matrixAutoUpdate=false;
    for(const {geo,mat,depth,far} of parts){
     // In three r128 the geometry owns the instanced frustum bound. Share the GPU vertex buffers.
     const bounds=geometryWithBounds(geo,sphere);
     const mesh=new THREE.InstancedMesh(bounds,mat,items.length);
     mesh.matrixAutoUpdate=false;
     if(far!==geo)switches.push({mesh,mid:bounds,far:geometryWithBounds(far,sphere)});
     mesh.instanceMatrix=matrices;mesh.instanceColor=colors;mesh.frustumCulled=true;
     mesh.receiveShadow=true;mesh.castShadow=true;if(depth)mesh.customDepthMaterial=depth;
     group.add(mesh);
    }
    scene.add(group);return group;
   });
   CITY_FOREST.sectors.push({x,z,roots,lods,switches,palm,headland:items[0][4]!==undefined});
  }
  updateForestLOD(0,true);
  for(const old of species.fallback){if(old){scene.remove(old);old.dispose();old.geometry.dispose();}}
  species.fallback=[];
  species.ready=true;
 }).catch(error=>{species.retry=performance.now()+6000;console.warn('Tree scenery',error);}).finally(()=>{species.loading=false;});
}
function updateForestLOD(dt,immediate=false){
 if(player?.pos)CITY_FOREST.verge?.update(player.pos);
 if(!immediate&&(CITY_FOREST.next-=dt)>0)return;
 CITY_FOREST.next=.32;
 for(const sp of CITY_FOREST.species){
  if(!sp.ready&&!sp.loading&&performance.now()>sp.retry)loadForestSpecies(sp);
 }
 const pos=caseCamera.focus||player?.pos||camera.position;
 const near=QUALITY.level<2?27:48,far=QUALITY.level===0?90:QUALITY.level===1?130:195;
 for(const s of CITY_FOREST.sectors){
  const {min,max}=s.roots;
  const d2=Math.max(0,min.x-pos.x,pos.x-max.x)**2+Math.max(0,min.z-pos.z,pos.z-max.z)**2;
  const reach=s.headland?1100:QUALITY.level<2?350:555;
  const level=d2>=reach*reach?3:d2>=far*far?2:d2>=near*near?1:0;
  if(level!==s.level){
   s.level=level;
   s.lods[0].visible=level===0;s.lods[1].visible=level===1||level===2;
   if(s.lods[1].visible)for(const p of s.switches)p.mesh.geometry=level===2?p.far:p.mid;
  }
  const shadow=d2<83*83;
  if(s.shadow!==shadow){
   s.shadow=shadow;
   for(const mesh of s.lods[1].children)mesh.castShadow=shadow;
  }
 }
}
