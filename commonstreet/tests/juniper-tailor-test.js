// Isolated Juniper Tailor on the actual Verve W frontage. No city boot.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),noop=()=>{},labels=[];
const document={createElement:()=>({getContext:()=>({
 fillRect:noop,clearRect:noop,beginPath:noop,lineTo:noop,stroke:noop,fillText:s=>labels.push(s)
})})};
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ctx=vm.createContext({THREE,window:{},console,performance,assert,document,noop});
ctx.VerveSite={revision:process.argv.includes('--street')?'street':'baseline'};
const run=s=>vm.runInContext(s,ctx);
function region(id,start,end){
 const s=read('js/'+id+'.js');
 run(s.slice(s.indexOf(start),s.indexOf(end)));
}
run(read('lib/cannon.js'));
run(read('js/buildings/shop-geometry.js'));
run(read('js/buildings/juniper-tailor.js'));
run(`
 const exhibit=JuniperTailor.layout.build();
 const CANNON=window.CANNON,V3=THREE.Vector3,clamp=THREE.MathUtils.clamp,lin=c=>new THREE.Color(c).convertSRGBToLinear();
 const _v=new V3(),scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry(),player={pos:new V3(267,.174,349.8),cash:4,hp:88};
 const CELL=64,N=16,SW=4,W=1024,QUALITY={level:0},weather={lamps:0},weatherCeilings=[];
 const mat=new THREE.MeshStandardMaterial(),MAT={fac:{brick_tan:mat},darkMetal:mat};
 const plainBox=noop,groundY=()=>.174,traceCove=()=>1,OUTDOOR_MODELS=[],BUILDING_FITTINGS={lamps:[]};
 const CITY_SERVICES={sectors:[{power:true},{power:true},{power:true},{power:true}]};
 const cityPowerAt=()=>CITY_SERVICES.sectors[0].power;
 const block={i:4,j:5,x0:264,x1:312,z0:328,z1:376,bld:[],residual:[]},blocks=[];
 blocks[4*N+5]=block;
 let time=0;
`);
region('scenery/scenery','function syncPropMesh(','const heroModels=');
region('core','function mergeGeos(','function flushBuckets(');
region('world','const SIDEANG=','const PASTEL=');
region('game','function pushOut(','function indexStatic(');
region('game','function sweepFootprint(','function collideWorld(');
region('game','function traceBox(','const los=');
for(const id of ['vehicles/phys','city-view','buildings/access','buildings/interiors','buildings/shop-architecture',
 'buildings/building-construction','buildings/glazing','scenery/props','streets/streets'])run(read('js/'+id+'.js'));
