/* Storeys, switchback stairs and sliding sashes. Dimensions are in world metres. */
const CONSTRUCTION={near:new Set(),bodies:new Map(),moving:new Set(),coatings:new Map(),tintMaterials:new WeakMap(),paneMaterial:null,curtainMaterials:new Map(),
 visualCell:'',physicalCell:'',brickCell:'',brickMesh:null,proxyQueue:new Set(),proxySectors:new Map()};
const withinRect=(r,x,z)=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1;
const rectDistance=(r,x,z)=>Math.hypot(x-clamp(x,r.x0,r.x1),z-clamp(z,r.z0,r.z1));
const partBox=(r,y0,h,role,mat)=>({...r,y0,h,role,mat});
function constructionFinish(material){
 if(!CONSTRUCTION.coatings.has(material)){
  const finish=material.clone();
  const exterior=Object.values(MAT.fac||{}).includes(material);
  finish.vertexColors=false;
  // The repeated boxes have different dimensions. Sample the finish in metres across their joints.
  finish.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',[
    '#include <uv_vertex>','#if defined(USE_UV) && defined(USE_INSTANCING) && !defined(UVS_VERTEX_ONLY)',
    'vec3 wallPoint=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;',
    'vec2 wallUV=abs(normal.y)>.5?wallPoint.xz:abs(normal.x)>.5?wallPoint.zy:wallPoint.xy;',
    'vUv=(uvTransform*vec3(wallUV,1.)).xy;','#endif'].join('\n'));
   if(exterior){
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWallFinish;')
     .replace('#include <project_vertex>',`#include <project_vertex>
      vec4 wallPiece=vec4(transformed,1.);
      #ifdef USE_INSTANCING
       wallPiece=instanceMatrix*wallPiece;
      #endif
      vWallFinish=(modelMatrix*wallPiece).xyz;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWallFinish;'+WETCODE)
     .replace('#include <map_fragment>',`#include <map_fragment>
      vec2 face=vec2(vWallFinish.x+vWallFinish.z,vWallFinish.y);
      float patina=fbm2(face*vec2(.27,.098))+.19*(fbm2(face*vec2(1.63,.21))-.5);
      diffuseColor.rgb*=mix(vec3(.70,.69,.63),vec3(1.02,1.01,.98),smoothstep(.23,.72,patina));`);
   }
  };
  finish.customProgramCacheKey=()=>exterior?'exposed-wall-finish':'assembled-metric-finish';
  CONSTRUCTION.coatings.set(material,finish);
 }return CONSTRUCTION.coatings.get(material);
}
function architecturalGlass(distant=false){
 if(!distant&&globalThis.Glazing)return CONSTRUCTION.nearPane??=Glazing.surface(shopGlazing());
 if(!CONSTRUCTION.paneMaterial){
  const mat=INTERIORS.materials.glass.clone();
  mat.color.copy(lin(0xabc1c1));mat.opacity=.29;mat.roughness=.115;mat.metalness=.42;
  mat.envMapIntensity=1.25;CONSTRUCTION.paneMaterial=mat;
 }return CONSTRUCTION.paneMaterial;
}
function curtainMaterials(seed){
 const bronze=Math.floor((seed??0)*117)%3===0;
 if(!CONSTRUCTION.curtainMaterials.has(bronze)){
  const panel=new THREE.MeshStandardMaterial({color:lin(bronze?0x5f5145:0x4a595a),roughness:.29,metalness:.49,envMapIntensity:.78});
  const cap=new THREE.MeshStandardMaterial({color:lin(bronze?0x83725d:0x757a78),roughness:.39,metalness:.72});
  CONSTRUCTION.curtainMaterials.set(bronze,{panel,cap,glass:shopGlazing(false,bronze?0x716257:0x56686b)});
 }
 return CONSTRUCTION.curtainMaterials.get(bronze);
}
function registerCurtainFaces(block,tier,base){
 if(tier.style!==2||tier.h<=base)return;
 const r=tier.rect,x=(r.x0+r.x1)/2,z=(r.z0+r.z1)/2,y=(base+tier.h)/2;
 const faces=block.curtainFaces||(block.curtainFaces=[]);
 for(const [cx,cz,nx,nz,span] of [[x,r.z0+.077,0,-1,r.x1-r.x0],[x,r.z1-.077,0,1,r.x1-r.x0],
   [r.x0+.077,z,-1,0,r.z1-r.z0],[r.x1-.077,z,1,0,r.z1-r.z0]]){
  faces.push({center:new V3(cx,y,cz),normal:new V3(nx,0,nz),half:span/2,y0:base,h:tier.h});
 }
}
function collectBuildingProxy(block,mat,geometry){
 if(!block.proxyGeometries)block.proxyGeometries=new Map();
 if(!block.proxyGeometries.has(mat))block.proxyGeometries.set(mat,[]);
 block.proxyGeometries.get(mat).push(geometry);CONSTRUCTION.proxyQueue.add(block);
}
// The distant metalwork consists of thousands of transformed copies of
// the same box. Keep a source matrix per part, including sliding members,
// and an active prefix per sector. Never touch the shared box vertices.
function frameMatrices(geos){
 const unit=unitBox.attributes.position.array,indices=unitBox.index.array;
 const data=new Float32Array(geos.length*16);
 let offset=0;
 for(const g of geos){
  const p=g.attributes.position.array,n=g.attributes.normal?.array;
  if(!n||p.length!==unit.length||g.index?.count!==indices.length||g.attributes.color)return null;
  for(let i=0;i<indices.length;i++)if(g.index.array[i]!==indices[i])return null;
  // The positive corner has adjacent vertices 5, 2 and 1. Check the
  // remaining faces as well. Cut, inverted or skew boxes stay as meshes.
  for(let k=0;k<3;k++){
   data[offset+k]=p[k]-p[15+k];
   data[offset+4+k]=p[k]-p[6+k];
   data[offset+8+k]=p[k]-p[3+k];
   data[offset+12+k]=(p[k]+p[18+k])*.5;
  }
  data[offset+15]=1;
  for(let j=0;j<3;j++){
   const a=offset+j*4,b=j*24;
   const d=Math.hypot(data[a],data[a+1],data[a+2]);
   if(!(d>0)||n[b]*data[a]+n[b+1]*data[a+1]+n[b+2]*data[a+2]<d*.999999)return null;
  }
  for(let i=0;i<p.length;i+=3)for(let k=0;k<3;k++){
   const a=offset+k;
   const value=data[a]*unit[i]+data[a+4]*unit[i+1]+data[a+8]*unit[i+2]+data[a+12];
   if(!(Math.abs(p[i+k]-value)<=.00013))return null;
  }
  offset+=16;
 }
 return data;
}
function finishFrameSector(sector){
 const matrices=sector.matrices=new Float32Array(sector.vertices/24*16);
 let count=0;
 const bounds=new THREE.Box3(),base=new THREE.Box3().setFromBufferAttribute(unitBox.attributes.position);
 const pose=new THREE.Matrix4(),box=new THREE.Box3();
 for(const r of sector.ranges){
  r.start=count;
  matrices.set(r.frames,count*16);
  count+=r.frames.length/16;r.end=count;
  for(let i=r.start;i<count;i++){
   pose.fromArray(matrices,16*i);
   bounds.union(box.copy(base).applyMatrix4(pose));
  }
  delete r.frames;
 }
 const mesh=sector.mesh=new THREE.InstancedMesh(geometryWithBounds(unitBox,bounds.expandByScalar(2).getBoundingSphere(new THREE.Sphere())),sector.mat,count);
 mesh.castShadow=mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
 mesh.frustumCulled=true;
 mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 mesh.instanceMatrix.array.set(matrices);
 scene.add(mesh);CityView.facade(sector);
}
function finishBuildingProxies(finishSectors){
 for(const block of CONSTRUCTION.proxyQueue){
  block.proxies=block.proxies||[];
  for(const [mat,geos] of block.proxyGeometries){
   const frames=globalThis.CityView?.full&&mat===MAT.darkMetal&&!mat.map&&!mat.transparent&&
    !mat.vertexColors&&!mat.displacementMap?frameMatrices(geos):null;
   const key=Math.floor(block.i/4)+','+Math.floor(block.j/4)+','+mat.uuid+(frames?'/frames':'');
   if(!CONSTRUCTION.proxySectors.has(key))CONSTRUCTION.proxySectors.set(key,{mat,ranges:[]});
   const sector=CONSTRUCTION.proxySectors.get(key);
   // mergeGeos concatenates the vertex arrays. A pair of offsets per ground
   // opening lets a moved sash update its sector without a second mesh.
   let vertex=sector.vertices||0;
   for(const geo of geos){
    if(geo.aperture)Object.assign(geo.aperture,{sector,vertex});
    vertex+=geo.attributes.position.count;
   }
   sector.vertices=vertex;
   const range={sector,frames,geometry:frames?null:mergeGeos(geos),hidden:false,culled:false,x:block.i*CELL+CELL/2,z:block.j*CELL+CELL/2};
   sector.ranges.push(range);block.proxies.push(range);geos.forEach(g=>g.dispose());
  }
  block.proxyGeometries.clear();
 }CONSTRUCTION.proxyQueue.clear();
 if(!finishSectors)return;
 for(const sector of CONSTRUCTION.proxySectors.values()){
  if(sector.ranges[0].frames){finishFrameSector(sector);continue;}
  const mesh=new THREE.Mesh(mergeGeos(sector.ranges.map(r=>r.geometry)),sector.mat);
  globalThis.CityView?.packNormals?.(mesh.geometry);
  mesh.castShadow=!sector.mat.transparent;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;scene.add(mesh);
  sector.mesh=mesh;let offset=0;
  if(sector.mat===MAT.darkMetal)globalThis.CityView?.facade(sector);
  for(const r of sector.ranges){
   r.start=offset;r.end=offset+r.geometry.index.count;offset=r.end;
   r.geometry.dispose();delete r.geometry;
  }
 }CONSTRUCTION.proxySectors.clear();
}
function updateProxySector(sector){
 if(sector.matrices){
  const mesh=sector.mesh,attr=mesh.instanceMatrix;
  let count=0;
  for(const r of sector.ranges)if(!r.hidden&&!r.culled){
   attr.array.set(sector.matrices.subarray(r.start*16,r.end*16),count*16);
   count+=r.end-r.start;
  }
  mesh.visible=count>0;mesh.count=count;
  if(count){attr.updateRange.offset=0;attr.updateRange.count=count*16;attr.needsUpdate=true;}
  return;
 }
 const g=sector.mesh.geometry;
 if(!sector.original)sector.original=g.index.array.slice();
 let count=0;
 for(const r of sector.ranges)if(!r.hidden&&!r.culled){
  g.index.array.set(sector.original.subarray(r.start,r.end),count);count+=r.end-r.start;
 }
 sector.mesh.visible=count>0;g.setDrawRange(0,count);g.index.updateRange.offset=0;g.index.updateRange.count=count;
 if(count)g.index.needsUpdate=true;
}
function orientedRect(alongX,u0,u1,v0,v1){
 return alongX?{x0:v0,x1:v1,z0:u0,z1:u1}:{x0:u0,x1:u1,z0:v0,z1:v1};
}
function planStairCore(rect,base,heights){
 const width=rect.x1-rect.x0,depth=rect.z1-rect.z0,alongX=width>depth;
 const across=alongX?depth:width,length=alongX?width:depth;
 if(across<3.05||length<5.2)return null;
 const uc=alongX?(rect.z0+rect.z1)/2:(rect.x0+rect.x1)/2;
 const vc=alongX?(rect.x0+rect.x1)/2:(rect.z0+rect.z1)/2;
 let rise=0,previous=base;
 for(const height of heights){rise=Math.max(rise,height-previous);previous=height;}
 const half=Math.min(1.26,(across-.8)/2),landing=Math.min(1.21,half);
 const run=Math.min(Math.ceil(rise/.36)*.275,length-2*landing-.55);
 const v0=vc-(run+landing)/2,v1=v0+run,u0=uc-half-.045,u1=uc+half+.045;
 return {alongX,u0,u1,uc,v0,v1,landing,run,
  opening:orientedRect(alongX,u0,u1,v0,v1+landing),
  approach:orientedRect(alongX,u0-.22,u1+.22,v0-landing-.23,v1+landing+.23)};
}
function createStoreys(block,footprint,base,first,tiers,options={}){
 const levels=[];let y=base;
 const add=(top,rect,tier,ground=false)=>{
  if(top-y<.05)return;
  levels.push({index:levels.length,y0:y,h:top,rect,tier,ground});y=top;
 };
 add(first,footprint,tiers[0],true);
 for(const tier of tiers){
  const n=Math.max(1,Math.round((tier.h-y)/(tier.fh||3.4))),lo=y;
  for(let i=1;i<=n;i++)add(lo+(tier.h-lo)*i/n,tier.rect,tier);
 }
 const usable=levels.length>1&&levels[1].h-levels[1].y0>=2.05;
 const last=levels[levels.length-1];
 const core=usable?planStairCore(last.rect,base,levels.map(f=>f.h)):null;
 const s={...footprint,y0:base,h:last.h,construction:true,block,levels,core,modified:new Map(),
  pitched:!!options.pitched,warehouse:!!options.warehouse,joined:options.joined||null};
 for(const l of levels)l.owner=s;
 (block.structures||(block.structures=[])).push(s);block.bld.push(s);
 let tierBase=first;
 for(const tier of tiers){
  tier.finish=constructionFinish(tier.mat);
  tier.brick=Object.keys(MAT.fac).some(k=>k.startsWith('brick')&&MAT.fac[k]===tier.mat);
  registerCurtainFaces(block,tier,tierBase);tierBase=tier.h;
 }
 return s;
}
function extendStoreys(s,rect,base,top,mat,style){
 const tier={...style,rect,h:top,mat,finish:constructionFinish(mat),
  brick:Object.keys(MAT.fac).some(k=>k.startsWith('brick')&&MAT.fac[k]===mat)};
 registerCurtainFaces(s.block,tier,base);
 const n=Math.max(1,Math.round((top-base)/(style.fh||3.4)));
 for(let i=0;i<n;i++){
  s.levels.push({index:s.levels.length,owner:s,rect,tier,y0:base+(top-base)*i/n,h:base+(top-base)*(i+1)/n});
 }
 s.h=Math.max(s.h,top);
 facadeBox(mat,rect.x0,rect.x1,base,top,rect.z0,rect.z1,{...style,top,block:s.block});
}
function hasStair(level){
 const s=level.owner;
 return !!s.core&&(!s.pitched||level.index<s.levels.length-1);
}
function flightMetrics(level){
 const c=level.owner.core,halfRise=(level.h-level.y0)/2;
 return {core:c,steps:Math.max(3,Math.ceil(halfRise/.18)),halfRise,mid:level.y0+halfRise};
}
function storeyGroundAt(block,x,z,ref,street){
 if(!block?.structures||ref==null)return street;
 let y=street;
 for(const s of block.structures){
  if(!withinRect(s,x,z)||ref<s.y0-.48)continue;
  if(s.lift&&withinRect(s.shaft,x,z)&&ref<s.lift.levels.at(-1)+2.56){
   if(Math.abs(s.lift.y-ref)<1.1)y=Math.max(y,s.lift.y);
   continue;
  }
  for(const l of s.levels){
   if(l.y0>ref+.43)break;
   if(!withinRect(l.rect,x,z))continue;
   if(l.fittings&&ref>=l.y0-.1&&ref<l.y0+.52)
    for(const f of l.fittings)if(f.walkDeck&&withinRect(f,x,z))y=Math.max(y,f.y+f.solidHeight);
   const stairs=hasStair(l),open=stairs&&withinRect(s.core.opening,x,z);
   if(!open&&l.h<=ref+.42)y=Math.max(y,l.h);
   if(!open||l.h<ref-.52)continue;
   const {core:c,steps,mid,halfRise}=flightMetrics(l);
   const u=c.alongX?z:x,v=c.alongX?x:z;
   let tread=mid;
   if(v<c.v1){
    const second=u>c.uc,t=clamp((second?c.v1-v:v-c.v0)/c.run,0,1);
    tread=(second?mid:l.y0)+Math.min(steps,Math.floor(t*steps)+1)*halfRise/steps;
   }
   if(tread<=ref+.42&&tread>=ref-.6)y=Math.max(y,tread);
  }
 }return y;
}
function addStairParts(l,add){
 const {core:c,steps,halfRise,mid}=flightMetrics(l),R=(a,b,v,w)=>orientedRect(c.alongX,a,b,v,w);
 const solid=(r,b,t,k,m)=>add(partBox(r,b,t,k,m));
 solid(R(c.u0,c.u1,c.v1,c.v1+c.landing),mid-.14,mid,'floor',MAT.stone);
 for(const second of [false,true]){
  const a=second?c.uc:c.u0,b=second?c.u1:c.uc;
  const at=f=>second?c.v1-c.run*f:c.v0+c.run*f;
  const lo=second?mid:l.y0;
  for(let k=0;k<steps;k++){
   const v=at(k/steps),w=at((k+1)/steps),bottom=lo+k*halfRise/steps,top=lo+(k+1)*halfRise/steps;
   const z0=Math.min(v,w),z1=Math.max(v,w);
   solid(R(a,b,z0,z1),bottom-.075,top,'floor',MAT.stone);
   const nose=second?v-.014:v+.014;
   solid(R(a+.035,b-.035,nose-.012,nose+.012),top,top+.006,'trim',MAT.metal);
   for(const rail of [a+.035,b-.035]){
    const e=R(rail-.025,rail+.025,z0,z1);
    // Each rail span blocks lateral passage across the stairwell; posts and the sloping handrail render separately.
    solid(e,bottom-.035,top+.91,'barrier',null);
    if(k%4===0||k===steps-1)solid(R(rail-.019,rail+.019,(v+w)/2-.019,(v+w)/2+.019),top,top+.90,'trim',MAT.darkMetal);
   }
  }
  for(const rail of [a+.035,b-.035]){
   const axis=c.alongX?'x':'z',coord=(c.v0+c.v1)/2;
   const p=partBox(R(rail-.035,rail+.035,coord-.035,coord+.035),lo+halfRise/2+.88,lo+halfRise/2+.95,'trim',MAT.darkMetal);
   p.beam={axis,length:Math.hypot(c.run,halfRise),slope:Math.atan2((second?-1:1)*halfRise,c.run)};add(p);
  }
 }
 // Return both outer guards around the half landing. Without these a
 // diagonal step at the turn can leave the slab and miss both flights.
 for(const u of [c.u0+.035,c.u1-.035]){
  solid(R(u-.023,u+.023,c.v1,c.v1+c.landing),mid,mid+.91,'barrier',null);
  solid(R(u-.026,u+.026,c.v1,c.v1+c.landing),mid+.88,mid+.94,'trim',MAT.darkMetal);
 }
 const end=c.v1+c.landing-.035;
 solid(R(c.u0,c.u1,end-.023,end+.023),mid,mid+.91,'barrier',null);
 solid(R(c.u0,c.u1,end-.026,end+.026),mid+.88,mid+.94,'trim',MAT.darkMetal);
 for(const u of [c.u0+.04,c.uc,c.u1-.04])
  solid(R(u-.022,u+.022,end-.022,end+.022),mid,mid+.90,'trim',MAT.darkMetal);
}
function wallRect(rect,side,l,r,inner,outer){
 if(side==='N')return {x0:l,x1:r,z0:rect.z0+inner,z1:rect.z0+outer};
 if(side==='S')return {x0:l,x1:r,z0:rect.z1-outer,z1:rect.z1-inner};
 if(side==='W')return {x0:rect.x0+inner,x1:rect.x0+outer,z0:l,z1:r};
 return {x0:rect.x1-outer,x1:rect.x1-inner,z0:l,z1:r};
}
// Positive depth is indoors on all four faces. Both leaves meet at the centre
// stile when closed. The flush pull runs past the fixed lite on its room side.
function addGlazing(holder,rect,side,l,r,base,top,key,operable,add,curtain=null,finish=null){
 const along=side==='N'||side==='S'?'x':'z',w=(r-l)/2,mid=(r+l)/2;
 const W=(a,b,i,o)=>wallRect(rect,side,a,b,i,o),frame=finish?.frame??curtain?.cap??globalThis.Glazing?.frame??MAT.darkMetal;
 const pane=finish?.glass??curtain?.glass??architecturalGlass();
 const phase=holder.modified.get(key)||0;
 const sash=operable&&w>.24&&top-base>.35?{owner:holder,key,axis:along,travel:w-.115,parts:[],phase,target:Math.round(phase),
  y0:base,h:top,area:W(l+.032,mid+.026,.091,.146)}:null;
 if(sash){
  // A jammed leaf can return from streaming between stops. Invert the
  // smoothstep so a subsequent command starts at its retained location.
  sash.progress=phase===0||phase===1?phase:.5-Math.sin(Math.asin(1-2*phase)/3);
  holder.sashes.push(sash);
 }
 const item=(a,b,lo,hi,inside,outside,role,mat,mobile=false)=>{
  const p=partBox(W(a,b,inside,outside),lo,hi,role,mat);
  if(role==='glass'){
   p.paneKey='pane'+key+(mobile?'a':'b');p.side=side;p.sliding=!!sash;
   const damage=holder.modified.get(p.paneKey);
   if(damage)p.damage=damage;
  }
  if(mobile&&sash){
   p.sash=sash;p.origin=p[along+'0'];p.width=p[along+'1']-p.origin;
   moveSashPart(p,phase);sash.parts.push(p);
  }
  if(mat)add(p);
  return p;
 };
 item(l,r,base,base+.030,.012,.15,'frame',frame);
 item(l,r,top-.030,top,.012,.15,'frame',frame);
 if(sash)item(l,l+.032,base+.030,top-.030,.012,.15,'frame',frame);
 for(const [a,b,depth,mobile] of [[l+.032,mid+.026,.114,true],[mid-.026,r-.032,.048,false]]){
  const left=a+.052,right=b-.052;
  item(left,right,base+.085,top-.085,depth-.006,depth+.006,'glass',pane,mobile);
  if(mobile&&!sash)item(l,left,base+.030,top-.030,.012,.15,'frame',frame);
  else item(a,left,base+.034,top-.034,depth-.022,depth+(mobile?.009:.022),'frame',frame,mobile);
  if(mobile)item(right,b,base+.034,top-.034,depth-.022,depth+.022,'frame',frame,true);
  else item(right,r,base+.030,top-.030,.012,.15,'frame',frame); // fixed jamb and stile share an extrusion
  for(const y of [base+.034,top-.085])
   item(left,right,y,y+.051,depth-.022,depth+.022,'frame',frame,mobile);
 }
 if(sash){
  const y=base+Math.min(1.01,(top-base)*.43);
  // The near batch draws the actual recess. This point is the interaction
  // anchor and follows the leaf even when the fittings are culled.
  sash.grip=item(l+.041,l+.075,y-.065,y+.065,.136,.138,'trim',null,true);
 }
}
function storeyParts(l){
 if(l.parts)return l.parts;
 const s=l.owner,r=l.rect,t=l.tier,parts=[];
 l.sashes=[];l.modified=s.modified;const add=p=>parts.push(p);
 const holes=hasStair(l)?[s.core.opening]:[];
 if(s.lift&&l.index<s.lift.levels.length-1)holes.push(s.shaft);
 for(const p of subtractCityOpenings(r,holes))add(partBox(p,l.h-.14,l.h,'floor',l.index===s.levels.length-1?MAT.roof:INTERIORS.materials.ceiling));
 if(hasStair(l))addStairParts(l,add);
 suiteParts(l,add);
 if(l.ground&&!s.warehouse){l.parts=parts;return parts;}
 const bottom=l.ground?l.tier.wallBase:l.y0,top=l.h-.14;
 if(top-bottom<.14){l.parts=parts;return parts;}
 const lowRoom=top-bottom<2.0,curtain=t.style===2?curtainMaterials(t.seed):null;
 for(const side of ['N','S','E','W']){
  if(side===t.authoredSide)continue;
  const horizontal=side==='N'||side==='S',a=horizontal?r.x0:r.z0,b=horizontal?r.x1:r.z1,length=b-a;
  const count=Math.max(1,Math.round(length/(t.bay||3))),bay=length/count;
  const sill=bottom+(top-bottom)*(t.style===2?.13:t.style===3?.62:.28);
  const head=bottom+(top-bottom)*(curtain?.935:t.style===3?.86:.85);
  const wall=(a,b,y0,h,inner=0,outer=.2,role='wall',material=curtain?.panel??t.finish)=>{
   if(b<=a||h<=y0)return;
   const p=partBox(wallRect(r,side,a,b,inner,outer),y0,h,role,material);
   p.side=side;p.tint=curtain?0xffffff:t.tint||0xffffff;p.brick=!curtain&&t.brick&&role==='wall';add(p);
   if(role==='wall'&&l.rooms?.length){
    // A plasterboard liner meets the inside of each pier or spandrel. The backing wall supports both layers.
    const finish=constructionFinish(INTERIORS.materials.plaster);
    const liner=partBox(wallRect(r,side,a,b,outer-.001,outer+.0125),y0,h,'trim',finish);
    add(liner);
    if(y0===bottom&&h>bottom+.09)
     add(partBox(wallRect(r,side,a,b,outer+.010,outer+.026),bottom,bottom+.084,'trim',MAT.trim));
   }
  };
  if(lowRoom||s.elevation?.party.includes(side)){wall(a,b,bottom,top);continue;}
  const exit=l.fireDoor?.side===side?l.fireDoor:null;
  if(exit){wall(a,exit.center-.60,bottom,sill);wall(exit.center+.60,b,bottom,sill);}
  else wall(a,b,bottom,sill);
  wall(a,b,head,top);
  // The back-painted panel covers the face of the floor slab. Its cap meets the next unit above.
  if(curtain)wall(a,b,top,l.h,-.026,.002,'trim',curtain.panel);
  const margin=Math.min(bay*.31,curtain?.045:t.style===1?.46:.34);
  for(let i=0;i<count;i++){
   const start=a+i*bay,end=start+bay,from=start+margin,to=end-margin;
   wall(i===0?a:start-margin,from,sill,head);
   if(i===count-1)wall(to,b,sill,head);
   if(exit&&exit.bay===i){
    const u=exit.center,H=bottom+2.15;
    wall(from,u-.60,sill,head);wall(u+.60,to,sill,head);wall(u-.60,u+.60,H,head);
    for(const edge of [u-.60,u+.60])wall(edge-.023,edge+.023,bottom,H,-.046,.12,'frame',MAT.darkMetal);
    wall(u-.62,u+.62,H-.025,H+.028,-.045,.12,'frame',MAT.darkMetal);continue;
   }
   const id=l.index+side+i;
   if(t.style===3&&i%2===1){wall(from,to,sill,head);continue;}
   addGlazing(l,r,side,from,to,sill,head,id,i===Math.floor(count/2)&&!curtain,add,curtain);
   const dressing=(Math.round(t.seed*139)+l.index*31+i*17+side.charCodeAt(0))%13;
   if(t.style!==3&&dressing<5&&i!==Math.floor(count/2)&&typeof PALM_CORNER!=='undefined'){
    const blind=cornerMaterials().blinds[dressing%3],drop=(head-sill)*(.19+.13*dressing);
    wall(from+.05,to-.05,head-drop,head-.045,.245,.265,'trim',blind);
    wall(from+.046,to-.046,head-drop-.031,head-drop+.006,.239,.279,'trim',MAT.metal);
   }
   if(t.style!==2){
    wall(from-.085,to+.085,sill-.076,sill,-.085,.135,'trim',MAT.trim);
    if(t.style===1)wall(from-.075,to+.075,head,head+.10,-.060,.14,'trim',MAT.trim);
   }
  }
 }
 if(l.bedside)FittedHomes.receivers(l,parts);
 l.parts=parts;return parts;
}
function groundGlazing(block,M,from,to,sill,top,print=null){
 const yaw=Math.atan2(M.elements[8],M.elements[10]),side=Math.abs(Math.sin(yaw))>.5?(Math.sin(yaw)>0?'E':'W'):(Math.cos(yaw)>0?'S':'N');
 const rect=lrect(M,from,to,0,0),horizontal=side==='S'||side==='N',a=horizontal?rect.x0:rect.z0,b=horizontal?rect.x1:rect.z1;
 const bundle={...wallRect(rect,side,a-.029,b+.029,-.03,.15),y0:sill-.04,h:top+.04,glazing:true,
  block,parts:[],modified:new Map(),sashes:[]};
 const divisions=Math.max(1,Math.round((b-a)/3.1));
 for(let i=0;i<divisions;i++)addGlazing(bundle,rect,side,a+(b-a)*i/divisions,a+(b-a)*(i+1)/divisions,sill,top,i,true,p=>bundle.parts.push(p));
 block.bld.push(bundle);(block.lightsGlazing||(block.lightsGlazing=[])).push(bundle);
 // Independent quads keep open or missing lites clear in the distant view.
 // The authored storefront print, where present, replaces the proxy glass.
 for(const p of bundle.parts){
  const width=p.x1-p.x0,depth=p.z1-p.z0;
  if(p.role==='glass'){
   const g=new THREE.PlaneGeometry(horizontal?width:depth,p.h-p.y0);
   if(print){
    const uv=g.attributes.uv,reversed=side==='N'||side==='E';
    const half=p.paneKey.endsWith('a')!==reversed?0:.5;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(print.tile+.013+.974*(half+.5*uv.getX(i)))/4,(print.row+.01+.98*uv.getY(i))/2);
   }
   if(!bundle.glassProxy)g.aperture=bundle.glassProxy={};
   g.rotateY(yaw);g.translate((p.x0+p.x1)/2,(p.y0+p.h)/2,(p.z0+p.z1)/2);
   collectBuildingProxy(block,print?.mat??architecturalGlass(true),g);
  }else if(p.role==='frame'){
   const g=new THREE.BoxGeometry(width,p.h-p.y0,depth);
   if(!bundle.frameProxy)g.aperture=bundle.frameProxy={};
   g.translate((p.x0+p.x1)/2,(p.y0+p.h)/2,(p.z0+p.z1)/2);collectBuildingProxy(block,MAT.darkMetal,g);
  }
 }
 return bundle;
}
function moveSashPart(p,phase){
 const key=p.sash.axis,lo=p.origin+p.sash.travel*phase;p[key+'0']=lo;p[key+'1']=lo+p.width;
}
function partMatrix(p,m=new THREE.Matrix4()){
 const x=(p.x0+p.x1)/2,y=(p.y0+p.h)/2,z=(p.z0+p.z1)/2;
 if(p.beam){
  const {axis,length,slope}=p.beam;
  if(axis==='x')m.makeRotationZ(slope).scale(new V3(length,.054,.058));
  else m.makeRotationX(-slope).scale(new V3(.058,.054,length));
 }else m.makeScale(p.x1-p.x0,p.h-p.y0,p.z1-p.z0);
 return m.setPosition(x,y,z);
}
function instancedTintMaterial(source){
 let tinted=CONSTRUCTION.tintMaterials.get(source);
 if(!tinted){
  tinted=source.clone();tinted.onBeforeCompile=source.onBeforeCompile;tinted.customProgramCacheKey=source.customProgramCacheKey;
  CONSTRUCTION.tintMaterials.set(source,tinted);
 }return tinted;
}
function buildPartBatches(parts){
 const groups=new Map(),result=[],pose=new THREE.Matrix4(),paints=new Map();
 for(const p of parts){
  if(!p.mat)continue;
  const key=2*p.mat.id+(p.round?1:0);
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p);
 }
 for(const group of groups.values()){
  const mat=group[0].mat,geom=group[0].round?(CONSTRUCTION.riserGeometry||=new THREE.CylinderGeometry(.5,.5,1,8)):unitBox;
  const view=globalThis.CityView?.orderParts(group);
  const colored=group.some(p=>p.tint&&p.tint!==0xffffff);
  const batch=new THREE.InstancedMesh(geom,colored?instancedTintMaterial(mat):mat,group.length);
  batch.castShadow=!mat.transparent;batch.receiveShadow=true;batch.frustumCulled=false;
  for(let i=0;i<group.length;i++){
   const p=group[i];batch.setMatrixAt(i,partMatrix(p,pose));
   if(colored){
    const tint=p.tint||0xffffff;
    if(!paints.has(tint))paints.set(tint,lin(tint));
    batch.setColorAt(i,paints.get(tint));
   }
   if(p.sash||p.role==='glass')p.draw={batch,i};
  }
  if(group[0].role==='glass'){
   batch.panes=group;
   for(let j=group.length-1;j>=0;j--)if(group[j].damage?.missing)Glazing.removeLite(group[j]);
  }
  globalThis.CityView?.parts(batch,view);
  if(globalThis.VerveSite||globalThis.CityView?.coastalReview||globalThis.CityView?.full)globalThis.VerveShells?.register(batch,group);
  scene.add(batch);result.push(batch);
 }return result;
}
function disposePartBatches(batches){
 for(const b of batches){scene.remove(b);b.dispose();}
}
function nearbyConstruction(x,z,radius,fn){
 const i0=clamp(Math.floor((x-radius)/CELL),0,N-1),i1=clamp(Math.floor((x+radius)/CELL),0,N-1);
 const j0=clamp(Math.floor((z-radius)/CELL),0,N-1),j1=clamp(Math.floor((z+radius)/CELL),0,N-1);
 for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const b=blocks[i*N+j];if(b&&(b.structures||b.lightsGlazing)&&rectDistance(b,x,z)<=radius)fn(b);}
}
function constructionMeshes(x,z){
 const key=Math.floor(x/8)+'/'+Math.floor(z/8);if(key===CONSTRUCTION.visualCell)return;
 CONSTRUCTION.visualCell=key;const next=new Set(),changed=new Set();
 nearbyConstruction(x,z,24,b=>next.add(b));
 for(const b of CONSTRUCTION.near)if(!next.has(b)){
  disposePartBatches(b.partMeshes);b.partMeshes=null;
  for(const r of b.proxies||[]){r.hidden=false;changed.add(r.sector);}
  for(const p of b.suiteDoorBatches||[])p.visible=false;
  for(const g of b.lightsGlazing||[]){
   globalThis.Glazing?.syncProxy(g);
   for(const p of g.parts)p.draw=null;
  }
  for(const s of b.structures||[])for(const l of s.levels){
   if(l.parts)for(const p of l.parts)p.draw=null;
   releaseStoreyParts(l);
  }
 }
 globalThis.FittedHomes?.elevation(x,z,next);
 for(const b of next)if(!CONSTRUCTION.near.has(b)){
  const all=[...(b.escapeParts||[])];
  for(const g of b.lightsGlazing||[])all.push(...g.parts);
  for(const s of b.structures||[])for(const l of s.levels)all.push(...storeyParts(l));
  b.partMeshes=buildPartBatches(all);
  for(const r of b.proxies||[]){r.hidden=true;changed.add(r.sector);}
  for(const p of b.suiteDoorBatches||[])p.visible=true;
 }
 for(const sector of changed)updateProxySector(sector);
 CONSTRUCTION.near=next;globalThis.Glazing?.invalidate();
}
function releaseStoreyParts(l){
 if(l.body||l.lookoutMeshes||l.owner.block.partMeshes||l.sashes?.some(s=>CONSTRUCTION.moving.has(s)))return;
 l.parts=null;l.sashes=null;
}
function physicalParts(holder){
 const parts=holder.glazing?holder.parts:storeyParts(holder),r=holder.rect||holder;
 const body=new CANNON.Body({mass:0,material:PH.mat.concrete,collisionFilterGroup:PHYS_GROUP.world});
 const streamed=!!globalThis.CityView?.full;
 body.deferShapeBounds=streamed;
 body.position.set((r.x0+r.x1)/2,(holder.y0+holder.h)/2,(r.z0+r.z1)/2);
 for(const p of parts){
  if(p.role==='trim'||p.damage?.missing)continue;
  const offset=new CV((p.x1+p.x0)/2-body.position.x,(p.h+p.y0)/2-body.position.y,(p.z1+p.z0)/2-body.position.z);
  if(p.obb){
   const {w,h,d,q}=p.obb;
   body.addShape(new CANNON.Box(new CV(w/2,h/2,d/2),streamed),offset,new CANNON.Quaternion(q.x,q.y,q.z,q.w));
   p.shapeIndex=body.shapeOffsets.length-1;
  }else body.addShape(new CANNON.Box(new CV((p.x1-p.x0)/2,(p.h-p.y0)/2,(p.z1-p.z0)/2),streamed),offset);
  if(p.sash)p.shapeOffset=body.shapeOffsets[body.shapeOffsets.length-1];
  if(p.role==='glass')globalThis.Glazing?.bind(PH.w,body.shapes[body.shapes.length-1],holder,p);
 }
 PH.w.addBody(body);holder.body=body;return body;
}
function streamConstructionPhysics(x,z,y){
 const key=Math.floor(x/12)+'/'+Math.floor(z/12)+'/'+Math.floor(y/2);
 if(key===CONSTRUCTION.physicalCell)return;CONSTRUCTION.physicalCell=key;
 const next=new Set();
 nearbyConstruction(x,z,141,block=>{
  for(const s of block.structures||[]){
   if(rectDistance(s,x,z)>136)continue;
   const local=rectDistance(s,x,z)<40;
   for(const level of s.levels){
    if(!level.ground&&(!local||level.y0>y+3.15))break;
    if(level.ground||level.h>y-3.0)next.add(level);
   }
  }
 });
 for(const [l,body] of CONSTRUCTION.bodies)if(!next.has(l)){
  physRemove(body);l.body=null;for(const p of l.parts)if(p.sash)p.shapeOffset=null;
  CONSTRUCTION.bodies.delete(l);releaseStoreyParts(l);
 }
 for(const l of next)if(!CONSTRUCTION.bodies.has(l))CONSTRUCTION.bodies.set(l,physicalParts(l));
}
function forConstructionParts(r,bottom,top,fn){
 if(r.glazing){for(const p of r.parts)if(p.role!=='trim'&&!p.damage?.missing&&p.h>=bottom&&p.y0<=top)fn(p);return;}
 for(const l of r.levels){
  if(l.y0>top+.15)break;
  if(l.h+.96<bottom)continue;
  for(const p of storeyParts(l))if(p.role!=='trim'&&!p.damage?.missing&&p.h>=bottom&&p.y0<=top)fn(p);
  releaseStoreyParts(l);
 }
}
function constructionWindowAction(pos){
 let choice=null,distance=1.28;
 nearbyConstruction(pos.x,pos.z,2,block=>{
  const consider=sash=>{
   if(sash.y0>pos.y+1.82||sash.h<pos.y+.63)return;
   const g=sash.grip,d=rectDistance(g,pos.x,pos.z);
   if(d>=distance||g.y0>pos.y+1.85||g.h<pos.y+.35)return;
   // Aim a little short of the grip. A neighbouring pier or a tall display
   // must not hand the visitor a control hidden behind it.
   const t=Math.max(0,1-.08/Math.max(.08,d));
   if(rayWorld(pos.x,pos.z,pos.x+((g.x0+g.x1)*.5-pos.x)*t,pos.z+((g.z0+g.z1)*.5-pos.z)*t,
     pos.y+1.32,(g.y0+g.h)*.5,0,false)<1)return;
   choice=sash;distance=d;
  };
  for(const g of block.lightsGlazing||[])if(rectDistance(g,pos.x,pos.z)<1.3)for(const sash of g.sashes)consider(sash);
  for(const s of block.structures||[])if(rectDistance(s,pos.x,pos.z)<1.3){
   for(const l of s.levels)if(l.sashes&&l.y0<=pos.y+.35&&l.h>pos.y+.5)for(const sash of l.sashes)consider(sash);
  }
 });
 if(!choice)return null;
 return {label:choice.target?'CLOSE WINDOW':'SLIDE WINDOW OPEN',hot:true,fn:()=>{
  choice.target=choice.target?0:1;choice.returning=false;CONSTRUCTION.moving.add(choice);noise(.10,610,.075);
 }};
}
function stopSash(sash){
 CONSTRUCTION.moving.delete(sash);
 if(!sash.owner.glazing)releaseStoreyParts(sash.owner);
 else if(!sash.owner.block.partMeshes)globalThis.Glazing?.syncProxy(sash.owner);
}
function advanceSashes(dt,pos){
 for(const sash of CONSTRUCTION.moving){
  const axis=sash.axis;
  // Accelerate out of the stop and ease into the other bumper. Keep elapsed
  // travel separate so reversing halfway never jumps a leaf to its endpoint.
  const duration=Math.min(dt,.075);
  const progress=clamp(sash.progress+(sash.target?1:-1)*duration*2,0,1);
  const next=progress*progress*(3-2*progress);
  if(globalThis.Glazing?.blocked(sash,next,pos,duration)){
   // Retreat once on contact. If both directions are obstructed, leave
   // the sash at rest until the next deliberate action.
   sash.target=sash.target?0:1;
   if(sash.returning||sash.target===sash.phase)stopSash(sash);
   sash.returning=true;
   continue;
  }
  sash.progress=progress;sash.phase=next;
  if(next)sash.owner.modified.set(sash.key,next);else sash.owner.modified.delete(sash.key);
  const body=sash.owner.body;
  for(const p of sash.parts){
   moveSashPart(p,next);
   if(p.draw){p.draw.batch.setMatrixAt(p.draw.i,partMatrix(p));p.draw.batch.instanceMatrix.needsUpdate=true;}
   if(body&&p.shapeOffset)p.shapeOffset[axis]=(p[axis+'0']+p[axis+'1'])/2-body.position[axis];
  }
  if(body){body.aabbNeedsUpdate=true;body.updateBoundingRadius();}
  globalThis.Glazing?.invalidate();
  if(sash.owner.glazing)sash.owner.proxyDirty=true;
  if(next===sash.target)stopSash(sash);
 }
 globalThis.Glazing?.step(pos);
}
