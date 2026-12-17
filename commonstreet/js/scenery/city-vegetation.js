/* Every placement keeps its original trunk collision. Both Blender LODs share the same root and bearings. */
const CITY_FOREST={species:[],sectors:[],next:0,prototypes:new WeakMap()};
function plantVergeGrasses(){
 const grass=CoastalGround.bladeMaterial();
 plantRoseBeds();
 const compact=globalThis.CompactFoliage,reserved=globalThis.LanternGardens?.reserved;
 if(compact){
  compact.plantBeds(blocks,TREES,PALMS);
  compact.coatTurf(grass);
 }
 CITY_FOREST.verge=CoastalGround.nearVerge(undefined,compact?.turf(),reserved);
 if(compact)compact.coatTurf(CITY_FOREST.verge.mesh.material);
 scene.add(CITY_FOREST.verge.mesh);
 for(const b of blocks){
  if(b.omitted)continue;
  const meadow=b.i===13&&b.j>=9&&b.j<=11;
  if(!meadow&&!b.park)continue;
  if(b.i===4&&b.j===4)globalThis.LanternGardens?.plantPark?.(b,TREES,PROPSPOTS);
  const patch=CoastalGround.clumps(),half=(b.x1-b.x0)/2-SW-.72;
  if(reserved&&b.i===4&&b.j===4){
   const tuft=patch.tuft;
   patch.tuft=(x,y,z,...rest)=>{if(!reserved(x,z,.34))tuft(x,y,z,...rest);};
  }
  const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
  let seed=7711+b.i*673+b.j*139;
  const sample=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let k=0;k<(meadow?188:46);k++){
   const dx=(2*sample()-1)*half,dz=(2*sample()-1)*half;
   if(!meadow&&(Math.abs(dx)<4||Math.abs(dz)<4||Math.abs(Math.abs(dx)-Math.abs(dz))<2.5||Math.hypot(dx,dz)<11))continue;
   const x=cx+dx,z=cz+dz,h=(meadow?.10:.056)*(1+sample()*1.7);
   if(compact&&!CoastalGround.onVerge(b,x,z,.32))continue;
   patch.tuft(x,meadow?.16:.17,z,h,sample,meadow?1:.7);
  }
  if(compact&&!meadow)compact.grassMargins(patch,b);
  const g=patch.build();
  if(!g)continue;
  if(compact)compact.swaths(g);
  const mesh=new THREE.Mesh(g,grass);mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;scene.add(mesh);
 }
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
// Use one field of stem motion in wood, foliage and depth passes. Fine
// flutter grows away from the forks, where petioles and fronds can flex.
function forestWind(material,palm,studio=null){
 forestSurface(material,palm?'fronds':'leaves',studio);
}
// Boot uses a small set of temporary leaf cards until the measured trees
// arrive. They have instance transforms and UVs but no facade-limit buffer.
function bindFallbackCanopy(mesh,material,palm){
 if(!mesh)return;
 const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,
  map:material.map,alphaTest:material.alphaTest,side:THREE.DoubleSide});
 mesh.customDepthMaterial=depth;
 for(const pass of [material,depth])forestSurface(pass,palm?'fronds':'leaves',null,true);
}
function forestSurface(material,kind,studio=null,temporary=false){
 const palm=kind==='fronds'||kind==='palm',rose=kind==='rose',leaf=kind==='fronds'||kind==='leaves';
 const iron=kind==='iron',moves=kind!=='pit'&&!iron,green=leaf||rose;
 const streetTree=!temporary&&!studio&&moves&&!rose;
 const fan=streetTree&&kind==='fronds'&&material.map&&globalThis.PlantingReview;
 if(fan)material.extensions={...material.extensions,derivatives:true};
 material.customProgramCacheKey=()=> 'planting-'+kind+(studio?'-studio':temporary?'-boot':'');
 material.onBeforeCompile=sh=>{
  const u=studio||climateUniforms;
  const cover=studio?'float coverHeight(vec2 p){return -1.;}':COVER_SHADER;
  Object.assign(sh.uniforms,{treeTime:studio?studio.clock:WATERT,uWind:u.uWind,uWetness:u.uWetness,
   uDay:u.uDay,leafSun:u.uSun,leafSunlight:u.uSunlight,uSnowCover:u.uSnowCover});
  if(!studio)sh.uniforms.uCover=u.uCover;
  if(moves){
   const bend=rose?'smoothstep(.055,.97,position.y)':palm?'smoothstep(1.4,10.57,position.y)':'smoothstep(.67,6.5,position.y)';
   const reach=palm?'vec2(.51,-.16)':'vec2(.0)';
   const flex=rose?'weight':palm?'smoothstep(.22,2.85,armReach)':'smoothstep(1.1,3.65,armReach)*weight*uv.y';
   sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
    uniform float treeTime;
    ${streetTree?'attribute vec4 facadeLimits;':''}
    ${cover}
    ${CoastalGround.windGLSL}`).replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 az=(modelMatrix*instanceMatrix)[3].xyz;
    float phase=treeTime*1.36+az.x*.071+az.z*.093;
    float weight=${bend};
    vec2 breeze=windAt(az+vec3(0.,${palm?'10.3':rose?'.67':'4.2'}*instanceMatrix[1].y,0.));
    vec2 localWind=vec2(dot(breeze,normalize(instanceMatrix[0].xz)),dot(breeze,normalize(instanceMatrix[2].xz)));
    float sway=${rose?'.0045':palm?'.016':'.011'}*(.65+.32*sin(phase)+.20*sin(1.77*phase+position.y*.21));
    transformed.xz+=localWind*sway*weight;
    ${palm&&!studio?globalThis.PierReview?.growth??'':''}
    ${streetTree?globalThis.PlantingReview?.growth(palm)??'':''}
    ${green?`float armReach=length(position.xz-${reach});
    float flutter=sin(phase*2.53+dot(position,vec3(2.94,1.41,1.68)))*${flex};
    transformed.xz+=localWind*flutter*${rose?'.0017':'.0046'};
    transformed.y+=flutter*length(breeze)*${rose?'.00085':palm?'.008':'.0035'};`:''}
    ${streetTree?`// After wind, curve the building side of the crown towards the
    // outermost permissible position. Free sides and the root stay fixed.
    if(position.y>1.05){
     vec2 arm=(mat3(instanceMatrix)*transformed).xz;
     vec2 bound=mix(facadeLimits.xy,facadeLimits.zw,step(vec2(0.),arm));
     vec2 excess=max(vec2(0.),abs(arm)-bound*.5);
     vec2 retreat=sign(arm)*excess*excess/(bound*.5+excess);
     vec2 axisX=instanceMatrix[0].xz,axisZ=instanceMatrix[2].xz;
     transformed.xz-=vec2(dot(retreat,axisX)/dot(axisX,axisX),dot(retreat,axisZ)/dot(axisZ,axisZ))
      *smoothstep(1.05,1.76,position.y);
    }`:''}`);
  }
  if(fan)fan.pinnae(sh);
  if(streetTree&&!leaf&&material.map&&globalThis.CompactFoliage){
   // Bark repeats around the seam. Vary the starting patch per trunk on
   // both diffuse and bump samples, without changing the shared texture.
   sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    vUv+=fract(instanceMatrix[3].xz*vec2(.318,.717));`);
  }
  if(rose&&material.map){
   // The rose atlas is only applied to laminae. Unmapped petal, grass and
   // stem vertices have zero UVs in both colour and cutout shadow passes.
   sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
    vec4 albedo=texture2D(map,vUv);
    if(vUv.y>.00001)diffuseColor*=mapTexelToLinear(albedo);
   #endif`);
  }
  if(!sh.fragmentShader.includes('#include <lights_fragment_end>'))return;
  const normals=leaf?'varying vec3 vCrownNormal;':'';
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec4 vCanopy;'+normals)
   .replace('#include <project_vertex>',`#include <project_vertex>
    vCanopy=vec4((modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz,position.y);
    ${leaf?`vec3 radial=position-vec3(${palm?'.51,10.44,-.16':'.14,5.15,.02'});
     radial.y*=1.36;
     vCrownNormal=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*(radial+vec3(.01,.06,.01)));`:''}`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
    varying vec4 vCanopy;
    uniform float uSnowCover,uWetness,uDay;
    uniform vec3 leafSun,leafSunlight;
    ${normals}
    ${iron?`float casting(vec2 p){
     vec2 q=floor(p);
     vec3 n=fract(q.xyx*vec3(.0713,.1369,.0919));
     n+=dot(n,n.yzx+31.3);
     return fract((n.x+n.y)*n.z);
    }`:''}
    ${cover}
    ${studio?'':WETCODE}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    ${leaf?'vec3 crownN=normalize(vCrownNormal);normal=normalize(normal*.54+(mat3(viewMatrix)*crownN)*.46);':''}
    ${kind==='leaves'?'diffuseColor.rgb*=.65+.35*smoothstep(.48,.89,diffuseColor.a);':''}
    ${iron?`vec2 pit=vCanopy.xz;
     float grain=casting(pit*405.);
     float scale=casting(pit*57.)*.23+casting(pit*22.+.17)*.21+grain*.56;
     float rust=smoothstep(.56,.92,scale);
     diffuseColor.rgb=mix(diffuseColor.rgb*(.74+.51*grain),vec3(.104,.039,.016),rust*.74);
     roughnessFactor=.68+.24*scale;`:''}
    if((uWetness>.01||uSnowCover>.01)&&vCanopy.y>=coverHeight(vCanopy.xz)-.25){
     float up=abs(inverseTransformDirection(normal,viewMatrix).y);
     float film=uWetness*(.63+.37*up);
     roughnessFactor=mix(roughnessFactor,${green?'.32':kind==='pit'?'.27':'.53'},film);
     diffuseColor.rgb*=1.-film*${green?'.19':'.31'};
     ${studio?'':`if(uSnowCover>.01){
      float top=smoothstep(.1,${rose?'.85':'7.2'},vCanopy.w);
      float flecks=fbm2(vCanopy.xz*2.9+vCanopy.y*.78);
      float caught=smoothstep(.22,.84,uSnowCover*(.33+.52*top+.33*up)+(flecks-.5)*.85);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.82,.87)*(.82+.21*flecks),caught*.91);
     }`}
    }`);
  if(leaf)sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    float facing=.5+.5*dot(crownN,leafSun);
    ${streetTree&&globalThis.CompactFoliage?CompactFoliage.crownLight:''}
    ${palm?'reflectedLight.directDiffuse*=.84;reflectedLight.indirectDiffuse*=.78;':''}
    float through=pow(max(0.,dot(normalize(vCanopy.xyz-cameraPosition),leafSun)),2.);
    reflectedLight.directSpecular*=.16;
    reflectedLight.indirectSpecular*=.12;
    vec3 skyFill=vec3(.29,.34,.18)*(.76+.24*max(crownN.y,0.))*uDay;
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*(skyFill+leafSunlight*vec3(.33,.39,.13)*facing*(.27+.73*through));`);
 };
}
function forestPrototype(root,palm,distant,bark,studio=null,spray=null){
 const compact=studio?null:globalThis.CompactFoliage;
 const cached=CITY_FOREST.prototypes.get(root);
 if(cached&&!studio)return cached;
 let timber;
 const src=root.children[0],pieces=[],inverse=new THREE.Matrix4(),identity=new THREE.Matrix4(),plumes=[];
 src.updateWorldMatrix(true,true);inverse.copy(src.matrixWorld).invert();
 src.traverse(node=>{
  if(!node.isMesh)return;
  const transform=new THREE.Matrix4().multiplyMatrices(inverse,node.matrixWorld);
  let geo=transform.equals(identity)?node.geometry:node.geometry.clone().applyMatrix4(transform);
  const mat=node.material.clone();
  if(palm&&mat.alphaTest===0&&/palm (leaf|skirt)/.test(mat.name)){
   plumes.push({geo,mat});return;
  }
  if(!palm&&!mat.alphaTest){
   if(compact)geo=compact.wood(geo);
   timber=geo;
  }
  pieces.push({geo,mat});
 });
 if(plumes.length){
  const mat=plumes[0].mat;
  const geo=UrbanPlanting.fronds(plumes);
  mat.name='Date palm · articulated pinnae';mat.color.setRGB(1,1,1);mat.vertexColors=true;
  pieces.push({geo,mat,foliage:true});
 }
 for(const part of pieces){
  const {geo,mat}=part,foliage=part.foliage||mat.alphaTest>0;
  // Recognize exported UV layouts before re-unwrapping the bark.
  const far=distant?distantForestGeometry(geo,palm,foliage):geo;
  const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:mat.side});
  if(foliage){
   if(!palm&&spray&&timber&&geo.attributes.position.count%5===0){
    mat.map=spray;mat.envMapIntensity=.24;mat.roughness=.93;
    part.geo=UrbanPlanting.sprays(geo,distant,timber,compact);
    mat.vertexColors=true;
   }
   if(mat.alphaTest>0)mat.alphaTest=palm?.36:distant?.32:.5;
   depth.map=mat.map;depth.alphaTest=mat.alphaTest;
   forestWind(mat,palm,studio);forestWind(depth,palm,studio);
  }else{
   part.geo=UrbanPlanting.trunk(geo,palm,!distant,compact);
   mat.vertexColors=!!part.geo.attributes.color;
   mat.normalMap=null;mat.roughness=.94;mat.envMapIntensity=.39;
   if(bark){
    mat.map=bark;
    if(!distant){mat.bumpMap=bark;mat.bumpScale=palm?.018:.011;}
   }
   forestSurface(mat,palm?'palm':'plane',studio);forestSurface(depth,palm?'palm':'plane',studio);
  }
  if(compact&&(part.geo!==geo||part.foliage))compact.finish(part.geo,palm,foliage);
  if(!part.geo.boundingBox)part.geo.computeBoundingBox();
  part.depth=depth;
  part.far=part.geo;
  if(far!==geo){
   part.far=geometryWithBounds(part.geo,part.geo.boundingSphere);
   part.far.setIndex(far.index);
  }
 }
 if(!studio)CITY_FOREST.prototypes.set(root,pieces);
 return pieces;
}
// At skyline scale sample across the whole crown, retaining each fork and
// every palm fan. Broader individual sprays compensate for fewer leaf cards.
function skylinePart(part){
 const {far,geo}=part;
 if(far===geo)return {...part,geo:far};
 if(!part.mat.alphaTest){
  // The far stem index contains no terminal twigs. Stop each fork at
  // its first penetration into the crown, retaining all trunk spans.
  const indices=[],src=far.index.array;
  for(let j=0;j<src.length;j+=6){
   if(geo.attributes.position.getY(src[j])<3.5)for(let k=j;k<j+6;k++)indices.push(src[k]);
  }
  const g=geometryWithBounds(far,far.boundingSphere);g.setIndex(indices);
  return {...part,geo:g};
 }
 const g=geo.clone(),p=g.attributes.position,c=new THREE.Vector3(),v=c.clone(),indices=[];
 for(let j=0;j<p.count;j+=20){
  c.fromBufferAttribute(p,j+4);
  for(let i=j;i<j+4;i++){
   v.fromBufferAttribute(p,i).sub(c).multiplyScalar(1.78).addScaledVector(c,.96);
   p.setXYZ(i,v.x,v.y+.22,v.z);
  }
  indices.push(j,j+1,j+2,j,j+2,j+3);
 }
 g.setIndex(indices);g.computeBoundingSphere();g.computeBoundingBox();
 return {...part,geo:g};
}
function startForestSpecies(points,fallback,palm){
 CITY_FOREST.species.push({points,fallback,palm,ready:false,loading:false,retry:0});
}
function forestRoot(x,y,z,yaw,sx,sy,sz,shade){
 const matrix=new THREE.Matrix4().makeRotationY(yaw).scale(new THREE.Vector3(sx,sy,sz)).setPosition(x,y,z);
 return {x,z,matrix,shade};
}
// One shared buffer pair per species / maturity / detail level. Tier counts
// select a dense prefix. An unchanged slot never needs another GPU upload.
function forestBatch(parts,capacity,tree){
 const group=new THREE.Group();
 group.visible=false;group.matrixAutoUpdate=false;
 const matrices=new THREE.InstancedBufferAttribute(new Float32Array(capacity*16),16).setUsage(THREE.DynamicDrawUsage);
 const colors=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage);
 const limits=tree?new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(THREE.DynamicDrawUsage):null;
 for(const {geo,mat,depth} of parts){
  const data=tree?geometryWithBounds(geo,geo.boundingSphere):geo;
  if(tree)data.setAttribute('facadeLimits',limits);
  const mesh=new THREE.InstancedMesh(data,mat,capacity);
  mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;mesh.count=0;
  mesh.instanceMatrix=matrices;mesh.instanceColor=colors;
  mesh.receiveShadow=true;mesh.castShadow=!!depth;
  if(depth)mesh.customDepthMaterial=depth;
  group.add(mesh);
 }
 scene.add(group);
 return {group,matrices,colors,limits,slots:new Array(capacity),count:0,dirty:false,nearest:Infinity};
}
function plantStand(kind,roots,levels,headland=false){
 if(!roots.length)return;
 const local=new THREE.Box3();
 for(const parts of levels)for(const {geo} of parts){
  if(!geo.boundingBox)geo.computeBoundingBox();
  local.union(geo.boundingBox);
 }
 const margin=kind==='grate'?.03:(kind==='roses'||kind==='understory'||kind==='mulch')?.19:globalThis.CompactFoliage?1.23:.82;
 const localSphere=local.expandByScalar(margin).getBoundingSphere(new THREE.Sphere());
 for(const p of roots)p.sphere=localSphere.clone().applyMatrix4(p.matrix);
 const tiers=levels.map(parts=>forestBatch(parts,roots.length,kind==='palm'||kind==='sycamore'));
 forestView.quality=-1;
 CITY_FOREST.sectors.push({kind,headland,roots,tiers,lods:tiers.map(t=>t.group)});
}
async function plantRoseBeds(){
 const leaf=await UrbanPlanting.cutout(true);
 const beds=UrbanPlanting.beds(globalThis.DistrictTest?.lots()||blocks,GARDENS.houses,TREES);
 for(let variant=0;variant<2;variant++){
  const roses=[];
  for(const p of beds)if(p.variant===variant){
   const {x,y,z,scale,angle}=p;
   if(globalThis.LanternGardens?.reserved?.(x,z,.96))continue;
   const k=Math.sin(x*2+z);
   roses.push(forestRoot(x,y,z,angle,scale,scale,scale,new THREE.Color(1+.086*k,1+.05*k,1-.08*k)));
  }
  plantStand('roses',roses,[[UrbanPlanting.piece('roses',true,variant,null,leaf)],
   [UrbanPlanting.piece('roses','middle',variant)],[UrbanPlanting.piece('roses',false,variant)]]);
 }
}
// The same four maximum offsets are used on trunk, leaves and depth passes.
// Use the complete building footprint instead of treating each shop window
// as a perpendicular wall when the trunk stands alongside a long frontage.
function forestClearance(block,x,z,scale,palm){
 const limits=[32,32,32,32];
 if(!block)return limits;
 const walkup=typeof CITY_WORKS!=='undefined'&&CITY_WORKS.walkups.find(r=>
  r.x0>=block.x0&&r.x1<=block.x1&&r.z0>=block.z0&&r.z1<=block.z1);
 for(const r of walkup?[walkup]:block.bld||[]){
  if(!r.construction&&Math.max(r.x1-r.x0,r.z1-r.z0)<1.25)continue;
  if(r.h<2.12||(r.y0||0)>(palm?14:8)*scale)continue;
  const dx=Math.max(r.x0-x,x-r.x1),dz=Math.max(r.z0-z,z-r.z1),distance=Math.max(dx,dz);
  if(dx>0&&dz>0&&!walkup&&!r.construction)continue;
  if(!(distance>0)||distance>9||palm&&r.h<6.4*scale&&distance>1.12)continue;
  // At a corner, separating on the wider axis leaves the other side free.
  const side=dx>dz?(x>r.x1?0:2):(z>r.z1?1:3);
  limits[side]=Math.min(limits[side],Math.max(.28,distance-(walkup?.60:.31)));
 }
 return limits;
}
function loadForestSpecies(species){
 const {palm,points}=species;
 const ids=palm?['coastal-date-palm','palm-distant']:['avenue-sycamore','sycamore-distant','park-sycamore','park-sycamore-distant'];
 const requests=ids.map(requestScenery);
 if(requests.some(p=>!p))return;
 species.loading=true;
 Promise.all([...requests,UrbanPlanting.bark(palm),palm?null:UrbanPlanting.cutout(false)]).then(async models=>{
  const spray=models.pop(),bark=models.pop();
  if(models.some(m=>!m)){species.retry=performance.now()+6000;return;}
  const prototypes=[];
  for(const [i,m] of models.entries()){
   if(QUALITY.mobileAuto)await new Promise(resolve=>requestAnimationFrame(resolve));
   prototypes.push(forestPrototype(m,palm,i%2===1,bark,null,spray));
  }
  const groups=[[],[]],pits=[],fitted=[[],[]];
  const headland=points[0]?.[4]!==undefined;
  let processed=0;
  for(const point of points){
   if(typeof requestAnimationFrame==="function"&&processed++%192===191)await new Promise(resolve=>requestAnimationFrame(resolve));
   const [x,z,scale,type,altitude]=point;
   const block=blockOf(x,z);
   const mature=!palm&&(type==='mature'||type==='golden'||Math.sin(x*.83+z*1.27)>(block?.park?-.74:.27));
   const v=Math.sin(x*7.513+z*3.19),wide=(type==='golden'?1.24:palm||globalThis.CompactFoliage?1:.98+.042*Math.cos(z*2.1-x))*scale;
   const shade=type==='golden'?new THREE.Color(1.48,1.13,.68):new THREE.Color(.94+v*.089,.98+v*.051,.86+v*.066);
   const y=altitude??groundY(x,z);
   const root=forestRoot(x,y,z,(x*.157+z*.371)%6.283,wide*(1+.08*v),scale*(1-.065*v),wide*(1+.06*v),shade);
   root.limits=forestClearance(block,x,z,scale,palm);
   groups[Number(mature)].push(root);
   // Match finishStreetDetails exactly. No new pits on turf, slopes or sand.
   const seat=globalThis.PlantingReview?.seats.get(point);
   if(seat||(!palm&&!headland&&block&&!block.park&&block.dist!=='suburb')){
    if(seat!==undefined){
     if(seat)fitted[mature?1:seat.variant-1].push(forestRoot(x,seat.base,z,Math.floor((v+1)*2)*Math.PI/2,
      seat.r,1,seat.r,new THREE.Color(1+.08*v,.98,.96)));
     continue;
    }
    const radius=.66+scale*.17;
    const obstructed=block.bld?.some(r=>(r.y0||0)<.23&&r.h>.24&&x+radius>r.x0&&x-radius<r.x1&&z+radius>r.z0&&z-radius<r.z1);
    if(!obstructed&&wide*1.08*.31<radius*.46&&Math.abs(y-.158)<.017){
     pits.push(forestRoot(x,.158,z,Math.floor((v+1)*2)*Math.PI/2,radius,1,radius,new THREE.Color(1+.08*v,.98,.96)));
    }
   }
  }
  for(const [i,roots] of groups.entries())if(roots.length){
   const close=prototypes[2*i],mid=prototypes[2*i+1];
   const levels=[close,mid,mid.map(p=>({...p,geo:p.far}))];
   if(!palm)levels.push(mid.map(skylinePart));
   plantStand(palm?'palm':'sycamore',roots,levels,headland);
  }
  if(pits.length)plantStand('grate',pits,[[UrbanPlanting.piece('grate'),UrbanPlanting.piece('litter')],[UrbanPlanting.piece('grate',false)]]);
  for(const [i,roots] of fitted.entries())if(roots.length){
   plantStand('grate',roots,[[UrbanPlanting.piece('grate',true,i+1),UrbanPlanting.piece('litter',true,i+1)],
    [UrbanPlanting.piece('grate',false,i+1)]]);
  }
  species.ready=true;
  updateForestLOD(0,true);
  for(const old of species.fallback){if(old){scene.remove(old);old.dispose();old.geometry.dispose();}}
  species.fallback=[];
 }).catch(error=>{species.retry=performance.now()+6000;console.warn('Tree scenery',error);}).finally(()=>{species.loading=false;});
}
const forestView={eye:new THREE.Vector3(Infinity,Infinity,Infinity),look:new THREE.Quaternion(),
 light:new THREE.Vector3(),shadow:new THREE.Sphere(),vp:new THREE.Matrix4(),frustum:new THREE.Frustum(),quality:-1};
