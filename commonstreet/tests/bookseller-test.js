// Paper & Pine's one surveyed bay. Keep actual front door physics, glazing,
// interiors, view culling and lamp fields. No city generation or renderer.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const noop=()=>{},labels=[];
const document={createElement:name=>{
 assert.equal(name,'canvas');
 return {getContext:()=>({fillRect:noop,beginPath:noop,lineTo:noop,arc:noop,fill:noop,stroke:noop,save:noop,
  restore:noop,rect:noop,clip:noop,translate:noop,rotate:noop,clearRect:noop,fillText:s=>labels.push(s)})};
}};
const ctx=vm.createContext({THREE,document,assert,window:{},console,performance,noop});
const run=src=>vm.runInContext(src,ctx);
run(read('lib/cannon.js'));
run(`
 const CANNON=window.CANNON,V3=THREE.Vector3,scene=new THREE.Scene(),player={pos:new V3(246,.174,344.975)};
 const CELL=64,N=16,SW=4,W=1024,QUALITY={level:0},clamp=THREE.MathUtils.clamp,lin=v=>new THREE.Color(v).convertSRGBToLinear();
 const mat=new THREE.MeshStandardMaterial(),MAT={fac:{brick_tan:mat}},CITY_WORKS={m:{stone:mat}};
 const weatherCeilings=[],weather={lamps:0},PROPSPOTS=[],OUTDOOR_MODELS=[],BUILDING_FITTINGS={lamps:[]};
 const CITY_SERVICES={sectors:[{power:true},{power:true},{power:true},{power:true}]};
 const cityPowerAt=()=>CITY_SERVICES.sectors[0].power;
 const plainBox=noop,cyl=noop,placeCityMachine=noop,registerLooseFixture=noop,framedShopPrint=noop;
 const loans=new Set(),borrowScenery=(owner,id)=>{assert.equal(owner.id,id);loans.add(owner);};
 const groundY=()=>.174,models=[],worksModel=id=>models.push(id);
 const createStoreys=()=>({levels:[]}),planStairCore=noop,facadeBox=noop,roofDressing=noop;
`);
const region=(file,a,b)=>{
 const src=read('js/'+file+'.js');return src.slice(src.indexOf(a),src.indexOf(b));
};
run(region('core','function mergeGeos(','function flushBuckets('));
run(region('world','const SIDEANG=','const PASTEL='));
run(region('game','function pushOut(','function indexStatic('));
run(region('game','function traceBox(','const los='));
for(const script of ['vehicles/phys','city-view','buildings/access','buildings/interiors','buildings/bookseller',
 'buildings/shop-architecture','streets/streets'])run(read('js/'+script+'.js'));
