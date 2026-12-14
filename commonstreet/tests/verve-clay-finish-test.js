// Focused review-bed check. Browser lighting, frame pacing and shader
// compilation are separate from these contact and material-hook checks.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const camera=new THREE.PerspectiveCamera();
camera.position.set(250,1.8,349);
const g=vm.createContext({THREE,camera,REFL:{uniforms:{}},COVER_SHADER:'',climateUniforms:{}});
function load(file){
 const source=read('js/'+file+'.js');
 vm.runInContext(file==='core'?source.slice(source.indexOf('const WETCODE='),source.indexOf('/* ---- post:')):source,
  g,{filename:file});
}
load('core');load('environment/microclimate');
for(const id of ['works-plan','section','ground-field','clay','clay-finish'])load('streets/verve/'+id);
const bed=g.VerveClay.create(),grid=bed.grid,marks=g.CoastalGround.newImpressions();
const finish=g.VerveClayFinish,mesh=finish.make(bed,marks),bits=mesh.children[0];
const relief=mesh.geometry.attributes.bedRelief,verts=bits.geometry.attributes.position;
const sync=()=>{grid.flush();finish.update(mesh,bed,1/60);};
const shader={...THREE.ShaderLib.standard,uniforms:{}};
mesh.material.onBeforeCompile(shader);
assert.equal(shader.uniforms.soilLoad,bed.humidity);
assert.equal(shader.uniforms.trackMap,marks.uniforms.trackMap);
assert.equal(shader.uniforms.uWet.value,0);
assert(shader.vertexShader.includes('hollow=bedRelief'));
assert(shader.fragmentShader.indexOf('float pond=')>0);
assert(shader.fragmentShader.indexOf('pud=pond')>shader.fragmentShader.indexOf('float snow='));
assert(shader.fragmentShader.includes('texture2D(bumpMap,east)'));
assert(shader.fragmentShader.includes('texture2D(bumpMap,south)'));
assert(shader.fragmentShader.includes('bumpScale*clayGradient'));
assert(!bits.material.flatShading&&bits.material.bumpMap);
assert.equal(mesh.geometry,grid.geo);
assert.equal(mesh.children.length,2);
const caps=mesh.getObjectByName('Deposited wet clods');
assert(caps&&!caps.visible&&caps.geometry.drawRange.count===0);
const triangles=bits.geometry.index.count/3;
assert(triangles>0&&triangles<=8000);
const original=verts.array.slice(),prior=relief.array.slice();
const pools=Array.from({length:grid.count},(_,n)=>relief.getX(n)).filter(v=>v>.009);
assert(pools.length>4&&pools.length<grid.count*.04,'isolated shallow pockets');
const version=verts.version;
sync();assert.equal(verts.version,version,'unchanged frames skip uploads');
camera.position.x=300;sync();assert(!bits.visible);
camera.position.x=250;sync();assert(bits.visible);
function contacts(){
 const {x0,x1,z0,z1}=bed.box;
 for(let n=0;n<verts.count;n++){
  const x=verts.getX(n),z=verts.getZ(n),y=verts.getY(n);
  assert(x>=x0&&x<=x1&&z>=z0&&z<=z1);
  const offset=y-grid.height(x,z);
  assert(offset>=-.00201&&offset<.017,'surface relief '+offset);
  if(!(n%2))assert(offset<0,'embedded skirt');
 }
 for(let i=0;i<=grid.nx;i++)for(let j=0;j<=grid.nz;j++){
  if(i&&j&&i<grid.nx&&j<grid.nz)continue;
  const n=i*grid.column+j;assert.equal(grid.heights[n],grid.datum[n]);
 }
 assert(Math.abs(bed.report().balanceL)<.00001);
}
contacts();
const p={x:250.5,z:349.2,y:g.VerveWorksPlan.surface(250.5,349.2)};
const t=bed.target(p,0);
const mark={kind:'shoe',x:t.x,z:t.z,yaw:0,pressure:.94};
const pressure=(x,z)=>{
 const n=Math.round((x-bed.box.x0)/grid.spacing)*grid.column+Math.round((bed.box.z1-z)/grid.spacing);
 return grid.state[3*n+2];
};
bed.print(mark);bed.print({...mark,x:t.pileX,z:t.pileZ});bed.print({...mark,x:251.65});sync();contacts();
assert(pressure(t.x,t.z)>.1&&pressure(t.pileX,t.pileZ)>.1);
const untouched=pressure(251.65,t.z);
assert(untouched>.1);
assert(!verts.array.every((v,i)=>v===original[i]));
const pressed=grid.height(t.x,t.z);
bed.weatherStep(20,{rain:1});sync();assert.equal(grid.height(t.x,t.z),pressed);
const loadKg=bed.cut(bed.target(p,0)).kg;
sync();contacts();assert.equal(pressure(t.x,t.z),0);
assert.equal(bed.report().bladeKg,loadKg);
const transit=verts.array.slice();
bed.tip();sync();contacts();
assert.equal(pressure(t.pileX,t.pileZ),0);
assert.equal(pressure(251.65,t.z),untouched);
assert(!verts.array.every((v,i)=>v===transit[i]));
assert(bed.report().moundM>.067);
assert(!relief.array.every((v,i)=>v===prior[i]));
bed.reset();sync();contacts();
assert.deepEqual(verts.array,original);assert.deepEqual(relief.array,prior);
// Recreate the three casts in the High close view. The crown needs
// separated load-bearing crests in the field, not an extra mesh on top.
for(let stroke=1;stroke<=3;stroke++){
 const target=bed.target(p,0);
 const inFlight=bed.cut(target);sync();contacts();
 assert(Math.abs(inFlight.kg-1740*inFlight.volume)<1e-8);
 bed.tip();sync();contacts();
 const normal=bits.geometry.attributes.normal;
 for(let k=0;k<normal.count;k++){
  const v=Math.hypot(normal.getX(k),normal.getY(k),normal.getZ(k));
  assert(Math.abs(v-1)<1e-5&&normal.getY(k)>0,'upward unit normals');
 }
 const {moundM,pileL,removedL}=bed.report();
 assert(Math.abs(pileL-removedL)<.00001);
 const crest=[];
 for(let n=0;n<grid.count;n++){
  if(grid.heights[n]-bed.initial[n]>moundM-.02)crest.push(n);
 }
 assert(crest.some(a=>crest.some(b=>Math.hypot(Math.floor(a/grid.column)-Math.floor(b/grid.column),
  a%grid.column-b%grid.column)*grid.spacing>.11)),'broad, broken crest after stroke '+stroke);
}
assert.equal(bed.target(p,0),null);
bed.reset();sync();
for(const yaw of [-.46,.28,.71]){
 const target=bed.target(p,yaw);
 assert(target);assert(bed.cut(target));sync();contacts();
 bed.tip();sync();contacts();
 bed.print({x:target.pileX,z:target.pileZ,kind:'tyre',yaw,pressure:1,width:.21,length:.14});
 sync();contacts();
}
// Reuse a real blade path, including the individual arriving pieces.
const arrivals=JSON.parse(require('node:child_process').execFileSync(process.execPath,
 [path.join(__dirname,'verve-dig-motion-test.js'),'--arrivals'],{encoding:'utf8'}));
