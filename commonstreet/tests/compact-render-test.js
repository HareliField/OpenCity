// Three r128 pass selection only. The renderer still owns the full eye,
// depth, lighting, shadow refresh and reflection cadence.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const T=require('../lib/three.min.js');
const source=fs.readFileSync(path.join(__dirname,'../js/streets/compact-render.js'),'utf8');
for(const ctx of [{},{CompactCity:{},qp:new URLSearchParams('compactRender=off')}]){
 vm.runInNewContext(source,ctx);
 assert.equal(ctx.CompactRender,null);
}
const world=new T.Scene(),eye=new T.PerspectiveCamera(74,1.66,.1,160);
eye.position.set(0,1.5,0);eye.lookAt(0,1.5,-8);eye.updateMatrixWorld(true);
const sun=new T.OrthographicCamera(-15,15,15,-15,.1,40);
sun.position.set(0,13,-7);sun.up.set(0,0,-1);sun.lookAt(0,0,-7);sun.updateMatrixWorld(true);
const standard=new T.BoxGeometry(),mat=new T.MeshStandardMaterial(),fixtures=[];
const roof=new T.InstancedMesh(standard,mat,2);
const matrix=(x,y,z,w=1,h=1,d=1)=>new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z);
roof.setMatrixAt(0,matrix(0,3.51,-6.1,8,.18,11));
roof.setMatrixAt(1,matrix(10,3.51,-6.1,4,.18,11));
roof.castShadow=true;roof.frustumCulled=false;
world.add(roof);
const ctx={THREE:T,CompactCity:{},qp:new URLSearchParams(),camera:eye,QUALITY:{level:2},
 renderer:{clippingPlanes:[]},unitBox:standard,
 INTERIORS:{materials:{ceiling:mat},fixtures},CONSTRUCTION:{near:new Set([{partMeshes:[roof]}])},
 StreetFurniture:{batches:new Map()}};
