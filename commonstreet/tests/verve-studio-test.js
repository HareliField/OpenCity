// East end of the Verve shop row, through to stock, without generating the block.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),noop=()=>{},labels=[];
const document={createElement:()=>({getContext:()=>({
 fillRect(x,y,w,h){
  if(x>=515&&x<746&&y>385&&y<710)assert(y+h<=708,'coast print leaks into plaster');
 },clearRect:noop,beginPath:noop,lineTo:noop,stroke:noop,fillText:s=>labels.push(s)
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
run(read('js/buildings/verve-studio.js'));
run(`
 const exhibit=VerveStudio.layout.build();
 assert.equal(exhibit.userData.chairs.length,6);
 const CANNON=window.CANNON,V3=THREE.Vector3,clamp=THREE.MathUtils.clamp,lin=c=>new THREE.Color(c).convertSRGBToLinear();
 const _v=new V3(),scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry(),player={pos:new V3(245,.174,335.7)};
 const CELL=64,N=16,SW=4,W=1024,QUALITY={level:0},weather={lamps:0},weatherCeilings=[];
 const mat=new THREE.MeshStandardMaterial(),MAT={fac:{brick_tan:mat},darkMetal:mat};
 const plainBox=noop,groundY=()=>.174,traceCove=()=>1,OUTDOOR_MODELS=[],BUILDING_FITTINGS={lamps:[]};
 const CITY_SERVICES={sectors:[{power:true},{power:true},{power:true},{power:true}]};
 const cityPowerAt=()=>CITY_SERVICES.sectors[0].power;
 const block={i:3,j:5,x0:200,x1:248,z0:328,z1:376,bld:[],residual:[]},blocks=[];
 blocks[3*N+5]=block;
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
 const M=sideFrame(block,'E');
 INTERIORS.materials.glass=shopGlazing();INTERIORS.lights=[1,2,3].map(()=>new THREE.PointLight());
 createStoreys=()=>({levels:[]});buildUpperShopFront=noop;buildAccessibleShell=noop;
 planStairCore=noop;const facadeBox=noop,roofDressing=noop;
 const start=performance.now();
 shopFacade(block,RETAIL.studio,M,11.1,21.5,18.5,false);
 const buildTime=performance.now()-start;
 const room=SHOP_ROOMS[0],root=room.verve,d=root.userData;
 assert.equal(ACCESS.doors.length,2);
 assert.equal(PROPS.list.length,6);
 assert.equal(INTERIORS.fixtures.length,0);
 assert.equal(block.shopFloors[0].y,.174);
 assert.equal(weatherCeilings[0].h,3.67);
 assert.equal(SHOP_ELEVATIONS.frontages.length,2);
 const near=(a,b,tol=1e-5)=>Math.abs(a-b)<tol;
 assert(near(root.position.x,244)&&near(root.position.z,335.7));
 const down=new THREE.Raycaster(new V3(),new V3(0,-1,0));
 const station=VerveStudio.inspectStation({x:240.09,y:.174,z:339.7,yaw:0});
 station.updateMatrixWorld(true);
 for(const x of [-.79,-.22,.03,.79])for(const z of [.454,.465,.712,1.019,1.027]){
  down.ray.origin.set(x,1.17,z);
  const hit=down.intersectObject(station,true)[0];
  if(z<.464||z>1.02)assert(!hit);
  else{
   assert(near(hit.point.y,.866),'sample surface in worker coordinates');
   down.ray.origin.set(240.09+x,1.344,339.7+z);
   assert(near(down.intersectObject(root,true)[0].point.y,1.04),'same surface in city');
  }
 }
 // Same heights on the isolated inspection bench and in the street.
 // Measure the visible, batched items from above, away from lamp shades.
 exhibit.updateMatrixWorld(true);
 for(const view of [exhibit,root]){
  const desk=view.getObjectByName('Cabinetry and stations');
  const details=view.getObjectByName('Products, instruments and brass fittings');
  const height=(x,z)=>{
   down.ray.origin.set(x,1.25,-3.27+z).applyMatrix4(view.matrixWorld);
   return down.intersectObjects([desk,details],true)[0].point.y-.949;
  };
  if(view===root&&VerveSite.revision!=='street'){
   assert(near(height(3.1-.09,.166),.006));
   continue;
  }
  assert(near(height(3.1-.09,.166),0),'cleared right desk');
  assert(near(height(-2.6-.09,.166),.006),'left wash mat');
  assert(near(height(1.06,.173),.067,.0002),'wrist rest on peach mat');
  for(const dx of [-.036,.042,.12])assert(near(height(1.05+dx,-.199),.098),'sealed colour');
  assert(near(height(1.05-.419,.178),.007),'file on tray');
  for(const v of [.099,.131])assert(near(height(1.05-.419,v),.0111,.0003),'tool grip');
  assert(height(1.05-.266,-.19)>.08,'towel on technician side');
 }
 // Allow the 1.3 mm joints. No boards should cover another or leave a
 // missing course at the turn of the herringbone.
 const parquet=exhibit.getObjectByName('Herringbone oak');
 let joints=0;
 for(let i=0;i<550;i++){
  down.ray.origin.set((i*.84752%1-.5)*9.89,1,-.06-(i*.39917%1)*8.58);
  const hits=down.intersectObject(parquet,true);
  if(!hits.length)joints++;
  else assert(hits.length===1&&near(hits[0].point.y,.174));
 }
 assert(joints<22);
 for(const p of PROPS.list){
  const box=new THREE.Box3().setFromObject(p.node);
  assert(near(box.min.y,.174)&&box.max.y<1.025);
  assert(!d.solids.some(([l,r,f,b,y0,y1])=>{
   const q=lrect(M,16.3+l,16.3+r,f,b);
   return box.max.x>q.x0&&box.min.x<q.x1&&box.max.z>q.z0&&box.min.z<q.z1&&box.max.y>y0&&box.min.y<y1;
  }),'seat clear of desk and fittings');
 }
 prepareShopFields();assert.equal(room.lamps.length,9);
 for(const [on,night] of [[true,0],[true,1],[false,1],[true,1]]){
  CITY_SERVICES.sectors[0].power=on;weather.lamps=night;
  updateInteriors(.31,244,335.7);
  assert.equal(d.powered,on);assert.equal(room.uniforms.shopPower.value,Number(on));
  assert.equal(d.current.value,Number(on));
  assert.equal(d.bulb.emissiveIntensity>0,on);
  assert.equal(d.lettering.emissiveIntensity>.5,on&&!!night);
 }
 syncDoorRegion(244,335.7);
 const [front,back]=ACCESS.doors;
 const solids=d.solids.map(([l,r,f,b,lo,hi])=>{
  const q=lrect(M,16.3+l,16.3+r,f,b);
  const body=physBox(q.x0,q.x1,lo,hi,q.z0,q.z1);
  return contactShape(body,0,body.quaternion,body.position);
 });
 const floor=block.shopFloors[0];
 physBox(floor.x0,floor.x1,floor.y0,floor.h,floor.z0,floor.z1);
 updProps(.34,244,335.7);
 for(const prop of PROPS.list){
  assert.equal(prop.body.mass,8);
  assert(near(prop.body.position.y-prop.P.off.y,.174));
 }
 assert(near(front.ox,243.973)&&near(back.ox,237.43)&&near(back.oz,335.94));
 for(let i=0;i<=96;i++){
  VerveStudio.setDoor(exhibit,i/96);
  for(const [k,door] of ACCESS.doors.entries()){
   const model=exhibit.userData.leaves[k];
   door.phase=i/96;syncDoorMesh(door);
   assert.equal(door.model,d.leaves[k]);
   const pos=model.position.clone().applyMatrix4(M);
   assert(near(pos.x,door.model.position.x)&&near(pos.z-16.3,door.model.position.z));
   const hinge=new V3(-door.w/2,0,0).applyQuaternion(door.model.quaternion).add(door.model.position);
   assert(near(hinge.x,door.x)&&near(hinge.z,door.z));
   const p=doorwayPose(door,door.phase),q=new CANNON.Quaternion();
   q.setFromEuler(0,p.yaw,0);
   const slab=contactShape(door.body,0,q,new CV(p.x,p.y,p.z));
   for(const solid of solids)assert(!contactInterval(slab,solid,new CV(),true),'swing clears fixed assembly');
  }
 }
 const walk=(x0,x1,z)=>!!sweepWalk({x:x1,y:.174,z},.36,{startX:x0,startZ:z,continuous:true},true);
 assert(!walk(245,238,335.7));assert(!walk(239,236.1,335.94));
 assert(!walk(236.1,239,335.94));assert(!walk(238,245,335.7));
 for(const door of ACCESS.doors){
  assert(door.body&&near(door.body.shapes[0].halfExtents.x,door.w/2));
  function move(target,hz){
   door.target=target;
   for(let i=0;i<hz;i++){
    physStep(i===4?.13:1/hz);updateDoorMeshes();
    assert(door.phase>=0&&door.phase<=1);
   }
  }
  for(const hz of [24,30,60]){
   move(0,hz);assert.equal(door.phase,0);assert(walk(door.ox+.7,door.ox-.7,door.oz));
   move(1,hz);assert.equal(door.phase,1);
  }
  player.pos.set(door.ox-.14,.174,door.oz);move(0,30);
  assert.equal(door.target,1,'occupied threshold reopens');
  player.pos.set(245,.174,335.7);move(1,60);
 }
 syncDoorRegion(580,580);assert(!front.body&&!back.body);
 syncDoorRegion(245,335.7);assert(front.body&&back.body&&front.phase===1&&back.phase===1);
 // Displace a real loose chair, let it settle and stream it back in.
 const seat=PROPS.list[0],before=seat.node.position.clone();
 seat.body.wakeUp();
 seat.body.applyImpulse(new CV(-13,4,0),new CV());
 for(let i=0;i<150;i++){physStep(1/60);updProps(1/60,244,335.7);}
 assert(seat.node.position.distanceTo(before)>.02);
 assert(near(seat.node.position.y,.174,.004));
 const moved=seat.node.position.clone();
 updProps(.34,520,580);assert(!seat.body);
 updProps(.34,244,335.7);assert(seat.body&&seat.node.position.distanceTo(moved)<.001);
 const holder=block.lightsGlazing[0],pane=d.paintedPane;
 assert.equal(holder.sashes.length,0);
 assert.equal(holder.parts.filter(p=>p.role==='glass').length,13);
 finishBuildingProxies(true);physicalParts(holder);constructionMeshes(245,335.7);
 const z=(pane.z0+pane.z1)/2;
 const trace=()=>rayWorld(245,z,243.67,z,1.54,1.54);
 assert(walk(245,243.67,z)&&trace()<1);
 function impact(speed){
  const packageBody=new CANNON.Body({mass:4,shape:new CANNON.Box(new CV(.09,.115,.1)),
   position:new CV(244.21,1.48,z),velocity:new CV(-speed,0,.15)});
  PH.w.addBody(packageBody);
  for(let i=0;i<30;i++)physStep(i===4?.13:1/30);
  physRemove(packageBody);updateInteriors(.31,245,z);
 }
 impact(2);assert(!pane.damage);
 impact(6);assert(pane.damage&&!pane.damage.missing&&d.decal.visible);
 impact(6);assert(pane.damage.missing&&!d.decal.visible);
 assert(!walk(245,243.67,z)&&trace()===1);
 assert.equal(holder.modified.size,1);
 const proxyWidth=()=>{
  const {vertex,sector}=holder.glassProxy,p=sector.mesh.geometry.attributes.position;
  const i=vertex+4*holder.parts.indexOf(pane);
  return Math.abs(p.getZ(i+1)-p.getZ(i));
 };
 constructionMeshes(520,580);physRemove(holder.body);holder.body=null;
 assert.equal(proxyWidth(),0);
 constructionMeshes(245,z);physicalParts(holder);assert(!walk(245,243.67,z));
 time=490;Glazing.step(player.pos);assert(pane.damage.missing);
 constructionMeshes(520,580);physRemove(holder.body);holder.body=null;
 Glazing.step(new V3(520,.174,580));assert(proxyWidth()>1.8);
 constructionMeshes(245,z);physicalParts(holder);updateInteriors(.31,245,z);
 assert(walk(245,243.67,z)&&d.decal.visible);
 function budget(x,level=0){
  CityView.collect(new V3(x,1.6,335.7),level);
  let triangles=0,draws=0,bytes=0;
  for(const group of [root,...d.leaves,...d.chairs])group.traverseVisible(m=>{
   if(!m.isMesh)return;
   const g=m.geometry;triangles+=g.index.count/3;draws++;bytes+=g.index.array.byteLength;
   assert(g.index.array.every(i=>i<g.attributes.position.count));
   for(const a of Object.values(g.attributes)){
    assert(a.array.every(Number.isFinite)&&a.count===g.attributes.position.count);bytes+=a.array.byteLength;
   }
   m.material.onBeforeCompile({...THREE.ShaderLib.standard,uniforms:{}});
  });
  return {draws,triangles,bytes};
 }
 const nearCost=budget(245),mid=budget(320),far=budget(401);
 assert(nearCost.draws<=40&&nearCost.triangles<80000&&nearCost.bytes<6*1024*1024);
 assert(nearCost.triangles>mid.triangles&&mid.triangles>far.triangles&&far.triangles>0);
 assert.equal(budget(584).draws,0);
 assert.deepEqual(budget(245,2),nearCost);
 console.log('Verve, local assemblies',nearCost,'mid',mid.triangles,'far',far.triangles,'build ms',buildTime.toFixed(1));
`);
assert(labels.includes('Verve Nail Studio')&&labels.includes('Hours'));
