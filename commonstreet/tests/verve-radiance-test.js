// Compare the Verve High rough-face path with the r128 cubeUV layout.
// These samples verify coordinates and assembly, not the GPU driver.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../lib/three.min.js');
const read=p=>fs.readFileSync(path.join(__dirname,'../js',p+'.js'),'utf8');
const source=read('streets/verve/radiance');
function boot(extra='',options={}){
 const ctx=vm.createContext({THREE:{...T,ShaderChunk:{...T.ShaderChunk}},GL2:true,POST:true,
  qp:new URLSearchParams('district=verve&revision=ground&q=2&'+extra),VerveSite:{},...options});
 vm.runInContext(source,ctx);return ctx;
}
assert.equal(boot('',{VerveSite:null}).VerveRadiance,null);
assert.equal(boot('probe=packed').VerveRadiance,null);
const sky=boot().VerveRadiance,src=T.ShaderChunk.cube_uv_reflection_fragment;
assert.equal(sky.chunk('no cube'),null);assert.equal(sky.roughProbe('no cube'),'no cube');
const sampled=sky.chunk(src),patched=sky.roughProbe(sampled);
assert(!sampled.includes('envMapTexelToLinear(')&&sampled.includes('uv += 0.5;'));
assert(patched!==sampled);
const near=(x,y)=>assert(Math.abs(x-y)<1e-8,x+' vs '+y);
const mip=patched.match(/float level=([\s\S]*?);/)[1];
const accelerated=vm.runInNewContext('(roughness)=>'+mip);
function reference(r){
 for(const [lo,hi,l,h] of [[.8,1,-1,-2],[.4,.8,2,-1],[.305,.4,3,2],[.21,.305,4,3]])
  if(r>=lo)return h+(hi-r)*(l-h)/(hi-lo);
}
const abscissa=patched.match(/vec2 at=vec2\(([\d.]+),([\d.]+)\+\(([\d.]+)-lo\)\*([\d.]+)\)\+face\*([\d.]+)\+([\d.]+)\+([\d.]+)\*uv/).slice(1).map(Number);
const [ax,ay,first,stride,faceSize,base,scale]=abscissa;
// Exercise the three major-axis branches including both tie rules and
// each sign, independently of the shader's inverse UV transforms.
const entry=patched.slice(patched.indexOf('if(weight.y'),patched.indexOf('float level='))
 .replaceAll('vec2(','pair(').replaceAll(/pair\(([^()]+)\)\/weight\.([xyz]);/g,'pair($1).map(k=>k/weight.$2);');
const locate=vm.runInNewContext('(p,weight)=>{const max=Math.max,pair=(a,b)=>[a,b];let face,uv;'+entry+';return {face,uv};}');
let cases=0;
for(const x of [-1,-.5,0,.29,1])for(const y of [-1,-.7,0,.29,1])for(const z of [-1,-.5,0,.29,1]){
 const w={x:Math.abs(x),y:Math.abs(y),z:Math.abs(z)},d=Math.max(w.x,w.y,w.z);
 if(!d)continue;
 const face=w.y===d?(y>0?1:4):w.z===d?(z>0?2:5):(x>0?0:3);
 const send=[[z,y],[-x,-z],[-x,y],[-z,y],[-x,z],[x,y]][face];
 const hit=locate({x,y,z},w);
 for(let i=0;i<100;i++){
  const r=[1,.8,.4,.305,.21][i]??(.21+.79*i/100);
  const level=accelerated(r);
  near(level,reference(r));
  for(const lo of [Math.floor(level+.0000001),Math.ceil(level-.0000001)]){
   const U=ax+faceSize*hit.face[0]+base+scale*hit.uv[0];
   const V=ay+(first-lo)*stride+faceSize*hit.face[1]+base+scale*hit.uv[1];
   near(U,3*(256-2*16)+16*(face%3)+.5+(send[0]/d+1)*7.5);
   near(V,512+32*(4-lo)+(face>=3?16:0)+.5+(send[1]/d+1)*7.5);
   assert(U>0&&U<768&&V>0&&V<768);cases++;
  }
 }
}
assert.equal(sky.lampLoop('stock'),'stock');
const lamps=sky.lampLoop(T.ShaderChunk.lights_fragment_begin);
assert(lamps.includes('NUM_POINT_LIGHT_SHADOWS == 0')&&lamps.includes('getPointShadow('));
assert(lamps.includes('getSpotDirectLightIrradiance(')&&lamps.includes('getDirectionalDirectLightIrradiance('));
const noise=sky.lattice();assert.equal(noise.format,T.RedFormat);
assert.equal(noise.image.data.length,251*257);assert.equal(noise.minFilter,T.LinearFilter);
const sh={uniforms:{},fragmentShader:'float vnoise(vec2 p){ return 0.; }\nfloat fbm2(vec2 p){ return vnoise(p); }'};
sky.noise(sh);assert.equal(sh.fragmentShader.split('float vnoise(').length,2);
assert.deepEqual(sh.uniforms.verveLattice.value.image.data,noise.image.data);
const render=[],PP={quad:{material:'initial'}},fake=boot('',{PP,WETCODE:'',fsq:(f,u)=>({fragmentShader:f,uniforms:u,dispose(){}}),
 pass:(m,rt)=>{PP.quad.material=m;render.push([rt.width,rt.height]);}});
const r={getRenderTarget:()=>9,setRenderTarget:v=>assert.equal(v,9)};
const input=new T.WebGLRenderTarget(768,768);
let disposed=0;input.addEventListener('dispose',()=>disposed++);
const effect=fake.VerveRadiance;
assert.equal(effect.linear(input,r),input.texture);
input.texture.mapping=T.CubeUVReflectionMapping;input.texture.encoding=T.RGBEEncoding;
const linear=effect.linear(input,r);
assert.equal(linear.mapping,T.CubeUVReflectionMapping);assert.equal(linear.type,T.HalfFloatType);
assert.equal(PP.quad.material,'initial');assert.equal(disposed,1);
assert.deepEqual(render,[[768,768],[1024,2048]]);
assert(effect.report().basins&&effect.report().linear);
const core=read('core');
function newContext(){
 // The exercise above used a shader placeholder. The actual weather
 // assembly is evaluated in its own scope with the live helper here.
 return vm.createContext({THREE:T,GL2:true,VerveRadiance:effect,REFL:{uniforms:{}},climateUniforms:{},COVER_SHADER:''});
}
for(const flags of [{tint:1,road:true},{road:true,paint:true},{paving:true},{}]){
 const c=newContext();
 vm.runInContext(core.slice(core.indexOf('const WETCODE='),core.indexOf('/* ---- post:')),c);
 const material=c.makeWet(new T.MeshStandardMaterial(),flags);
 const shade={...T.ShaderLib.standard,uniforms:{}};material.onBeforeCompile(shade);
 const f=shade.fragmentShader;
 assert(f.includes('verveBasins')&&f.includes('verveLattice'));
 assert(f.includes('if(!onSite)')&&f.includes('exposed=step(coverHeight('));
 assert(f.includes('groundDrain(')&&f.includes('uSnowCover')&&f.includes('uSeconds'));
 assert.equal(f.split('float pool=').length,2);assert.equal(f.split('float big=').length,2);
}
console.log('Verve sky atlas,',cases,'face and mip coordinates, light fallbacks, moisture fields and climate hooks passed.');
