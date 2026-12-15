// Isolated Workshop views and street culling use shipped Three, GLBs and
// weather shaders. No drawing context or complete city needed for this check.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file));
const ctx=vm.createContext({THREE,assert,console,performance,URL,Blob,TextDecoder,ArrayBuffer,
 navigator:{userAgent:'node'},fetch:async name=>({ok:true,json:()=>JSON.parse(read(name))})});
ctx.self=ctx;
const run=src=>vm.runInContext(src,ctx);
const load=file=>run(read(file).toString());
load('lib/GLTFLoader.js');
THREE.FileLoader.prototype.load=function(name,done){
 const bytes=read(name);
 queueMicrotask(()=>done(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)));
};
const loaded=new Set();
THREE.TextureLoader.prototype.load=function(name,done){
 if(name.startsWith('tex/')){
  assert(!loaded.has(name),'reuse a texture across GLBs and preview instances');
  loaded.add(name);assert(read(name).length>2048);
 }
 const texture=new THREE.Texture();
 texture.name=name;
 queueMicrotask(()=>done(texture));
 return texture;
};
run('const V3=THREE.Vector3');
for(const file of ['scenery/scenery-library','scenery/urban-planting','scenery/city-vegetation','environment/microclimate'])
 load('js/'+file+'.js');
