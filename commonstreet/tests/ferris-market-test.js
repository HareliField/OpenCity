// Isolated Ferris Market on the actual Verve W frontage. No city boot.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),noop=()=>{},labels=[];
const document={createElement:()=>({getContext:()=>({
 fillRect:noop,clearRect:noop,beginPath:noop,lineTo:noop,stroke:noop,fillText:s=>labels.push(s)
})})};
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
async function check(review){
const location={hostname:'localhost',search:review?'?produce=review':''};
const ctx=vm.createContext({THREE,window:{},console,performance,assert,document,noop,review,
 location,URLSearchParams,navigator:{userAgent:'node'},self:{URL},TextDecoder});
const run=s=>vm.runInContext(s,ctx);
function region(id,start,end){
 const s=read('js/'+id+'.js');
 run(s.slice(s.indexOf(start),s.indexOf(end)));
}
run(read('lib/cannon.js'));
run(read('js/buildings/shop-geometry.js'));
const moduleText=read('js/buildings/market-stock.js');
if(review){
 location.hostname='city.example';
 run(moduleText);assert.equal(ctx.MarketStock,null);
 location.hostname='127.0.0.1';
}
run(moduleText);
assert.equal(!!ctx.MarketStock,review);
run(read('js/buildings/ferris-market.js'));
run(`
 const exhibit=FerrisMarket.layout.build();
 const CANNON=window.CANNON,V3=THREE.Vector3,clamp=THREE.MathUtils.clamp,lin=c=>new THREE.Color(c).convertSRGBToLinear();
 const scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry(),player={pos:new V3(267,.174,337.5),cash:4,hp:88};
 const _streetMatrix=new THREE.Matrix4(),_streetScale=new V3(1,1,1),LOWSHADOW=false;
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
if(review)run(read('js/residents/chars.js'));
else run('const _v=new V3();');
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
 const oranges=PROPS.list.filter(p=>p.t==='navel-orange');
 assert.equal(PROPS.list.length,3+oranges.length);assert.equal(INTERIORS.fixtures.length,0);
 if(review)assert(oranges.length>65);
 assert.equal(block.shopFloors[0].y,.174);assert.equal(weatherCeilings[0].h,3.67);
 assert.equal(SHOP_ELEVATIONS.frontages.length,1);
 assert(near(root.position.x,268)&&near(root.position.z,337.5));
 assert(d.counts.products>360);
 assert.equal(d.units.length,2);
 if(review){
  // All keys on Ferris's own register bear on the same sloping housing.
  // Inspect the baked mesh independently of the dimensions used to place it.
  const feet=new Set(),plane=new THREE.Plane(new V3(0,Math.cos(.205),-Math.sin(.205)),
   -(1.319*Math.cos(.205)+.0355+3.946*Math.sin(.205)));
  exhibit.traverse(m=>{
   if(!m.isMesh)return;
   const pos=m.geometry.getAttribute('position'),v=new V3();
   for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i);
    if(Math.abs(v.x-4.05)>.20||Math.abs(v.z+3.946)>.092||v.y<1.31||v.y>1.4)continue;
    if(Math.abs(plane.distanceToPoint(v))<.000003)feet.add([v.x,v.y,v.z].join('/'));
   }
  });
  assert.equal(feet.size,200,'four bearing corners for each of the 50 caps');
 }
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
  if(o.t==='navel-orange')continue;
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
  for(const group of [root,...d.leaves,...d.loose.map(o=>o.node),...(d.citrus||[])])group.traverseVisible(m=>{
   if(!m.isMesh)return;
   const g=m.geometry;triangles+=g.index.count/3*(m.count||1);draws++;bytes+=g.index.array.byteLength;
   if(m.isInstancedMesh)bytes+=m.instanceMatrix.array.byteLength+m.instanceColor.array.byteLength;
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
 console.log('Ferris Market'+(review?' review':''),nearCost,'mid',mid.triangles,'far',far.triangles,'build ms',buildTime.toFixed(1),'carton mm',[weak,strong].map(x=>(x*1000).toFixed(2)));
 assert(nearCost.draws<=40&&nearCost.triangles<80000&&nearCost.bytes<6*1024*1024);
 assert(nearCost.triangles>mid.triangles&&mid.triangles>far.triangles&&far.triangles>0);
 assert.equal(budget(589).draws,0);assert.deepEqual(budget(267,2),nearCost);
`);
for(const s of ['Ferris','Market','Pears','Cabbage','Oranges','Fruit bag','Juice','Yogurt','$ 3.00'])assert(labels.includes(s));
if(!review)return;
for(const lib of ['GLTFLoader','SkeletonUtils'])run(read('lib/'+lib+'.js'));
function asset(name){
 const data=JSON.parse(read('models/'+name+'.json'));
 if(data.materials)data.materials=data.materials.map(({name})=>({name}));
 return new Promise((resolve,reject)=>new THREE.GLTFLoader().parse(JSON.stringify(data),'',resolve,reject));
}
ctx.anim=await asset('anim_x');ctx.avatar=await asset('Male_Adult_07');

run(`
 addAnimSource('x',anim,0,null);
 addTemplate('Male_Adult_07',avatar,'player','x',{idle:'idle',walk:'walk',run:'run'});
 player.c=makeChar('Male_Adult_07',{shadow:true});player.c.mixer.setTime(0);
 player.pos.copy(route[0]);updProps(.35,268,337.5);
 const [lower,upper]=d.citrus.map(mesh=>oranges.filter(o=>o.mesh===mesh));
 assert.equal(lower.length,63);
 for(const o of oranges){
  const b=o.body,r=b.shapes[0].radius;
  const onDeck=solids.filter(s=>Math.abs(b.position.y-r-s.center.y-s.shape.halfExtents.y)<.00001&&
   Math.abs(s.center.x-b.position.x)<s.shape.halfExtents.x&&Math.abs(s.center.z-b.position.z)<s.shape.halfExtents.z);
  const touching=oranges.filter(p=>p!==o&&Math.abs(p.body.position.distanceTo(b.position)-r-p.body.shapes[0].radius)<.00001);
  if(o.mesh===d.citrus[0])assert.equal(onDeck.length,1);
  else assert.equal(touching.filter(p=>p.body.position.y<b.position.y).length,4);
  for(const p of oranges)if(p!==o)
   assert(p.body.position.distanceTo(b.position)>r+p.body.shapes[0].radius-.00001);
 }
 function checkFruit(fps){
  const fruit=lower[3],b=fruit.body,was=b.position.clone();
  b.wakeUp();b.applyImpulse(new CV(-.115,0,.025),new CV());
  for(let i=0;i<fps*3;i++){
   const dt=i===3?.14:1/fps;
   physStep(dt);updProps(dt,268,337.5);
   const r=b.shapes[0].radius;
   assert(b.position.x-r>268+3.387-.522-.003,'front fence');
   assert(b.position.y-r>1.044,'no fall through deck');
  }
  assert(was.distanceTo(b.position)>.001);
  const saved=b.position.clone();
  updProps(.35,520,520);assert(!fruit.body);
  updProps(.35,268,337.5);assert(fruit.body&&fruit.body.position.distanceTo(saved)<.0001);
  const instance=new THREE.Matrix4();
  fruit.mesh.getMatrixAt(fruit.idx,instance);
  assert(new V3().setFromMatrixPosition(instance).distanceTo(saved)<.0001);
  assert.equal(PROPS.list.length,oranges.length+3);
 }
 const cartons=PROPS.list.filter(p=>p.t==='receiving-carton');
 const startBoxes=cartons.map(o=>({pos:new CV(o.x,o.y+o.P.off.y,o.z),q:q0.clone()}));
 function resetBox(o,i){
  const b=o.body;
  b.position.copy(startBoxes[i].pos);b.quaternion.copy(startBoxes[i].q);
  b.velocity.setZero();b.angularVelocity.setZero();b.aabbNeedsUpdate=true;b.wakeUp();
 }
 function checkShelf(fps){
  cartons.forEach(resetBox);
  function frame(dt=1/fps,speed=0){
   Handling.unpose();physStep(dt);
   player.c.yaw=player.yaw;player.c.root.position.copy(player.pos);updChar(player.c,speed,dt,true);
   Handling.tick(dt,player,true);updProps(dt,player.pos.x,player.pos.z);
  }
  const wait=s=>{for(let k=0;k<Math.ceil(fps*s);k++)frame();};
  function walk(to){
   const from=player.pos.clone(),count=Math.ceil(fps*.52);
   for(let j=1;j<=count;j++){
    const prev=player.pos.clone();
    player.pos.lerpVectors(from,to,j/count);
    const step={startX:prev.x,startZ:prev.z,dx:player.pos.x-prev.x,dz:player.pos.z-prev.z,dt:1/fps,continuous:true};
    assert(!sweepWalk(player.pos,.36,step,true));
    assert(!collideProps(player.pos,.36,player.pos.y,step));
    frame(1/fps,player.pos.distanceTo(prev)*fps);
   }
  }
  for(const [i,o] of cartons.entries()){
   const b=o.body,u=o.z-337.5,target=2.88+(i?.33:-.33);
   player.pos.copy(at(u,7.635));player.yaw=-Math.PI/2;frame();
   const pick=Handling.interaction(player);
   assert.equal(pick?.label,'PICK UP CARTON');pick.fn();wait(.15);
   Handling.drop();assert(!Handling.held&&o.body===b&&near(b.position.y,.3315,.004));
   pick.fn();wait(1.29);
   assert.equal(Handling.status()?.phase,'hold');
   for(const side of ['Left','Right']){
    const p=player.c.bones[side+'Knuckle'].getWorldPosition(new V3()).sub(b.position);
    assert(near(Math.abs(p.z),.251,.008)&&Math.abs(p.x)<.007);
   }
   walk(at(target,7.4));wait(.34);
   for(let j=1;j<=fps*2;j++){
    player.yaw=-Math.PI/2+Math.PI*j/(fps*2);
    frame(j===fps?.112:1/fps);assert.equal(Handling.held===o,true,'retained through turn');
    for(const side of ['Left','Right']){
     const elbow=player.c.bones[side+'ForeArm'].getWorldPosition(new V3());
     assert(elbow.x<276.125&&elbow.x>274.68);
    }
   }
   walk(at(target,7.69));wait(.32);
   const lower=Handling.interaction(player);
   assert.equal(lower.label,'SET DOWN');lower.fn();lower.fn();wait(1.93);
   assert(!Handling.held&&o.body===b&&!o.held);
   b.updateAABB();
   assert(near(b.aabb.lowerBound.y,.286,.005),'carton on deck '+b.aabb.lowerBound.y);
   assert(b.aabb.upperBound.x<276.656&&b.aabb.lowerBound.x>276.124);
   assert(near(o.node.position.z,337.5+target,.04));
   assert.equal(Handling.interaction(player)?.label,'PICK UP CARTON');
  }
  const saved=cartons.map(o=>o.node.position.clone());
  updProps(.35,500,500);assert(cartons.every(o=>!o.body));
  updProps(.35,268,337.5);assert(cartons.every((o,i)=>o.body&&o.node.position.distanceTo(saved[i])<.001));
  const [packet,box]=cartons.map(o=>o.body);
  const blocker=physBox(box.position.x-.12,box.position.x+.12,.64,.69,box.position.z-.12,box.position.z+.12);
  Handling.interaction(player).fn();
  assert(!Handling.held&&messages.at(-1)==='Clear space to lift');
  physRemove(blocker);
  Handling.interaction(player).fn();wait(.6);assert(Handling.held===cartons[1]);
  Handling.drop();wait(2);
  assert(!Handling.held&&cartons[0].node.position.distanceTo(saved[0])<.001&&packet===cartons[0].body);
  assert.equal(PROPS.list.filter(o=>o.t==='receiving-carton').length,2);
  player.pos.copy(route[0]);
 }
 for(const fps of [24,30,60]){
  checkShelf(fps);checkFruit(fps);
  console.log(fps+' Hz: receiving pair, interrupted grips, orange contacts and streaming');
 }
`);
}
check(false).then(()=>check(true)).catch(e=>{console.error(e);process.exitCode=1;});
