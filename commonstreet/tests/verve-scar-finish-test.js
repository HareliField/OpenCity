// Verify assembly of the review shader and its two bonded detail batches.
// A real High preview is still needed for shader compilation and lighting.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=name=>fs.readFileSync(path.join(__dirname,'..','js',name+'.js'),'utf8');
const core=read('core'),atmosphere=read('environment/atmosphere'),ground=read('streets/verve/ground');
const base=new THREE.MeshStandardMaterial({map:new THREE.Texture(),normalMap:new THREE.Texture(),
 roughnessMap:new THREE.Texture(),roughness:.94,normalScale:new THREE.Vector2(.52,.52)});
const g=vm.createContext({THREE,Uint8Array,V3:THREE.Vector3,GL2:true,MAT:{asphalt:base},
 REFL:{uniforms:{reflOn:{value:0}}},WEATHER_ORIGIN:-8,WEATHER_MAP_SIZE:512,WEATHER_CELL:2});
vm.runInContext([
 core.slice(core.indexOf('function lin('),core.indexOf('/* ---- renderer')),
 atmosphere.slice(atmosphere.indexOf('const climateUniforms='),atmosphere.indexOf('let weatherCover=')),
 core.slice(core.indexOf('const WETCODE='),core.indexOf('/* ---- post:')),
 read('environment/microclimate'),read('streets/verve/works-plan'),read('streets/verve/paving'),
 read('streets/verve/ground-field'),read('streets/verve/scar-finish'),
 ground.slice(ground.indexOf('function deposits('),ground.indexOf('function create('))
].join('\n'),g);
const {VervePaving,VerveScarFinish:finish,CoastalGround}=g;
const road=VervePaving.materials().asphalt;
road.userData.owner=road;
const material=finish.material(road);
assert(material.isMeshStandardMaterial&&material!==road);
assert.equal(material,finish.material(road));
assert.equal(road.userData.owner,road);
assert.equal(material.userData.wet,road.userData.wet);
assert.equal(material.defines.VERVE_ASPHALT,1);
assert.notEqual(material.defines,road.defines);
for(const prop of ['map','normalMap','roughnessMap','roughness'])assert.equal(material[prop],road[prop]);
function compile(m){
 const sh={...THREE.ShaderLib.standard,uniforms:{}};
 m.onBeforeCompile(sh);return sh;
}
function verifyHooks(){
 const a=compile(road),b=compile(material);
 const samplers=shader=>shader.fragmentShader.match(/uniform sampler2D \w+;/g);
 assert.deepEqual(samplers(b),samplers(a));
 assert.deepEqual(Object.keys(a.uniforms),Object.keys(b.uniforms));
 for(const name of ['verveStone','verveMix','verveBreaks','uWetness','uSnowCover','trackMap']){
  assert.equal(b.uniforms[name]?.value,a.uniforms[name]?.value);
 }
 assert(!a.fragmentShader.includes('scarState'));
 assert(b.vertexShader.includes('scarState=groundState;'));
 const code=b.fragmentShader;
 assert(code.includes('if(dot(abs(scarState),vec3(1.))>0.)'));
 assert(code.indexOf('float snow=')<code.indexOf('float baseLayer='));
 assert(code.includes('smoothstep(.062,.095,strata)'));
 assert(code.includes('texture2D(verveMix,site*1.53)'));
 assert(code.includes('texture2D(verveMix,south*1.26)'));
 assert(code.includes('texture2D(verveMix,east*1.26)'));
 assert(code.indexOf('vec4 brokenCell(')>code.indexOf('float hash21('));
 assert(code.indexOf('vec4 brokenCell(')<code.indexOf('void main()'));
 assert(code.includes('normalize(tornFace)'));
 assert(code.includes('texture2DProj(tRefl,ru)'));
 assert.notEqual(material.customProgramCacheKey(),road.customProgramCacheKey());
 return b;
}
verifyHooks();
const marks=CoastalGround.newImpressions();
g.deposits([road],marks);
const wet=verifyHooks();
assert.equal(wet.uniforms.trackMap,marks.uniforms.trackMap);
assert(wet.fragmentShader.indexOf('vec3 printMask')>wet.fragmentShader.indexOf('float baseLayer='));
const x=253.42,z=347.32;
function sample(u,v){
 const d=Math.hypot(u-x,(v-z)*1.13);
 return {depth:Math.max(0,Math.min(.15,(.67-d)*1.47))-.018*Math.max(0,1-Math.abs(d-.73)*17),
  fracture:Math.max(0,1-Math.abs(d-.62)*9),grit:Math.max(0,1-d*1.15)};
}
const support=(u,v)=>g.VerveWorksPlan.surface(u,v)-sample(u,v).depth;
const overlap=(u,v)=>support(u,v)-Math.max(0,.095-.74*Math.hypot(u-x-.21,v-z+.1));
function inspect(group,height){
 assert.equal(group.children.length,2);
 let count=0;
 for(const [index,mesh] of group.children.entries()){
  const geo=mesh.geometry,p=geo.attributes.position;
  count+=geo.index.count/3;
  let radius=0,rim=0;
  for(let i=0;i<p.count;i++){
   const u=p.getX(i),v=p.getZ(i),y=p.getY(i),d=y-height(u,v);
   radius=Math.max(radius,Math.hypot(u-x,v-z));
   if(sample(u,v).fracture>.55)rim++;
   assert(Number.isFinite(d)&&d>=-.00083&&d<.00236,'detail follows the field');
   if(!index&&i%2===0)assert(d<0,'embedded skirt');
   if(index)assert(Math.abs(d-.00027)<.000001,'crack follows surface');
  }
  assert(index?radius>1&&radius<1.41:radius<.95);
  if(!index)assert(rim>150,'aggregate reaches the torn edge');
  else assert(geo.index.count/3>200,'branching hairlines continue across the intact road');
  assert(geo.boundingSphere.radius<1.5);
 }
 assert(count>3500&&count<=5000,'detail budget '+count);
 return count;
}
const draw=(height,seed)=>finish.relief(x,z,height,seed,sample);
const first=draw(support,19),repeat=draw(support,19),next=draw(overlap,19);
for(const [i,m] of first.children.entries()){
 const p=m.geometry.attributes.position;
 assert.equal(m.material,repeat.children[i].material,'stable program on repeated impact');
 assert.notEqual(m.geometry,repeat.children[i].geometry,'each local fracture owns its triangles');
 assert.deepEqual(p.array,repeat.children[i].geometry.attributes.position.array);
 assert.deepEqual(m.geometry.index.array,next.children[i].geometry.index.array);
 for(let k=0;k<p.count;k++){
  assert.equal(p.getX(k),next.children[i].geometry.attributes.position.getX(k));
  assert.equal(p.getZ(k),next.children[i].geometry.attributes.position.getZ(k));
 }
}
assert.notDeepEqual(first.children[0].geometry.attributes.position.array,next.children[0].geometry.attributes.position.array);
const totals=[inspect(first,support),inspect(next,overlap),inspect(finish.relief(x,z,support,45),support)];
for(const seed of [0,-7,98121,42,593])totals.push(inspect(draw(support,seed),support));
// A shallow witness at a grain's own vertices can miss a much larger
// air gap across a crease. Sweep edges and centres on folded 5 cm cells.
const field=g.VerveField.create({x0:251.5,x1:255.5,z0:345.5,z1:349.5},.05,g.VerveWorksPlan.surface);
field.brush(x,z,1.04,(n,dx,dz,i,j)=>{
 const q=sample(x+dx,z+dz);
 field.set(n,field.datum[n]-q.depth+.043*(g.VerveField.noise(i,j)-.5)*q.fracture);
});
field.flush();
const folded=draw(field.height,7);
totals.push(inspect(folded,field.height));
let maximum=0;
for(const [batch,mesh] of folded.children.entries()){
 const geo=mesh.geometry,p=geo.attributes.position,ids=geo.index.array;
 const v=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
 function check(pt){
  const gap=pt.y-field.height(pt.x,pt.z);
  maximum=Math.max(maximum,gap);
  assert(Math.abs(gap)<.00236,'relief bridges the field by '+gap);
 }
 function cell(pt){
  const ix=Math.floor(pt.x*20),iz=Math.floor(pt.z*20);
  return [ix,iz,pt.x*20-ix<pt.z*20-iz];
 }
 for(let k=0;k<ids.length;k+=3){
  a.fromBufferAttribute(p,ids[k]);b.fromBufferAttribute(p,ids[k+1]);c.fromBufferAttribute(p,ids[k+2]);
  if(!batch){
   assert.deepEqual(cell(a),cell(b));assert.deepEqual(cell(a),cell(c));
  }
  check(v.copy(a).add(b).add(c).multiplyScalar(1/3));
  for(const t of [.25,.5,.75]){
   check(v.lerpVectors(a,b,t));check(v.lerpVectors(b,c,t));check(v.lerpVectors(c,a,t));
  }
 }
}
console.log('Verve scar: retained road and transfer hooks, deterministic overlap, two draws,',
 Math.min(...totals),'to',Math.max(...totals),'triangles, maximum sampled gap',(maximum*1000).toFixed(3),'mm.');
