// Inspect the shipped shader include path in r128. Shader compilation and
// visual acceptance use an actual in-app WebGL run.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const THREE=require('../lib/three.min.js');
const source=name=>fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8');
const ctx=vm.createContext({THREE,climateUniforms:{},COVER_SHADER:'',REFL:{uniforms:{}}});
vm.runInContext(source('environment/contact-light'),ctx);
const {ContactLight}=ctx;
const original=THREE.ShaderChunk.lights_fragment_begin,chunks={lights_fragment_begin:original};
ContactLight.guardLamps(chunks);
const s=chunks.lights_fragment_begin;
assert.equal((s.match(/if\(directLight\.visible\)/g)||[]).length,2);
assert.equal((s.match(/RE_Direct\(/g)||[]).length,(original.match(/RE_Direct\(/g)||[]).length);
assert.equal(s.slice(s.indexOf('NUM_DIR_LIGHTS')),original.slice(original.indexOf('NUM_DIR_LIGHTS')));
ContactLight.guardLamps(chunks);assert.equal(chunks.lights_fragment_begin,s);
for(const name of ['point','spot']){
 assert(s.includes(name+'Light.decay<=0.'));
 assert(s.includes(name+'Light.distance<=0.'));
}
const core=source('core');
vm.runInContext(core.slice(core.indexOf('const WETCODE='),core.indexOf('/* ---- post:')),ctx);
for(const options of [{},{road:true},{road:true,paint:true},{tint:true},{paving:true,inst:true}]){
 const mat=ctx.makeWet(new THREE.MeshStandardMaterial(),options);
 const shader={...THREE.ShaderLib.standard,uniforms:{}};
 mat.onBeforeCompile(shader);
 const frag=shader.fragmentShader;
 assert(frag.includes('if(uWetness>0.||uSnowCover>.015)'));
 assert(frag.includes('uSnowCover>.015 && exposed'));
 assert.equal(frag.includes('float abrasion='),!!options.paint);
 assert.equal(frag.includes('float deposits='),!!options.paving);
 assert.equal(frag.includes('float waterLevel='),!!options.road);
 assert(!frag.includes('undefined'));
 assert.equal([...frag].filter(c=>c==='{').length,[...frag].filter(c=>c==='}').length);
}
for(const n of [12,18,28])assert(ContactLight.ambient(n).includes('i<'+n+';'));
assert(ContactLight.resolve.includes('sampleAO()')&&ContactLight.resolve.includes('resolvedPixel()'));
for(const [hostname,search,study] of [['localhost','?supply=review',true],['[::1]','?contact=review',true],
 ['127.0.0.1','?contact=off&supply=review',false],['localhost','',false],['example.org','?contact=review',false]]){
 const view=vm.createContext({location:{hostname,search},URLSearchParams});
 vm.runInContext(source('environment/contact-light'),view);
 for(const n of [12,18,28]){
  const shader=view.ContactLight.ambient(n);
  assert.equal(shader.includes('float radius=mix(clamp(.16*z,.068,.90),.90,smoothstep(1.,4.,z))'),study);
  assert(shader.includes('reach=radius*projScale')&&shader.includes('smoothstep(radius/15.,radius,l)'));
  assert.equal((shader.match(/positionAt\(/g)||[]).length,7);
  assert.equal(shader.includes('i<'+n+';'),true);
  if(!study)assert.equal(shader,ContactLight.ambient(n));
 }
}
// Close planes keep the bias below the start of the falloff. The walk
// back toward the street crosses no range discontinuity or reversal.
let previous=0;
for(let i=1;i<=6400;i++){
 const z=i*.01,t=THREE.MathUtils.smoothstep(z,1,4);
 const r=THREE.MathUtils.lerp(THREE.MathUtils.clamp(.16*z,.068,.90),.90,t);
 assert(r>=previous-1e-8&&r<=.900001&&r/15>.0011);
 if(previous)assert(r-previous<.005);
 if(z>=4)assert.equal(r,.90);
 previous=r;
}
console.log('Direct light cutoff, daylight, snow, road wear, ponding, sample counts and resolve contracts passed.');

for (const full of [false,true]) {
 const view=vm.createContext({THREE,POST:true,ContactLight,CityView:{full},QUALITY:{level:2,msaa:4,bloom:true},
  renderer:{getPixelRatio:()=>1.75}});
 const pp=vm.runInContext(core.slice(core.indexOf('const PP={}'),core.indexOf('function pass(mat,target)'))+
  ';postInit();postResize(1090,675);PP',view);
 assert.equal(pp.main.samples,4);assert.equal(pp.main.width,1907);assert.equal(pp.main.height,1181);
 assert.equal(pp.occlusion.width,1144);assert.equal(pp.occlusion.height,708);
 assert.equal(pp.occlusion.texture.type,THREE.HalfFloatType);
 assert.equal(pp.occlusion.texture.format,full?THREE.RGFormat:THREE.RGBAFormat);
 assert.equal(pp.occlusion.texture.minFilter,THREE.NearestFilter);
 assert.equal(pp.ao.fragmentShader,ContactLight.ambient(28));
 assert(ContactLight.resolve.includes('texture2D(aoMap,q).rg'));
}
console.log('Full city keeps half-float visibility and depth, original tap counts and MSAA samples.');
