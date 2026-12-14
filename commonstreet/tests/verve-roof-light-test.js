// Use the shipped r128 transforms and mesh data. No WebGL or image decoding.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL,fileURLToPath}=require('node:url');
const T=require('../lib/three.min.js'),V=T.Vector3,M=T.Matrix4;
const baseURI=pathToFileURL(path.resolve(__dirname,'..')+path.sep).href;
const read=url=>fs.readFileSync(fileURLToPath(new URL(url,baseURI)));
const scene=new T.Scene(),eye=new T.PerspectiveCamera(),sun=new T.OrthographicCamera(-48,48,48,-48,1,500);
const ceiling=new T.MeshStandardMaterial(),block={i:3,j:5,x0:200,x1:248,z0:328,z1:376,bld:[]};
const ctx=vm.createContext({THREE:T,scene,console,URL,AbortController,Blob,TextDecoder,document:{baseURI},
 navigator:{userAgent:'node'},qp:new URLSearchParams(),VerveSite:{},QUALITY:{level:2},ShopShifts:{records:[]},
 INTERIORS:{materials:{ceiling}},MAT:{fac:{}},suiteParts(){},block});
ctx.self=ctx;
const run=code=>vm.runInContext(code,ctx);
function load(file,start,end){
 const s=read(file+'.js').toString();
 run(start?s.slice(s.indexOf(start),s.indexOf(end)):s);
}
load('js/core','const rnd=','const isMobile=');
load('js/world','const SIDEANG=','const PASTEL=');
load('js/city-works','const worksRect=','function worksGroundMesh(');
load('js/buildings/building-construction');
load('js/environment/weather','const WEATHER_FRONTS','class CoastalWeather');
load('js/streets/verve/roof-light');
const api=ctx.VerveRoofLight;
function light(dir,aim=new V()){
 sun.position.copy(aim).addScaledVector(dir.clone().normalize(),250);
 sun.up.set(0,0,1);sun.lookAt(aim);sun.updateProjectionMatrix();sun.updateMatrixWorld();
}
function submit(fn,pass=api,camera=sun){
 scene.updateMatrixWorld(true);
 try{
  pass.select(scene,camera,eye);
  fn(pass.report());
 }finally{pass.restore();}
}
function synthetic(){
 const root=new T.Group(),g=new T.BoxGeometry(.4,1,.4),p=g.attributes.position;
 const joints=new Uint16Array(4*p.count),weights=new Float32Array(4*p.count);
 for(let i=0;i<p.count;i++){
  joints[4*i+1]=1;weights[i*4]=weights[i*4+1]=.5;
 }
 g.setAttribute('skinIndex',new T.BufferAttribute(joints,4));
 g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
 const body=new T.SkinnedMesh(g,new T.MeshStandardMaterial({skinning:true}));
 body.castShadow=true;body.frustumCulled=false;
 const arm=new T.Bone(),hip=new T.Bone();hip.add(arm);body.add(hip);root.add(body);
 body.bind(new T.Skeleton([hip,arm]));scene.add(root);
 ctx.ShopShifts.records=[{live:{actor:{root}}}];
 const roof=run(`
 CONSTRUCTION.near.add(block);
 block.partMeshes=buildPartBatches(subtractCityOpenings({x0:-6,x1:6,z0:-6,z1:6},
  [{x0:-1,x1:1,z0:-2,z1:2}]).map(r=>partBox(r,3.96,4.10,'floor',INTERIORS.materials.ceiling)));
 block.partMeshes[0]`);
 function expect(covered,label,pass=api,camera=sun){
  submit(stats=>{
   assert.equal(body.castShadow,!covered,label);
   assert.equal(stats.calls,covered?1:0,label);
   assert.equal(stats.triangles,covered?12:0,label);
   assert(body.visible);
  },pass,camera);
  assert(body.castShadow);
 }
 light(new V(0,1,0));
 expect(false,'stairwell');
 root.position.x=3;expect(true,'solid ceiling');
 root.position.x=1.1;expect(false,'partial overlap');
 root.position.x=3;
 arm.position.x=-5;expect(false,'a moving joint reaches the hole');arm.position.x=0;
 light(new V(-.75,1,0));expect(false,'slope projects into the opening');
 light(new V(.25,1,0));expect(true,'slope onto same slab');
 light(new V(1,1,0));expect(false,'slope past eave');
 light(new V(0,1,0));
 roof.count=1;expect(false,'inactive instance');roof.count=4;
 const saved=new M();roof.getMatrixAt(1,saved);
 roof.setMatrixAt(1,new M().makeTranslation(22,4,0));roof.instanceMatrix.needsUpdate=true;
 expect(false,'moved instance');roof.setMatrixAt(1,saved);roof.instanceMatrix.needsUpdate=true;
 roof.geometry.setDrawRange(0,12);expect(false,'partial box');roof.geometry.setDrawRange(0,Infinity);
 roof.castShadow=false;expect(false,'no depth submission');roof.castShadow=true;
 roof.layers.set(2);expect(false,'excluded layer');roof.layers.set(0);
 scene.remove(roof);expect(false,'streamed out');scene.add(roof);
 roof.visible=false;expect(false,'hidden batch');roof.visible=true;
 ceiling.transparent=true;expect(false,'glass');ceiling.transparent=false;
 ceiling.clippingPlanes=[new T.Plane()];expect(false,'clip plane');ceiling.clippingPlanes=null;
 sun.near=247;sun.updateProjectionMatrix();expect(false,'near clipping');sun.near=1;sun.updateProjectionMatrix();
 expect(false,'perspective camera',api,eye);
 body.customDepthMaterial=new T.MeshDepthMaterial();expect(false,'custom shader');body.customDepthMaterial=null;
 weights[0]=1.5;g.attributes.skinWeight.needsUpdate=true;
 expect(false,'nonconvex weights');weights[0]=.5;g.attributes.skinWeight.needsUpdate=true;
 const delta=new T.BufferAttribute(new Float32Array(3*p.count),3);delta.setX(0,-3);
 g.morphTargetsRelative=true;g.morphAttributes.position=[delta];body.morphTargetInfluences=[1];
 expect(false,'relative morph crosses stairwell');
 delete g.morphAttributes.position;delete body.morphTargetInfluences;
 ctx.QUALITY.level=1;expect(false,'medium');ctx.QUALITY.level=2;
 ctx.qp.set('shelter','off');load('js/streets/verve/roof-light');
 expect(false,'comparison mode',ctx.VerveRoofLight);ctx.qp.delete('shelter');ctx.VerveRoofLight=api;
 body.castShadow=false;submit(stats=>assert.equal(stats.calls,0));assert(!body.castShadow);body.castShadow=true;
 root.visible=false;expect(false,'inactive worker');root.visible=true;
 assert.throws(()=>submit(()=>{assert(!body.castShadow);throw Error('aborted');}),/aborted/);
 assert(body.castShadow);
 // Check both depth lists through Shade.draw. Observe submissions only.
 load('js/streets/verve/shade');
 const sunLamp=new T.DirectionalLight();
 sunLamp.position.set(0,250,.1);sunLamp.castShadow=true;scene.add(sunLamp);
 sunLamp.shadow.mapSize.setScalar(2048);
 Object.assign(sunLamp.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:500});
 const seen=[];
 const renderer={capabilities:{isWebGL2:true},shadowMap:{type:T.PCFSoftShadowMap},
  getRenderTarget(){},getClearColor(){},getClearAlpha(){return 1;},setClearColor(){},setRenderTarget(){},
  render(list){
   assert(root.visible&&body.castShadow,'restored before drawing proxies');
   for(const mesh of list.children)seen.push(mesh.geometry);
  }};
 function draw(t){
  seen.length=0;scene.updateMatrixWorld(true);
  assert(ctx.VerveShade.draw(t,renderer,scene,eye,sunLamp));
  assert.equal(sunLamp.shadow.map.width,2048);
  return seen.includes(body.geometry);
 }
 assert(!draw(0)&&seen.includes(roof.geometry));
 assert(!draw(.05)&&!seen.includes(roof.geometry),'cached slab depth');
 renderer.localClippingEnabled=true;assert(draw(.1));renderer.localClippingEnabled=false;
 scene.remove(roof);assert(draw(.15),'unloaded ceiling restores actor immediately');
 scene.add(roof);assert(!draw(.2));
 scene.remove(root,sunLamp);ctx.disposePartBatches(block.partMeshes);ctx.ShopShifts.records=[];
}
synthetic();