// An offscreen crown can cast across a visible sidewalk. Test a swept sphere
// along the active light vector out to the root plane, limited to shadow range.
function forestShadowInView(p,frustum){
 const {shadow,light}=forestView;
 if(light.y<=0)return false;
 const height=p.sphere.center.y-p.matrix.elements[13]+p.sphere.radius;
 const length=Math.min(83,height/light.y);
 shadow.copy(p.sphere);
 shadow.center.addScaledVector(light,-length*.5);shadow.radius+=length*.5;
 return frustum.intersectsSphere(shadow);
}
function collectForest(pos,frustum){
 const level=QUALITY.level,high=level===2;
 const ranges=globalThis.CompactFoliage?.ranges;
 const nearTree=ranges?.tree[level]??(QUALITY.mobileAuto?15:high&&globalThis.CityView?.full?29:high?48:27);
 const nearPalm=ranges?.palm[level]??(QUALITY.mobileAuto?12:high?33:level===1?17:12);
 const far=ranges?.far[level]??(QUALITY.mobileAuto?66:level===0?90:high&&globalThis.CityView?.full?133:high?195:130);
 const skyline=QUALITY.mobileAuto?118:level===0?142:high?296:207;
 for(const s of CITY_FOREST.sectors){
  const {kind,tiers}=s,grate=kind==='grate',roses=kind==='roses'||kind==='understory'||kind==='mulch',palm=kind==='palm';
  const reach=grate?(high?51:32):roses?(high?64:38):s.headland?1100:high?555:350;
  const near=grate?(high?17:9):roses?(high?4.7:3.25):palm?nearPalm:nearTree;
  for(const t of tiers){t.count=0;t.nearest=Infinity;}
  for(const p of s.roots){
   const dy=roses||grate?Math.max(0,(pos.y??0)-p.sphere.center.y-p.sphere.radius):0;
   const d=(p.x-pos.x)**2+(p.z-pos.z)**2+dy*dy;
   if(d>=reach*reach)continue;
   // The padded view retains the near shadow field. Long views keep the
   // existing species-specific distance reach, including headland trees.
   if(frustum&&d>(roses||grate||ranges?4:16*16)&&!frustum.intersectsSphere(p.sphere)&&
      (grate||d>=83*83||!forestShadowInView(p,frustum)))continue;
   const index=d<near*near?0:roses?(d<(high?16:9)**2?1:2):d<far*far?1:d<skyline*skyline||palm?2:3;
   const batch=tiers[index],j=batch.count++;
   batch.nearest=Math.min(batch.nearest,d);
   if(batch.slots[j]===p)continue;
   batch.slots[j]=p;batch.dirty=true;
   p.matrix.toArray(batch.matrices.array,j*16);
   p.shade.toArray(batch.colors.array,j*3);
   if(batch.limits)batch.limits.array.set(p.limits,j*4);
  }
  for(const t of tiers){
   t.group.visible=t.count>0;
   if(t.dirty){
    t.matrices.updateRange.count=Math.max(t.matrices.updateRange.count,t.count*16);
    t.colors.updateRange.count=Math.max(t.colors.updateRange.count,t.count*3);
    if(t.limits){
     t.limits.updateRange.count=Math.max(t.limits.updateRange.count,t.count*4);
     t.limits.needsUpdate=true;
    }
    t.matrices.needsUpdate=true;t.colors.needsUpdate=true;
    t.dirty=false;
   }
   for(const mesh of t.group.children){
    mesh.count=t.count;
    mesh.castShadow=!!mesh.customDepthMaterial&&t.nearest<83*83;
   }
  }
 }
}
// CityView calls this after updating the camera, including a turn, zoom or
// teleport while paused. A generous projection margin covers small head turns.
globalThis.prepareForestView=function(camera){
 const v=forestView;
 if(v.quality===QUALITY.level&&v.eye.distanceToSquared(camera.position)<1&&v.light.distanceToSquared(keyDirection)<.0001&&
    Math.abs(v.look.dot(camera.quaternion))>.99994&&v.fov===camera.fov&&v.aspect===camera.aspect)return;
 v.eye.copy(camera.position);v.look.copy(camera.quaternion);v.light.copy(keyDirection);
 v.quality=QUALITY.level;v.fov=camera.fov;v.aspect=camera.aspect;
 v.vp.copy(camera.projectionMatrix);
 v.vp.elements[0]*=.88;v.vp.elements[5]*=.82;
 v.frustum.setFromProjectionMatrix(v.vp.multiply(camera.matrixWorldInverse));
 collectForest(camera.position,v.frustum);
};
function updateForestLOD(dt,immediate=false){
 if(player?.pos)CITY_FOREST.verge?.update(player.pos);
 if(!immediate&&(CITY_FOREST.next-=dt)>0)return;
 CITY_FOREST.next=.32;
 for(const sp of CITY_FOREST.species){
  if(!sp.ready&&!sp.loading&&performance.now()>sp.retry)loadForestSpecies(sp);
 }
 if(immediate)forestView.quality=-1;
 if(forestView.quality<0)collectForest(caseCamera.focus||player?.pos||camera.position,null);
}