vm.runInNewContext(source,ctx);
const gate=ctx.CompactRender;
function fixture(x,y,z,mesh=new T.Mesh(new T.BoxGeometry(.48,.32,.38),new T.MeshStandardMaterial())){
 const node=new T.Group();
 node.position.set(x,y,z);node.add(mesh);world.add(node);mesh.castShadow=true;
 fixtures.push({node});return mesh;
}
const upper=fixture(0,5,-8),ground=fixture(0,1,-8),opening=fixture(6,1,-8);
const edge=fixture(4,1,-8),behind=fixture(0,1,8),invisible=fixture(0,1,8);
invisible.visible=false;
const actor=fixture(0,5,-8,new T.SkinnedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({skinning:true})));
const displaced=fixture(0,5,-8);
displaced.material.onBeforeCompile=sh=>{sh.vertexShader='';};
const movable=fixture(0,1,-8);
const furniture=new T.InstancedMesh(new T.BoxGeometry(.31,.31,.31),new T.MeshStandardMaterial(),3);
furniture.castShadow=true;furniture.frustumCulled=false;world.add(furniture);
for(let i=0;i<3;i++)furniture.setMatrixAt(i,matrix(i,1,i===0?-7:8));
ctx.StreetFurniture.batches.set('test',{count:3,meshes:[furniture]});
const wheelTire=ctx.wheelTire=new T.InstancedMesh(new T.BoxGeometry(.25,.73,.73),new T.MeshStandardMaterial(),6);
const rim=ctx.wheelRim=new T.InstancedMesh(new T.BoxGeometry(.27,.71,.71),new T.MeshStandardMaterial(),6);
const tile=new T.InstancedBufferAttribute(new Float32Array([3,7,11,9,12,2]),1);
for(const m of [wheelTire,rim]){
 world.add(m);m.frustumCulled=false;
 m.geometry.setAttribute('wheelTile',tile);
 const sites=[[1,1,-8],[0,5,-8],[-2,1,-7],[0,1,8],[1,1,-2],[36,1,-7]];
 for(const [i,at] of sites.entries())m.setMatrixAt(i,matrix(...at));
}
wheelTire.castShadow=true;
const garden=new T.Group(),plants=new T.InstancedMesh(new T.BoxGeometry(.4,.35,.4),mat,4);
garden.add(plants);world.add(garden);
const slots=[[-1,1,-7],[22,1,-7],[1,1,-9],[0,1,4]].map((at,i)=>{
 const pose=matrix(...at);
 plants.setMatrixAt(i,pose);plants.setColorAt(i,new T.Color(i,1,1));
 return {matrix:pose,sphere:new T.Sphere(new T.Vector3(...at),.64)};
});
const tier={slots,group:garden,count:4,matrices:plants.instanceMatrix,colors:plants.instanceColor};
ctx.CITY_FOREST={sectors:[{kind:'roses',tiers:[tier]}]};
ctx.climateUniforms={uWind:{value:new T.Vector2(4,2)}};
const orig=[wheelTire.instanceMatrix,rim.instanceMatrix,tile,tier.matrices,tier.colors].map(a=>[a,a.array]);
world.updateMatrixWorld(true);
function draw(c,check,standardSun=false,isShadow=false){
 const snapshots=orig.map(([a])=>a.array.slice());
 try{
  gate.select(world,c,standardSun,isShadow);
  check();
  assert(!invisible.visible,'never reveal an object hidden by an earlier pass');
 }finally{gate.restore();}
 for(const m of [upper,ground,opening,behind,edge,furniture,rim,wheelTire,actor,displaced])assert(m.visible);
 assert.equal(furniture.count,3);
 assert.equal(plants.count,4);
 for(const m of [rim,wheelTire])assert.equal(m.count,6);
 for(const [i,[a,storage]] of orig.entries()){
  assert.equal(a.array,storage);assert.deepEqual(a.array,snapshots[i]);
 }
}
function full(){
 assert(upper.visible&&ground.visible&&behind.visible&&actor.visible&&displaced.visible&&movable.visible);
 assert.equal(furniture.count,3);assert.equal(rim.count,6);
}
function primary(){
 assert(!upper.visible&&ground.visible&&!behind.visible&&opening.visible&&edge.visible);
 assert(actor.visible&&displaced.visible);
 assert.equal(furniture.count,1);
 assert.equal(plants.count,2);
 assert.equal(plants.instanceMatrix.array[16+12],1);
 assert.equal(plants.instanceColor.array[3],2);
 assert.equal(wheelTire.count,3);assert.equal(rim.count,3);
 assert.deepEqual(Array.from(tile.array.slice(0,3)),[3,11,12]);
 assert.deepEqual(wheelTire.instanceMatrix.array,rim.instanceMatrix.array);
}
draw(eye,primary);
ctx.CITY_FOREST.sectors[0].kind='sycamore';
draw(eye,()=>assert.equal(plants.count,4));
ctx.CITY_FOREST.sectors[0].kind='roses';
ctx.climateUniforms.uWind.value.set(1000,0);
draw(eye,()=>assert.equal(plants.count,4));
ctx.climateUniforms.uWind.value.set(4,2);
draw(sun,()=>{
 assert(!ground.visible&&opening.visible&&upper.visible&&edge.visible,'do not bridge a stair or a partial shadow');
 assert.equal(rim.count,6);
 assert.equal(tile.array,orig[2][1],'sun borrows the live source');
},false,true);
draw(eye,full,true);
ctx.QUALITY.level=1;draw(eye,full);ctx.QUALITY.level=2;
ctx.renderer.clippingPlanes=[new T.Plane()];draw(eye,full);ctx.renderer.clippingPlanes=[];
world.overrideMaterial=mat;draw(eye,full);world.overrideMaterial=null;
const reverse=eye.clone();
reverse.lookAt(0,1.5,8);reverse.updateMatrixWorld(true);
draw(reverse,()=>{assert(!ground.visible&&behind.visible);assert.equal(rim.count,1);assert.equal(tile.array[0],9);});
draw(eye,primary);
// Oblique mirror projection clips the near edge of the ceiling.
const clipped=eye.clone();
clipped.projectionMatrix.elements[2]+=.04;
clipped.projectionMatrix.elements[14]=-3.1;
draw(clipped,()=>assert(upper.visible));
for(const [key,value] of [['depthWrite',false],['alphaTest',.17],['transparent',true],['wireframe',true],['visible',false]]){
 const old=mat[key];mat[key]=value;
 draw(eye,()=>assert(upper.visible,key));mat[key]=old;
}
standard.setDrawRange(0,30);draw(eye,()=>assert(upper.visible));standard.setDrawRange(0,Infinity);
roof.visible=false;draw(eye,()=>assert(upper.visible));roof.visible=true;
roof.castShadow=false;draw(sun,()=>assert(ground.visible),false,true);roof.castShadow=true;
roof.setMatrixAt(0,matrix(7,3.51,-6.1,8,.18,11));draw(eye,()=>assert(upper.visible));
roof.setMatrixAt(0,matrix(0,3.51,-6.1,8,.18,11));
movable.geometry.translate(0,4,0);draw(eye,()=>assert(!movable.visible));
movable.geometry.translate(0,-4,0);draw(eye,()=>assert(movable.visible));
rim.setMatrixAt(1,matrix(1,1,-8));draw(eye,()=>assert.equal(rim.count,6));
rim.setMatrixAt(1,matrix(0,5,-8));
assert.throws(()=>draw(eye,()=>{throw Error('draw cancelled');}),/draw cancelled/);
draw(eye,primary);
console.log('Compact renderer: main, clipped mirror, reverse, sun, source restoration, wheel tiles, moving and cutout geometry passed.');

