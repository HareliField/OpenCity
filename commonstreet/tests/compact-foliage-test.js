// Bounded preview test using the shipped GLBs, materials and shader injection.
// Camera sweeps count submitted plant instances. They do not measure GPU time.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file));
const js=name=>read('js/'+name+'.js').toString();
const part=(file,from,to)=>{
 const src=js(file),i=src.indexOf(from),end=src.indexOf(to,i+1);
 assert(i>=0&&end>i,from);return src.slice(i,end);
};
const preview=js('scenery/planting-review')+'\n'+js('scenery/compact-foliage');
for(const [hostname,search,CompactCity] of [['localhost','?planting=review',null],
 ['localhost','',{}],['example.net','?planting=review',{}]]){
 const c={location:{hostname,search},URLSearchParams,CompactCity};
 vm.runInNewContext(preview,c);assert.equal(c.CompactFoliage,null);
}
const ctx=vm.createContext({THREE,console,assert,URL,URLSearchParams,Blob,TextDecoder,ArrayBuffer,performance,
 location:{hostname:'localhost',search:'?city=compact&planting=review'},CoastalSwellReview:true,
 navigator:{userAgent:'node'},fetch:async name=>({ok:true,json:()=>JSON.parse(read(name))})});
ctx.self=ctx;
const run=s=>vm.runInContext(s,ctx);
run(read('lib/GLTFLoader.js').toString());
THREE.FileLoader.prototype.load=function(name,done){
 const bytes=read(name);
 queueMicrotask(()=>done(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)));
};
THREE.TextureLoader.prototype.load=function(name,done){
 if(name.startsWith('tex/'))assert(read(name).length>2048);
 const t=new THREE.Texture();t.name=name;queueMicrotask(()=>done(t));return t;
};
run(js('streets/compact-plan'));
run(part('core','const clamp=','const isMobile='));
run(part('core','function geometryWithBounds(','function addGeo('));
run(part('core','const WETCODE=','function makeWet('));
run('const WEATHER_ORIGIN=-32,WEATHER_MAP_SIZE=1024,WEATHER_CELL=2;');
run(part('environment/atmosphere','const climateUniforms=','let weatherCover='));
run(part('world','const blocks=[]','const SIDEANG='));
run(part('world','function park(B)','function buildPublicPier('));
run(part('streets/streets','function finishStreetDetails(','function updateStreetLighting('));
run(part('game','function blockOf(','function groundY('));
run(part('places/harbor','const HARBOR=','function '));
run(js('places/lighthouse').match(/^const COVE=.*$/m)[0]);
run(part('environment/coast','const COAST_EDGE=','function buildSandTiles('));
for(const id of ['scenery/scenery-library','environment/microclimate','scenery/urban-planting',
 'scenery/planting-review','scenery/compact-foliage','scenery/city-vegetation','environment/pier-review'])run(js(id));