run(`
 physInit();
 const M=sideFrame(block,'W');
 INTERIORS.materials.glass=shopGlazing();INTERIORS.lights=[1,2,3].map(()=>new THREE.PointLight());
 createStoreys=()=>({levels:[]});buildUpperShopFront=noop;buildAccessibleShell=noop;
 planStairCore=noop;const facadeBox=noop,roofDressing=noop;
 const start=performance.now();
 shopFacade(block,RETAIL.tailor,M,-7.5,3.1,18.4,false);
 const buildTime=performance.now()-start;
 const room=SHOP_ROOMS[0],root=room.juniper,d=root.userData;
 const near=(a,b,tol=1e-5)=>Math.abs(a-b)<tol;
 assert.equal(SHOP_ROOMS.length,1);assert.equal(ACCESS.doors.length,1);
 assert.equal(PROPS.list.length,1);assert(near(new THREE.Box3().setFromObject(d.chair).min.y,.174));assert.equal(INTERIORS.fixtures.length,0);
 assert.equal(block.shopFloors[0].y,.174);assert.equal(weatherCeilings[0].h,3.67);
 assert.equal(SHOP_ELEVATIONS.frontages.length,2);
 assert(near(root.position.x,268)&&near(root.position.z,349.8));
 assert.equal(block.lightsGlazing[0].parts.filter(p=>p.role==='glass').length,3);
 exhibit.updateMatrixWorld(true);
 const visible=new THREE.Raycaster();
 for(const [caption,eye,target] of JuniperTailor.layout.views){
  const direction=new V3(...target).sub(new V3(...eye));
  visible.set(new V3(...eye),direction.normalize());
  const nearest=visible.intersectObject(exhibit,true)[0];
  assert(nearest&&nearest.distance>.18,caption+' clear inspection station');
 }
 const down=new THREE.Raycaster(new V3(),new V3(0,-1,0));
 let joints=0;
 for(let i=0;i<500;i++){
  down.ray.origin.set(((i*.811143)%1-.5)*10.1,.183,-.02-(i*.454671%1)*6.4);
  const hits=down.intersectObject(exhibit.getObjectByName('Displays, fittings and oak floorboards'),true);
  if(!hits.some(hit=>near(hit.point.y,.174)))joints++;
  if(hits.length&&hits[0].point.y>.1741){
   const {x,y,z}=hits[0].point;
   assert(y<.18&&Math.abs(x-3.677)<=1.0811&&Math.abs(z+5.134)<=.7826,'only the woven fitting mat covers oak');
  }
 }
 assert(joints<17,'narrow joints between oak boards');
 for(const [x,z,y] of [[1.24,-2.09,1.091],[-4.28,-3.97,.976],[-3.14,-.427,.674],[3.17,-.398,.674]]){
  down.ray.origin.set(x,y+.04,z);
  const hit=down.intersectObject(exhibit,true)[0];
  assert(near(hit.point.y,y),'top at expected height '+[x,z,y,hit.point.y]);
 }
 prepareShopFields();assert.equal(room.lamps.length,5);
 function power(on,night){
  CITY_SERVICES.sectors[0].power=on;weather.lamps=night;
  updateInteriors(.31,268,349.8);
  assert.equal(d.powered,on);assert.equal(room.uniforms.shopPower.value,Number(on));
  assert.equal(d.feed.value,Number(on));
  assert.equal(d.bulb.emissiveIntensity>0,on);
  assert.equal(d.lettering.emissiveIntensity>.5,on&&!!night);
 }
 power(true,0);power(true,1);power(false,1);power(true,1);
 syncDoorRegion(268,349.8);
 const [door]=ACCESS.doors;
 const solids=d.solids.map(([l,r,f,b,lo,hi])=>{
  assert(l<r&&f<b&&lo<hi);
  const q=lrect(M,-2.2+l,-2.2+r,f,b);
  const body=physBox(q.x0,q.x1,lo,hi,q.z0,q.z1);
  return contactShape(body,0,body.quaternion,body.position);
 });
 const floor=block.shopFloors[0];
 physBox(floor.x0,floor.x1,floor.y0,floor.h,floor.z0,floor.z1);
 physBox(264,267.81,0,.15,344,355);
 updProps(.34,268,349.8);
 const seat=PROPS.list[0];
 for(const solid of solids)assert(!contactInterval(contactShape(seat.body,0),solid,new CV(),true),'seat clearance');
 assert(near(door.ox,268.027)&&near(door.oz,349.8));
 for(let i=0;i<=96;i++){
  JuniperTailor.setDoor(exhibit,i/96);
  const model=exhibit.userData.leaves[0];
  door.phase=i/96;syncDoorMesh(door);
  assert.equal(door.model,d.leaves[0]);
  const pos=model.position.clone().applyMatrix4(M);
  assert(near(pos.x,door.model.position.x)&&near(pos.z-2.2,door.model.position.z));
  const hinge=new V3(-door.w/2,0,0).applyQuaternion(door.model.quaternion).add(door.model.position);
  assert(near(hinge.x,door.x)&&near(hinge.z,door.z));
  const p=doorwayPose(door,door.phase),q=new CANNON.Quaternion();
  q.setFromEuler(0,p.yaw,0);
  const slab=contactShape(door.body,0,q,new CV(p.x,p.y,p.z));
  for(const solid of solids)assert(!contactInterval(slab,solid,new CV(),true),'opening clears jamb at '+i+' near '+d.solids[solids.indexOf(solid)]);
 }
 const at=(u,v)=>new V3(268+v,.174,349.8+u);
 const blocked=(a,b)=>!!sweepWalk(b,.36,{startX:a.x,startZ:a.z,continuous:true},true);
 const machine=at(-3.52,3.55),booth=at(4.01,5.49);
 const route=[at(0,-1),at(0,2.12),at(0,5.13),at(2.4,5.13),booth,at(2.92,5.20),at(2.92,2.66),
  at(2.92,5.20),at(-2.12,5.20),machine,at(-2.45,2.07),at(0,2.07)];
 for(let i=1;i<route.length;i++){
  assert(!blocked(route[i-1],route[i]),'entry and work route '+i);
  assert(!blocked(route[i],route[i-1]),'egress '+i);
 }
 assert(blocked(at(0,3.32),at(2,3.32)));
 assert(blocked(at(-2.36,3.32),at(-4.89,3.32)));
 assert(blocked(at(1.4,-1),at(1.4,.8)));
 const move=(target,hz)=>{
  door.target=target;
  for(let i=0;i<hz;i++){
   physStep(i===4?.13:1/hz);updateDoorMeshes();
   assert(door.phase>=0&&door.phase<=1);
  }
 };
 const a=at(0,-.77),b=at(0,.77);
 for(const hz of [24,30,60]){
  move(0,hz);assert.equal(door.phase,0);assert(blocked(a,b));
  move(1,hz);assert.equal(door.phase,1);assert(!blocked(a,b));
 }
 player.pos.set(door.ox+.14,.174,door.oz);move(0,30);
 assert.equal(door.target,1,'occupied threshold reopens');
 player.pos.copy(route[0]);move(1,60);
 syncDoorRegion(580,580);assert(!door.body);
 syncDoorRegion(268,349.8);assert(door.body&&door.phase===1);
 const action=JuniperTailor.interaction,advance=JuniperTailor.update;
 for(const p of [at(0,-1),at(-5.43,3.55),at(0,3),machine.clone().setY(4)])assert.equal(action(p),null);
 const {motor,curtain}=d;
 assert.equal(!!motor.pose,VerveSite.revision==='street');
 // The isolated exhibit and street candidate use the same actual meshes.
 const candidate=exhibit.userData.motor;
 assert(candidate.pose);
 const steel=exhibit.getObjectByName('Juniper • enamel machine and sewing notions');
 function height(u,v){
  down.ray.origin.set(-4.57+v,.976+.056,-3.55-u);
  return down.intersectObject(steel,true)[0].point.y-.976;
 }
 assert(near(height(-.15,0),.045),'needle hole through plate');
 assert(near(height(-.15,.011),.048),'plate lip');
 assert(near(height(-.1575,.011),.045)&&near(height(-.1425,.011),.045),'two open slots');
 const {seam,dogs,foot,sample,thread}=candidate;
 const locked=seam.children[0].geometry;
 for(const hz of [240,24,30,60]){
  const start=sample.position.x;
  candidate.running=true;
  let lift=0,feed=0;
  for(let j=0;j<hz*4;j++){
   const old=sample.position.x,before=dogs.position.x;
   if(j===Math.floor(hz*.73)){
    const fixed=[sample,foot,seam,dogs,candidate.needle].map(node=>node.position.clone());
    JuniperTailor.setPower(exhibit,false);
    JuniperTailor.layout.advance(exhibit,.3,3);
    for(const [k,node] of [sample,foot,seam,dogs,candidate.needle].entries())assert(node.position.equals(fixed[k]));
    JuniperTailor.setPower(exhibit,true);assert(!candidate.running);candidate.running=true;
   }
   JuniperTailor.layout.advance(exhibit,hz<240&&j===15?.191:1/hz,3);
   const travel=sample.position.x-old;
   lift=Math.max(lift,foot.position.y-.976-.0498);feed+=Math.abs(travel);
   assert(near(foot.position.y,sample.position.y+.0009),'clamped');
   assert(near(sample.position.x,seam.position.x)&&near(foot.position.y,seam.position.y));
   assert(candidate.needle.position.y>.976+.045&&dogs.position.y<=.976+.048851);
   if(hz===240&&Math.abs(travel)>1e-9){
    assert(candidate.needle.position.y>foot.position.y);
    assert(near(dogs.position.x-before,travel),'no slip');
    assert(near(dogs.position.y,sample.position.y-.0009));
   }
   if(hz===240&&candidate.running)assert.equal(locked.drawRange.count,locked.index.count*Math.floor(candidate.time*3)/12);
   assert(thread.geometry.attributes.position.array.every(Number.isFinite));
   if(!candidate.running)break;
  }
  if(candidate.running)JuniperTailor.layout.advance(exhibit,.00001,3);
  assert(!candidate.running&&near(feed,.048)&&near(Math.abs(sample.position.x-start),.048));
  assert(near(lift,.00085)&&locked.drawRange.count===locked.index.count);
 }
 // Inspect the batched rail. Every hook reaches the 21 mm radius and
 // the projected ranges of neighbouring garments leave a positive gap.
 const wardrobe=exhibit.getObjectByName('Garments, supplies and tools');
 const centres=[-4.49,-4.175,-3.865,-3.55,-3.23,-2.64,-2.003,-1.459,-1.14,-.608,-.279,.067,.667,1.26,1.602,1.96,2.311];
 const rails=centres.map((x,i)=>({x,contact:Infinity,lo:Infinity,hi:-Infinity,r:[5,6,12].includes(i)?.31:.13}));
 for(const mesh of wardrobe.children){
  const points=mesh.geometry.attributes.position;
  for(let k=0;k<points.count;k++){
   const x=points.getX(k),y=points.getY(k),z=points.getZ(k);
   if(y<1.13||y>2.31||x>2.55||z> -5.73)continue;
   const row=rails.find(p=>Math.abs(x-p.x)<p.r);
   assert(row,'independent space for each order '+x);
   if(y>2.19)row.contact=Math.min(row.contact,Math.hypot(y-2.25,z+6.07));
   if(mesh.material.name.includes('wool')){
    row.lo=Math.min(row.lo,x);row.hi=Math.max(row.hi,x);
   }
  }
 }
 for(const [i,r] of rails.entries()){
  assert(near(r.contact,.021,.0001),'hook contact '+i);
  assert(r.hi>r.lo&&(!i||r.lo>rails[i-1].hi+.012),'projected spacing '+i);
 }
 // The deployed and gathered curtains use the same piece of velvet.
 // Measure actual rendered edges in all ten rows of the sheet, including
 // the hem. This is sampled geometry, not a cloth-solver trajectory test.
 const velvet=root.getObjectByName('Gathered moss velvet and brass eyes').children[0].geometry;
 const point=new V3(),before=new V3();
 for(let phase=10;phase>=0;phase--){
  curtain.pose(phase/10);
  for(let row=0;row<10;row++){
   let cut=0;
   for(let i=0;i<=192;i++){
    point.fromBufferAttribute(velvet.attributes.position,row*193+i);
    if(i){
     const width=point.distanceTo(before);
     assert(near(width,.025,.0006),'quarter pleat spacing');
     cut+=width;
    }
    before.copy(point);
   }
   assert(near(cut,4.80,.012),'constant fabric width');
  }
 }
 assert.equal(action(machine).label,'TEST STITCH');action(machine).fn();
 advance(.054,machine);
 assert.equal(action(machine).label,'STOP SEWING');
 const stop=motor.needle.position.y,wheel=motor.wheel.quaternion.clone(),swatch=motor.sample.position.x;
 power(false,1);advance(.4,machine);
 assert.equal(action(machine).label,'NO POWER');action(machine).fn();
 assert.equal(motor.needle.position.y,stop);assert(motor.wheel.quaternion.equals(wheel));assert.equal(motor.sample.position.x,swatch);
 power(true,1);advance(.4,machine);assert(!motor.running&&motor.needle.position.y===stop);
 for(const hz of [24,30,60]){
  action(machine).fn();
  const startX=motor.sample.position.x;
  let lo=2,hi=0;
  for(let i=0;i<=hz*4;i++){
   advance(i===13?.147:1/hz,machine);
   lo=Math.min(lo,motor.needle.position.y);hi=Math.max(hi,motor.needle.position.y);
  }
  assert(near(Math.abs(startX-motor.sample.position.x),.048),'12 stitches, 4 mm per turn');
  assert(!motor.running&&lo>=1.02-1e-5&&hi<=1.052+1e-5&&hi-lo>.029);
 }
 // Sample at a higher frequency to test that fabric never advances
 // during penetration. The swatch must remain inside the bed limits.
 action(machine).fn();
 for(let i=0;i<961;i++){
  const x=motor.sample.position.x;
  advance(1/240,machine);
  assert(Math.abs(motor.sample.position.x+4.57)<=.02401);
  if(motor.needle.position.y<1.0253)assert.equal(x,motor.sample.position.x);
 }
 power(false,1);assert.equal(action(booth).label,'DRAW CURTAIN');action(booth).fn();
 for(let i=0;i<48;i++)advance(i===3?.121:1/30,booth);
 assert.equal(curtain.closed,1);assert.equal(action(booth).label,'OPEN CURTAIN');
 advance(.2,at(300,300));assert.equal(curtain.closed,1);
 for(let i=0;i<48;i++)advance(1/30,at(3.37,5.52));
 assert.equal(curtain.closed,0,'velvet yields to walking through the sweep');
 power(true,1);
 JuniperTailor.layout.advance(exhibit,0,1);
 JuniperTailor.layout.advance(exhibit,.05,3);assert(exhibit.userData.motor.running);
 JuniperTailor.layout.advance(exhibit,.25,4);assert(exhibit.userData.curtain.closed>0);
 JuniperTailor.layout.advance(exhibit,5,4);assert.equal(exhibit.userData.curtain.closed,0);
 // W-facing display glass shares the city repair timer and proxy stream.
 const holder=block.lightsGlazing[0],pane=holder.parts.find(p=>p.role==='glass'&&p.y0<1&&p.z0>349.8);
 finishBuildingProxies(true);physicalParts(holder);constructionMeshes(267,349.8);
 const z=(pane.z0+pane.z1)/2;
 const trace=()=>rayWorld(267,z,268.4,z,1.54,1.54);
 assert(trace()<1);
 function impact(speed){
  const packageBody=new CANNON.Body({mass:4,shape:new CANNON.Box(new CV(.09,.115,.1)),
   position:new CV(267.79,1.48,z),velocity:new CV(speed,0,.15)});
  PH.w.addBody(packageBody);
  for(let i=0;i<30;i++)physStep(i===4?.13:1/30);
  physRemove(packageBody);
 }
 impact(2);assert(!pane.damage);
 impact(6);assert(pane.damage&&!pane.damage.missing);
 impact(6);assert(pane.damage.missing&&trace()===1);
 // The masonry sill remains, even with the pane removed.
 assert(blocked(at(z-349.8,-1),at(z-349.8,.8)));
 const width=()=>{
  const {vertex,sector}=holder.glassProxy,p=sector.mesh.geometry.attributes.position;
  const i=vertex+4*holder.parts.indexOf(pane);
  return p.getZ(i+1)-p.getZ(i);
 };
 constructionMeshes(520,580);physRemove(holder.body);holder.body=null;
 assert.equal(width(),0);
 constructionMeshes(267,z);physicalParts(holder);time=490;Glazing.step(player.pos);assert(pane.damage.missing);
 constructionMeshes(520,580);physRemove(holder.body);holder.body=null;
 Glazing.step(new V3(520,.174,580));assert(near(width(),4.14,.0001));
 constructionMeshes(267,z);physicalParts(holder);
 assert(trace()<1);
 function budget(x,level=0){
  CityView.collect(new V3(x,1.6,349.8),level);
  let triangles=0,draws=0,bytes=0;
  for(const group of [root,...d.leaves,d.chair])group.traverseVisible(m=>{
   if(!m.isMesh)return;
   const g=m.geometry;triangles+=g.index.count/3;draws++;bytes+=g.index.array.byteLength;
   assert(g.index.array.every(i=>i<g.attributes.position.count));
   for(const a of Object.values(g.attributes)){
    assert(a.array.every(Number.isFinite)&&a.count===g.attributes.position.count);bytes+=a.array.byteLength;
   }
   const shader={...THREE.ShaderLib.standard,uniforms:{}};
   m.material.onBeforeCompile(shader);
   if(shader.uniforms.juniperPower){
    assert.equal(shader.uniforms.juniperPower,d.feed);
    assert(shader.fragmentShader.includes('juniperPower'));
    assert(shader.uniforms.shopPower);
   }
  });
  return {draws,triangles,bytes};
 }
 const nearCost=budget(267),mid=budget(186),far=budget(100);
 assert(nearCost.draws<42&&nearCost.triangles<90000&&nearCost.bytes<6*1024*1024);
 assert(nearCost.triangles>mid.triangles&&mid.triangles>far.triangles&&far.triangles>0);
 assert.equal(budget(589).draws,0);assert.deepEqual(budget(267,2),nearCost);
 console.log('Juniper Tailor',nearCost,'mid',mid.triangles,'far',far.triangles,'build ms',buildTime.toFixed(1));
`);
assert(labels.includes('Juniper Tailor'));
