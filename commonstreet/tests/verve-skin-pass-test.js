// Exercise r128 templates and linear blend skinning without a WebGL context.
// Driver compilation, visible clothing and frame cost need the muted preview.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const T=require('../lib/three.min.js'),M=T.Matrix4,V=T.Vector4;
const source=fs.readFileSync(path.join(__dirname,'../js/streets/verve/skin-pass.js'),'utf8');
function load(options={},edit){
 const ShaderLib=Object.fromEntries(Object.entries(T.ShaderLib).map(([name,s])=>[name,{...s}]));
 const THREE={...T,ShaderLib,ShaderChunk:{...T.ShaderChunk}};
 edit?.(THREE);
 const ctx=vm.createContext({THREE,GL2:true,VerveSite:{},qp:new URLSearchParams(),...options});
 vm.runInContext(source,ctx);
 return ctx;
}
for(const options of [{VerveSite:null},{GL2:false},{GL2:undefined},{qp:new URLSearchParams('skinPass=off')}]){
 const ctx=load(options);
 assert(!ctx.VerveSkinPass?.report().active);
 assert.deepEqual(ctx.THREE.ShaderLib,T.ShaderLib);
}
for(const edit of [t=>t.REVISION='180',t=>t.ShaderLib.distanceRGBA.vertexShader='void main(){}']){
 const ctx=load({},edit);
 assert.equal(ctx.VerveSkinPass.report().active,false);
 assert.equal(ctx.THREE.ShaderLib.physical.vertexShader,T.ShaderLib.physical.vertexShader);
 assert.equal(ctx.THREE.ShaderLib.depth.vertexShader,T.ShaderLib.depth.vertexShader);
}

