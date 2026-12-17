// The regular and reflected cameras borrow the same static attributes.
// r128 reads the array for a new GPU buffer and then calls the upload hook.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const THREE=require('../lib/three.min.js');
const ctx=vm.createContext({THREE,CityView:{full:true}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/streets/static-buffers.js'),'utf8'),ctx);
const {keep,stats}=ctx.CityBuffers;
function surface(a,name='position'){
 const g=new THREE.BufferGeometry();
 g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),3);
 g.setAttribute(name,a);
 return g;
}
const position=new Float32Array(3*90000);
for(let i=0;i<position.length;i+=3){
 position[i]=i%301;position[i+1]=-0;position[i+2]=(i%71)/10;
}
const p=new THREE.BufferAttribute(position,3);
const normal=new Int16Array(position.length);
for(let k=0;k<normal.length;k+=3)normal[k]=-32767;
const g=surface(p);
g.setAttribute('normal',new THREE.BufferAttribute(normal,3,true));
g.setIndex([1,2,3]);
const index=g.index.array;
keep(g);
assert.equal(stats().kept,2);assert(stats().saved>1000000);
assert.equal(g.index.array,index);assert.equal(stats().expanded,0);
for(let reload=0;reload<3;reload++){
 for(const [a,expected] of [[p,position],[g.attributes.normal,normal]]){
  const held=a.array;
  assert.equal(held,a.array);assert.equal(held.constructor,expected.constructor);
  assert.equal(a.count,expected.length/3);
  assert.equal(stats().expanded,expected.byteLength);
  a.onUploadCallback();
  assert.equal(stats().expanded,0);
  assert(Buffer.from(held.buffer).equals(Buffer.from(expected.buffer)));
 }
}
assert.equal(stats().reads,6);
// A long run of literals separated from a long repeated suffix. Raw bit
// patterns include distinct NaNs and values that do not fit in 16 bits.
const words=new Uint32Array(218721);
let r=13;
for(let i=0;i<70000;i++)words[i]=r=(Math.imul(r,1664525)+1013904223)>>>0;
words[20]=0x7fc00112;words[21]=0xffc00012;
const c=new THREE.BufferAttribute(new Float32Array(words.buffer),1);
keep(surface(c,'uv'));
assert.equal(stats().kept,3);
assert(Buffer.from(c.array.buffer).equals(Buffer.from(words.buffer)));
c.array[0]=13;c.needsUpdate=true;c.onUploadCallback();
assert.equal(stats().kept,2);assert.equal(c.array[0],13);
p.array=position;assert.equal(stats().kept,1);
assert.equal(p.array,position);assert.equal(stats().expanded,0);
const fresh=()=>new THREE.BufferAttribute(position.slice(),3);
const custom=fresh().onUpload(function(){this.used=true;});
for(const a of [fresh().setUsage(THREE.DynamicDrawUsage),custom,
 new THREE.BufferAttribute(position.subarray(21),3),new THREE.BufferAttribute(position.slice(0,90),3),
 new THREE.InstancedBufferAttribute(position,3)]){
 const held=a.array;keep(surface(a));assert.equal(a.array,held);
}
custom.onUploadCallback();assert.equal(custom.used,true);
const morph=surface(fresh());morph.morphAttributes.position=[fresh()];keep(morph);
const dirty=fresh();dirty.needsUpdate=true;keep(surface(dirty));
const unknown=surface(fresh());unknown.boundingSphere=null;keep(unknown);
assert.equal(stats().kept,1);
const noise=new THREE.BufferAttribute(words.slice(0,65000),1);
keep(surface(noise,'sample'));assert.equal(stats().kept,1);
console.log('Immutable positions, exact raw bits, large runs, repeat uploads, writable arrays and excluded buffers passed.');
