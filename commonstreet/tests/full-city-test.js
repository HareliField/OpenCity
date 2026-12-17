// Exercise the normal city at High without consulting a review district.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const T=require('../lib/three.min.js'),crypto=require('node:crypto');
const code=name=>fs.readFileSync(path.join(__dirname,'../js/'+name+'.js'),'utf8');
const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1.6,.12,2600);
const ctx=vm.createContext({scene,camera,Float32Array,THREE:T,QUALITY:{level:2},qp:new URLSearchParams('q=2'),
 climateUniforms:{uWetness:{value:.1}},helis:[],renderer:{extensions:{has:()=>true},capabilities:{maxTextureSize:8192}},
 crypto:crypto.webcrypto,console});
const run=src=>vm.runInContext(src,ctx);
run(code('city-view'));
assert(ctx.CityView.full&&!ctx.CityView.bounded);
run(code('streets/verve/render-budget'));
const frame=ctx.VerveFrame;
camera.position.y=2;camera.updateMatrixWorld();
const r={cam:camera.clone(),last:0,eye:camera.position.clone(),orientation:camera.quaternion.clone()};
assert(frame.wet(r,camera,0));
assert(!frame.wet(r,camera,.045));
assert(frame.wet(r,camera,.2));
ctx.climateUniforms.uWetness.value=.9;
assert(frame.wet(r,camera,.05));
camera.rotation.y=1;
assert(frame.wet(r,camera,.055));
assert(!frame.sunlight(.01,.01));
assert(!frame.sunlight(.1,.1));
assert(frame.sunlight(.11,.11));
const face={center:new T.Vector3(),normal:new T.Vector3(0,0,1)};
r.front=face;camera.rotation.y=0;
assert(!frame.glass(r,camera,.04,face,false));
assert(frame.glass(r,camera,.04,{...face},false));
const game=code('game');
run(game.slice(game.indexOf('let airLight='),game.indexOf('function makeHeli(')));
ctx.prepareAirLight();
const light=ctx.takeAirLight();assert(light.castShadow&&light.shadow.autoUpdate);
ctx.helis.push({light});light.intensity=1;
assert(frame.sunlight(.05,.01));
ctx.helis.pop();ctx.parkAirLight(light);
assert.equal(light.intensity,0);assert(!light.shadow.autoUpdate);
assert.equal(ctx.takeAirLight(),light);
assert.equal(scene.children.filter(o=>o.isLight).length,1);
// A phone has the same reserved spotlight slot, without a shadow target.
for(const level of [0,1]){
 const mobile=vm.createContext({THREE:T,scene:new T.Scene(),CityView:{full:true},QUALITY:{level},helis:[]});
 vm.runInContext(game.slice(game.indexOf('let airLight='),game.indexOf('function makeHeli(')),mobile);
 mobile.prepareAirLight();
 const reserved=mobile.scene.children.find(o=>o.isSpotLight);
 assert(reserved&&!reserved.castShadow&&reserved.intensity===0);
 assert.equal(mobile.takeAirLight(),reserved);
 mobile.parkAirLight(reserved);assert.equal(mobile.takeAirLight(),reserved);
}
const core=code('core');
run(core.slice(core.indexOf('function geometryWithBounds('),core.indexOf('function flushBuckets(')));
const box=new T.BoxGeometry().translate(0,0,20);box.computeBoundingBox();
const batch=ctx.CityView.batch({mat:new T.MeshStandardMaterial(),geos:[box],shadow:true},ctx.mergeGeos);
scene.add(batch);ctx.CityView.indexCity(ctx.mergeGeos);
ctx.CityView.collect(camera.position,2);
ctx.CityView.selectFull(camera,true);assert(batch.visible);
for(const level of [0,1,2]){
 ctx.QUALITY.level=level;
 ctx.CityView.selectFull(camera,false);assert(!batch.visible);
 ctx.CityView.restoreEye();assert(batch.visible);
}
camera.rotation.y=Math.PI;camera.updateMatrixWorld();
ctx.CityView.selectFull(camera,false);assert(batch.visible);
ctx.CityView.restoreEye();