run(`
 physInit();
 const b={i:3,j:5,x0:200,x1:248,z0:328,z1:376,bld:[]},M=sideFrame(b,'E');
 const blocks=[],traceCove=()=>1;blocks[3*N+5]=b;b.residual=[];
 for(const id of ['brick','wood','ceiling','steel','cream','warm','black','plant','darkWood','ceramic','cushion'])INTERIORS.materials[id]=mat;
 INTERIORS.materials.book=Array(6).fill(mat);INTERIORS.lights=[1,2,3].map(()=>new THREE.PointLight());
 STREET.materials.glass=shopGlazing();
 buildUpperShopFront=noop;buildAccessibleShell=noop;
 const started=performance.now();
 shopFacade(b,RETAIL.books,M,2.95,11.1,18.5,false);
 const ms=performance.now()-started;
 const room=SHOP_ROOMS[0],root=room.bookseller,leaf=ACCESS.doors.find(d=>d.kind==='glass');
 const near=(a,b,tol=1e-5)=>Math.abs(a-b)<tol;
 assert(root&&leaf.model===root.userData.leaf);
 assert(near(root.position.x,244)&&near(root.position.z,344.975));
 assert(near(leaf.ox,243.53)&&near(leaf.oz,344.975));
 assert(near(leaf.w,1.289)&&near(leaf.h,2.6)&&near(leaf.thickness,.058));
 assert.equal(ACCESS.doors.length,2); // Shop plus stock room
 assert.equal(PROPSPOTS.length,1);
 assert.equal(SHOP_ELEVATIONS.frontages.length,1);
 assert.equal(b.bld.filter(r=>r.glass).length,2);
 assert.equal(INTERIORS.fixtures.filter(f=>f.id==='bookcase').length,4);
 assert.equal(INTERIORS.fixtures.filter(f=>f.id==='reading-table').length,2);
 assert(!models.includes('booksellers-table'));
 assert.equal(INTERIORS.emitters.length,6);
 prepareShopFields();
 assert.equal(room.lamps.length,6);
 const d=root.userData;
 for(const [power,dusk] of [[true,0],[true,.4],[true,1],[false,1],[true,1]]){
  weather.lamps=dusk;CITY_SERVICES.sectors[0].power=power;
  updateInteriors(.31,244,345);
  assert.equal(loans.size,INTERIORS.fixtures.filter(f=>f.id!=='counter').length);
  assert.equal(d.powered,power);
  assert.equal(room.uniforms.shopPower.value,Number(power));
  assert(near(d.wash.value,power?dusk:0));
  assert(near(d.lamp.emissiveIntensity,power?3.4*dusk:0));
  assert.equal(d.bulb.emissiveIntensity>0,power);
 }
 // Bare 720 mm walking envelope, including the recess and the first aisle.
 syncDoorRegion(245,345);
 assert(leaf.body&&leaf.body.shapes[0].halfExtents.x===leaf.w/2);
 assert(doorOverlap(leaf,0,{x:leaf.ox,z:leaf.oz},.36));
 for(let x=246;x>239;x-=.025){
  const pos={x,z:344.975};
  assert(!doorOverlap(leaf,1,pos,.36));
  assert(!b.bld.some(r=>r.h>.3&&r.y0<1.85&&pushOut({...pos},.36,r)));
 }
 for(const [x0,x1,front,back] of d.solids){
  const r=lrect(M,7.025+x0,7.025+x1,front,back);
  for(const f of INTERIORS.fixtures){
   const box=new THREE.Box3().setFromObject(f.node);
   assert(box.max.x<=r.x0||box.min.x>=r.x1||box.max.z<=r.z0||box.min.z>=r.z1,f.id+' intersects a case');
  }
 }
 // Follow the approach from the pavement through the real glass to each
 // top shelf. The door uses the same pane material but a separate transform.
 root.updateMatrixWorld(true);leaf.model.updateMatrixWorld(true);
 const cast=(x,y)=>new THREE.Raycaster(new V3(245,y,344.975-x),new V3(-1,0,0),0,2)
  .intersectObjects([root,leaf.model],true);
 const pane=cast(.294,1.908)[0].object.material;
 assert.equal(pane.customProgramCacheKey(),'display-glass');
 const reflection={...THREE.ShaderLib.standard,uniforms:{}};
 pane.onBeforeCompile(reflection);
 assert.equal(reflection.uniforms.shopMirror,SHOP_REFLECTION.uniforms.shopMirror);
 for(const x of [-3.24,-2.31,-1.38,1.38,2.31,3.24]){
  const ray=cast(x,1.39);
  assert.equal(ray[0].object.material,pane);
  assert(near(ray[0].point.x,243.965));
  assert(ray.some(hit=>hit.object.parent.name==='Window libraries'));
  assert(!cast(x,.486)[0].object.material.transparent);
  const sight=(y,glass)=>rayWorld(245,344.975-x,243.91,344.975-x,y,y,0,glass);
  assert.equal(sight(1.48,false),1);
  assert(sight(1.48,true)<1);
  assert(sight(.64,false)<1);
  assert(sight(3.26,false)<1);
 }
 for(const x of [-3.6,0,3.6])assert.equal(cast(x,3.65)[0].object.material.name,'Ivory signwriting');
 const workshop=Bookseller.layout.build(),study=workshop.userData.leaf;
 for(let step=0;step<=96;step++){
  leaf.phase=step/96;syncDoorMesh(leaf);Bookseller.setDoor(workshop,leaf.phase);
  const p=study.position.clone().applyMatrix4(M);
  assert(near(p.x,leaf.model.position.x)&&near(p.z-7.025,leaf.model.position.z));
  const hinge=new V3(-leaf.w/2,0,0).applyQuaternion(leaf.model.quaternion).add(leaf.model.position);
  assert(near(hinge.x,leaf.x)&&near(hinge.z,leaf.z));
  const box=new THREE.Box3().setFromObject(leaf.model);
  for(const [x0,x1,front,back] of d.solids){
   const r=lrect(M,7.025+x0,7.025+x1,front,back);
   assert(box.max.x<r.x0||box.min.x>r.x1||box.max.z<r.z0||box.min.z>r.z1);
  }
 }
 // Drive the actual motor in both directions, including an obstructed close.
 function move(seconds,target,hz=60){
  leaf.target=target;
  for(let i=0;i<Math.ceil(seconds*hz);i++){
   physStep(i===5?.12:1/hz);updateDoorMeshes();
   assert(leaf.phase>=0&&leaf.phase<=1);
  }
 }
 for(const hz of [24,30,60]){
  move(.8,0,hz);assert.equal(leaf.phase,0);
  move(.8,1,hz);assert.equal(leaf.phase,1);
 }
 player.pos.set(243.43,.174,344.975);move(.8,0);
 assert.equal(leaf.target,1);assert(leaf.phase>.5);
 player.pos.set(245,.174,344.975);move(.8,1);assert.equal(leaf.phase,1);
 function budget(x){
  CityView.collect(new V3(x,1.6,344.975),0);
  let triangles=0,draws=0,bytes=0;
  for(const part of [root,leaf.model])part.traverseVisible(m=>{
   if(!m.isMesh)return;
   const g=m.geometry;
   assert(g.index.array.every(i=>i<g.attributes.position.count));
   triangles+=g.index.count/3;draws++;bytes+=g.index.array.byteLength;
   for(const a of Object.values(g.attributes)){
    assert.equal(a.count,g.attributes.position.count);assert(a.array.every(Number.isFinite));
    bytes+=a.array.byteLength;
   }
   const shader={...THREE.ShaderLib.standard,uniforms:{}};
   m.material.onBeforeCompile(shader);
   if(m.material.name==='Ivory signwriting')assert.equal(shader.uniforms.pineWash,d.wash);
  });
  return {triangles,draws,bytes};
 }
 const low=budget(245),mid=budget(320),far=budget(400);
 assert(low.triangles<30000&&low.draws<=24&&low.bytes<2*1024*1024);
 assert(mid.triangles<low.triangles&&far.triangles<mid.triangles&&far.triangles>0);
 assert.equal(budget(580).draws,0);
 syncDoorRegion(580,600);assert(!leaf.body);
 syncDoorRegion(245,345);assert(leaf.body&&leaf.phase===1);
 assert.deepEqual(budget(245),low);
 console.log('Paper & Pine • Low',low,'mid',mid.triangles,'far',far.triangles,'fixture build ms',ms.toFixed(2));
`);
for(const s of ['Paper & Pine Books','Open','The Passage','Tidewater','Local stories'])assert(labels.includes(s));
