// Isolated Ferris Market on the actual Verve W frontage. No city boot.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),noop=()=>{},labels=[];
const document={createElement:()=>({getContext:()=>({
 fillRect:noop,clearRect:noop,beginPath:noop,lineTo:noop,stroke:noop,fillText:s=>labels.push(s)
})})};
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ctx=vm.createContext({THREE,window:{},console,performance,assert,document,noop});
const run=s=>vm.runInContext(s,ctx);
function region(id,start,end){
 const s=read('js/'+id+'.js');
 run(s.slice(s.indexOf(start),s.indexOf(end)));
}
run(read('lib/cannon.js'));
run(read('js/buildings/shop-geometry.js'));
run(read('js/buildings/ferris-market.js'));
run(`
 const exhibit=FerrisMarket.layout.build();
 const CANNON=window.CANNON,V3=THREE.Vector3,clamp=THREE.MathUtils.clamp,lin=c=>new THREE.Color(c).convertSRGBToLinear();
 const _v=new V3(),scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry(),player={pos:new V3(267,.174,337.5),cash:4,hp:88};
 const CELL=64,N=16,SW=4,W=1024,QUALITY={level:0},weather={lamps:0},weatherCeilings=[];
 const mat=new THREE.MeshStandardMaterial(),MAT={fac:{brick_tan:mat},darkMetal:mat};
 const plainBox=noop,groundY=()=>.174,traceCove=()=>1,OUTDOOR_MODELS=[],BUILDING_FITTINGS={lamps:[]};
 const CITY_SERVICES={sectors:[{power:true},{power:true},{power:true},{power:true}]};
 const cityPowerAt=()=>CITY_SERVICES.sectors[0].power;
 const block={i:4,j:5,x0:264,x1:312,z0:328,z1:376,bld:[],residual:[]},blocks=[];
 blocks[4*N+5]=block;
 const CITY_WORKS={panels:[],lifts:[],grid:true},messages=[],toast=s=>messages.push(s);
 let time=0;
`);
region('scenery/scenery','function syncPropMesh(','const heroModels=');
region('core','function mergeGeos(','function flushBuckets(');
region('world','const SIDEANG=','const PASTEL=');
region('game','function pushOut(','function indexStatic(');
region('game','function sweepFootprint(','function collideWorld(');
region('game','function traceBox(','const los=');
region('city-works','function worksPanel(','function buildLift(');
region('city-works','function worksAction(','function liftDoorOccupied(');
for(const id of ['vehicles/phys','city-view','buildings/access','buildings/interiors','buildings/shop-architecture',
 'buildings/building-construction','buildings/glazing','scenery/props','scenery/handling','scenery/city-fixtures',
 'places/palm-corner','streets/streets'])run(read('js/'+id+'.js'));
