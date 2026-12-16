// Exercise the normal city at High without consulting a review district.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const T=require('../lib/three.min.js'),crypto=require('node:crypto');
const code=name=>fs.readFileSync(path.join(__dirname,'../js/'+name+'.js'),'utf8');
const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1.6,.12,2600);
const ctx=vm.createContext({scene,camera,THREE:T,QUALITY:{level:2},qp:new URLSearchParams('q=2'),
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
const core=code('core');
run(core.slice(core.indexOf('function geometryWithBounds('),core.indexOf('function flushBuckets(')));
const box=new T.BoxGeometry().translate(0,0,20);box.computeBoundingBox();
const batch=ctx.CityView.batch({mat:new T.MeshStandardMaterial(),geos:[box],shadow:true},ctx.mergeGeos);
scene.add(batch);ctx.CityView.indexCity(ctx.mergeGeos);
ctx.CityView.collect(camera.position,2);
ctx.CityView.selectFull(camera,true);assert(batch.visible);
ctx.CityView.selectFull(camera,false);assert(!batch.visible);
ctx.CityView.restoreEye();assert(batch.visible);
camera.rotation.y=Math.PI;camera.updateMatrixWorld();
ctx.CityView.selectFull(camera,false);assert(batch.visible);
ctx.CityView.restoreEye();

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
 console.log('Full city reflected views, shadow updates, spotlight reuse, visibility and ASTC fallback passed.');
}
cache().catch(e=>{console.error(e);process.exitCode=1;});