const ctx=load(),lib=ctx.THREE.ShaderLib,report=ctx.VerveSkinPass.report();
assert(report.active);
assert.deepEqual(ctx.THREE.ShaderChunk,T.ShaderChunk);
assert.match(ctx.THREE.ShaderChunk.skinbase_vertex,/mat4 boneMatW = getBoneMatrix/);
const original=lib.physical.vertexShader;
vm.runInContext(source,ctx);
assert.equal(lib.physical.vertexShader,original);
// Select both branches. Low precision, uniform arrays and ordinary meshes
// must reproduce the original shader, including the order of all includes.
const guard=/#if defined\(USE_SKINNING\) && defined\(BONE_TEXTURE\) && defined\(HIGH_PRECISION\) && __VERSION__ >= 300\n([\s\S]*?)\n#else\n(#include <skin\w+>)\n#endif/g;
const fast=shader=>shader.vertexShader.replace(guard,'$1');
for(const [name,stock] of Object.entries(T.ShaderLib)){
 const shader=lib[name],usesSkin=stock.vertexShader.includes('#include <skinning_vertex>');
 assert.equal(report.templates.includes(name),usesSkin,name);
 assert.equal(shader.fragmentShader,stock.fragmentShader);
 assert.equal(shader.vertexShader.replace(guard,'$2'),stock.vertexShader);
 if(!usesSkin)continue;
 const code=fast(shader);
 assert(!code.includes('#include <skin'));
 assert.match(code,/uniform highp sampler2D boneTexture/);
 assert.match(code,/mat4 vervePose[\s\S]+#include <morphtarget_vertex>\s+transformed=\(bindMatrixInverse\*\(vervePose\*\(bindMatrix\*vec4\(transformed,1\.0\)\)\)\)\.xyz;/);
 assert.match(code,/objectNormal=\(bindMatrixInverse\*\(vervePose\*\(bindMatrix\*vec4\(objectNormal,0\.0\)\)\)\)\.xyz;/);
 assert.match(code,/#ifdef USE_TANGENT\s+objectTangent=\(bindMatrixInverse\*\(vervePose\*\(bindMatrix\*vec4\(objectTangent,0\.0\)\)\)\)\.xyz;/);
}

// Evaluate the actual componentwise address expressions and fetch offsets.
const code=fast(lib.physical);
const address=vm.runInNewContext(`(skinIndex,boneTextureSize)=>{
 const ivec4=Math.trunc,float=Math.fround;
 ${code.match(/ivec4 verve(?:Row|Col)=[^;]+;/g).join('\n').replace(/ivec4 verve/g,'const verve')}
 return verveRow*boneTextureSize+verveCol;
}`);
const offsets=Array.from(code.matchAll(/texelFetch\(boneTexture,ivec2\(x(?:\+(\d))?,y\),0\)/g),m=>Number(m[1]||0));
assert.deepEqual(offsets,[0,1,2,3]);
for(let size=4;size<=1024;size*=2){
 for(let i=0;i<Math.min(65536,size*size/4);i++)assert.equal(address(i,size),4*i);
}
const lanes=Array.from(code.matchAll(/if\(skinWeight\.(\w)!=0\.0\)vervePose\+=skinWeight\.\1\*verveBone\(verveCol\.\1,verveRow\.\1\);/g),m=>'xyzw'.indexOf(m[1]));
assert.deepEqual(lanes,[0,1,2,3]);

// Nontrivial, distinct bind frames, nonuniform scale, live bone motion,
// noncontiguous influences, repeated indices and quantized weight totals.
const bones=Array.from({length:16},()=>new T.Bone()),rig=new T.Skeleton(bones);
const bind=new M().makeRotationY(.4).setPosition(1,-2,3);
const inverse=new M().makeRotationX(-.3).setPosition(-251,1,-350);
const joints=[15,1,2,1],size=8;
// Also check the effect of regrouping with float32 storage between
// operations. A real driver can fuse operations or round within dot products.
const round=v=>v.fromArray(v.toArray().map(Math.fround));
for(const phase of [0,.63,1.2]){
 bones.forEach((bone,i)=>{
  bone.rotation.set(i*phase,-phase,.1*i);
  bone.position.set(251+.2*i,phase,350);
  bone.scale.set(1,.8,1.2);
  bone.updateMatrixWorld();
 });
 rig.update();
 const texture=rig.boneMatrices;
 for(const weights of [[1,0,0,0],[0,.25,0,.75],[.3,0,.1,.6],[.2,.15,.5,.15],[128/255,128/255,0,1/65535],[0,0,0,0]]){
  const pose=new M().multiplyScalar(0);
  let reads=0;
  for(const lane of lanes){
   const w=weights[lane];
   if(w===0)continue;
   const texel=address(joints[lane],size);
   for(const col of offsets){
    reads++;
    for(let k=0;k<4;k++)pose.elements[4*col+k]+=w*texture[4*(texel+col)+k];
   }
  }
  assert.equal(reads,4*weights.filter(Boolean).length);
  for(const input of [new V(.7,.2,-.8,1),new V(.1,.9,.4,0),new V(1,-.1,0,0)]){
   const expected=new V(0,0,0,0);
   const position=new V(0,0,0,0),blend=new M().multiplyScalar(0);
   const bound=round(input.clone().applyMatrix4(bind));
   weights.forEach((w,k)=>{
    const m=new M().fromArray(texture,joints[k]*16);
    expected.addScaledVector(input.clone().applyMatrix4(bind).applyMatrix4(m),w);
    round(position.addScaledVector(round(bound.clone().applyMatrix4(m)),Math.fround(w)));
    m.elements.forEach((v,i)=>blend.elements[i]=Math.fround(blend.elements[i]+Math.fround(v*Math.fround(w))));
   });
   expected.applyMatrix4(inverse);
   const actual=input.clone().applyMatrix4(bind).applyMatrix4(pose).applyMatrix4(inverse);
   assert(actual.sub(expected).length()<1e-11);
   const stock=input.w?round(position.applyMatrix4(inverse)):
    round(input.clone().applyMatrix4(round(round(inverse.clone().multiply(blend)).multiply(bind))));
   const fast=round(round(bound.applyMatrix4(blend)).applyMatrix4(inverse));
   assert(fast.sub(stock).length()<(input.w?2e-4:1e-6));
  }
 }
}
console.log('Verve skinning templates, fallbacks, texture addresses and weighted transforms passed');