assert.equal(arrivals.flatMap(a=>a.arrivals).length,64);
for(const interruption of [true,false]){
 bed.reset();sync();assert(!caps.visible);
 for(let stroke=0;stroke<3;stroke++){
  const t=bed.target(p,0);
  assert(t);
  let last=0;
  for(const fraction of [.016,.126,.318,.692,.950,1]){
   const load=bed.cut(t,fraction);
   assert(load&&load.volume>last);last=load.volume;
   assert.equal(bed.cut(t,fraction),null);
   assert(Math.abs(bed.report().balanceL)<.00001);
  }
  const onBlade=bed.report().bladeKg;
  for(const frame of arrivals){
   const {fraction,arrivals:pieces}=frame;
   const amount=bed.tip(fraction,pieces);
   assert(amount>0);sync();
   assert(Math.abs(bed.report().bladeKg-onBlade*(1-fraction))<.000001);
   assert.equal(bed.tip(fraction,pieces),0);
   assert(Math.abs(bed.report().balanceL)<.00001);
   if(interruption&&fraction>.3){bed.tip();break;}
  }
  assert(caps.visible&&caps.geometry.drawRange.count>0);
  assert(caps.geometry.drawRange.count<=256*45);
  const geometry=caps.geometry,points=geometry.getAttribute('position');
  const capCount=geometry.drawRange.count/45;
  let reliefMax=0;
  for(let n=0;n<capCount*11;n++){
   const h=points.getY(n)-grid.height(points.getX(n),points.getZ(n));
   if(n%11<10&&n%2===Math.floor(n/11)%2)assert(h<0,'each crown embedded');
   reliefMax=Math.max(reliefMax,h);
  }
  assert(reliefMax>.004&&reliefMax<=.01501,'some distinct raised crowns stay on the pile');
  if(!interruption){
   const r=bed.report();
   assert(Math.abs(r.removedL-(stroke+1)*4.11)<.001,'full blade volume');
   assert(capCount>=16,'landed clods remain exposed');
   const high=[];
   for(let n=0;n<grid.count;n++)
    if(grid.heights[n]-bed.initial[n]>r.moundM-.02)high.push(n);
   assert(high.some(a=>high.some(b=>Math.hypot(Math.floor(a/grid.column)-Math.floor(b/grid.column),
    a%grid.column-b%grid.column)*grid.spacing>.11)),'the actual blade deposit has a broad crest');
  }
  assert.equal(bed.report().bladeKg,0);
  assert(Math.abs(bed.report().balanceL)<.00001);
  assert(Math.abs(bed.report().removedL-bed.report().pileL)<.00001);
  assert.equal(bed.report().strokes,stroke+1);
 }
 if(!interruption)assert.equal(bed.report().clods,192);
}
console.log('Verve clay finish:',triangles,'detail triangles,',pools.length,
 'wet pocket samples, bonded edges, retained pressure, excavation, oblique casts and reset passed.');