// Keep a page outside the eye when it casts into a visible light map.
// The first pass uses a box behind the viewer. Then point both eyes away.
ctx.sun=new T.DirectionalLight();ctx.VerveShells={};
const shadeCam=ctx.sun.shadow.camera;
shadeCam.position.set(0,0,24);shadeCam.lookAt(0,0,20);
shadeCam.updateMatrixWorld();shadeCam.updateProjectionMatrix();
camera.rotation.y=0;camera.updateMatrixWorld();
ctx.CityView.selectFull(camera,true);assert(batch.visible);
ctx.CityView.restoreEye();
shadeCam.position.z=0;shadeCam.updateMatrixWorld();
ctx.CityView.selectFull(camera,true);assert(!batch.visible);
ctx.CityView.restoreEye();assert(batch.visible);
ctx.helis.push({light});
ctx.CityView.selectFull(camera,true);assert(batch.visible);
ctx.CityView.restoreEye();ctx.helis.pop();
for(const shape of [new T.SphereGeometry(1,20,20),new T.BoxGeometry()]){
 const normal=shape.attributes.normal,points=shape.attributes.position,uv=shape.attributes.uv;
 const bytes=ctx.CityView.normalBytesSaved;
 ctx.CityView.packNormals(shape);
 const packed=shape.attributes.normal;
 assert(packed.normalized&&ctx.CityView.normalBytesSaved>bytes);
 assert.equal(shape.attributes.position,points);assert.equal(shape.attributes.uv,uv);
 const scale=packed.array.BYTES_PER_ELEMENT===1?127:32767;
 for(let i=0;i<normal.array.length;i++)assert(Math.abs(normal.array[i]-packed.array[i]/scale)<=.5001/scale);
}
async function cache(){
 const input=Buffer.from('original'),block=new ArrayBuffer(48);
 const hash=b=>crypto.createHash('sha256').update(new Uint8Array(b)).digest('hex');
 let corrupt=false;
 const handlers={};
 ctx.canvas={addEventListener:(event,fn)=>handlers[event]=fn};
 ctx.fetch=async url=>({ok:true,json:async()=>({[hash(input)]:[4,4,hash(block)]}),
   arrayBuffer:async()=>corrupt?new Uint8Array(48).fill(2).buffer:block});
 run(code('city-textures'));
 await ctx.CityTextures.prepare({headers:new Set(['X-Commonstreet-ASTC'])});
 const parser={getDependency:async()=>input,json:{textures:[{sampler:0}],samplers:[{wrapS:33071}]},
  associations:new Map(),loadTextureImage:async()=>'native'};
 ctx.CityTextures.attach({register(fn){fn(parser);}});
 const t=await parser.loadTextureImage(0,{bufferView:0});
 assert(t.isCompressedTexture&&t.format===T.RGBA_ASTC_4x4_Format);
 assert.equal(t.wrapS,T.ClampToEdgeWrapping);
 assert.equal(t.mipmaps.length,3);assert.equal(t.mipmaps[2].width,1);
 t.onUpdate(t);
 assert.equal(t.mipmaps[0].data,null);
 assert.equal(ctx.CityTextures.stats().discarded,48);
 handlers.webglcontextlost();
 assert(ctx.CityTextures.blocked);
 await handlers.webglcontextrestored();
 assert(!ctx.CityTextures.blocked);
 assert.equal(t.mipmaps[0].data.length,16);
 t.onUpdate(t);t.dispose();
 handlers.webglcontextlost();assert(!ctx.CityTextures.blocked);
 corrupt=true;
 assert.equal(await parser.loadTextureImage(0,{bufferView:0}),'native');
 assert.equal(ctx.CityTextures.stats().loaded,1);
 // Ordinary web textures were flipped offline, before compressing each
 // level. Accept only the named city file with matching source and blocks.
 const url='tex/road_d.webp',other='tex/brick_n.webp',urls=[];
 const entries={surfaces:{[url]:[hash(input),4,4,hash(block)],[other]:[hash(block),4,4,hash(block)],
  '../invalid.webp':[hash(input),4,4,hash(block)]}};
 ctx.fetch=async path=>{
  urls.push(path);
  return {ok:true,json:async()=>entries,arrayBuffer:async()=>path.endsWith('.bin')?block:input};
 };
 const prepare=()=>ctx.CityTextures.prepare({headers:new Set(['X-Commonstreet-ASTC'])});
 await prepare();
 const road=ctx.CityTextures.surface(url);
 assert(road.isCompressedTexture&&!road.flipY&&!road.generateMipmaps);
 assert.equal(road.mipmaps.length,3);assert.equal(road.image.width,4);
 assert.equal(ctx.CityTextures.surface(url),undefined);
 assert.equal(ctx.CityTextures.surface(other),undefined);
 assert(!urls.includes('../invalid.webp'));
 road.onUpdate(road);handlers.webglcontextlost();await handlers.webglcontextrestored();
 assert.equal(road.mipmaps[0].data.length,16);road.dispose();
 await prepare();ctx.CityTextures.trim();assert.equal(ctx.CityTextures.surface(url),undefined);
 ctx.QUALITY.level=1;urls.length=0;await prepare();
 assert.equal(ctx.CityTextures.surface(url),undefined);assert(!urls.includes(url));
 console.log('Full city reflected views, shadow updates, spotlight reuse, visibility and ASTC fallback passed.');
}
cache().catch(e=>{console.error(e);process.exitCode=1;});

