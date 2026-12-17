/* Geometry budgets are in world metres. A merged draw has a stable index prefix:
 * large features first, then smaller exterior pieces, then close detail. Changing
 * drawRange does not rebuild the vertex buffer or alter a single physics body. */
globalThis.CityView=(()=>{
 // Load the selected projections before constructing any batches.
 // Only the dedicated review routes install the review scene.
 let coastalReview=false;
 const full=typeof qp!=='undefined'&&!qp.has('district')&&!globalThis.CompactCity&&!globalThis.VerveSite;
 // Reuse only the projection and scheduling helpers. Keep the ordinary city
 // dimensions, draw distances, actor population and full-resolution targets.
 async function loadPass(name){
  await new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.async=false;
   script.src='js/'+name+'.js';script.onload=resolve;
   script.onerror=()=>reject(Error('Could not load '+script.src));
   document.head.append(script);
  });
 }
 async function prepareReview(district){
  if(full){
   await Promise.all(['streets/verve/render-budget','streets/verve/crowd','streets/compact-render',
    'streets/verve/bounds','streets/verve/shells','streets/verve/fitting-view',
    'streets/verve/occlusion']
    .map(name=>loadPass(name).catch(error=>console.warn(error))));
   return;
  }
  if(QUALITY.level!==2||globalThis.VerveShells)return;
  if(!(district?.key==='cape'&&globalThis.FittedHomes||
       district?.key==='pier'&&globalThis.CoastalSwellReview||
       district?.key==='water'&&globalThis.SupplyReview))return;
  coastalReview=true;
  await Promise.all(['bounds','shells','fitting-view','shade'].map(name=>new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.async=false;script.src='js/streets/verve/'+name+'.js';
   script.onload=resolve;script.onerror=()=>reject(Error('Missing review script '+script.src));
   document.head.append(script);
  })));
 }
 const records=[],screens=[],panels=[];
 // The compact city is much wider than one review street. In High, trim
 // only after the current mirror or main projection and sun are known.
 const bounded=!!globalThis.CompactCity&&(typeof qp==='undefined'||qp.get('batches')!=='off');
 const perEye=bounded||full;
 const eye=new THREE.Vector3(Infinity,Infinity,Infinity),lastShadow=new THREE.Vector3(Infinity,Infinity,Infinity);
 const lastLight=new THREE.Vector3();
 let quality=-1,lastTime=-Infinity;
 const ranges=[
  [1150,238,114,56],
  [1450,348,172,96],
  bounded?[990,202,97,58]:[2200,610,280,145]
 ];
 function classify(g) {
  const b=g.boundingBox;
  const x=b.max.x-b.min.x,y=b.max.y-b.min.y,z=b.max.z-b.min.z;
  if(g.userData?.nearDetail)return 3;
  const span=Math.max(x,z,y);
  // Keep the skyline, long roads, roofs and water in every view. A thin
  // strip doesn't need the range of the wall or roof beneath it.
  if(span>60||y>9||Math.max(x,z)>6&&Math.min(x,z)>2&&(b.max.y<.34||b.min.y>4))return 0;
  if(span>4.4||y>2.5)return 1;
  return span>1.35?2:3;
 }
 // Repeated room fixtures already have a shared template. Retain one copy
 // with the original per-sector distance tests, including its smaller parts.
 const stock=new Map(),placements=new WeakMap();
 function placeFixture(g,source,matrix){
  // In r128 the clone and the template share userData. The transform
  // belongs to this particular copy, including across strip flushes.
  if(full)placements.set(g,{source,matrix});
 }
 function fixtureBatch(b){
  if(!full||b.shadow||b.layer||!b.geos.length||b.mat.transparent||!b.mat.isMeshStandardMaterial||
     b.mat.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile||
     b.mat.displacementMap||!b.geos.every(g=>placements.has(g)))return false;
  const bounds=new THREE.Box3();
  for(const g of b.geos)bounds.union(g.boundingBox);
  for(const g of b.geos){
   const {source,matrix}=placements.get(g);
   let state=stock.get(source);
   if(!state){
    state={rows:[],near:[],seen:[],mesh:null};stock.set(source,state);
   }
   const rank=classify(g),box=g.boundingBox.clone().expandByScalar(.002);
   state.rows.push({bounds,rank,box,matrix});
  }
  return true;
 }
 function installStock(){
  for(const [source,state]of stock){
   const mesh=new THREE.InstancedMesh(source.geometry,source.material,state.rows.length);
   mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.receiveShadow=true;
   mesh.name='Room fixtures';mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
   mesh.visible=false;state.mesh=mesh;
   scene.add(mesh);
  }
 }
 function drawStock(state,outside){
  const {near,seen,mesh}=state;
  let n=0,changed=false;
  for(const row of near){
   if(outside&&outside(row.box))continue;
   if(seen[n]!==row){
    changed=true;seen[n]=row;mesh.setMatrixAt(n,row.matrix);
   }
   n++;
  }
  mesh.count=n;mesh.visible=n>0;
  if(changed)mesh.instanceMatrix.needsUpdate=true;
 }
 function collectStock(pos,r){
  for(const state of stock.values()){
   state.near.length=0;
   for(const row of state.rows)if(distanceSquared(row.bounds,pos.x,pos.y,pos.z)<=r[row.rank]**2)
    state.near.push(row);
   drawStock(state);
  }
 }
 // Each container side has the same corrugations for a given length
 // and winding. A white local mesh receives the original per-box tint.
 // Sector distance and shadow cutoffs still use the source bucket.
 const steelSheets=new Map();
 function foldedSheet(mat,length,height,side,x,y,z,tint,build){
  const key=length+'/'+Math.fround(height)+'/'+side;
  let g=steelSheets.get(key);
  if(!g){
   g=build(0,0,0,height,new THREE.Color(1,1,1));
   g.computeBoundingBox();steelSheets.set(key,g);
  }
  const offset=new THREE.Vector3(x,y,z);
  const box=g.boundingBox.clone().translate(offset);
  const group=geometryBucket(mat,true,0,box);
  const cells=group.sheets??=new Map();
  const cell=key+'/'+Math.floor(x/32)+'/'+Math.floor(z/32);
  if(!cells.has(cell))cells.set(cell,{g,box:new THREE.Box3(),rows:[]});
  const batch=cells.get(cell);
  batch.box.union(box);batch.rows.push({offset,tint});
 }
 function installSheets(b,bounds){
  for(const part of b.sheets.values())bounds.union(part.box);
  const matrix=new THREE.Matrix4();
  for(const {g,box,rows} of b.sheets.values()){
   const sphere=box.getBoundingSphere(new THREE.Sphere());sphere.radius+=.002;
   const mesh=new THREE.InstancedMesh(geometryWithBounds(g,sphere),b.mat,rows.length);
   mesh.name='Corrugated steel';mesh.frustumCulled=true;mesh.matrixAutoUpdate=false;
   mesh.castShadow=mesh.receiveShadow=true;
   for(let i=0;i<rows.length;i++){
    mesh.setMatrixAt(i,matrix.setPosition(rows[i].offset));
    mesh.setColorAt(i,rows[i].tint);
   }
   scene.add(mesh);screen(mesh,bounds,3);
  }
 }
 function batch(b,merge) {
  if(fixtureBatch(b))return null;
  const group=[[],[],[],[]],counts=[0,0,0,0],bounds=new THREE.Box3();
  for(const g of b.geos){
   const rank=classify(g);
   group[rank].push(g);
   counts[rank]+=(g.index||g.attributes.position).count;
   bounds.union(g.boundingBox);
  }
  if(b.sheets){
   installSheets(b,bounds);
   if(!b.geos.length)return null;
  }
  // Preserve the order of transparent surfaces. Only hide the whole batch
  // when its most prominent feature is out of reach.
  const glass=b.mat.transparent;
  if(glass){
   const i=counts.findIndex(n=>n>0),total=counts.reduce((sum,n)=>sum+n,0);
   counts.fill(0);counts[i]=total;
  }
  const pieces=glass?b.geos:group.flat();
  const geometry=merge(pieces);
  geometry.boundingBox=bounds;
  const mesh=new THREE.Mesh(geometry,b.mat);
  mesh.castShadow=b.shadow;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
  if(b.layer)mesh.layers.set(b.layer);
  for(let i=1;i<counts.length;i++)counts[i]+=counts[i-1];
  const row={mesh,counts,bounds,casts:b.shadow};
  if(perEye)row.spans=pageBounds(pieces);
  records.push(row);
  return mesh;
 }
 // Collapse repeated material submissions across the 256 m building strips.
 // Keep one immutable index order and one shared GPU buffer for the current
 // view. Repacking changes only indices. No normals, UVs or colours are lost.
 const clusters=[];
 const frustum=new THREE.Frustum(),vp=new THREE.Matrix4(),look=new THREE.Quaternion();
 let lastAspect=0,lastFov=0;
 // Static surfaces have no CPU normal consumers after merging. Keep all
 // positions, UVs and topology. Encode unit normals as normalized GL shorts
 // (maximum component error 1/65534) and axial normals exactly as bytes.
 let saved=0;
 function packNormals(g){
  const a=g.attributes.normal;
  if(!full||!a||a.itemSize!==3||a.normalized||!(a.array instanceof Float32Array)||
     a.usage!==THREE.StaticDrawUsage||g.morphAttributes.normal)return;
  const src=a.array;
  let axial=true;
  for(let i=0;i<src.length;i++){
   const v=src[i];
   if(!(v>=-1&&v<=1))return;
   if(v!==0&&v!==1&&v!==-1)axial=false;
  }
  const out=axial?new Int8Array(src.length):new Int16Array(src.length);
  const scale=axial?127:32767;
  for(let i=0;i<src.length;i++)out[i]=Math.round(src[i]*scale);
  saved+=src.byteLength-out.byteLength;
  g.setAttribute('normal',new THREE.BufferAttribute(out,3,true));
 }
 // Only immutable city batches enter here. A default untextured material
 // has no UV input. Leave UVs intact on custom programs and mapped surfaces.
 function packSurface(g,m){
  packNormals(g);
  if(!full)return;
  const {uv,color}=g.attributes;
  if(uv&&m.isMeshStandardMaterial&&m.onBeforeCompile===THREE.Material.prototype.onBeforeCompile&&
     m.onBuild===THREE.Material.prototype.onBuild&&!Object.hasOwn(m.defines||{},'USE_UV')&&
     !Object.keys(m).some(k=>m[k]?.isTexture&&k!=='envMap'))g.deleteAttribute('uv');
  else if(uv&&!uv.normalized&&uv.array instanceof Float32Array&&uv.itemSize===2){
   let binary=true;
   for(const v of uv.array)if(v!==0&&v!==1){binary=false;break;}
   if(binary){
    const a=new Uint8Array(uv.array.length);
    for(let i=0;i<a.length;i++)a[i]=uv.array[i]*255;
    g.setAttribute('uv',new THREE.BufferAttribute(a,2,true));
   }
  }
  if(!m.isMeshStandardMaterial||!color||color.normalized||!(color.array instanceof Float32Array)||color.itemSize!==3)return;
  const src=color.array;
  for(let i=0;i<src.length;i++)if(!(src[i]>=0&&src[i]<=1))return;
  const packed=new Uint16Array(src.length);
  for(let i=0;i<src.length;i++)packed[i]=Math.round(src[i]*65535);
  g.setAttribute('color',new THREE.BufferAttribute(packed,3,true));
 }
 // The regular lifts reuse one box for the gates and cabin panels. Keep
 // the original nodes attached for the lift, lighting and physics systems.
 // Only the render passes see the combined, current world transforms.
 const liftGroups=[];
 function indexLifts(){
  if(!full||typeof CITY_WORKS==='undefined'||typeof unitBox==='undefined'||liftGroups.length)return;
  const sets=new Map();
  function add(node){
   if(node?.geometry!==unitBox||!node.material?.isMeshStandardMaterial||node.material.transparent||
      node.customDepthMaterial||node.material.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile||
      node.children.length||node.renderOrder!==0||node.layers.mask!==1)return;
   const key=node.material.id+'/'+node.castShadow+'/'+node.receiveShadow;
   if(!sets.has(key))sets.set(key,[]);
   sets.get(key).push(node);
  }
  for(const lift of CITY_WORKS.lifts||[]){
   if(lift.syncPanels||!lift.cab)continue;
   for(const gate of lift.gates)add(gate.node);
   for(const part of lift.cab.children)if(part.material!==lift.light)add(part);
  }
  for(const nodes of sets.values()){
   if(nodes.length<3)continue;
   const source=nodes[0],mesh=new THREE.InstancedMesh(unitBox,source.material,nodes.length);
   mesh.name='Lift panels';mesh.castShadow=source.castShadow;mesh.receiveShadow=source.receiveShadow;
   mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.visible=false;
   mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
   liftGroups.push({mesh,nodes,used:[]});scene.add(mesh);
  }
 }
 function showLifts(){
  for(const {mesh,nodes,used} of liftGroups){
   let n=0,changed=false;
   const out=mesh.instanceMatrix.array;
   for(const node of nodes){
    const p=node.parent;
    if(!node.visible||!p||p!==scene&&(p.parent!==scene||!p.visible)||node.layers.mask!==1||
       node.geometry!==unitBox||node.material!==mesh.material||node.castShadow!==mesh.castShadow||
       node.receiveShadow!==mesh.receiveShadow)continue;
    const matrix=node.matrixWorld.elements;
    for(let k=0;k<16;k++){
     const i=n*16+k,v=Math.fround(matrix[k]);
     if(out[i]!==v){out[i]=v;changed=true;}
    }
    used[n++]=node;node.visible=false;
   }
   mesh.visible=n>0;mesh.count=n;
   if(changed)mesh.instanceMatrix.needsUpdate=true;
  }
 }
 function restoreLifts(){
  for(const {mesh,used} of liftGroups){
   mesh.visible=false;
   for(const node of used)node.visible=true;
   used.length=0;
  }
 }
 function indexCity(merge) {
  indexLifts();
  globalThis.CityTextures?.trim?.();
  installStock();
  const byMaterial=new Map(),plain=[];
  for(const row of records) {
   const m=row.mesh,g=m.geometry;
   // Glass needs its per-object sorting depth. Animated meshes, external
   // models and appearance overlays never enter this static registry.
   if(m.material.transparent||m.renderOrder!==0||m.material.userData?.planarWater){
    plain.push(row);continue;
   }
   const attrs=Object.entries(g.attributes).map(([n,a])=>n+':'+a.itemSize).sort().join(',');
   const key=m.material.uuid+'/'+m.layers.mask+'/'+attrs;
   if(!byMaterial.has(key))byMaterial.set(key,[]);
   byMaterial.get(key).push(row);
  }
  for(const rows of byMaterial.values()){
   if(rows.length<3){plain.push(...rows);continue;}
   const first=rows[0].mesh;
   const g=merge(rows.map(r=>r.mesh.geometry));
   packSurface(g,first.material);
   if(full)globalThis.CityBuffers?.keep(g);
   const src=g.index.array.slice();
   g.index.setUsage(THREE.DynamicDrawUsage);
   let start=0;
   for(const row of rows) {
    row.start=start;start+=row.mesh.geometry.index.count;
    scene.remove(row.mesh);
    row.mesh.geometry.dispose();
    delete row.mesh;
   }
   // Two draw ranges share vertices and indices. Only the nearer pass casts
   // into the sun map, so an entire coast is never resubmitted as one shadow.
   function segment(casts){
    const geometry=new THREE.BufferGeometry();
    for(const [name,attr] of Object.entries(g.attributes))geometry.setAttribute(name,attr);
    geometry.setIndex(g.index);
    geometry.boundingSphere=g.boundingSphere;
    const mesh=new THREE.Mesh(geometry,first.material);
    mesh.matrixAutoUpdate=false;mesh.visible=false;
    mesh.castShadow=casts;mesh.receiveShadow=true;
    mesh.layers.mask=first.layers.mask;
    scene.add(mesh);return mesh;
   }
   const cluster={rows,src,index:g.index,near:segment(true),far:segment(false)};
   clusters.push(cluster);
   if(perEye)for(const mesh of [cluster.near,cluster.far])eyeBatch(mesh,[]);
  }
  if(perEye)for(const row of plain){
   packSurface(row.mesh.geometry,row.mesh.material);
   if(full)globalThis.CityBuffers?.keep(row.mesh.geometry);
   eyeBatch(row.mesh,row.spans);
  }
  records.length=0;records.push(...plain);
  quality=-1;
 }
 function updateCluster(cluster,pos,r,shadowReach,level) {
  const {rows,index,src,near,far}=cluster;
  let changed=false;
  for(const row of rows){
   const d=distanceSquared(row.bounds,pos.x,pos.y,pos.z);
   const cast=row.casts&&d<shadowReach;
   // A margin around the main frustum protects fast pans, reflections
   // along the street and nearby glass. High keeps the full mirror field.
   let count=0;
   if(cast||d<80**2||level===2||frustum.intersectsBox(row.bounds)){
    for(let i=3;i>=0;i--)if(d<=r[i]*r[i]){count=row.counts[i];break;}
   }
   if(row.count!==count||row.cast!==cast){
    row.count=count;row.cast=cast;changed=true;
   }
  }
  if(!changed)return;
  let n=0;
  for(const mesh of [near,far]){
   const start=n;
   const pages=perEye&&eyeBatches.get(mesh).pages;
   if(pages)pages.length=0;
   for(const row of rows)if(row.count&&row.cast===mesh.castShadow){
    if(pages)for(const page of row.spans){
     if(page.from>=row.count)break;
     page.first=n+page.from;page.last=n+Math.min(page.to,row.count);
     pages.push(page);
    }
    index.array.set(src.subarray(row.start,row.start+row.count),n);
    n+=row.count;
   }
   mesh.geometry.setDrawRange(start,n-start);
   mesh.visible=start!==n;
  }
  if(n){
   index.updateRange.offset=0;index.updateRange.count=n;
   index.needsUpdate=true;
  }
 }
 // Each input geometry is already bounded in world metres. Small runs of
 // adjacent parts keep all sides of a jamb or lamppost together. Retain
 // original ordering and rank boundaries, including transparent batches.
 function pageBounds(pieces){
  const pages=[];
  let current,start=0;
  for(const g of pieces){
   const b=g.boundingBox;
   if(!current||start-current.from>=768){
    current={box:b.clone(),from:start,first:start};pages.push(current);
   }else current.box.union(b);
   start+=(g.index||g.attributes.position).count;
   current.to=current.last=start;
  }
  for(const p of pages)p.box.expandByScalar(.025);
  return pages;
 }
 const eyeBatches=new Map(),changedEyes=[];
 let stockEye=false;
 const identity=new THREE.Matrix4(),kept=[];
 let bytes=0;
 function eyeBatch(mesh,pages){
  eyeBatches.set(mesh,{mesh,pages,geometry:mesh.geometry,views:new WeakMap()});
 }
 // Each view shares the city's vertices. Most short runs need only two
 // offsets. Spend a bounded amount on sparse index copies for big gaps.
 function pack(state,camera,size){
  const g=state.geometry,src=g.index;
  let v=state.views.get(camera);
  if(!v){
   const capacity=full?Math.min(src.count,Math.max(3072,Math.ceil(size*1.35))):src.count;
   const cost=capacity*src.array.BYTES_PER_ELEMENT;
   if(bytes+cost>12*1024*1024)return;
   bytes+=cost;
   const view=geometryWithBounds(g,g.boundingSphere);
   view.setIndex(new THREE.BufferAttribute(new src.array.constructor(capacity),1).setUsage(THREE.DynamicDrawUsage));
   v={view,ranges:[],version:-1};state.views.set(camera,v);
  }
  const {view,ranges}=v;
  // A wider projection may exceed the scratch space. The caller retains
  // the conservative first-to-last range in the original index buffer.
  if(size>view.index.count)return;
  let changed=v.version!==src.version||ranges.length!==kept.length;
  if(!changed)for(let i=0;i<kept.length;i++)if(ranges[i]!==kept[i]){changed=true;break;}
  if(changed){
   let n=0;
   for(let i=0;i<kept.length;i+=2){
    const a=kept[i],b=kept[i+1];
    ranges[i]=a;ranges[i+1]=b;
    view.index.array.set(src.array.subarray(a,b),n);n+=b-a;
   }
   ranges.length=kept.length;v.version=src.version;
   view.index.updateRange.offset=0;view.index.updateRange.count=size;
   view.index.needsUpdate=true;view.setDrawRange(0,size);
  }
  state.mesh.geometry=view;
 }
 // r128 computes the shadow map inside the main render. A discarded
 // page must miss both projections. Any additional active light falls
 // back to the complete set of casters.
 const sunVolume=new THREE.Frustum(),sunProjection=new THREE.Matrix4();
 function fitSun(standardSun){
  if(!full||!standardSun||typeof sun==='undefined'||!sun.shadow?.camera||!globalThis.VerveShells||
     typeof helis!=='undefined'&&helis.length)return null;
  const c=sun.shadow.camera;
  return sunVolume.setFromProjectionMatrix(sunProjection.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
 }
 function selectEye(c,standardSun,outside){
  if(!perEye||changedEyes.length||stockEye)return;
  if(stock.size){
   stockEye=true;
   for(const state of stock.values())drawStock(state,outside);
  }
  const shade=fitSun(standardSun);
  for(const state of eyeBatches.values()){
   const {mesh:m,geometry:g,pages}=state;
   if(!m.visible||!m.layers.test(c.layers)||standardSun&&m.castShadow&&!shade||!m.matrixWorld.equals(identity)||
      m.geometry!==g||m.material.displacementMap||m.userData.displaced)continue;
   const {start,count}=g.drawRange,end=start+count;
   if(!count)continue;
   kept.length=0;
   let size=0;
   for(const p of pages){
    if(p.first>=end)break;
    if(p.last<=start)continue;
    if(outside(p.box)&&!(shade&&m.castShadow&&shade.intersectsBox(p.box)))continue;
    const a=Math.max(start,p.first),b=Math.min(end,p.last);
    if(kept.length&&kept[kept.length-1]===a)kept[kept.length-1]=b;
    else kept.push(a,b);
    size+=b-a;
   }
   if(size===count)continue;
   state.start=start;state.count=count;changedEyes.push(state);
   if(!size){m.visible=false;continue;}
   const first=kept[0],span=kept[kept.length-1]-first;
   if(span-size>=3072&&!m.material.transparent)pack(state,c,size);
   if(m.geometry===g)g.setDrawRange(first,span);
  }
 }
 // Never filter a shadow caster using just the eye when the same render
 // call also draws a shadow map. Mirrors have their own clipped projections.
 const passVolume=new THREE.Frustum(),passMatrix=new THREE.Matrix4();
 const outsidePass=box=>!passVolume.intersectsBox(box);
 function selectFull(c,standardSun){
  if(!full||QUALITY.level!==2||scene.overrideMaterial||renderer.localClippingEnabled)return;
  passVolume.setFromProjectionMatrix(passMatrix.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
  selectEye(c,standardSun,outsidePass);
 }
 function restoreEye(){
  if(stockEye){
   stockEye=false;
   for(const state of stock.values())drawStock(state);
  }
  for(const s of changedEyes){
   s.mesh.visible=true;s.mesh.geometry=s.geometry;
   s.geometry.setDrawRange(s.start,s.count);
  }
  changedEyes.length=0;
 }
 // Window jambs, stair rods and utility sleeves are instanced by material.
 // Cull small groups in world coordinates without touching the order of live
 // sashes. Anything large enough to shade the street stays in the prefix.
 const interiorBatches=new Map();
 function orderParts(rows){
  if(rows.length<64||rows[0].mat.transparent)return null;
  const fixed=[],groups=new Map();
  for(const row of rows){
   const width=row.x1-row.x0,depth=row.z1-row.z0;
   if(row.sash||!['frame','trim'].includes(row.role)||
    (!row.round&&Math.max(width,depth)>3.9)){fixed.push(row);continue;}
   const x=Math.floor(row.x0/9),y=Math.floor(row.y0/7),z=Math.floor(row.z0/9);
   const key=x*1e6+y*1000+z;
   let group=groups.get(key);
   if(!group){group={items:[],bounds:new THREE.Box3()};groups.set(key,group);}
   const {min,max}=group.bounds;
   min.x=Math.min(min.x,row.x0);min.y=Math.min(min.y,row.y0);min.z=Math.min(min.z,row.z0);
   max.x=Math.max(max.x,row.x1);max.y=Math.max(max.y,row.h);max.z=Math.max(max.z,row.z1);
   group.items.push(row);
  }
  if(!groups.size)return null;
  const ranges=[];
  let k=0;
  for(const p of fixed)rows[k++]=p;
  for(const group of groups.values()){
   ranges.push({start:k,count:group.items.length,bounds:group.bounds.expandByScalar(1)});
   for(const p of group.items)rows[k++]=p;
  }
  return {prefix:fixed.length,ranges};
 }
 function parts(mesh,plan){
  if(!plan)return;
  const matrix=mesh.instanceMatrix;
  matrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor?.setUsage(THREE.DynamicDrawUsage);
  // High selects its own camera-specific spans. Retain a second
  // copy of the fixed tail only while a lower preset needs it.
  const store={...plan,matrices:null,colors:null};
  interiorBatches.set(mesh,store);
  mesh.addEventListener('dispose',()=>interiorBatches.delete(mesh));
  quality=-1;
 }
 function selectParts(mesh,data,level,pos){
  if(level===2&&!data.matrices)return;
  let change=false,all=true;
  for(const r of data.ranges){
   const d2=distanceSquared(r.bounds,pos.x,pos.y,pos.z);
   const visible=level===2||d2<17*17||frustum.intersectsBox(r.bounds);
   if(!visible)all=false;
   if(visible!==r.visible){r.visible=visible;change=true;}
  }
  if(!change||all&&!data.matrices)return;
  if(!data.matrices){
   data.matrices=mesh.instanceMatrix.array.slice(data.prefix*16);
   data.colors=mesh.instanceColor?.array.slice(data.prefix*3);
  }
  const {prefix,ranges,matrices,colors}=data;
  let count=prefix;
  for(const r of ranges)if(r.visible){
   const i=r.start-prefix;
   mesh.instanceMatrix.array.set(matrices.subarray(i*16,(i+r.count)*16),count*16);
   if(colors)mesh.instanceColor.array.set(colors.subarray(i*3,(i+r.count)*3),count*3);
   count+=r.count;
  }
  mesh.count=count;mesh.visible=count>0;
  if(all)data.matrices=data.colors=null;
  // Use a full upload. A sash on the other end of the building may change in
  // the same tick and cannot share a restricted updateRange.
  mesh.instanceMatrix.needsUpdate=true;
  if(colors)mesh.instanceColor.needsUpdate=true;
 }
 function screen(mesh,box,reach=1){
  // Registry for unmoving, repeated fittings (doors and roadside posts).
  // Dynamic props are allowed to extend the bound after a knock.
  screens.push({mesh,box,reach,casts:mesh.castShadow});
 }
 function facade(sector) {panels.push(sector);}
 function distanceSquared(b,x,y,z){
  const dx=Math.max(b.min.x-x,0,x-b.max.x),dy=Math.max(b.min.y-y,0,y-b.max.y),dz=Math.max(b.min.z-z,0,z-b.max.z);
  return dx*dx+dy*dy+dz*dz;
 }
 function collect(pos,level) {
  const rotated=(clusters.length||interiorBatches.size)&&(Math.abs(look.dot(camera.quaternion))<.99985||
   Math.abs(lastFov-camera.fov)>1||lastAspect!==camera.aspect);
  if(level===quality && eye.distanceToSquared(pos)<3**2&&!rotated)return;
  eye.copy(pos);quality=level;
  const r=ranges[level],shadowReach=[61,83,bounded?78:116][level]**2;
  const x=pos.x,y=pos.y,z=pos.z;
  collectStock(pos,r);
  if(clusters.length||interiorBatches.size){
   look.copy(camera.quaternion);lastFov=camera.fov;lastAspect=camera.aspect;
   vp.copy(camera.projectionMatrix);
   vp.elements[0]*=.83;vp.elements[5]*=.83;
   frustum.setFromProjectionMatrix(vp.multiply(camera.matrixWorldInverse));
   for(const [mesh,data] of interiorBatches)selectParts(mesh,data,level,pos);
   for(const cluster of clusters)updateCluster(cluster,pos,r,shadowReach,level);
  }
  for(const entry of records){
   const {mesh,counts,bounds}=entry,d2=distanceSquared(bounds,x,y,z);
   let count=0;
   for(let i=3;i>=0;i--)if(d2<=r[i]*r[i]){count=counts[i];break;}
   mesh.geometry.setDrawRange(0,count);
   mesh.visible=count>0;
   mesh.castShadow=entry.casts&&d2<shadowReach;
  }
  for(const {mesh,box,reach,casts} of screens){
   if(mesh.userData.displaced)continue;
   const d=distanceSquared(box,x,y,z);
   mesh.visible=d<=r[reach]*r[reach];
   mesh.castShadow=casts&&d<shadowReach;
  }
  // Window frames and exterior steel stair treads measure only a few
  // centimetres. Keep the actual facade itself in the long-distance batches.
  for(const sector of panels){
   let changed=false;
   const far=[112,156,245][level];
   for(const row of sector.ranges){
    const dx=Math.max(0,Math.abs(row.x-x)-32),dz=Math.max(0,Math.abs(row.z-z)-32);
    const culled=dx*dx+dz*dz>far*far;
    if(culled!==row.culled){row.culled=culled;changed=true;}
   }
   if(changed)updateProxySector(sector);
  }
 }
 // Three r128 does not update skinned bounds when bones move, and quite
 // correctly disables individual mesh tests for these actors. Test the whole
 // performance volume instead, without changing activity, clocks or leases.
 const excluded=[],castFrustum=new THREE.Frustum(),actorSphere=new THREE.Sphere();
 function visibleActors() {
  if(typeof peds==='undefined'||QUALITY.level===2)return;
  castFrustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  function actor(o,owner,radius) {
   if(!o?.visible||!owner.pos)return;
   actorSphere.center.copy(owner.pos);actorSphere.center.y+=1;
   actorSphere.radius=radius;
   // Preserve near shadows and projected motion on both sides of a turn.
   if(actorSphere.center.distanceToSquared(camera.position)<=(radius+8)**2||castFrustum.intersectsSphere(actorSphere))return;
   excluded.push(o);o.visible=false;
  }
  for(const pool of [peds,cops,guards,gang,departmentPeople])
   for(const p of pool)if(!p.down&&!p.downT&&!p.c?.body)actor(p.c?.root,p,2.4);
  for(const c of cars)if(c.mesh)actor(c.mesh,c,Math.max(4,c.spec.L*.8));
 }
 function restore() {
  restoreLifts();
  for(const object of excluded)object.visible=true;
  excluded.length=0;
 }
 function prepare(t) {
  const pos=camera.position,level=QUALITY.level;
  camera.updateMatrixWorld();
  globalThis.prepareForestView?.(camera);
  collect(pos,level);
  visibleActors();
  // Update a single time across the reflected and main passes. Invisible top-
  // level groups are updated again before they can re-enter the renderer.
  scene.autoUpdate=false;
  for(const object of scene.children)if(object.visible)object.updateMatrixWorld();
  showLifts();
  const interval=level===0?1/16:level===1?1/26:0;
  const change=t-lastTime;
  // A paused agent can redraw at the same simulation time after travel or a
  // weather change. Regenerate the shadow for any such discontinuity.
  const budget=level===2?globalThis.VerveFrame:null;
  const due=budget?budget.sunlight(t,change):change<=0||change>=interval;
  const refresh=due||lastShadow.distanceToSquared(pos)>1||
   lastLight.distanceToSquared(sun.position)>3||!sun.shadow.map;
  budget?.lighting(t,refresh);
  renderer.shadowMap.autoUpdate=false;
  if(refresh){
   lastTime=t;lastShadow.copy(pos);lastLight.copy(sun.position);
  }
  return refresh;
 }
 // Warm the actual starting block behind the loading screen. No simulation
 // tick, relocation, input or additional city is involved. Submit each
 // orientation separately so the progress overlay stays responsive.
 async function warmStreet(){
  if(!full||QUALITY.level!==2||typeof renderFrame!=='function')return;
  const initial=camera.quaternion.clone(),up=new THREE.Vector3(0,1,0);
  const turn=new THREE.Quaternion();
  const api=renderer.getContext();
  try{
   for(const angle of [Math.PI*.5,Math.PI,-Math.PI*.5]){
    await new Promise(resolve=>setTimeout(resolve,0));
    if(api.isContextLost())return;
    camera.quaternion.copy(initial).premultiply(turn.setFromAxisAngle(up,angle));
    renderFrame(0);
   }
  }finally{
   camera.quaternion.copy(initial);camera.updateMatrixWorld();
  }
  if(api.isContextLost())return;
  renderFrame(0);
  if(!api.fenceSync)return;
  const fence=api.fenceSync(api.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(!fence)return;
  try{
   api.flush();
   const limit=performance.now()+1500;
   while(performance.now()<limit&&api.clientWaitSync(fence,0,0)===api.TIMEOUT_EXPIRED){
    await new Promise(resolve=>setTimeout(resolve,16));
   }
  }finally{api.deleteSync(fence);}
 }
 function beforeMain(refresh) {
  // ShadowMap's autoUpdate=false also applies to mirrors. Request the pass
  // only after they have finished, for the main eye position.
  renderer.shadowMap.needsUpdate=refresh;
 }
 return {prepareReview,get coastalReview(){return coastalReview;},
  batch,foldedSheet,placeFixture,orderParts,parts,screen,facade,collect,indexCity,prepare,beforeMain,restore,
  full,bounded,packSurface,warmStreet,fitSun,selectFull,selectEye,restoreEye,packNormals,get normalBytesSaved(){return saved;}};
})();
