// Exercise the actual paving and climate shader chain and the light
// receivers. No WebGL context here. Check the GPU separately in the game.
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const THREE=require('../lib/three.min.js');
const read=f=>fs.readFileSync(path.join(__dirname,'../js',f+'.js'),'utf8');
const core=read('core'),sky=read('environment/atmosphere');
const code=[core.slice(core.indexOf('function lin('),core.indexOf('/* ---- renderer')),
 sky.slice(sky.indexOf('const climateUniforms='),sky.indexOf('let weatherCover=')),
 core.slice(core.indexOf('const WETCODE='),core.indexOf('/* ---- post:')),
 ...['works-plan','paving','ironwork','section','contact'].map(f=>read('streets/verve/'+f))].join('\n');
for(const GL2 of [true,false]){
 const ctx=vm.createContext({THREE,GL2,V3:THREE.Vector3,REFL:{uniforms:{reflOn:{value:0}}},
  WEATHER_ORIGIN:-8,WEATHER_MAP_SIZE:512,WEATHER_CELL:2,
  STATIC:[{x0:264.26,x1:265.02,z0:338.14,z1:339.26,y0:.15,h:1.48},
   {x0:251,x1:260,z0:344,z1:345,y0:2,h:4}],
  TREES:[[246.2,350,.85]],PALMS:[],LAMPS:[{x:266,z:355}],
  builtStreetHeight:(x,z)=>z>348?.15:0});
 vm.runInContext(code,ctx);
 const mats=ctx.VervePaving.materials(),iron=ctx.VerveIronwork.build();
 const textures=[];
 ctx.TLD={load(file,ready){
  const bytes=fs.readFileSync(path.join(__dirname,'..',file));
  assert.equal(bytes.readUInt32BE(0),0x89504e47);assert(bytes.length<5*1024*1024);
  const map=new THREE.Texture();textures.push({map,ready});return map;
 }};
 ctx.VerveSection.materials();assert.equal(textures.length,0);
 const soil=ctx.VerveSection.exposedEarth();
 assert.equal(soil,ctx.VerveSection.exposedEarth());assert.equal(textures.length,1);
 const earthShader={...THREE.ShaderLib.standard,uniforms:{}};
 soil.onBeforeCompile(earthShader);
 assert(earthShader.fragmentShader.includes('float beddingBand=fbm2'));
 assert(earthShader.fragmentShader.includes('\nuniform sampler2D nativeEarth;'));
 assert(!earthShader.fragmentShader.includes('\\n'),'shader contains an escaped newline');
 assert.equal(earthShader.uniforms.nativeEarth.value,soil.bumpMap);
 assert.equal(earthShader.uniforms.nativeReady.value,0);
 textures[0].ready();assert.equal(earthShader.uniforms.nativeReady.value,1);
 const room=(x,sign)=>({x,z:340,n:{x:sign,z:0},y:.17,w:6,height:3.5,lamps:[
  {x:x-sign,y:2.4,z:340,color:new THREE.Color(.98,.54,.27),intensity:1.18,reach:6.2}
 ]});
 ctx.SHOP_ROOMS=[room(244,1),room(268,-1),room(244,-1),{...room(268,-1),y:4.1}];
 let west=true;ctx.cityPowerAt=x=>x>=256||west;
 const shade=ctx.VerveContact.install(mats,iron),u=shade.uniforms;
 const eye={x:252,z:344},car=(z,y=0,h=0)=>({spec:{W:1.9,L:4.6,wb:1.4},h,upY:1,
  mesh:{position:{x:251,y,z},visible:true}});
 const a=car(339);
 shade.update([a],eye);
 const spill=u.verveMargins.value.image;
 assert.equal(shade.sources().lamps,2);assert.equal(shade.sources().east,1);
 assert.equal(shade.sources().west,1);assert.equal(spill.data.length,512*1024*4);
 const irradiance=(x,z,k=0)=>spill.data[4*(Math.floor(16*(z-320))*512+Math.floor(16*(x-240)))+k];
 assert(irradiance(245,340)>irradiance(245,340,1)&&irradiance(245,340,1)>irradiance(245,340,2));
 assert(irradiance(245,340)>irradiance(248,340)&&irradiance(248,340)>0);
 assert.equal(irradiance(243,340),0);assert.equal(irradiance(256,340),0);
 assert.equal(irradiance(244.25,346),0);assert(irradiance(267,340)>0);
 west=false;shade.update([a],eye);
 assert.deepEqual(u.verveBranches.value.toArray(),[0,1]);
 west=true;shade.update([a],eye);
 assert.deepEqual(u.verveBranches.value.toArray(),[1,1]);
 assert.equal(spill,u.verveMargins.value.image);
 const map=u.verveMargins.value;
 assert(map.generateMipmaps&&map.image.data.byteLength===2097152);
 const sample=(x,z)=>map.image.data[4*(Math.floor((z-320)*16)*512+Math.floor((x-240)*16))+3];
 assert(sample(264.5,338.5)>150&&sample(265.3,338.5)<100);
 assert(sample(246.2,350)>150&&sample(266,355)>150);
 assert.equal(sample(256,344.5),0);
 const receivers=new Set(Object.values(mats));
 iron.traverse(o=>{if(o.isMesh&&o.material.userData.wet)receivers.add(o.material);});
 for(const m of receivers){
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  m.onBeforeCompile(shader);const f=shader.fragmentShader;
  assert(shader.vertexShader.includes('vWP=wp4.xyz'));
  assert.equal(f.split('float beneathVehicles').length,2);
  assert(f.indexOf('float car=beneathVehicles')>f.indexOf('#include <lights_fragment_end>'));
  assert(f.includes('texture2DProj(tRefl,ru)'));
  assert.equal(shader.uniforms.verveCount,u.verveCount);
  assert.equal(shader.uniforms.verveMargins.value,map);
  assert(!f.includes('verveShops'));
  assert(f.includes('lampSpill(vWP,diffuseColor.rgb,roughnessFactor)'));
  assert.equal(shader.uniforms.verveLight,u.verveLight);
 }
 assert.equal(u.verveCount.value,1);assert.equal(u.verveSize.value[0].w,1);
 a.mesh.position.z=350;a.h=Math.PI/2;a.mesh.position.y=.17;
 shade.update([a],eye);
 assert.equal(u.vervePose.value[0].y,350);assert.equal(u.vervePose.value[0].z,1);
 assert.equal(u.verveSize.value[0].w,1);
 a.mesh.position.y=.51;shade.update([a],eye);assert(u.verveSize.value[0].w<.34);
 a.mesh.position.y=1;shade.update([a],eye);assert.equal(u.verveCount.value,0);
 a.mesh.position.y=.17;a.mesh.visible=false;shade.update([a],eye);assert.equal(u.verveCount.value,0);
 shade.update([car(375),car(350),car(349),car(340),car(344)],eye);
 assert.deepEqual(Array.from(u.vervePose.value,v=>v.y),[344,340,349]);
 shade.update([],eye);assert.equal(u.verveCount.value,0);assert.equal(u.verveMargins.value,map);
 const p=car(355,.17,Math.PI/2);p.beam=new THREE.Mesh();p.rearGlow=new THREE.Mesh();
 p.beam.layers.enable(4);p.beam.material.opacity=.205;p.rearGlow.material.opacity=.18;
 p.headlightReach=9.3;shade.update([p],eye,p);
 assert.deepEqual(u.verveLight.value.toArray(),[2.3,9.3,.205,.18]);
 assert.equal(u.verveCar.value.z,1);assert.equal(p.beam.layers.mask,0);assert.equal(p.rearGlow.layers.mask,0);
 shade.restore();assert.equal(p.beam.layers.mask,17);assert.equal(p.rearGlow.layers.mask,1);
 p.beam.visible=false;shade.update([p],eye,p);
 assert.deepEqual(u.verveLight.value.toArray(),[2.3,9.3,0,.18]);
 shade.update([],eye,null);assert.equal(p.beam.layers.mask,17);
 assert.equal(u.verveLight.value.length(),0);
}
console.log('Verve ground contact passed for both shader paths, static bases, motion, lift, removal and the nearest three cars.');
