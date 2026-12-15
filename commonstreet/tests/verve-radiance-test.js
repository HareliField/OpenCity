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
// Restore two generated targets from the original source. Do not patch
// global shader chunks again or replace textures held by the old uniforms.
{
 const targets=[],display=boot('',{PP,CompactCity:{},WETCODE:'',fsq:(f,u)=>({fragmentShader:f,uniforms:u,dispose(){}}),
  pass:(m,rt)=>{PP.quad.material=m;targets.push(rt)}});
 function project(){
  const env=new T.WebGLRenderTarget(768,768);
  env.texture.mapping=T.CubeUVReflectionMapping;env.texture.encoding=T.RGBEEncoding;
  return display.VerveRadiance.linear(env,r)
 }
 const first=project(),code=display.THREE.ShaderChunk.cube_uv_reflection_fragment;
 assert.equal(project(),first);assert.equal(targets.length,4);
 assert.equal(targets[0],targets[2]);assert.equal(targets[1],targets[3]);
 assert.equal(display.THREE.ShaderChunk.cube_uv_reflection_fragment,code);
 assert.equal(PP.quad.material,'initial');
}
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
// The two district studies load the decoder alongside the image. Run the real
// loopback gate and startup path with independently completed requests.
const atmosphere=read('environment/atmosphere');
const loadSky=atmosphere.slice(atmosphere.indexOf('async function loadSky()'),atmosphere.indexOf('const skyPalette='));
async function study(district,mode){
 const cape=district==='cape',gate=cape?'home':'supply';
 const qp=new URLSearchParams({district,[gate]:'review',probe:'linear',q:'2'});
 if(['district','probe'].includes(mode))qp.delete(mode);
 if(mode==='ordinary')qp.delete(gate);
 if(mode==='mismatch')qp.set('district',cape?'water':'cape');
 if(mode==='packed')qp.set('probe','packed');
 const location={hostname:mode==='remote'?'example.org':'localhost',search:'?'+qp};
 const selected=['imageFirst','scriptFirst','missing','blocked','incomplete','failed','layout','encoding'].includes(mode);
 const converted=mode==='imageFirst'||mode==='scriptFirst';
 const rt=new T.WebGLRenderTarget(mode==='layout'?512:768,768);
 rt.texture.mapping=T.CubeUVReflectionMapping;rt.texture.encoding=mode==='encoding'?T.LinearEncoding:T.RGBEEncoding;
 const prior=new T.WebGLRenderTarget(2,2);
 let release,script,disposed=0,dropped=0,passes=0,target=prior,allocated=0,materials=0,released=0;
 const events=[];
 rt.addEventListener('dispose',()=>disposed++);
 const gl={FRAMEBUFFER:1,FRAMEBUFFER_COMPLETE:2,checkFramebufferStatus:()=>mode==='incomplete'?0:2};
 const scene={},quad={material:'prior'},chunks={...T.ShaderChunk};
 const ctx=vm.createContext({qp,location,URLSearchParams,scene,GL2:true,POST:mode!=='unsupported',
  QUALITY:{level:mode==='medium'?1:2},DistrictTest:qp.has('district')?{key:qp.get('district')}:null,
  ShopGeometry:{create:()=>({})},PP:{quad},skyMat:{uniforms:new Proxy({},{get:()=>({})})},
  CottageFittings:{joinery:{}},commonstreetAgentEvent:(type,data)=>events.push({type,...data}),
  console:{warn(){}},document:{createElement:()=>({}),head:{append(s){
   assert(!script);script=s;if(mode==='blocked')throw Error('blocked');
  }}},
  THREE:{...T,ShaderChunk:chunks,WebGLRenderTarget:class extends T.WebGLRenderTarget{
    constructor(...args){super(...args);allocated++;}
   },TextureLoader:class{async loadAsync(){return {};}},
   ImageLoader:class{loadAsync(){return new Promise(done=>{release=done;});}},
   PMREMGenerator:class{fromEquirectangular(){return rt;}dispose(){}}},
  cvs:(width,height)=>[{width,height},{drawImage(){},getImageData:()=>({data:new Uint8Array(4)})}],
  renderer:{getRenderTarget:()=>target,getContext:()=>gl,setRenderTarget(t){
   target=t;if(t!==prior)t.addEventListener('dispose',()=>dropped++);
  }},
  fsq(f,u){
   const m=new T.ShaderMaterial({fragmentShader:f,uniforms:u});materials++;
   m.addEventListener('dispose',()=>released++);return m;
  },
  pass(m,t){quad.material=m;passes++;assert.equal(target,t);if(mode==='failed')throw Error('decode');}
 });
 vm.runInContext(read('places/supply-review'),ctx);
 vm.runInContext(read('buildings/fitted-homes'),ctx);
 const pending=vm.runInContext(loadSky+'\nloadSky()',ctx);
 assert.equal(!!script,selected);assert(release);
 if(selected)assert.equal(script.src,'js/streets/verve/radiance.js');
 const image=()=>release({width:1,height:1});
 const helper=()=>{
  if(!script||mode==='blocked')return;
  if(mode==='missing')return script.onerror();
  vm.runInContext(source,ctx);script.onload();
 };
 (mode==='scriptFirst'?helper:image)();
 await new Promise(setImmediate);
 if(selected&&mode!=='blocked')assert.equal(scene.environment,undefined);
 (mode==='scriptFirst'?image:helper)();
 await pending;
 assert.equal(target,prior);assert.equal(quad.material,'prior');
 assert.equal(allocated,Number(converted||mode==='incomplete'||mode==='failed'));
 assert.equal(materials,allocated);assert.equal(released,materials);
 assert.equal(disposed,Number(converted));
 assert.equal(dropped,Number(mode==='incomplete'||mode==='failed'));
 assert.equal(passes,Number(converted||mode==='failed'));
 assert.equal(chunks.cube_uv_reflection_fragment,converted?sampled:src);
 assert.equal(chunks.lights_fragment_begin,T.ShaderChunk.lights_fragment_begin);
 assert.deepEqual(events,cape&&selected?[{type:'sky-atlas',linear:converted,name:scene.environment.name}]:[]);
 if(converted){
  assert.equal(scene.environment.name,(cape?'Cove':'Market')+' • linear sky atlas');
  assert.equal(scene.environment.type,T.HalfFloatType);assert.equal(scene.environment.minFilter,T.LinearFilter);
  assert.equal(scene.environment.magFilter,T.LinearFilter);assert.equal(scene.environment.generateMipmaps,false);
  assert.equal(scene.environment.mapping,T.CubeUVReflectionMapping);
  const wet={uniforms:{},fragmentShader:'float vnoise(vec2 p){return 0.;} float fbm2(vec2 p){return 0.;}'};
  ctx.VerveRadiance.noise(wet);
  assert(!wet.uniforms.verveLattice);
  const report=ctx.VerveRadiance.report();
  assert(report.linear&&!report.lattice&&!report.basins);
 }else assert.equal(scene.environment,rt.texture);
}
(async()=>{
 for(const district of ['water','cape'])for(const mode of ['district','ordinary','mismatch','probe','packed',
  'remote','medium','unsupported','imageFirst','scriptFirst','missing','blocked','incomplete','failed',
  'layout','encoding'])await study(district,mode);
 console.log('Verve sky atlas,',cases,'face and mip coordinates, lights, moisture, market and Cape load and fallback checks passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
