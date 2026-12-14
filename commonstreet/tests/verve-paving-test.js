// Verve's review palette, exercising the same Three r128 and makeWet hooks
// used by the game. Shader assembly and data checks, not a GPU render.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=f=>fs.readFileSync(path.join(__dirname,'..','js',f),'utf8');
const core=read('core.js'),sky=read('environment/atmosphere.js');
const source=[
 core.slice(core.indexOf('function lin('),core.indexOf('/* ---- renderer')),
 sky.slice(sky.indexOf('const climateUniforms='),sky.indexOf('let weatherCover=')),
 core.slice(core.indexOf('const WETCODE='),core.indexOf('/* ---- post:')),
 read('streets/verve/works-plan.js'),read('streets/verve/paving.js'),
 'globalThis.air=climateUniforms;'
].join('\n');
function assemble(GL2){
 const base=new THREE.MeshStandardMaterial({map:new THREE.Texture(),normalMap:new THREE.Texture(),
  roughnessMap:new THREE.Texture(),normalScale:new THREE.Vector2(.58,.58),roughness:.96,
  color:new THREE.Color(0xd7d1c8).convertSRGBToLinear(),envMapIntensity:.54});
 base.map.encoding=THREE.sRGBEncoding;
 const loaded=[];
 const TLD={load(file,ready){
  const data=fs.readFileSync(path.join(__dirname,'..',file));
  assert.equal(data.readUInt32BE(0),0x89504e47);
  const w=data.readUInt32BE(16),h=data.readUInt32BE(20);
  assert(w===h&&w<=1280&&w>=1024&&data.length<5*1024*1024);
  const map=new THREE.Texture();loaded.push({file,map,ready});return map;
 }};
 const context=vm.createContext({THREE,Uint8Array,V3:THREE.Vector3,GL2,TLD,MAT:{asphalt:base},
  REFL:{uniforms:{reflOn:{value:0}}},WEATHER_ORIGIN:-8,WEATHER_MAP_SIZE:512,WEATHER_CELL:2});
 vm.runInContext(source,context);
 const {air,VervePaving,VerveWorksPlan}=context;
 let materials=VervePaving.materials();
 assert.equal(VervePaving.materials(),materials);
 const {asphalt,gutter,curb,sidewalk,warning,paint}=materials;
 for(const k of ['map','normalMap','roughnessMap','roughness','envMapIntensity'])assert.equal(asphalt[k],base[k]);
 assert(asphalt.color.equals(base.color)&&asphalt.normalScale.equals(base.normalScale));
 assert(asphalt.userData.wet.tint);
 const surfaces=[asphalt,gutter,curb,sidewalk,warning,paint];
 assert.equal(new Set(surfaces.map(m=>m.customProgramCacheKey())).size,6);
 assert(paint.vertexColors&&paint.polygonOffset&&!paint.transparent);
 const shaders=surfaces.map(m=>{
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  m.onBeforeCompile(shader);
  const code=shader.fragmentShader;
  assert(shader.vertexShader.includes('vWP=wp4.xyz'));
  assert(code.includes('vWP.xz-vec2(256.,328.)'));
  assert(code.includes('coverHeight(vWP.xz)')&&code.includes('groundDrain(vWP.xz)'));
  assert(code.includes('texture2DProj(tRefl,ru)')&&code.includes('#include <lights_fragment_begin>'));
  assert(code.indexOf('vec2 slope=')<code.indexOf('float snow='));
  assert(code.includes('max(pud*.90,snow*.67)'));
  return shader;
 });
 const stone=shaders[0].uniforms.verveStone.value,seams=shaders[0].uniforms.verveBreaks.value;
 assert.equal(shaders[5].uniforms.verveBreaks.value,seams);
 assert.equal(seams.format,GL2?THREE.RedFormat:THREE.LuminanceFormat);
 assert(seams.generateMipmaps&&stone.generateMipmaps);
 assert.equal(stone.wrapS,THREE.RepeatWrapping);
 assert.equal(seams.wrapS,THREE.ClampToEdgeWrapping);
 assert((stone.image.data.length+seams.image.data.length)*4/3<=4*1024**2);
 const road=shaders[0];
 assert.equal(loaded.length,1);
 assert.equal(loaded[0].file,'tex/verve/pavement-minerals.png');
 assert.equal(road.uniforms.verveMix.value,loaded[0].map);
 assert.equal(road.uniforms.verveMixReady.value,0);
 loaded[0].ready();assert.equal(road.uniforms.verveMixReady.value,1);
 assert.equal(road.uniforms.verveMix.value.wrapS,THREE.MirroredRepeatWrapping);
 assert(!shaders[5].uniforms.verveMix,'avoid loading a second copy in the paint');
 assert(road.fragmentShader.includes('float chipHeight=')&&road.fragmentShader.includes('float wheelVein='));
 assert(road.vertexShader.includes('vUv=vWP.xz*vec2(1.,-1.)/7.'));
 assert(road.fragmentShader.includes('smoothstep(.04,1.62,min(site.y,48.-site.y))'));
 assert(road.fragmentShader.includes('mix(dry,.99,sealed)'));
 assert(road.fragmentShader.includes('course*(1.-max(max(pud,damp),snow))'));
 assert.equal(road.uniforms.verveCover.value.z,VerveWorksPlan.cover.frame.radius);
 assert.equal(road.uniforms.verveDrains.value,shaders[1].uniforms.verveDrains.value);
 assert.deepEqual(shaders[1].uniforms.verveDrains.value.toArray().map(v=>+v.toFixed(3)),[-7.72,39.6,7.72,12.6]);
 // A 45 degree bevel used to sample one constant column because the
 // change in X cancelled the rise in Y. Check both banks at the actual
 // inlet stations and verify distinct samples across the bevel.
 const curbShader=shaders[2].fragmentShader;
 assert(curbShader.includes('stoneUV.x=abs(site.x)+vWP.y;'));
 assert(curbShader.includes('verveJoint(gap,.004+.008*edgeChip,fwidth(site.y))'));
 assert(shaders[3].fragmentShader.includes('fwidth(plane)'));
 assert(road.fragmentShader.includes('float burnish='));
 for(const surface of [road,shaders[5]]){
  const f=surface.fragmentShader;
  assert(f.includes('float footprint=')&&f.includes('float grainRelay='));
  assert(f.includes('1.-smoothstep(.08,.32,footprint)'));
  assert.equal(f.split('uniform sampler2D verveStone;').length,2);
 }
 assert(shaders[5].fragmentShader.includes('float filmLeft='));
 assert(road.fragmentShader.includes('float chamberCut=')&&road.fragmentShader.includes('float inletCut='));
 const grain=stone.image;
 for(const d of VerveWorksPlan.drains){
  const bank=VerveWorksPlan.curbs.find(c=>Math.abs(d.x-c.faceX)<.5);
  const pixels=new Set();
  for(let k=0;k<=13;k++){
   const uv=Math.abs(bank.faceX-256)+k*.001+bank.walkTop-.013+k*.001;
   const i=Math.floor(uv*.62*grain.width)%grain.width;
   const j=Math.floor((d.z-328)*.62*grain.height)%grain.height;
   pixels.add(grain.data[4*(j*grain.width+i)]);
  }
  assert(pixels.size>=6,'grain runs over the chamfer at '+d.id);
 }
 for(const [wet,snow] of [[0,0],[1,0],[.12,.72]]){
  air.uWetness.value=wet;air.uSnowCover.value=snow;
  for(const {uniforms} of shaders){
   assert.equal(uniforms.verveStone.value,stone);
   assert.equal(uniforms.uWetness.value,wet);assert.equal(uniforms.uSnowCover.value,snow);
   assert.equal(uniforms.uCover,air.uCover);
  }
 }
 const {width,height,data}=seams.image;
 function sample(x,z){
  const i=Math.floor((x-248)*width/16),j=Math.floor((z-328)*height/48);
  return data[j*width+i];
 }
 // Traverses real stripe interiors at both ends. Most of each marking
 // remains clear of cracks and the two crossings age independently.
 for(const end of ['studio','foundry']){
  const stripes=VerveWorksPlan.markings.filter(m=>m.id.startsWith(end+'-cross-'));
  let hits=0,total=0;
  for(const stripe of stripes)for(let x=stripe.x0;x<stripe.x1;x+=.02)for(let z=stripe.z0;z<stripe.z1;z+=.02){
   if(sample(x,z)>40)hits++;
   total++;
  }
  assert(hits>100&&hits<total*.1);
 }
 assert(sample(255.77,333.2)>50);
 assert(sample(255.77,370.8)<30);
 for(const d of VerveWorksPlan.drains){
  const x=d.x-Math.sign(d.x-256)*d.frame.width/2;
  assert(sample(x,d.z+d.frame.length/2)>30,'split at outer corner of '+d.id);
 }
 return {stone:stone.image.data,seams:data};
}
const gl2=assemble(true),gl1=assemble(false);
assert.deepEqual(gl2.stone,gl1.stone);
assert.deepEqual(gl2.seams,gl1.seams);
console.log('Verve paving passed. Six shared finishes, both crossings, climate hooks, deterministic maps and Low budget.');