// Model two context transitions during one visit. The old and new browser
// allocation may be different while the player's activity stays exactly put.
{
 const js=file=>fs.readFileSync(path.join(__dirname,'../js/'+file+'.js'),'utf8');
 const callbacks={},pending=[],log=[];
 let imageRebuilds=0,draws=0,removed=0,oldShadow=0,oldGlass=0,pauses=0;
 const scenePlayer={cash:57,pos:new T.Vector3(245.1,.15,338)};
 const context={
  CompactCity:{},canvas:{addEventListener(k,cb){callbacks[k]=cb}},
  sun:{shadow:{map:{dispose(){oldShadow++}}}},
  SHOP_REFLECTION:{rt:{dispose(){oldGlass++}},last:512,front:{},
   uniforms:{shopMirrorOn:{value:1},shopMirror:{value:{}}}},
  camera:{fov:61,updateProjectionMatrix(){}},clock:{getDelta(){}},time:31,player:scenePlayer,state:'play',
  resize(){context.camera.fov=58},replayCitySky(){imageRebuilds++},renderFrame(t){assert.equal(t,31);draws++},
  renderer:{getContext:()=>({isContextLost:()=>false})},
  performance:{now:()=>101},requestAnimationFrame:cb=>pending.push(cb),setTimeout(){},clearTimeout(){},
  commonstreetFrameProfile:{pause(){pauses++}},commonstreetAgentEvent:(k,e)=>log.push(e.action),
  document:{createElement(){return {append(){},remove(){removed++},setAttribute(){}}},body:{append(){}}}
 };
 const code=js('streets/compact-render');
 vm.runInNewContext(code.slice(code.indexOf('globalThis.CoastalDisplay=')),context);
 const d=context.CoastalDisplay;
 let prevented=0;const e={preventDefault(){prevented++}};
 callbacks.webglcontextlost(e);callbacks.webglcontextlost(e);
 assert.equal(d.blocked,true);assert.equal(d.lost,true);assert.equal(prevented,2);assert.equal(pauses,1);
 callbacks.webglcontextrestored();
 assert.equal(context.sun.shadow.map,null);assert.equal(oldShadow,1);assert.equal(oldGlass,1);
 assert.equal(context.SHOP_REFLECTION.rt,null);assert.equal(context.SHOP_REFLECTION.last,-Infinity);
 assert.equal(d.phase,'priming');assert.equal(context.camera.fov,61);assert.equal(imageRebuilds,1);
 // A second incident invalidates the first queued frame.
 callbacks.webglcontextlost(e);pending.shift()();assert.equal(draws,0);
 callbacks.webglcontextrestored();pending.shift()();
 assert.equal(d.phase,'ready');assert.equal(draws,1);assert.equal(removed,1);
 assert.equal(imageRebuilds,2);assert.deepEqual(log,['lost','lost','restored']);
 assert.equal(context.player,scenePlayer);assert.equal(context.player.cash,57);
 // The full city uses the same recovery path, with a potentially
 // asynchronous texture refill and the same live actor and simulation.
 delete context.CompactCity;
 context.CityView={full:true};
 context.CityTextures={blocked:true};
 vm.runInNewContext(code.slice(code.indexOf('globalThis.CoastalDisplay=')),context);
 const full=context.CoastalDisplay;
 callbacks.webglcontextlost(e);callbacks.webglcontextrestored();pending.shift()();
 assert.equal(full.phase,'priming');assert.equal(full.blocked,true);assert.equal(draws,1);
 context.CityTextures.blocked=false;pending.shift()();
 assert.equal(full.phase,'ready');assert.equal(full.blocked,false);
 assert.equal(draws,2);assert.equal(context.player,scenePlayer);assert.equal(imageRebuilds,3);
 // Resolve the measured Ida maps before decoding. Images stay embedded.
 const wash=js('places/wash-house'),a=wash.indexOf('function reuseClothMaps(');
 const plugin=vm.runInNewContext('('+wash.slice(a,wash.indexOf(' function load(){',a))+')');
 const fd=fs.openSync(path.join(__dirname,'../assets/residents/ida-mercer.glb'),'r');
 const header=Buffer.alloc(20);fs.readSync(fd,header,0,20,0);
 const json=Buffer.alloc(header.readUInt32LE(12));fs.readSync(fd,json,0,json.length,20);fs.closeSync(fd);
 const manifest=JSON.parse(json.toString());
 const test=(source,different)=>{
  const a=source.materials.find(m=>m.name==='Photographed jaw and neckline');
  const b=source.materials.find(m=>m.name==="Ida's scanned workwear");
  const old=b.normalTexture.index,ink=b.pbrMetallicRoughness.baseColorTexture.index;
  if(different)source.textures[old].sampler=1;
  plugin({json:source});
  assert.equal(b.normalTexture.index,different?old:a.normalTexture.index);
  assert.equal(b.pbrMetallicRoughness.metallicRoughnessTexture.index,a.pbrMetallicRoughness.metallicRoughnessTexture.index);
  assert.equal(b.pbrMetallicRoughness.baseColorTexture.index,ink);
 };
 test(JSON.parse(JSON.stringify(manifest)),true);test(manifest,false);
 console.log('Graphics reset, repeated interruption, restored view and real embedded Ida sampler bindings passed.');
}

