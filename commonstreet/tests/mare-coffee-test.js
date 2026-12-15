// Isolated Maré Coffee Co. on the actual Verve W frontage. No city boot.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),noop=()=>{},labels=[];
const document={createElement:()=>({getContext:()=>({
 fillRect:noop,clearRect:noop,beginPath:noop,lineTo:noop,stroke:noop,fillText:s=>labels.push(s)
})})};
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
for(const review of [false,true]){
const ctx=vm.createContext({THREE,window:{},console,performance,assert,document,noop,review});
const run=s=>vm.runInContext(s,ctx);
function region(id,start,end){
 const s=read('js/'+id+'.js');
 run(s.slice(s.indexOf(start),s.indexOf(end)));
}
run(read('lib/cannon.js'));
run(read('js/buildings/shop-geometry.js'));
run(read('js/buildings/mare-coffee.js'));
run(`
 const exhibit=MareCoffee.layout.build();
 const CANNON=window.CANNON,V3=THREE.Vector3,clamp=THREE.MathUtils.clamp,lin=c=>new THREE.Color(c).convertSRGBToLinear();
 const _v=new V3(),scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry(),player={pos:new V3(267,.174,364.3),cash:4,hp:88};
 const CELL=64,N=16,SW=4,W=1024,QUALITY={level:0},weather={lamps:0,day:5},weatherCeilings=[];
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
 if(review)globalThis.VerveSite={revision:'street'};
 shopFacade(block,RETAIL.cafe,M,3.1,21.5,22.2,false);
 delete globalThis.VerveSite;
 const buildTime=performance.now()-start;
 const room=SHOP_ROOMS[0],root=room.mare,d=root.userData;
 const near=(a,b,tol=1e-5)=>Math.abs(a-b)<tol;
 assert.equal(!!d.pump.pour,review);
 assert.equal(!!d.tray,review);assert.equal(!!d.pump.customer,review);
 assert.equal(SHOP_ROOMS.length,1);assert.equal(ACCESS.doors.length,1);
 assert.equal(PROPS.list.length,10);assert.equal(INTERIORS.fixtures.length,0);
 assert.equal(block.shopFloors[0].y,.174);assert.equal(weatherCeilings[0].h,3.67);
 assert.equal(SHOP_ELEVATIONS.frontages.length,1);
 assert(near(root.position.x,268)&&near(root.position.z,364.3));
 const at=(u,v)=>new V3(268+v,.174,364.3+u);
 const blocked=(a,b)=>!!sweepWalk(b,.36,{startX:a.x,startZ:a.z,continuous:true},true);
 const down=new THREE.Raycaster(new V3(),new V3(0,-1,0));
 exhibit.updateMatrixWorld(true);
 for(const [caption,eye,target] of MareCoffee.layout.views){
  const direction=new V3(...target).sub(new V3(...eye));
  const visible=new THREE.Raycaster(new V3(...eye),direction.normalize());
  const hit=visible.intersectObject(exhibit,true)[0];
  assert(hit&&hit.distance>.18,caption+' clear inspection station');
 }
 // Measured surfaces agree across the isolated and rotated builds.
 for(const [u,v,h] of [[-.4,3,.174],[-6.85,1.32,.934],[-3.89,5.23,.934],[4.64,3.682,1.194]]){
  for(const [model,x,z] of [[exhibit,u,-v],[root,268+v,364.3+u]]){
   down.ray.origin.set(x,h+.076,z);
   const hits=down.intersectObject(model,true);
   assert(hits.some(p=>near(p.point.y,h,.0001)),'surface at '+[x,h,z]);
  }
 }
 assert.equal(block.lightsGlazing[0].parts.filter(p=>p.role==='glass').length,17);
 const sample=exhibit.userData.pump;
 const surfaces=(x,z,y)=>{
  down.ray.origin.set(x,y,z);return down.intersectObject(exhibit,true);
 };
 function contact(x,z,y){
  const hits=surfaces(x,z,y+.076).filter(h=>near(h.point.y,y,.0001));
  assert(new Set(hits.map(h=>h.object)).size>=2,'both surfaces meet at '+[x,y,z]);
 }
 for(const x of [5.139,5.547]){
  contact(x+.012,-4.014+.024,1.345);
  const lip=surfaces(x+.0464,-4.014,1.46)[0];
  const spout=surfaces(x+.009,-4.014,1.46)[0];
  assert(near(lip.point.y,1.416,.0001)&&lip.object.material.roughness<.23);
  assert(near(spout.point.y-lip.point.y,.036,.0004),'group clearance');
 }
 contact(-3.217,-1.32,.944); // butter roll and plate
 contact(-2.903,-1.14,.948); // spoon and folded linen
 contact(-2.766,-1.383,.946); // water and thick glass base
 assert(near(surfaces(-2.954,-1.261,1.09)[0].point.y,.9854),'partly drunk');
 const pickup=MareCoffee.layout.views.findIndex(([label])=>label==='Collection');
 MareCoffee.layout.advance(exhibit,0,pickup);exhibit.updateMatrixWorld(true);
 contact(4.56+.027,-3.51,1.203);
 assert(sample.ready&&!sample.flow.children[0].visible&&sample.crema.children[0].visible);
 const pickupProof=MareCoffee.layout.beginProof(exhibit);
 pickupProof.show(6);assert(!sample.ready&&sample.flow.children[0].visible);
 pickupProof.restore();assert(sample.ready&&sample.customer.children[0].position.length()>.5);
 MareCoffee.layout.advance(exhibit,0,0);exhibit.updateMatrixWorld(true);
 assert(!sample.ready&&!sample.crema.children[0].visible);
 const stock=exhibit.userData.tray,goods=stock.mesh.geometry;
 const occupied=[];
 for(let item=0;item<stock.capacity;item++){
  const extents=new THREE.Box3(),stride=goods.index.count/stock.capacity;
  for(let j=0;j<stride;j++)extents.expandByPoint(new V3().fromBufferAttribute(
   goods.attributes.position,goods.index.getX(stride*item+j)));
  assert(near(extents.min.y,item<5?1.262:1.536),'roll rests on liner');
  assert(occupied.every(previous=>!previous.intersectsBox(extents)),'distinct pastries');
  occupied.push(extents);
 }
 MareCoffee.layout.advance(exhibit,1.1,6);assert(sample.flow.children[0].visible);
 const proof=MareCoffee.layout.beginProof(exhibit);
 proof.show(0);assert(!sample.flow.children[0].visible);
 proof.restore();assert(near(sample.elapsed,1.1)&&sample.flow.children[0].visible);
 MareCoffee.setPower(exhibit,false);MareCoffee.layout.advance(exhibit,1.1,6);
 assert(!sample.flow.children[0].visible&&sample.elapsed===null);
 MareCoffee.setPower(exhibit,true);
 MareCoffee.layout.advance(exhibit,10,6);assert(sample.crema.children[0].visible);
 const filled=sample.crema.position.y;
 MareCoffee.layout.advance(exhibit,5.1,6);assert.equal(sample.crema.position.y,filled);
 assert(!sample.flow.children[0].visible);
 MareCoffee.layout.advance(exhibit,.05,0);assert(!sample.crema.children[0].visible);
 // The close station shares the clock and meshes with the transaction.
 const {flow,crema}=sample,thread=flow.children[0],surface=crema.children[0];
 const jet=thread.geometry.attributes.position,foam=surface.geometry.attributes.position;
 const station=MareCoffee.layout.views.findIndex(([label])=>label==='Extraction');
 const advance=dt=>MareCoffee.layout.advance(exhibit,dt,station);
 const yAt=(a,i)=>flow.position.y+a.getY(i);
 const width=i=>Math.hypot(jet.getX(i)-jet.getX(i+6),jet.getZ(i)-jet.getZ(i+6));
 advance(.28);assert(!thread.visible&&!surface.visible);
 advance(.07);assert(thread.visible&&!surface.visible);
 assert(yAt(jet,208)>1.416,'leading edge still above the rim');
 advance(.95);
 assert(thread.visible&&surface.visible&&thread.material.roughness<.15);
 assert(width(0)>.004&&width(0)<.007&&width(208)<width(0)*.8);
 assert(near(yAt(jet,0),1.453));
 assert(near(yAt(jet,208),crema.position.y+foam.getY(0),.0005));
 assert(foam.getY(0)<-.002&&foam.getY(348)>.001);
 const jetBefore=jet.array.slice(),low=crema.position.y;
 advance(.033);assert.notDeepEqual(jet.array,jetBefore);
 advance(1.4);assert(crema.position.y>low);
 exhibit.updateMatrixWorld(true);
 const cam=new V3(...MareCoffee.layout.views[station][1]);
 const to=new V3(5.139,1.43,-4.014);
 const through=new THREE.Raycaster(cam,to.sub(cam).normalize());
 assert.equal(through.intersectObject(exhibit,true)[0]?.object,thread,'unobstructed extraction close-up');
 advance(3.16-sample.elapsed);
 assert(yAt(jet,0)<1.445,'thread leaves spout');
 advance(.09);
 const bead=yAt(jet,0);assert(thread.visible&&width(104)>.003);
 advance(.041);assert(yAt(jet,0)<bead-.01&&yAt(jet,208)>crema.position.y);
 advance(.056);assert(!thread.visible&&surface.visible&&foam.getY(0)<-.0005);
 advance(.4);
 assert(near(crema.position.y,1.406)&&foam.getY(0)>-.0001);
 assert(near(Math.abs(foam.getZ(348)),.0435,.0002));
 assert.equal(thread.geometry.attributes.position,jet);
 assert.equal(surface.geometry.attributes.position,foam);
 for(const m of [thread,surface]){
  for(const b of Object.values(m.geometry.attributes))assert(b.array.every(Number.isFinite));
 }
 prepareShopFields();assert.equal(room.lamps.length,13);
 function power(on,night=0){
  CITY_SERVICES.sectors[0].power=on;weather.lamps=night;
  updateInteriors(.31,268,364.3);
  assert.equal(d.powered,on);assert.equal(room.uniforms.shopPower.value,Number(on));
  assert.equal(d.current.value,Number(on));
  for(const m of [d.bulb,d.display])assert.equal(m.emissiveIntensity>0,on);
  assert.equal(d.lettering.emissiveIntensity>.5,on&&!!night);
 }
 power(true);power(true,1);power(false,1);power(true);
 syncDoorRegion(268,364.3);
 const [door]=ACCESS.doors;
 const solids=d.solids.map(([l,r,f,b,lo,hi])=>{
  assert(l<r&&f<b&&lo<hi);
  const q=lrect(M,12.3+l,12.3+r,f,b);
  const body=physBox(q.x0,q.x1,lo,hi,q.z0,q.z1);
  return contactShape(body,0,body.quaternion,body.position);
 });
 const floor=block.shopFloors[0];
 physBox(floor.x0,floor.x1,floor.y0,floor.h,floor.z0,floor.z1);
 updProps(.34,268,364.3);
 for(const {body,node} of PROPS.list){
  assert(near(new THREE.Box3().setFromObject(node).min.y,.174,.005));
  assert.equal(body.mass,6);
  for(const solid of solids)assert(!contactInterval(contactShape(body,0),solid,new CV(),true),
   node.name+' clear of '+d.solids[solids.indexOf(solid)]);
 }
 assert(near(door.ox,268.027)&&near(door.oz,364.3));
 for(let i=0;i<=96;i++){
  MareCoffee.setDoor(exhibit,i/96);door.phase=i/96;syncDoorMesh(door);
  const pos=exhibit.userData.leaves[0].position.clone().applyMatrix4(M);
  assert(near(pos.x,door.model.position.x)&&near(pos.z+12.3,door.model.position.z));
  const hinge=new V3(-door.w/2,0,0).applyQuaternion(door.model.quaternion).add(door.model.position);
  assert(near(hinge.x,door.x)&&near(hinge.z,door.z));
  const p=doorwayPose(door,door.phase),q=new CANNON.Quaternion();
  q.setFromEuler(0,p.yaw,0);
  const slab=contactShape(door.body,0,q,new CV(p.x,p.y,p.z));
  for(const solid of solids)assert(!contactInterval(slab,solid,new CV(),true),
   'swing clears '+d.solids[solids.indexOf(solid)]+' at '+i);
 }
 const street=at(0,-1),aisle=at(0,2.44),pay=at(4.128,2.94),bread=at(2.115,2.94);
 for(const route of [[street,aisle,at(4.128,2.44),pay],[aisle,bread],[aisle,at(-7.94,2.44)],
  [aisle,at(-4.81,2.44),at(-4.81,5.185)],[aisle,at(0,5.07),at(8.03,5.07),at(8.03,2.44),aisle]]){
  for(let i=1;i<route.length;i++){
   assert(!blocked(route[i-1],route[i]),'walk from '+route[i-1].toArray()+' to '+route[i].toArray());
   assert(!blocked(route[i],route[i-1]),'egress '+route[i].toArray());
  }
 }
 for(const [from,to] of [[pay,at(4.128,4.17)],[at(-3.06,2.5),at(-3.06,1.32)],
  [at(2.61,-1),at(2.61,.6)],[at(-5.73,2.8),at(-5.73,4.49)]])assert(blocked(from,to));
 function move(target,hz){
  door.target=target;
  for(let i=0;i<hz;i++){
   physStep(i===4?.13:1/hz);updateDoorMeshes();
   assert(door.phase>=0&&door.phase<=1);
  }
 }
 for(const hz of [24,30,60]){
  move(0,hz);assert.equal(door.phase,0);assert(blocked(street,aisle));
  player.pos.copy(at(.02,.79));move(1,hz);
  assert(door.phase>0&&door.phase<1,'opening stops short of a visitor inside');
  assert(!doorOverlap(door,door.phase,player.pos,.36));
  assert.equal(door.body.angularVelocity.length(),0);
  player.pos.copy(street);
  move(1,hz);assert.equal(door.phase,1);assert(!blocked(street,aisle));
  player.pos.copy(at(0,.14));move(0,hz);
  assert.equal(door.target,1,'occupied threshold reopens');
  player.pos.copy(street);move(1,hz);
 }
 syncDoorRegion(580,580);assert(!door.body);
 syncDoorRegion(268,364.3);assert(door.body&&door.phase===1);
 assert.equal(worksAction(street),null);
 assert.equal(worksAction(at(4.128,4.91)),null);
 assert.equal(worksAction(pay).label,'BUY COFFEE · $4');
 assert.equal(worksAction(bread).label,'BUY CROISSANT · $3');
 power(false);worksAction(pay).fn();
 assert.equal(messages.at(-1),'Register offline');assert.equal(player.cash,4);
 assert.equal(PALM_CORNER.receipts.length,0);assert.equal(d.pump.elapsed,null);
 const pouring=()=>d.pump.flow.children[0].visible;
 for(const hz of [24,30,60]){
  power(true);player.cash=12;player.hp=88;
  const receipts=PALM_CORNER.receipts.length;
  worksAction(pay).fn();
  assert.equal(player.cash,8);assert.equal(player.hp,88);assert.equal(PALM_CORNER.receipts.length,receipts+1);
  const tick=n=>{for(let i=0;i<hz*n;i++)MareCoffee.update(i===4?.12:1/hz,player.pos);};
  tick(1);assert(pouring());assert(d.pump.needles[0].rotation.z>1);
  const first=d.pump.crema.position.y;
  assert.equal(worksAction(pay).label,'POURING COFFEE');worksAction(pay).fn();assert.equal(player.cash,8);
  assert.equal(PALM_CORNER.receipts.length,receipts+1);
  tick(1);assert(d.pump.crema.position.y>first&&pouring());
  if(hz===30){
   const paused=d.pump.crema.position.y;
   power(false);assert(!pouring());const atRest=d.pump.elapsed;
   tick(8);assert.equal(d.pump.elapsed,atRest);
   assert.equal(d.pump.crema.position.y,paused);
   assert.equal(worksAction(pay).label,'AWAITING POWER');worksAction(pay).fn();
   assert.equal(player.cash,8);power(true);
  }
  player.pos.set(589,.174,589);CityView.collect(player.pos,0);
  assert(!d.pump.flow.visible);
  tick(3);assert.equal(d.pump.elapsed,null);assert(!pouring());
  player.pos.copy(pay);CityView.collect(player.pos,0);assert(d.pump.crema.visible);
  assert.equal(worksAction(pay).label,'COLLECT COFFEE');
  assert(d.pump.crema.children[0].visible);
  if(review){
   const cup=d.pump.customer.children[0];
   assert(cup.visible&&cup.position.length()>.5);
   const box=new THREE.Box3().setFromObject(cup);
   assert(near(box.min.y,1.203)&&near(box.max.y,1.274));
   const foam=d.pump.crema.children[0].geometry.attributes.position;
   assert(near(foam.getX(0)+d.pump.crema.position.x,4.56));
   assert(near(foam.getZ(0)+d.pump.crema.position.z,-3.51));
   assert(near(foam.getY(0)+d.pump.crema.position.y,box.max.y-.01));
   player.pos.copy(street);CityView.collect(new V3(590,.174,590),0);
   MareCoffee.update(120); // Two in-game hours, at 60 seconds per hour.
   CityView.collect(pay,0);assert(d.pump.customer.visible&&cup.visible);
  }
  tick(15);assert.equal(worksAction(pay).label,'COLLECT COFFEE');
  power(false);worksAction(pay).fn();
  assert.equal(player.cash,8);assert.equal(player.hp,93);assert.equal(d.pump.crema.children[0].visible,review);
  power(true);assert.equal(PALM_CORNER.receipts.length,receipts+1);
  if(review){
   const cup=d.pump.customer.children[0];
   assert.equal(worksAction(pay).label,'CHANGING CUP');assert(cup.visible);
   const start=cup.position.clone();
   MareCoffee.update(.1);assert(cup.position.y>start.y&&cup.position.z===start.z);
   MareCoffee.update(.3);assert(cup.position.z>start.z&&cup.visible);
   const surface=d.pump.crema.children[0].geometry.attributes.position;
   assert(near(surface.getZ(0)+d.pump.crema.position.z,-3.51+cup.position.z-start.z));
   MareCoffee.update(.44);assert(!cup.visible);
   worksAction(pay).fn();assert.equal(player.cash,8);assert.equal(player.hp,93);
   assert.equal(PALM_CORNER.receipts.length,receipts+1);
   power(false);tick(1);power(true);
   assert(cup.visible&&cup.position.length()===0&&!d.pump.ready);
   assert.equal(worksAction(pay).label,'BUY COFFEE · $4');
  }
  player.cash=3;worksAction(pay).fn();assert.equal(messages.at(-1),'Insufficient cash');
  assert.equal(player.cash,3);assert.equal(player.hp,93);
 }
 player.cash=3;worksAction(bread).fn();
 assert.equal(player.cash,0);assert.equal(player.hp,97);assert.equal(d.pump.elapsed,null);
 if(review){
  const tray=d.tray,g=tray.mesh.geometry;
  assert.equal(tray.count,8);assert.equal(tray.capacity,9);
  const left=g.drawRange.count;
  worksAction(bread).fn();assert.equal(g.drawRange.count,left);
  player.cash=30;power(false);worksAction(bread).fn();
  assert.equal(player.cash,30);assert.equal(tray.count,8);
  power(true);
  for(let k=7;k>=0;k--){
   worksAction(bread).fn();assert.equal(tray.count,k);
   assert.equal(g.drawRange.count,k*left/8);
  }
  assert.equal(worksAction(bread).label,'SOLD OUT');assert(!tray.mesh.visible);
  worksAction(bread).fn();assert.equal(player.cash,6);
  CityView.collect(new V3(600,.174,600),0);CityView.collect(bread,0);
  assert(!tray.mesh.visible);power(false);weather.day++;power(false);
  assert.equal(tray.count,0);power(true);assert.equal(tray.count,9);
  assert.equal(g.drawRange.count,g.index.count);assert(tray.mesh.visible);
 }
 const seat=PROPS.list[0],before=seat.node.position.clone();
 seat.body.wakeUp();seat.body.applyImpulse(new CV(-11,3,0),new CV());
 for(let i=0;i<240;i++){physStep(1/60);updProps(1/60,268,364.3);}
 assert(seat.node.position.distanceTo(before)>.02);assert(near(seat.node.position.y,.174,.004));
 assert.equal(seat.body.sleepState,CANNON.Body.SLEEPING);
 const moved=seat.node.position.clone();
 updProps(.34,520,580);assert(!seat.body);
 updProps(.34,268,364.3);assert(seat.body&&seat.node.position.distanceTo(moved)<.001);
 // A missing pane must disappear from both the near representation and
 // street proxy. Keep the solid sill and its neighbours independent.
 const holder=block.lightsGlazing[0],pane=holder.parts.find(p=>p.y0<1&&p.z0>367);
 finishBuildingProxies(true);physicalParts(holder);constructionMeshes(267,364.3);
 const paneZ=(pane.z0+pane.z1)/2;
 const trace=()=>rayWorld(267,paneZ,268.4,paneZ,1.54,1.54);
 assert(trace()<1);
 function impact(speed){
  const box=new CANNON.Body({mass:4,shape:new CANNON.Box(new CV(.09,.115,.1)),
   position:new CV(267.79,1.48,paneZ),velocity:new CV(speed,0,.15)});
  PH.w.addBody(box);
  for(let i=0;i<30;i++)physStep(i===4?.13:1/30);
  physRemove(box);
 }
 impact(2);assert(!pane.damage);
 impact(6);assert(pane.damage&&!pane.damage.missing);
 impact(6);assert(pane.damage.missing&&trace()===1);
 assert(blocked(at(paneZ-364.3,-1),at(paneZ-364.3,.8)));
 assert.equal(holder.modified.size,1);
 function streamAway(){
  constructionMeshes(520,580);physRemove(holder.body);holder.body=null;
 }
 function proxyWidth(){
  const {vertex,sector}=holder.glassProxy,p=sector.mesh.geometry.attributes.position;
  const i=vertex+4*holder.parts.indexOf(pane);
  return Math.abs(p.getZ(i+1)-p.getZ(i));
 }
 streamAway();assert.equal(proxyWidth(),0);
 constructionMeshes(267,paneZ);physicalParts(holder);
 time=490;Glazing.step(player.pos);assert(pane.damage.missing);
 streamAway();Glazing.step(new V3(520,.174,580));assert(near(proxyWidth(),1.88,.0001));
 constructionMeshes(267,paneZ);physicalParts(holder);assert(trace()<1);
 function budget(x,level=0){
  CityView.collect(new V3(x,1.6,364.3),level);
  let triangles=0,draws=0,bytes=0;
  for(const group of [root,...d.leaves,...d.chairs])group.traverseVisible(m=>{
   if(!m.isMesh)return;
   const g=m.geometry;triangles+=g.index.count/3;draws++;bytes+=g.index.array.byteLength;
   assert(g.index.array.every(i=>i<g.attributes.position.count));
   for(const a of Object.values(g.attributes)){
    assert(a.array.every(Number.isFinite)&&a.count===g.attributes.position.count);bytes+=a.array.byteLength;
   }
   const shader={...THREE.ShaderLib.standard,uniforms:{}};
   m.material.onBeforeCompile(shader);
   if(shader.uniforms.mareOn){
    assert.equal(shader.uniforms.mareOn,d.current);
    assert(shader.vertexShader.includes('mc=position'));assert(shader.uniforms.shopPower);
   }
  });
  return {draws,triangles,bytes};
 }
 player.cash=4;worksAction(pay).fn();MareCoffee.update(.86,player.pos);
 const nearCost=budget(267),mid=budget(186),far=budget(100);
 assert(nearCost.draws<45&&nearCost.triangles<100000&&nearCost.bytes<7*1024*1024);
 assert(nearCost.triangles>mid.triangles&&mid.triangles>far.triangles&&far.triangles>0);
 assert.equal(budget(589).draws,0);assert.deepEqual(budget(267,2),nearCost);
 console.log('Maré Coffee Co.',review?'review':'ordinary',nearCost,'mid',mid.triangles,'far',far.triangles,'build ms',buildTime.toFixed(1));
`);
for(const str of ['Maré Coffee Co.','Croissant','House coffee','Coffee','Bakery'])assert(labels.includes(str));
}
