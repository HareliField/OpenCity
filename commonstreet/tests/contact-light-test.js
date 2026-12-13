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
console.log('Direct light cutoff, daylight, snow, road wear, ponding, sample counts and resolve contracts passed.');