run(`
 physInit();
 const M=sideFrame(block,'W');
 INTERIORS.materials.glass=shopGlazing();INTERIORS.lights=[1,2,3].map(()=>new THREE.PointLight());
 createStoreys=()=>({levels:[]});buildUpperShopFront=noop;buildAccessibleShell=noop;
 planStairCore=noop;const facadeBox=noop,roofDressing=noop;
 const start=performance.now();
 shopFacade(block,RETAIL.deli,M,-21.5,-7.5,18.4,false);
 const buildTime=performance.now()-start;
 const room=SHOP_ROOMS[0],root=room.ferris,d=root.userData;
 const near=(a,b,tol=1e-5)=>Math.abs(a-b)<tol;
 assert.equal(SHOP_ROOMS.length,1);assert.equal(ACCESS.doors.length,2);
 assert.equal(PROPS.list.length,3);assert.equal(INTERIORS.fixtures.length,0);
 assert.equal(block.shopFloors[0].y,.174);assert.equal(weatherCeilings[0].h,3.67);
 assert.equal(SHOP_ELEVATIONS.frontages.length,1);
 assert(near(root.position.x,268)&&near(root.position.z,337.5));
 assert(d.counts.products>360);
 assert.equal(d.units.length,2);
 const down=new THREE.Raycaster(new V3(),new V3(0,-1,0));
 const boards=exhibit.getObjectByName('Waxed parquet floor');
 let joints=0;
 for(let i=0;i<512;i++){
  down.ray.origin.set(((i*.811143)%1-.5)*13.66,1,-.02-(i*.454671%1)*6.44);
  const hits=down.intersectObject(boards);
  if(!hits.length)joints++;
  else assert(hits.length===1&&near(hits[0].point.y,.174));
 }
 assert(joints<22,'narrow parquet joints only');
 const visible=new THREE.Raycaster();
 exhibit.updateMatrixWorld(true);
 for(const [caption,eye,target] of FerrisMarket.layout.views){
  const direction=new V3(...target).sub(new V3(...eye));
  visible.set(new V3(...eye),direction.normalize());
  const nearest=visible.intersectObject(exhibit,true)[0];
  assert(nearest&&nearest.distance>.18,caption+' clear inspection station');
 }
 assert.equal(block.lightsGlazing[0].parts.filter(p=>p.role==='glass').length,13);
 prepareShopFields();assert.equal(room.lamps.length,10);
 for(const [on,night] of [[true,0],[true,1],[false,1],[true,1]]){
  CITY_SERVICES.sectors[0].power=on;weather.lamps=night;
  updateInteriors(.31,268,337.5);
  assert.equal(d.powered,on);assert.equal(room.uniforms.shopPower.value,Number(on));
  assert.equal(d.feed.value,Number(on));
  for(const m of [d.bulb,d.cold,d.display])assert.equal(m.emissiveIntensity>0,on);
  assert.equal(d.lettering.emissiveIntensity>.5,on&&!!night);
 }
 syncDoorRegion(268,337.5);
 const [front,back]=ACCESS.doors;
 const solids=d.solids.map(([l,r,f,b,lo,hi])=>{
  assert(l<r&&f<b&&lo<hi);
  const q=lrect(M,-14.5+l,-14.5+r,f,b);
  const body=physBox(q.x0,q.x1,lo,hi,q.z0,q.z1);
  return contactShape(body,0,body.quaternion,body.position);
 });
 const floor=block.shopFloors[0];
 physBox(floor.x0,floor.x1,floor.y0,floor.h,floor.z0,floor.z1);
 physBox(264,267.81,0,.15,330,346);
 updProps(.34,268,337.5);
 for(const o of PROPS.list){
  const b=o.body;
  assert(near(b.position.y-o.P.off.y,o.t==='menu'?.15:.174));
  for(const solid of solids)assert(!contactInterval(contactShape(b,0),solid,new CV(),true),'loose item clear');
 }
 assert(near(front.ox,268.027)&&near(back.ox,274.57)&&near(back.oz,343.39));
 for(let i=0;i<=96;i++){
  FerrisMarket.setDoor(exhibit,i/96);
  const [left,right]=exhibit.userData.units;
  assert(near(left.getObjectByName('RightDoor').position.x,.405-.743*i/96));
  assert(near(right.getObjectByName('LeftDoor').position.x,-.405+.743*i/96));
  for(const [k,door] of ACCESS.doors.entries()){
   const model=exhibit.userData.leaves[k];
   door.phase=i/96;syncDoorMesh(door);
   assert.equal(door.model,d.leaves[k]);
   const pos=model.position.clone().applyMatrix4(M);
   assert(near(pos.x,door.model.position.x)&&near(pos.z-14.5,door.model.position.z));
   const hinge=new V3(-door.w/2,0,0).applyQuaternion(door.model.quaternion).add(door.model.position);
   assert(near(hinge.x,door.x)&&near(hinge.z,door.z));
   const p=doorwayPose(door,door.phase),q=new CANNON.Quaternion();
   q.setFromEuler(0,p.yaw,0);
   const slab=contactShape(door.body,0,q,new CV(p.x,p.y,p.z));
   for(const solid of solids)assert(!contactInterval(slab,solid,new CV(),true),'opening clears fixed assembly '+k+' at '+i+' near '+d.solids[solids.indexOf(solid)]);
  }
 }
 const at=(u,v)=>new V3(268+v,.174,337.5+u);
 const blocked=(a,b)=>!!sweepWalk(b,.36,{startX:a.x,startZ:a.z,continuous:true},true);
 const route=[at(0,-1),at(0,2.38),at(4.05,2.38),at(5.89,2.38),at(5.89,8.17),at(4.52,8.17),at(4.52,7.64),at(1,7.64)];
 for(let i=1;i<route.length;i++){
  assert(!blocked(route[i-1],route[i]),'street to receiving aisle '+i);
  assert(!blocked(route[i],route[i-1]),'egress '+i);
 }
 assert(blocked(at(0,2.38),at(-3,3.38)));
 assert(blocked(at(4,2.38),at(4,4.33)));
 assert(blocked(at(1.4,-1),at(1.4,.8)));
 for(const door of ACCESS.doors){
  const move=(target,hz)=>{
   door.target=target;
   for(let i=0;i<hz;i++){
    physStep(i===4?.13:1/hz);updateDoorMeshes();
    assert(door.phase>=0&&door.phase<=1);
   }
  };
  const a=new V3(door.ox-.77,.174,door.oz),b=new V3(door.ox+.77,.174,door.oz);
  for(const hz of [24,30,60]){
   move(0,hz);assert.equal(door.phase,0);assert(blocked(a,b));
   move(1,hz);assert.equal(door.phase,1);assert(!blocked(a,b));
  }
  player.pos.set(door.ox+.14,.174,door.oz);move(0,30);
  assert.equal(door.target,1,'occupied threshold reopens');
  player.pos.copy(route[0]);move(1,60);
 }
 syncDoorRegion(580,580);assert(!front.body&&!back.body);
 syncDoorRegion(268,337.5);assert(front.body&&back.body&&front.phase===1&&back.phase===1);
 const sale=at(4.05,2.926);
 assert.equal(worksAction(route[0]),null);
 assert.equal(worksAction(at(4.05,5.123)),null);
 assert.equal(worksAction(sale).label,'BUY FRUIT · $3');
 CITY_SERVICES.sectors[0].power=false;
 worksAction(sale).fn();assert.equal(messages.at(-1),'Register offline');
 assert.equal(player.cash,4);assert.equal(PALM_CORNER.receipts.length,0);
 CITY_SERVICES.sectors[0].power=true;worksAction(sale).fn();
 assert.equal(player.cash,1);assert.equal(player.hp,93);assert.equal(PALM_CORNER.receipts.length,1);
 worksAction(sale).fn();assert.equal(messages.at(-1),'Insufficient cash');
 assert.equal(player.cash,1);assert.equal(player.hp,93);assert.equal(PALM_CORNER.receipts.length,1);
 assert.equal(CITY_MACHINES.moving.length,2);
 for(const machine of CITY_MACHINES.moving){
  for(const s of [-1,1]){
   const pos=new V3(machine.x-.8635,.174,machine.z+s*.4611);
   const action=worksAction(pos);
   assert.equal(action.label,s<0?'OPEN LEFT COOLER':'OPEN RIGHT COOLER');
   action.fn();
   for(let i=0;i<48;i++)updateCityMachines(i===9?.14:1/60,pos);
   const panel=machine.parts[s<0?0:1];
   assert(near(panel.position.x,s*(.405-.743)));
   updateCityMachines(1,at(500,500));assert(near(panel.position.x,s*(.405-.743)));
   assert.equal(worksAction(pos).label,'CLOSE COOLER');
   worksAction(pos).fn();for(let i=0;i<24;i++)updateCityMachines(1/30,pos);
   assert(near(panel.position.x,s*.405));
  }
 }
 const carton=PROPS.list[1];
 player.c={root:{visible:true},bones:{LeftKnuckle:true,RightKnuckle:true}};
 player.pos.copy(at(2.731,7.67));player.yaw=-Math.PI/2;
 assert.equal(Handling.interaction(player).label,'PICK UP CARTON');
 player.yaw=Math.PI/2;assert(!Handling.interaction(player));
 player.pos.copy(route[0]);
 // Repeat on level floor with a 4 kg sealed carton and identical initial
 // placement. A smaller push should be measurable yet stay below 18 mm.
 const before=carton.node.position.clone(),initial=carton.body.position.clone(),q0=carton.body.quaternion.clone();
 function displacement(impulse){
  const b=carton.body;
  b.position.copy(initial);b.quaternion.copy(q0);b.aabbNeedsUpdate=true;
  b.sleep();
  if(impulse){b.wakeUp();b.applyImpulse(new CV(impulse,0,0),new CV());}
  for(let i=0;i<150;i++){
   physStep(1/60);updProps(1/60,268,337.5);
   // The centre of the lower face lifts as the carton tips. Measure
   // the lowest corner during motion and the face once settled.
   b.updateAABB();
   assert(near(b.aabb.lowerBound.y,.174,.008));
   assert(carton.node.position.distanceTo(before)<.5,'stays in receiving aisle');
  }
  assert.equal(b.sleepState,CANNON.Body.SLEEPING);
  assert(near(carton.node.position.y,.174,.004));
  return carton.node.position.distanceTo(before);
 }
 assert(near(displacement(0),0));
 const weak=displacement(5),strong=displacement(6.6);
 assert(weak>0&&weak<.018);assert(strong>.018&&strong>weak);
 const moved=carton.node.position.clone();
 updProps(.34,510,580);assert(!carton.body);
 updProps(.34,268,337.5);assert(carton.body&&carton.node.position.distanceTo(moved)<.001);
 // W-facing display glass shares the city repair timer and proxy stream.
 const holder=block.lightsGlazing[0],pane=holder.parts.find(p=>p.role==='glass'&&p.y0<1&&p.z0>337.5);
 finishBuildingProxies(true);physicalParts(holder);constructionMeshes(267,337.5);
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
 assert(blocked(at(z-337.5,-1),at(z-337.5,.8)));
 const width=()=>{
  const {vertex,sector}=holder.glassProxy,p=sector.mesh.geometry.attributes.position;
  const i=vertex+4*holder.parts.indexOf(pane);
  return p.getZ(i+1)-p.getZ(i);
 };
 constructionMeshes(520,580);physRemove(holder.body);holder.body=null;
 assert.equal(width(),0);
 constructionMeshes(267,z);physicalParts(holder);time=490;Glazing.step(player.pos);assert(pane.damage.missing);
 constructionMeshes(520,580);physRemove(holder.body);holder.body=null;
 Glazing.step(new V3(520,.174,580));assert(near(width(),1.82,.0001));
 constructionMeshes(267,z);physicalParts(holder);
 assert(trace()<1);
 function budget(x,level=0){
  CityView.collect(new V3(x,1.6,337.5),level);
  let triangles=0,draws=0,bytes=0;
  for(const group of [root,...d.leaves,...d.loose.map(o=>o.node)])group.traverseVisible(m=>{
   if(!m.isMesh)return;
   const g=m.geometry;triangles+=g.index.count/3;draws++;bytes+=g.index.array.byteLength;
   assert(g.index.array.every(i=>i<g.attributes.position.count));
   for(const a of Object.values(g.attributes)){
    assert(a.array.every(Number.isFinite)&&a.count===g.attributes.position.count);bytes+=a.array.byteLength;
   }
   const shader={...THREE.ShaderLib.standard,uniforms:{}};
   m.material.onBeforeCompile(shader);
   if(shader.uniforms.caseFeed){
    assert.equal(shader.uniforms.caseFeed,d.feed);
    assert(shader.fragmentShader.includes('caseFeed*spill'));
    assert(shader.vertexShader.includes('marketPoint=position'));
    assert(shader.uniforms.shopPower);
   }
  });
  return {draws,triangles,bytes};
 }
 const nearCost=budget(267),mid=budget(186),far=budget(100);
 assert(nearCost.draws<=40&&nearCost.triangles<80000&&nearCost.bytes<6*1024*1024);
 assert(nearCost.triangles>mid.triangles&&mid.triangles>far.triangles&&far.triangles>0);
 assert.equal(budget(589).draws,0);assert.deepEqual(budget(267,2),nearCost);
 console.log('Ferris Market',nearCost,'mid',mid.triangles,'far',far.triangles,'build ms',buildTime.toFixed(1),'carton mm',[weak,strong].map(x=>(x*1000).toFixed(2)));
`);
for(const s of ['Ferris','Market','Pears','Cabbage','Oranges','Fruit bag','Juice','Yogurt','$ 3.00'])assert(labels.includes(s));
