// Exercise production instancing and the exported tree topology without a city or renderer.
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
// Preserve GLB materials and buffers, skipping only image decoding in Node.
THREE.TextureLoader.prototype.load=function(name,done){
 const texture=new THREE.Texture();queueMicrotask(()=>done(texture));return texture;
};
const core=read('js/core.js').toString();
run(core.slice(core.indexOf('function geometryWithBounds('),core.indexOf('function addGeo(')));
run(core.slice(core.indexOf('function mergeGeos('),core.indexOf('function flushBuckets(')));
run(core.match(/^function lin\(.*$/m)[0]);
run(read('js/world.js').toString().match(/^function setColor\(.*$/m)[0]);
run(`
 const V3=THREE.Vector3,scene=new THREE.Scene(),player={pos:new V3()},caseCamera={focus:null};
 const QUALITY={level:0},cars=[],PROPS={list:[]},groundY=()=>0,blockOf=()=>null;
 function updateDoorModels(){}
 function shadeFixture(){}
 const cityPowerAt=()=>true;
`);
for(const file of ['scenery-library','scenery','city-detail','city-fixtures','urban-planting','city-vegetation'])load('js/scenery/'+file+'.js');
run(`
 const dims=[2,1,2],roof=x=>detailFallback('roof-condenser',x,0,0,dims,0);
 const a=roof(1),b=roof(10),c=roof(20);
 const pane=detailFallback('garden-sash-pane',1,0,0,dims,0,new THREE.MeshStandardMaterial({transparent:true}));
 const farFan=detailFallback('condenser-bank',0,0,0,dims,0);
 finishCityDetail();
 const [batch,windowBatch,fanBatch]=CITY_DETAIL.fallbacks.values();
 const positions=()=>Array.from({length:batch.mesh.count},(_,i)=>batch.mesh.instanceMatrix.array[i*16+12]);
 const full=batch.mesh.geometry,glass=windowBatch.mesh.geometry;
 for(const id of ['roof-condenser','roof-cistern','garden-laurel','intermodal-container']){
  const original=detailPrototype(id),distant=detailPrototype(id,true);
  assert(distant.index.count<original.index.count*.5);
  assert(distant.attributes.color);
  console.log(id,original.index.count/3,'->',distant.index.count/3,'triangles');
 }
 assert.deepEqual(positions(),[1,10,20]);
 b(false);b(false);assert.deepEqual(positions(),[1,20]);
 a(false);assert.deepEqual(positions(),[20]);
 c(false);assert.equal(batch.mesh.count,0);assert(!batch.mesh.visible);
 b(true);a(true);c(true);b(false);a(false);
 assert.deepEqual(positions(),[20]);assert(batch.mesh.visible);
 b(true);a(true);assert.deepEqual(positions(),[20,10,1]);
 // The nearest point of the actual bounds, including the outermost unit.
 const tick=(distance,dt=1)=>{
  player.pos.x=batch.bounds.max.x+distance;
  updateOutdoorModels(dt,player.pos.x,0);
 };
 tick(67.99);assert.equal(batch.mesh.geometry,full);
 tick(68,.01);assert.equal(batch.mesh.geometry,full);
 tick(68);assert.equal(batch.mesh.geometry,batch.far);
 assert(batch.far.index.count<full.index.count*.05);
 assert.equal(windowBatch.mesh.geometry,glass);assert.equal(windowBatch.mesh.castShadow,false);
 pane(false);assert.equal(windowBatch.mesh.count,0);pane(true);
 QUALITY.level=2;tick(124.99);assert.equal(batch.mesh.geometry,full);
 tick(125);assert.equal(batch.mesh.geometry,batch.far);
 caseCamera.focus=new V3();tick(250);assert.equal(batch.mesh.geometry,full);
 caseCamera.focus=null;QUALITY.level=0;player.pos.set(0,0,0);
 placeScenery('condenser-bank',0,0,0,0,dims,farFan);
 updateOutdoorModels(1,0,0);
 assert.equal(fanBatch.mesh.count,1,'fallback stays while the model is loading');
 const placeholder=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),1);
 scene.add(placeholder);
 startForestSpecies([[0,0,1],[64,0,1,'golden']], [placeholder],false);
 startForestSpecies([[0,0,1]],[],true);
 startForestSpecies([[128,0,1,'mature',22],[129,1,.9,'mature',43]],[],false);
 updateForestLOD(0,true);
`);
async function verify(){
 await run('Promise.all(sceneryModels.values())');
 await new Promise(resolve=>setImmediate(resolve));
 run(`
  const fan=OUTDOOR_MODELS[0],rotor=fan.device.parts[0];
  assert(fan.display.visible);assert.equal(fanBatch.mesh.count,0);
  const rotation=rotor.rotation.y;
  updateCityMachines(.05,player.pos);assert(rotor.rotation.y>rotation);
  for(const [level,threshold] of [[0,43],[1,68],[2,68]]){
   QUALITY.level=level;
   player.pos.x=threshold;updateOutdoorModels(1,player.pos.x,0);
   assert(!fan.display.visible);assert.equal(fanBatch.mesh.count,1);
   player.pos.x=threshold-.01;updateOutdoorModels(1,player.pos.x,0);
   assert(fan.display.visible);assert.equal(fanBatch.mesh.count,0);
   assert.equal(fan.device.parts[0],rotor);
  }
  QUALITY.level=0;
  assert(CITY_FOREST.species.every(s=>s.ready));
  assert(!placeholder.parent);
  assert.equal(CITY_FOREST.sectors.length,4);
  const triangles=group=>group.children.reduce((sum,m)=>sum+m.geometry.index.count/3,0);
  for(const s of CITY_FOREST.sectors){
   const [close,mid,far,sky]=s.lods,palm=s.kind==='palm';
   const go=(d,dt=.33)=>{
    player.pos.set(s.roots[0].x-d,0,0);
    updateForestLOD(dt);
   };
   const near=palm?12:27;
   go(near-.01);assert(close.visible&&!far.visible);
   if(s.headland)assert(mid.visible,'a second root one metre further is already a less costly LOD');
   const first=close.children[0],root=Array.from(first.instanceMatrix.array.slice(0,16));
   go(near,.01);assert(close.visible&&!far.visible);
   go(near);assert(!close.visible&&mid.visible);
   const authored=triangles(mid);
   const leaves=mid.children.find(m=>m.material.alphaTest>0);
   assert(leaves&&leaves.material.map&&leaves.customDepthMaterial);
   assert(leaves.castShadow);go(83);assert(!leaves.castShadow);
   go(89.99);assert(mid.visible);
   go(90);assert(far.visible&&!mid.visible&&!close.visible);
   const reduced=triangles(far);
   assert(reduced>0&&reduced<authored*.36,[authored,reduced].join(' -> '));
   assert.equal(far.children.length,mid.children.length);
   for(const [j,mesh] of far.children.entries()){
    const source=mid.children[j].geometry;
    assert.equal(source.attributes.position,mesh.geometry.attributes.position);
    assert.equal(source.attributes.uv,mesh.geometry.attributes.uv);
    assert.equal(mesh.instanceMatrix,far.children[0].instanceMatrix);
    assert.equal(mesh.instanceColor,far.children[0].instanceColor);
    assert.deepEqual(Array.from(mesh.instanceMatrix.array.slice(0,16)),root);
    assert(mesh.geometry.index.array.every(i=>i<source.attributes.position.count));
    const point=new V3(),M=new THREE.Matrix4();
    assert.equal(mesh.count,s.roots.length);
    for(let i=0;i<mesh.count;i++){
     mesh.getMatrixAt(i,M);
     const position=source.attributes.position;
     for(let k=0;k<position.count;k++)
      assert(s.roots[i].sphere.containsPoint(point.fromBufferAttribute(position,k).applyMatrix4(M)));
    }
   }
   if(sky){
    go(142);assert(sky.visible&&!far.visible&&triangles(sky)<reduced*.49);
    for(const mesh of sky.children)assert(mesh.geometry.index.array.every(i=>i<mesh.geometry.attributes.position.count));
   }
   const reach=s.headland?1100:350;
   go(reach-.01);assert((sky||far).visible);go(reach);assert(s.lods.every(layer=>!layer.visible));
   QUALITY.level=2;
   go(195);assert(far.visible&&!mid.visible);
   go(194.99);assert(mid.visible);assert.equal(triangles(mid),authored);
   const highNear=palm?33:48;
   go(highNear);assert(mid.visible&&!close.visible);
   go(highNear-.01);assert(close.visible);
   QUALITY.level=0;
   if(!s.headland)console.log(leaves.material.name,triangles(close),'->',authored,'->',reduced,'->',sky?triangles(sky):reduced,'triangles');
  }
  const unknown=new THREE.BoxGeometry();
  assert.equal(distantForestGeometry(unknown,false,true),unknown);
 `);
}
verify().catch(error=>{console.error(error);process.exitCode=1;});