// An unfocused but visible game keeps all targets. Only an uninterrupted
// hidden interval can release temporary buffers, leaving the live world alone.
{
 const canvasEvents={},tabs={},timers=new Map(),released=[];
 let started=0,clockReads=0,lost=false;
 const target=name=>({name,width:1907,height:1181,dispose(){released.push(name)}});
 const PP={};
 for(const key of ['main','occlusion','b0','b1a','b1b','b2a','b2b','b3a','b3b'])PP[key]=target(key);
 const session={CityView:{full:true},canvas:{addEventListener(k,handler){canvasEvents[k]=handler}},
  document:{hidden:false,addEventListener(k,handler){tabs[k]=handler}},
  state:'play',PP,clock:{getDelta(){clockReads++;}},player:{cash:99},time:52,
  renderer:{getRenderTarget:()=>null,getContext:()=>({isContextLost:()=>lost})},
  sun:{shadow:{map:target('sun')}},
  REFL:{rt:target('road'),last:4,uniforms:{reflOn:{value:1}}},
  SHOP_REFLECTION:{rt:target('glass'),front:{},last:4,uniforms:{shopMirrorOn:{value:1},shopMirror:{value:{}}}},
  setTimeout(fn,ms){assert.equal(ms,12000);timers.set(++started,fn);return started;},
  clearTimeout(id){timers.delete(id);}
 };
 const code=fs.readFileSync(path.join(__dirname,'../js/streets/compact-render.js'),'utf8');
 vm.runInNewContext(code.slice(code.indexOf('globalThis.CoastalDisplay=')),session);
 const hide=()=>{session.document.hidden=true;tabs.visibilitychange();};
 const show=()=>{session.document.hidden=false;tabs.visibilitychange();};
 const elapse=()=>{const copy=[...timers.values()];timers.clear();for(const fn of copy)fn();};
 const main=PP.main;
 hide();show();elapse();assert.equal(released.length,0);
 lost=true;hide();elapse();assert.equal(released.length,0);lost=false;show();
 hide();elapse();hide();elapse();
 assert.equal(released.length,12);assert.equal(new Set(released).size,12);
 assert.equal(session.sun.shadow.map,null);assert.equal(session.SHOP_REFLECTION.front,null);
 assert.equal(session.REFL.last,-Infinity);assert.equal(session.SHOP_REFLECTION.last,-Infinity);
 assert.equal(session.REFL.uniforms.reflOn.value,0);assert.equal(session.SHOP_REFLECTION.uniforms.shopMirrorOn.value,0);
 show();assert.equal(clockReads,3);assert.equal(PP.main,main);
 assert.equal(session.player.cash,99);assert.equal(session.time,52);
 console.log('Fast tab switches, hidden buffers, retained state and refresh clocks passed.');
}