// Run the real optional scripts in their normal load order. Include a
// clipped eye and a combined sun pass. A missing module is a test failure.
async function passes(){
 const test=vm.createContext({THREE:T,scene,camera,QUALITY:{level:2},qp:new URLSearchParams('q=2'),
  console,SHOP_ROOMS:[],helis:[],peds:[],cars:[],INTERIORS:{fixtures:[],materials:{}},
  CONSTRUCTION:{near:[]},renderer:{},sun:ctx.sun});
 test.document={createElement:()=>({}),head:{append(script){
  assert.equal(script.async,false);
  vm.runInContext(code(script.src.slice(3,-3)),test);
  script.onload();
 }}};
 vm.runInContext(code('city-view'),test);
 const home=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 assert(home.includes('src="js/streets/opaque-layer.js"')&&home.indexOf('js/city-view.js')<home.indexOf('js/streets/opaque-layer.js'));
 assert(home.indexOf('js/streets/static-buffers.js')>home.indexOf('js/city-view.js'));
 vm.runInContext(code('streets/static-buffers'),test);
 vm.runInContext(code('streets/opaque-layer'),test);
 await test.CityView.prepareReview(null);
 for(const name of ['VerveFrame','VerveCrowd','CompactRender','VerveBounds','VerveShells','VerveFittingView','VerveOcclusion','StreetLayer','CityBuffers'])
  assert(test[name],name);
 const actor=new T.Group();
 actor.position.set(0,0,18);
 test.peds.push({c:{root:actor}});
 for(const combined of [true,false]){
  test.VerveShells.select(camera,combined?shadeCam:null);
  test.VerveOcclusion.select(scene,camera,combined);
  test.VerveCrowd.select(scene,camera,combined);
  test.VerveFittingView.select(scene,camera,combined);
  test.CompactRender.select(scene,camera,combined);
  assert(!actor.visible);
  test.CompactRender.restore();test.VerveFittingView.restore();test.VerveCrowd.restore();
  test.VerveOcclusion.restore();test.VerveShells.restore();
  assert(actor.visible);
 }
 console.log('All full-city drawing modules loaded, selected and restored.');
}
passes().catch(e=>{console.error(e);process.exitCode=1;});

// Compare all 24 corners, including the second block after the first
// streams out. A moving sash must update the source, not the live slot.
{
 const local=vm.createContext({THREE:T,CityView:{full:true,facade(){}},CELL:64,
  scene:new T.Scene(),MAT:{darkMetal:new T.MeshStandardMaterial()},unitBox:new T.BoxGeometry()});
 const evalAt=src=>vm.runInContext(src,local);
 evalAt(core.slice(core.indexOf('function geometryWithBounds('),core.indexOf('function addGeo(')));
 evalAt(core.slice(core.indexOf('function mergeGeos('),core.indexOf('function flushBuckets(')));
 evalAt(code('buildings/building-construction'));evalAt(code('buildings/glazing'));
 const blocks=[{i:0,j:1},{i:1,j:1}],T0=local.MAT.darkMetal;
 const boxes=[new T.BoxGeometry(.3,2,.09).translate(40,2,36),
  new T.BoxGeometry(.05,1,.18).translate(75,1,80)];
 const unit=local.unitBox.attributes.position,source=unit.array.slice();
 for(const [i,box]of boxes.entries()){
  box.aperture={};local.collectBuildingProxy(blocks[i],T0,box);
  local.finishBuildingProxies(i===1);
 }
 const [a,b]=blocks.map(o=>o.proxies[0]);
 assert.equal(a.sector,b.sector);
 const {mesh}=a.sector;
 assert(mesh.isInstancedMesh);
 function compare(i,box){
  const m=new T.Matrix4(),q=new T.Vector3(),want=new T.Vector3();
  mesh.getMatrixAt(i,m);
  for(let j=0;j<unit.count;j++){
   q.fromBufferAttribute(unit,j).applyMatrix4(m);
   want.fromBufferAttribute(box.attributes.position,j);
   assert(q.distanceTo(want)<.0002);
  }
 }
 compare(0,boxes[0]);compare(1,boxes[1]);
 a.hidden=true;local.updateProxySector(a.sector);assert.equal(mesh.count,1);compare(0,boxes[1]);
 const glass=new T.PlaneGeometry();
 local.Glazing.syncProxy({proxyDirty:true,frameProxy:boxes[1].aperture,
  glassProxy:{vertex:0,sector:{mesh:{geometry:glass}}},
  parts:[{role:'frame',sash:{axis:'z'},z0:80.21,width:.18}]});
 boxes[1].translate(0,0,.3);
 compare(0,boxes[1]);a.hidden=false;local.updateProxySector(a.sector);
 compare(0,boxes[0]);compare(1,boxes[1]);assert.deepEqual(unit.array,source);
 const cut=new T.BoxGeometry();cut.attributes.position.setX(17,4);
 assert.equal(local.frameMatrices([cut]),null);
}