const bytes=url=>{const b=read(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);};
T.FileLoader.prototype.load=function(url,done){queueMicrotask(()=>done(bytes(url)));};
T.TextureLoader.prototype.load=function(url,done){const t=new T.Texture();queueMicrotask(()=>done(t));return t;};
ctx.fetch=async url=>({ok:true,arrayBuffer:async()=>bytes(url)});
for(const file of ['lib/GLTFLoader','js/residents/resident-assets','js/residents/suki','js/residents/shop-shifts'])load(file);
// Verify every skipped vertex against a single real floor rectangle.
// r128 boneTransform reads base positions, so feed the current morph
// through a private attribute and leave the draw mesh unchanged.
function checkRays(mesh,dir,panels){
 const g=mesh.geometry,pos=g.attributes.position.clone(),point=new V();
 for(const [i,target] of (g.morphAttributes.position||[]).entries()){
  const weight=mesh.morphTargetInfluences[i];
  for(let k=0;k<pos.array.length;k++)pos.array[k]+=target.array[k]*weight;
 }
 const skin=Object.create(mesh);
 skin.geometry={attributes:{...g.attributes,position:pos}};
 const possible=panels.slice();
 for(let k=0;k<pos.count;k++){
  skin.boneTransform(k,point).applyMatrix4(mesh.matrixWorld);
  for(let j=possible.length-1;j>=0;j--){
   const p=possible[j],t=(p.y0-point.y)/dir.y,x=point.x+t*dir.x,z=point.z+t*dir.z;
   if(!(t>0&&x>p.x0&&x<p.x1&&z>p.z0&&z<p.z1))possible.splice(j,1);
  }
  assert(possible.length>0,mesh.name+' exposed at vertex '+k);
 }
}
async function studio(){
 run(`
 const frame=sideFrame(block,'E'),parts=[];
 for(const [u,v,h,stock] of [[-21.5,-9.1,15,false],[-9.1,.2,15,false],[2.95,11.1,18.5,true],[11.1,21.5,18.5,true]]){
  const rect=lrect(frame,u,v,0,17.5);
  const s=createStoreys(block,rect,.174,4.1,[{rect,h,fh:3.45,mat:new THREE.MeshStandardMaterial()}]);
  s.core=planStairCore(lrect(frame,u,v,6.65+(stock?2.36:1.10),17.5),.174,s.levels.map(f=>f.h));
  parts.push(...storeyParts(s.levels[0]).filter(p=>p.mat===INTERIORS.materials.ceiling));
 }
 block.partMeshes=buildPartBatches(parts);
 `);
 const row=ctx.ShopShifts.records.find(r=>r.factory==='SukiMossman');
 const actor=ctx.SukiMossman.acquire();await actor.ready;
 row.live={actor};scene.add(actor.root);actor.root.position.set(row.x,row.y,row.z);
 for(const day of [348,172]){
  const direction=new V();
  ctx.celestialDirection(ctx.solarDeclination(day,10),-Math.PI/6,direction);
  light(direction,actor.root.position);
  actor.update(.1,{near:true,yaw:.65,wind:2});
  const meshes=[];
  actor.root.traverseVisible(o=>{if(o.castShadow&&o.isSkinnedMesh)meshes.push(o);});
  let steps=0;
  do{
   submit(stats=>{
    if(!steps&&day===348)assert(stats.pending&&actor.root.getObjectByName('Suki').castShadow);
   });
   assert(++steps<32,'immutable meshes finish in bounded slices');
  }while(api.report().pending);
  submit(stats=>{
   assert.equal(stats.slabs,16);
   assert(stats.triangles>=64707);
   const skipped=meshes.filter(m=>!m.castShadow);
   assert.equal(stats.calls,skipped.length);
   assert.equal(stats.triangles,skipped.reduce((s,m)=>s+m.geometry.index.count/3,0));
   assert(actor.root.getObjectByName('Cardigan').castShadow,'keep dynamic cloth');
   if(day===348)assert(actor.root.getObjectByName('Trainers').castShadow,'winter sun reaches feet');
   for(const m of skipped)checkRays(m,direction,run('parts'));
   console.log('Verve studio day',day,stats.triangles,'sheltered triangles in',stats.calls,'meshes');
  });
  assert(meshes.every(o=>o.castShadow));
 }
 actor.release();ctx.disposePartBatches(block.partMeshes);
}
studio().catch(error=>{console.error(error);process.exitCode=1;});