run(`
 assert(CompactFoliage&&PierReview&&W===448);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(58,16/9,.05,1200);
 const player={pos:new V3(246,1.5,346)},caseCamera={focus:null},keyDirection=new V3(-.7,.59,.31).normalize();
 const QUALITY={level:2},WATERT={value:1},REFL={uniforms:{}},GARDENS={houses:[]};
 const STREET_DESIGN={curb:.15},STREET_OPENINGS=[],groundY=(x,z)=>x>W+13?coastalSandHeight(x,z):.15;
 const noop=()=>{},plainBox=noop,topQuad=noop,nearDriveway=()=>false,MAT={},cyl=noop,addGeo=noop;
 const buildCoastalWater=noop,makeWet=noop,pbr=noop,registerDeckBoards=noop,buildPublicPier=noop;
 const shadeStructure=noop,placeScenery=noop,beachAreas=noop,beachChair=noop,beachUmbrella=noop,beachTowel=noop;
 const STREET={materials:{},steps:[],lights:[]};
 function lighthouse(){
  const {x,z}=COVE;
  ${js('places/lighthouse').match(/^ const path=\{x0:W\+HALF.*$/m)[0]}
  STREET.steps.push(path);
 }
 sampleBeachRelief();
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){
  const b={i,j,x0:i*CELL+HALF,x1:(i+1)*CELL-HALF,z0:j*CELL+HALF,z1:(j+1)*CELL-HALF,
    dist:districtOf(i,j),bld:[],park:false,omitted:!CompactCity.block(i,j)};
  blocks.push(b);
  if(b.omitted)continue;
  SEED=4242+i*7381+j*7793+i*j*127;
  streetProps(b);
  if(i===4&&j===4||i===6&&j===2){b.park=true;park(b);}
 }
 buildBeachSection(CompactCity);
 const prior=STATIC.length;
 finishStreetDetails();
 assert.equal(STATIC.length-prior,TREES.length+PALMS.length);
 assert(PALMS.some(p=>p[0]<W&&PlantingReview.seats.get(p)));
 assert(!PALMS.some(p=>p[0]>W&&PlantingReview.seats.has(p)));
 const west=TREES.find(([x,z])=>x===246.5&&z===343.15);
 assert(PlantingReview.seats.get(west));
 const obstructed=[west[0],west[1],1];
 STREET_OPENINGS.push({x0:west[0]+.6,x1:west[0]+1,z0:343,z1:345});
 assert(PlantingReview.fit(obstructed,blockOf(...obstructed),{}));
 assert.equal(PlantingReview.seats.get(obstructed),null);
 const seed=SEED,before=JSON.stringify([TREES,PALMS,STATIC]);
 plantVergeGrasses();startForestSpecies(TREES,[],false);startForestSpecies(PALMS,[],true);
 updateForestLOD(0,true);
 assert.equal(SEED,seed);assert.equal(JSON.stringify([TREES,PALMS,STATIC]),before);
`);
function shader(mat){
 const src=THREE.ShaderLib[mat.isMeshDepthMaterial?'depth':'standard'];
 const sh={...src,uniforms:{}};mat.onBeforeCompile(sh);
 for(const s of [sh.vertexShader,sh.fragmentShader])assert(!/undefined|NaN/.test(s));
 return sh;
}
function inspect(g){
 const p=g.attributes.position;
 assert(g.index.count%3===0&&g.index.array.every(i=>i<p.count));
 for(const [name,a] of Object.entries(g.attributes)){
  if(!a.isInstancedBufferAttribute)assert.equal(a.count,p.count,name);
  assert(a.array.every(Number.isFinite),name);
 }
}
// Project the lowest flutes through their actual root matrices. Crown
// motion is zero at this height. Include both authored distances.
function wellClearance(forest){
 const stems=new Map(),p=new THREE.Vector3();
 let minimum=Infinity,seats=0;
 for(const s of forest.sectors)if(s.kind==='palm'||s.kind==='sycamore'){
  for(const root of s.roots){
   let radius=0;
   for(const g of s.lods.slice(0,2)){
    const a=g.children[0].geometry.attributes.position;
    for(let j=0;j<a.count;j++)if(a.getY(j)<.115){
     p.fromBufferAttribute(a,j).applyMatrix4(root.matrix);
     radius=Math.max(radius,Math.hypot(p.x-root.x,p.z-root.z));
    }
   }
   stems.set(root.x+','+root.z,radius);
  }
 }
 for(const s of forest.sectors)if(s.kind==='grate'){
  const iron=s.lods[0].children[0].geometry.attributes.position;
  let throat=Infinity;
  for(let j=0;j<iron.count;j++)throat=Math.min(throat,Math.hypot(iron.getX(j),iron.getZ(j)));
  const wildflowers=s.lods[0].children[1];
  assert(wildflowers.geometry.boundingBox.max.y>.24&&wildflowers.customDepthMaterial);
  for(const root of s.roots){
   const r=stems.get(root.x+','+root.z);
   assert(r>0);
   minimum=Math.min(minimum,throat*p.setFromMatrixScale(root.matrix).x-r);
   seats++;
  }
 }
 assert(seats>70&&minimum>.024);
 console.log('Surveyed seats',seats,'minimum stem-to-iron clearance',minimum,'m');
}
function agedForks(forest){
 const counts=[];
 for(const s of forest.sectors)if(s.kind==='sycamore'){
  // The distant GLB preserves five cross sections along each large fork.
  // Measure the middle elbow relative to its neighbouring ring centres.
  const {position:p,uv}=s.lods[1].children[0].geometry.attributes;
  const starts=[],offsets=[];
  for(let i=0;i<p.count;i++)if(uv.getX(i)===0&&uv.getY(i)===0)starts.push(i);
  starts.push(p.count);
  function centre(index){
   const q=new THREE.Vector3();
   for(let j=0;j<6;j++)q.add(new THREE.Vector3().fromBufferAttribute(p,index+j));
   return q.divideScalar(6);
  }
  for(let j=0;j<starts.length-1;j++){
   const a=starts[j];if(starts[j+1]-a!==35)continue;
   const bend=centre(a+14).distanceTo(centre(a+7).lerp(centre(a+21),.5));
   assert(bend>.24&&bend<.65);
   offsets.push(bend);
  }
  assert(Math.max(...offsets)-Math.min(...offsets)>.16);
  counts.push(offsets.length);
 }
 assert.deepEqual(counts.sort(),[7,9]);
}
async function main(){
 await run('Promise.all(sceneryModels.values())');await new Promise(resolve=>setImmediate(resolve));
 const forest=run('CITY_FOREST');
 assert(forest.species.every(s=>s.ready));
 wellClearance(forest);
 agedForks(forest);
 const mulch=forest.sectors.find(s=>s.kind==='mulch');
 assert(mulch.roots.length>12);
 for(const g of mulch.lods){
  const {geometry,material}=g.children[0];
  assert.equal(shader(material).uniforms.uShadedSoil,run('climateUniforms.uShadedSoil'));
  const a=geometry.attributes.position,v=new THREE.Vector3();
  for(const r of mulch.roots){
   const b=ctx.blockOf(r.x,r.z);
   assert.equal(r.matrix.elements[13],.17);
   for(let j=0;j<a.count;j++){
    v.fromBufferAttribute(a,j).applyMatrix4(r.matrix);
    assert(ctx.CoastalGround.onVerge(b,v.x,v.z));
   }
  }
 }
 console.log('Grass-side tree wells',mulch.roots.length,'tiers',mulch.lods.map(g=>g.children[0].geometry.index.count/3));
 const beds=forest.sectors.filter(s=>s.kind==='understory');
 assert.equal(beds.length,2);
 for(const [index,b] of beds.entries()){
  assert(b.roots.length>=14);
  const tiers=b.tiers.map(t=>t.group.children[0].geometry.index.count/3);
  console.log('Bed',index,b.roots.length,'roots, tier triangles',tiers);
  assert(tiers[0]<8500&&tiers[1]<tiers[0]*.3&&tiers[2]<tiers[1]*.6);
  let span=0;
  for(const t of b.tiers){
   const g=t.group.children[0].geometry,p=g.attributes.position;
   for(let i=0;i<p.count;i++)span=Math.max(span,Math.hypot(p.getX(i),p.getZ(i)));
   assert(g.boundingBox.min.y<0);
  }
  for(const {x,z,matrix} of b.roots){
   const s=new THREE.Vector3().setFromMatrixScale(matrix);
   const margin=span*s.x+.14;
   if(!index){
    assert(ctx.CoastalGround.onVerge(ctx.blockOf(x,z),x,z,margin));
    assert.equal(matrix.elements[13],.17);
   }else{
    assert(x-margin>448+14.09);
    assert.equal(matrix.elements[13],ctx.coastalSandHeight(x,z));
    for(const q of run('STREET.steps'))assert(x+margin<q.x0||x-margin>q.x1||z+margin<q.z0||z-margin>q.z1);
   }
  }
 }
 const lawn=forest.verge;
 const margins=run('scene.children.filter(g=>g.geometry?.attributes.bladeRoot&&!g.isInstancedMesh)');
 assert.equal(margins.length,2);
 for(const m of margins){
  inspect(m.geometry);
  const p=m.geometry.attributes.bladeRoot;
  for(let j=0;j<p.count;j+=4){
   const x=p.getX(j),z=p.getZ(j);
   assert(ctx.CoastalGround.onVerge(ctx.blockOf(x,z),x,z,.10));
  }
  assert(m.geometry.index.count/3<12000);
  assert(shader(m.material).vertexShader.includes('float dryStraw='));
  assert.notEqual(m.material.customProgramCacheKey(),lawn.mesh.material.customProgramCacheKey());
 }
 lawn.update({x:279,z:272,y:1});
 assert(lawn.mesh.visible&&lawn.mesh.count>50);
 inspect(lawn.mesh.geometry);
 const grass=shader(lawn.mesh.material);
 assert.equal(lawn.mesh.material.map,margins[0].material.map);
 const texture=lawn.mesh.material.map.image;
 assert.equal(texture.width,128);assert.equal(texture.height,128);
 const coverage=texture.data.filter((v,i)=>i%4===3&&v>128).length/(128*128);
 assert(coverage>.2&&coverage<.8);
 const surface=ctx.CoastalGround.fieldMaterial(new THREE.MeshStandardMaterial(),new THREE.Texture());
 assert.equal(surface.defines.TENDED_GRASS,1);
 assert(shader(surface).fragmentShader.includes('float cutDirection='));
 assert(grass.vertexShader.includes('pressureAt(root.xz)')&&grass.vertexShader.includes('float dryStraw='));
 assert.equal(grass.uniforms.uSoilWater,run('climateUniforms.uSoilWater'));
 console.log('Park margin triangles',margins.map(m=>m.geometry.index.count/3),
  'near lawn sample',lawn.mesh.count*lawn.mesh.geometry.index.count/3);
 const old=lawn.mesh.instanceMatrix.array.slice();
 lawn.update({x:288,z:288,y:1});assert(!lawn.mesh.visible);
 lawn.update({x:279,z:272,y:1});assert.deepEqual(old,lawn.mesh.instanceMatrix.array);
 for(const s of forest.sectors)for(const tier of s.tiers)for(const mesh of tier.group.children){
  inspect(mesh.geometry);
  const main=shader(mesh.material);
  if(!mesh.customDepthMaterial)continue;
  const depth=shader(mesh.customDepthMaterial);
  const motion=main.vertexShader.match(/vec3 az=[\s\S]*?(?=#include <morphtarget_vertex>)/)?.[0].trim();
  assert(motion&&depth.vertexShader.includes(motion));
  assert.equal(main.uniforms.uWind,depth.uniforms.uWind);
  if(s.kind==='sycamore'){
   assert(motion.includes('vec2 crook=')&&motion.includes('facadeLimits')&&motion.includes('float overLane='));
   assert(motion.includes('vec2 sunward=')&&motion.includes('headroom*smoothstep(1.42'));
   if(mesh.material.alphaTest)assert(main.fragmentShader.includes('float edge='));
   if(mesh.material.alphaTest&&tier===s.tiers[0]){
    const uv=mesh.geometry.attributes.uv;
    let sprigs=0;
    for(let i=0;i<uv.count;i++)if(Math.abs(uv.getX(i)-.465)<1e-5&&uv.getY(i)===0)sprigs++;
    assert(sprigs>70);
   }
  }
  if(s.kind==='palm'){
   assert(motion.includes('float oldFrond='));
   if(mesh.material.alphaTest)assert(depth.fragmentShader.includes('float split='));
  }
 }
 run(`
 const samplePoints=[[246.2,345],[275,272],[461,180],[462,262],[406,178]];
 for(const q of [0,1,2])for(const [x,z] of samplePoints){
  QUALITY.level=q;
  let calls=0,peak=0;
  for(let j=0;j<36;j++){
   const a=j*Math.PI/18;
   camera.position.set(x,1.7,z);camera.lookAt(x+Math.cos(a),1.7,z+Math.sin(a));camera.updateMatrixWorld();
   prepareForestView(camera);
   let triangles=0,draws=0;
   for(const s of CITY_FOREST.sectors)for(const g of s.lods)if(g.visible)for(const mesh of g.children){
    triangles+=mesh.count*mesh.geometry.index.count/3;draws++;
   }
   calls=Math.max(calls,draws);peak=Math.max(peak,triangles);
  }
  console.log(q,x,z,'max calls',calls,'max triangles',peak);
  assert(peak>0&&peak<[165000,245000,290000][q]&&calls<29);
 }
 `);
 // The kiosk and plantings remain available when the lane trial is absent.
 run(js('streets/lantern-gardens'));
 run(`
  assert(!globalThis.LanternLane);
  const parkBlock=blocks.find(b=>b.i===4&&b.j===4);
  LanternGardens.plantPark(parkBlock,TREES,PROPSPOTS);
  LanternGardens.plantPark(parkBlock,TREES,PROPSPOTS);
  assert.equal(CITY_FOREST.sectors.filter(s=>s.lods[0].children[0].material.name.includes('meadow and tree shade')).length,3);
 `);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