// The wet strand uses a full-density reflection even on a dry day.
// Exercise pitched and banked cameras and the full allowed wave offsets.
{
 const sea=new T.Box3(new T.Vector3(-2100,-8,-1800),new T.Vector3(2100,8,-680));
 const waters={waterBounds:[sea]};
 const c=new T.PerspectiveCamera(56,1.6,.12,2600);
 c.position.set(0,2.2,0);
 const band=frame.waterReach(waters,c,0);assert.equal(band.distance,672);
 assert.equal(frame.waterReach(waters,c,.00001),null);
 c.position.z=-601;assert.equal(frame.waterReach(waters,c,0),null);
 c.position.z=0;
 // A pool behind the viewer should not widen a distant sea capture.
 // Keep the full window for an object at the edge of a moving view,
 // and refuse to reuse the dry texture once the street starts to get wet.
 const pool=new T.Box3(new T.Vector3(-4,0,33),new T.Vector3(4,2,42));
 const reflection={waterBounds:[pool,sea],frustum:new T.Frustum()};
 const setView=()=>{
  c.updateMatrixWorld();c.updateProjectionMatrix();
  reflection.frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
 };
 setView();assert.equal(frame.waterReach(reflection,c,0).distance,672);
 c.rotation.y=Math.PI;setView();assert.equal(frame.waterReach(reflection,c,0),null);
 c.rotation.y=0;setView();
 pool.translate(new T.Vector3(41,0,-75));
 assert.equal(frame.waterReach(reflection,c,0),null);
 pool.translate(new T.Vector3(-41,0,75));
 const dry={cam:c.clone(),last:0,eye:c.position.clone(),orientation:c.quaternion.clone(),film:0};
 ctx.climateUniforms.uWetness.value=0;
 assert.equal(frame.wet(dry,c,.035),false);
 ctx.climateUniforms.uWetness.value=.012;
 assert.equal(frame.wet(dry,c,.035),true);
 assert.equal(frame.wet(dry,c,.04),false);
 let tested=0,clipped=0;
 const point=new T.Vector3(),r=c.clone(),h=590;
 for(const width of [.7,1.6,2.1])for(const height of [.3,2.2,15,38])for(const pitch of [-.24,-.07,.04,.22]){
  c.aspect=width;c.position.y=height;c.rotation.set(pitch,.16,.035,'YXZ');
  c.updateMatrixWorld();c.updateProjectionMatrix();
  const normal=new T.Vector3(0,1,0);
  r.copy(c);r.position.y=.032-c.position.y;
  r.up.set(0,1,0).applyQuaternion(c.quaternion).reflect(normal);
  r.lookAt(point.set(0,0,-1).applyQuaternion(c.quaternion).reflect(normal).add(r.position));
  r.updateMatrixWorld();
  const crop=frame.distantRows(r,h,frame.waterReach(waters,c,0));
  if(!crop)continue;
  clipped++;
  for(let z=-1800;z<=-680;z+=40)for(let x=-1900;x<=1900;x+=41)for(const y of [-8,.5,8]){
   point.set(x,y,z).project(c);
   if(Math.abs(point.x)>1||Math.abs(point.y)>1||Math.abs(point.z)>1)continue;
   const line=(point.set(x,y,z).project(r).y*.5+.5)*h;
   assert(crop.b<=Math.max(0,line-.06*h)&&crop.b+crop.h>=Math.min(h,line+.06*h));
   tested++;
  }
 }
 assert(clipped>=30&&tested>30000);
 console.log('Distant sea reflects every sampled row and wave offset.',{clipped,tested});
}