const P=ctx.UrbanPlanting;
function shader(mat){
 const {vertexShader,fragmentShader}=THREE.ShaderLib[mat.isMeshDepthMaterial?'depth':'standard'];
 const s={vertexShader,fragmentShader,uniforms:{}};
 mat.onBeforeCompile(s);return s;
}
function closedBuds(g){
 const ix=g.index.array;
 assert(g.userData.buds.length>=5);
 for(const [start,end] of g.userData.buds){
  const edges=new Map();
  for(let i=start;i<end;i+=3)for(let k=0;k<3;k++){
   const a=ix[i+k],b=ix[i+(k+1)%3];
   assert.notEqual(a,b);
   const key=Math.min(a,b)+','+Math.max(a,b);
   edges.set(key,(edges.get(key)||0)+(a<b?1:-1));
  }
  assert.equal(edges.size,(end-start)/2,'every triangle edge has exactly one neighbour');
  assert([...edges.values()].every(n=>n===0),'opposite winding across every bud seam');
 }
}
function checkPalmJoints(geometry){
 const p=geometry.attributes.position;
 const foot=new THREE.Vector3(),line=new THREE.Line3(),sample=new THREE.Vector3();
 let offset=0,gap=0;
 for(const count of [13,15,5]){
  const ribs=[];
  for(let f=0;f<count;f++){
   const row=[];
   for(let j=0;j<16;j++){
    const centre=new THREE.Vector3();
    for(let k=0;k<7;k++)centre.add(sample.fromBufferAttribute(p,offset+128*f+8*j+k));
    row.push(centre.divideScalar(7));
   }
   ribs.push(row);
  }
  offset+=count*128;
  for(const row of ribs)for(let blade=0;blade<74;blade++){
   foot.fromBufferAttribute(p,offset).lerp(sample.fromBufferAttribute(p,offset+1),.5);
   let best=Infinity;
   for(let j=1;j<16;j++){
    line.set(row[j-1],row[j]).closestPointToPoint(foot,true,sample);
    best=Math.min(best,sample.distanceTo(foot));
   }
   gap=Math.max(gap,best);
   offset+=7;
  }
 }
 assert.equal(offset,p.count);assert(gap<.000001,'every pinna is attached to the bent rib');
 console.log('Palm blade root maximum gap at rest',gap,'m');
}
function inspect(root,id){
 const meshes=root.children.filter(m=>m.isInstancedMesh);
 assert.equal(meshes.length,id==='sycamore'?4:id==='palm'?2:1);
 let triangles=0;
 for(const m of meshes){
  const g=m.geometry;
  for(const attr of Object.values(g.attributes)){
   assert.equal(attr.count,g.attributes.position.count);
   assert(attr.array.every(Number.isFinite));
  }
  assert(g.index.count%3===0&&g.index.array.every(i=>i<g.attributes.position.count));
  triangles+=g.index.count/3;
  const s=shader(m.material);
  assert(!s.fragmentShader.includes('uCover'));
  assert(s.fragmentShader.includes('roughnessFactor=mix'));
  assert.equal(s.uniforms.uWetness,root.userData.studio.uWetness);
  if(m.customDepthMaterial){
   const depth=shader(m.customDepthMaterial);
   const motion=s.vertexShader.match(/vec3 az=[\s\S]*?(?=#include <morphtarget_vertex>)/)?.[0].trim();
   assert(motion&&motion.includes('windAt(az+'));
   assert(depth.vertexShader.includes(motion),'shadow geometry shares all stem and tip bends');
   assert.equal(depth.uniforms.treeTime,s.uniforms.treeTime);
  }else assert(!s.vertexShader.includes('windAt('),'iron and trapped litter stay fixed');
 }
 if(id==='roses'){
  const rose=meshes[0],g=rose.geometry;
  closedBuds(g);
  assert(rose.material.map.name.endsWith('rose-leaf.png'));
  assert.equal(rose.customDepthMaterial.map,rose.material.map);
  assert.equal(rose.material.alphaTest,rose.customDepthMaterial.alphaTest);
  assert(shader(rose.customDepthMaterial).fragmentShader.includes('if(vUv.y>'));
  assert(g.index.count/3<27000&&g.index.count/3>20000);
  let ribs=0;
  for(let k=0;k<g.attributes.uv.count;k++)if(g.attributes.uv.getX(k)===.5&&g.attributes.uv.getY(k)===.5)ribs++;
  assert(ribs>=700,'dense compound foliage with bent midribs');
 }else{
  const trunk=meshes[0],p=trunk.geometry.attributes.position,uv=trunk.geometry.attributes.uv;
  assert(trunk.material.map.name.endsWith(id+'-bark.png'));
  assert.equal(trunk.material.map,trunk.material.bumpMap);
  assert.equal(trunk.material.map.wrapT,THREE.RepeatWrapping);
  const n=id==='palm'?21:29;
  const dy=[];
  for(let j=0;j<n;j++)assert(p.getY(j)<0,'an entire ring is embedded below grade');
  for(let j=0;j<p.count&&p.getY(j)<(id==='palm'?10:4);j+=n){
   dy.push(uv.getY(j));
   assert(Math.hypot(p.getX(j)-p.getX(j+n-1),p.getY(j)-p.getY(j+n-1),p.getZ(j)-p.getZ(j+n-1))<1e-5);
  }
  assert(Math.max(...dy)-Math.min(...dy)>(id==='palm'?8:3),'bark tiles by length');
  if(id==='palm'){
   checkPalmJoints(meshes[1].geometry);
   assert(trunk.geometry.boundingBox.getSize(new THREE.Vector3()).x>1.12);
   // The old hoops were separate strips. Every vertex belongs to a
   // continuous stack of rings from the ground up to the crown.
   assert.equal((p.count/n-1)*(n-1)*6+(n-3)*3,trunk.geometry.index.count);
   for(let j=n;j<p.count;j++)assert(p.getY(j)>p.getY(j-n));
  }else{
   const crown=meshes[1],grate=meshes[2].geometry.attributes.position;
   assert(crown.material.map.name.endsWith('sycamore-spray.png'));
   assert.equal(crown.material.map,crown.customDepthMaterial.map);
   assert(shader(crown.material).vertexShader.includes('weight*uv.y'),'petioles remain fixed to their branches');
   const colour=crown.geometry.attributes.color;
   let amber=0,green=0;
   const blades=crown.geometry.attributes.position;
   assert.equal(blades.count,504*9);
   assert(crown.geometry.boundingBox.getSize(new THREE.Vector3()).x>7.35);
   for(let j=0;j<colour.count;j+=9){
    if(colour.getX(j)>colour.getY(j))amber++;else green++;
   }
   assert(amber>45&&green>300);
   const normals=meshes[2].geometry.attributes.normal;
   let flat=0;
   for(let j=0;j<normals.count;j++)if(normals.getY(j)>.9999&&grate.getY(j)>.0209)flat++;
   assert(flat>=56*16,'top casting faces retain a flat normal at the edge');
   let opening=Infinity,rootMax=0;
   for(let j=0;j<grate.count;j++){
    opening=Math.min(opening,.83*Math.hypot(grate.getX(j),grate.getZ(j)));
    assert(Math.max(Math.abs(grate.getX(j)),Math.abs(grate.getZ(j)))<.98);
   }
   for(let j=0;j<p.count;j++)if(p.getY(j)<.115)rootMax=Math.max(rootMax,Math.hypot(p.getX(j),p.getZ(j)));
   assert(rootMax<opening-.035,'no iron contacts the bark at the flare');
  }
 }
 for(const hz of [24,30,60]){
  const u=root.userData.studio;
  u.clock.value=0;
  for(let i=0;i<2*hz;i++)P.advance(root,1/hz,12,.81);
  assert(Math.abs(u.clock.value-2)<1e-9);assert(Math.abs(u.uWind.value.length()-12)<1e-6);
  P.advance(root,.4,0,0);
  assert.equal(u.uWind.value.length(),0);assert.equal(u.uWetness.value,0);
 }
 console.log(id,triangles,'isolated triangles',meshes[0].geometry.boundingBox.getSize(new THREE.Vector3()).toArray());
}
function gardens(){
 const entries=[{cx:21,x0:17,x1:25,cz:22,entry:{x:25.52,z:23.39}},
  {cx:43,x0:39,x1:47,cz:22,entry:{x:38.48,z:20.61}}];
 const park={i:4,j:4,x0:264,x1:312,z0:264,z1:312,park:true};
 const spots=P.beds([park,{...park,i:13,j:10}],entries,[]);
 assert.equal(spots.length,16);
 const close=P.piece('roses',true,0),far=P.piece('roses',false,0);
 const middle=P.piece('roses','middle',0);
 for(const tier of [close,middle,far])closedBuds(tier.geo);
 assert.equal(close,P.piece('roses',true,0));
 assert(middle.geo.index.count<close.geo.index.count*.32);
 assert(far.geo.index.count<middle.geo.index.count*.2);
 assert.notDeepEqual(close.geo.attributes.position.array,P.piece('roses',true,1).geo.attributes.position.array);
 for(const spot of spots){
  const g=P.piece('roses',true,spot.variant).geo.attributes.position;
  let radius=0;
  for(let j=0;j<g.count;j++)radius=Math.max(radius,Math.hypot(g.getX(j),g.getZ(j))*spot.scale);
  radius+=.2; // extra room for wind
  if(spot.x<80){
   const house=entries[Number(spot.x>32)];
   assert(Math.abs(spot.z-house.entry.z)>.48+radius);
   assert(Math.abs(spot.x-32)>.57+radius);
   assert.equal(spot.y,.161);
  }else{
   const x=Math.abs(spot.x-288),z=Math.abs(spot.z-288);
   assert(Math.min(x,z)>1.5+radius&&Math.abs(x-z)>Math.SQRT2*(1.3+radius));
   assert(Math.hypot(x,z)>8.5+radius);assert.equal(spot.y,.17);
  }
 }
 const t=spots[0];
 assert.equal(P.beds([],entries,[[t.x,t.z,1]]).length,3);
}
async function street(){
 const core=read('js/core.js').toString(),sky=read('js/environment/atmosphere.js').toString();
 run(core.slice(core.indexOf('function geometryWithBounds('),core.indexOf('function addGeo(')));
 run(core.slice(core.indexOf('const WETCODE='),core.indexOf('function makeWet(')));
 run('const WEATHER_ORIGIN=-32,WEATHER_MAP_SIZE=1024,WEATHER_CELL=2');
 run(sky.slice(sky.indexOf('const climateUniforms='),sky.indexOf('let weatherCover=')));
 run(`
  const camera=new THREE.PerspectiveCamera(58,16/9,.05,1200),scene=new THREE.Scene();
  const QUALITY={level:0},WATERT={value:1},player={pos:new V3()},caseCamera={focus:null},keyDirection=new V3(0,1,0);
  const CITY_WORKS={walkups:[{x0:594.7,x1:626.75,z0:590,z1:624.1},{x0:972.5,x1:1010.75,z0:590,z1:626}]};
  let blockOf=(x,z)=>z===-25?{park:true}:z===-38?{dist:'suburb'}:{dist:'oldtown'};
  const groundY=()=>.15;
  const book={bld:[{construction:true,x0:226.5,x1:244,z0:340.90,z1:349.05,h:18.5}]};
  const coffee={x0:584,x1:632,z0:584,z1:632},market={x0:968,x1:1016,z0:584,z1:632};
  const limitsFor=(b,x,z,s,p)=>forestClearance(b,x,z,s,p).map(v=>Number(v.toFixed(3)));
  assert.deepEqual(limitsFor(book,246.5,343.15,1,false),[2.19,32,32,32]);
  assert.deepEqual(limitsFor(coffee,627.77,598.58,1.10,false),[.42,32,32,32]);
  assert.deepEqual(limitsFor(market,971.48,614.83,1.08,true),[32,32,.42,32]);
  const points=[[0,-8,1],[0,-25,1],[0,-38,1],[0,-50,1],[0,-160,1],[0,125,1]];
  startForestSpecies(points,[],false);
  updateForestLOD(0,true);
 `);
 const world=read('js/world.js').toString();
 assert(!world.includes('snowOnLeaves('));
 assert(world.includes('bindFallbackCanopy(leaves,lm,false)')&&world.includes('bindFallbackCanopy(palmLeaves,pm,true)'));
 for(const palm of [false,true]){
  const dummy=new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.MeshStandardMaterial({map:new THREE.Texture(),alphaTest:.42}),1);
  ctx.bindFallbackCanopy(dummy,dummy.material,palm);
  const colour=shader(dummy.material),depth=shader(dummy.customDepthMaterial);
  for(const pass of [colour,depth]){
   assert(!pass.vertexShader.includes('facadeLimits'));
   assert(pass.vertexShader.includes('localWind'));
  }
  assert(colour.fragmentShader.includes('uSnowCover'));
  assert.equal(dummy.customDepthMaterial.map,dummy.material.map);
  assert.equal(dummy.customDepthMaterial.alphaTest,dummy.material.alphaTest);
 }
 await run('Promise.all(sceneryModels.values())');
 await new Promise(resolve=>setImmediate(resolve));
 run(`
  assert(CITY_FOREST.species[0].ready);
  const pits=CITY_FOREST.sectors.find(s=>s.kind==='grate');
  assert.equal(pits.roots.length,4);
  const streetTrees=CITY_FOREST.sectors.filter(s=>s.kind==='sycamore');
  const eye=(x,z,direction)=>{
   camera.position.set(x,2,z);camera.lookAt(x,2,z+direction);camera.updateMatrixWorld();prepareForestView(camera);
  };
  const selected=stands=>stands.flatMap(s=>s.tiers.map(t=>t.slots.slice(0,t.count).map(p=>p.z)));
  const roots=()=>selected(streetTrees).flat().sort((a,b)=>a-b);
  eye(0,0,-1);assert.deepEqual(roots(),[-160,-50,-38,-25,-8]);
  assert.deepEqual(selected([pits]),[[-8],[]]);
  const old=streetTrees.flatMap(s=>s.tiers.map(t=>t.matrices.version));
  eye(0,0,-1);assert.deepEqual(old,streetTrees.flatMap(s=>s.tiers.map(t=>t.matrices.version)));
  eye(0,0,1);assert.deepEqual(roots(),[-8,125]);
  keyDirection.set(0,.16,-1).normalize();eye(0,0,1);
  assert(roots().includes(-25),'an offscreen low-sun caster is still drawn');
  keyDirection.set(0,1,0);eye(0,0,1);assert.deepEqual(roots(),[-8,125]);
  eye(0,720,1);assert.equal(roots().length,0);
  eye(0,0,-1);assert.deepEqual(roots(),[-160,-50,-38,-25,-8]);
  for(const s of streetTrees)for(const t of s.tiers){
   for(const mesh of t.group.children)assert.equal(mesh.geometry.attributes.facadeLimits,t.limits);
   for(let i=0;i<t.count;i++){
    assert.equal(t.matrices.array[i*16+14],t.slots[i].z);
    assert.deepEqual(Array.from(t.limits.array.slice(i*4,i*4+4)),t.slots[i].limits);
   }
  }
 `);
 await run(`
  const blocks=[{i:4,j:4,x0:264,x1:312,z0:264,z1:312,park:true}];
  const TREES=[],GARDENS={houses:[]};
  plantRoseBeds()
 `);
 run(`
  const shrubs=CITY_FOREST.sectors.filter(s=>s.kind==='roses');
  assert.equal(shrubs.length,2);
  const spot=shrubs[0].roots[0];
  eye(spot.x,spot.z+2,-1);assert(shrubs[0].lods[0].visible);
  eye(spot.x,spot.z+6,-1);assert(shrubs[0].lods[1].visible);
  eye(spot.x,spot.z+17,-1);assert(shrubs[0].lods[2].visible);
  eye(spot.x,spot.z+130,-1);assert(shrubs.every(s=>s.lods.every(g=>!g.visible)));
 `);
 const leaves=run('streetTrees[0].lods[0].children[1].material');
 const city=shader(leaves);
 assert.equal(city.uniforms.uCover,run('climateUniforms.uCover'));
 assert(city.vertexShader.includes('attribute vec4 facadeLimits'));
 assert(shader(run('streetTrees[0].lods[0].children[1].customDepthMaterial')).vertexShader.includes('vec2 retreat='));
 assert(city.fragmentShader.includes('fbm2(vCanopy')&&city.fragmentShader.includes('vCanopy.y>=coverHeight'));
 assert(city.vertexShader.includes('float flutter='));
}
// Count the active instance prefixes while panning through real seeded
// streetProps placements. This model omits all other passes, parks, manual
// additions and driveway removals. It cannot establish a rendered frame rate.
async function streetBudget(){
 const world=read('js/world.js').toString(),core=read('js/core.js').toString();
 run(core.slice(core.indexOf('let SEED=1337'),core.indexOf('const V3=THREE.Vector3')));
 run(core.match(/^const ORIGINAL_GRID=.*$/m)[0]);
 run('const LAMPS=[],PALMS=[],PROPSPOTS=[];');
 run(world.slice(world.indexOf('function districtOf('),world.indexOf('const SIDEANG={')));
 run(world.slice(world.indexOf('function streetProps('),world.indexOf('function beach()')));
 run(`
  CITY_FOREST.sectors.length=CITY_FOREST.species.length=0;
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){
   SEED=4242+i*7381+j*7793+i*j*127;
   const x0=i*CELL+HALF,x1=(i+1)*CELL-HALF,z0=j*CELL+HALF,z1=(j+1)*CELL-HALF;
   streetProps({i,j,x0,x1,z0,z1});
  }
  startForestSpecies(TREES,[],false);startForestSpecies(PALMS,[],true);updateForestLOD(0,true);
 `);
 await run('Promise.all(sceneryModels.values())');
 await new Promise(resolve=>setImmediate(resolve));
 run(`
  assert(CITY_FOREST.species.every(s=>s.ready));
  assert(TREES.length>600&&PALMS.length>300);
  keyDirection.set(-.7,.59,.31).normalize();
  console.log('Seeded street planting sample:',TREES.length,'trees and',PALMS.length,'palms');
  for(const [x,z] of [[246.2,345],[969.2,607.5],[640,607.5],[360,265],[417,369]]){
   let peak=0,maxCalls=0;
   for(let k=0;k<60;k++){
    const a=k*Math.PI/30;
    camera.position.set(x,2,z);camera.lookAt(x+Math.cos(a),2,z+Math.sin(a));camera.updateMatrixWorld();
    prepareForestView(camera);
    let count=0,calls=0;
    for(const s of CITY_FOREST.sectors)for(const g of s.lods)if(g.visible)for(const mesh of g.children){
     count+=mesh.count*mesh.geometry.index.count/3;calls++;
    }
    assert(count>0&&calls>0);
    peak=Math.max(peak,count);maxCalls=Math.max(maxCalls,calls);
   }
   assert(maxCalls<=28&&peak<160000,'Low planting draw budget at '+x+','+z);
   console.log(x,z,'maximum',maxCalls,'calls and',peak,'triangles');
  }
 `);
}
// Check the assembled review stands against the shipped close and distant
// bark, including the fillet below grade. The sidewalk survey and collision
// sweeps run separately in planting-review-test.
async function fittedWells(){
 Object.assign(ctx,{location:{hostname:'localhost',search:'?planting=review'},URLSearchParams});
 load('js/scenery/planting-review.js');
 run(`
  CITY_FOREST.sectors.length=CITY_FOREST.species.length=0;
  const pavement={dist:'oldtown'};
  blockOf=()=>pavement;
  const STREET_DESIGN={curb:.15},STREET_OPENINGS=[],nearDriveway=()=>false,plainBox=()=>{},topQuad=()=>{};
  const samples=TREES.filter(([x,z])=>Math.abs(Math.abs(x-256)-9.5)<.01&&z>328&&z<376);
  for(const p of samples){
   if(p[0]===246.5&&p[1]===337)p[1]+=6.15;
   assert(PlantingReview.fit(p,pavement,{}));
  }
  assert.equal(samples.length,4);
  startForestSpecies(samples,[],false);
  updateForestLOD(0,true);
 `);
 await run('Promise.all(sceneryModels.values())');
 await new Promise(resolve=>setImmediate(resolve));
 run(`
  const stands=CITY_FOREST.sectors,wells=stands.filter(s=>s.kind==='grate');
  assert.equal(wells.length,2);
  assert.equal(wells.flatMap(s=>s.roots).length,4);
  let gap=Infinity;
  for(const s of wells)for(const well of s.roots){
   const matches=p=>p.x===well.x&&p.z===well.z;
   const tree=stands.find(t=>t.kind==='sycamore'&&t.roots.some(matches));
   const trunk=tree.roots.find(matches),v=new V3();
   let opening=Infinity,flare=0;
   for(const g of s.lods){
    const grate=g.children[0].geometry,points=grate.attributes.position;
    for(let k=0;k<points.count;k++){
     v.fromBufferAttribute(points,k).applyMatrix4(well.matrix);
     assert(v.y>=.15159&&v.y<=.156);
     opening=Math.min(opening,Math.hypot(v.x-well.x,v.z-well.z));
    }
    for(const mesh of g.children){
     const p=mesh.geometry.attributes.position;
     assert(p.array.every(Number.isFinite));
     assert(mesh.geometry.index.array.every(k=>k<p.count));
    }
   }
   for(const g of tree.lods){
    const wood=g.children[0].geometry.attributes.position;
    assert(wood.getY(0)<0);
    for(let k=0;k<wood.count;k++)if(wood.getY(k)<.08){
     v.fromBufferAttribute(wood,k).applyMatrix4(trunk.matrix);
     flare=Math.max(flare,Math.hypot(v.x-trunk.x,v.z-trunk.z));
    }
   }
   gap=Math.min(gap,opening-flare);
  }
  assert(gap>.024);
  QUALITY.level=2;eye(246,346,1);
  const close=selected(wells).flat().sort();
  eye(246,760,1);assert.equal(selected(wells).flat().length,0);
  eye(246,346,1);assert.deepEqual(selected(wells).flat().sort(),close);
  console.log('Minimum bark-to-iron clearance (m)',gap);
 `);
}
(async()=>{
 for(const [id,spec] of Object.entries(P.layouts)){
  const root=spec.build();await root.userData.ready;
  inspect(root,id);
 }
 gardens();
 await street();await streetBudget();await fittedWells();
 console.log('Planting geometry, motion shader, weather, path clearance and view culling passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
