// One block of Wharf Street using the real driveway, vehicle, cover and access code.
// The neighbouring districts, HUD, sound, GPU texture loads and residents are absent.
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const THREE=require('../lib/three.min.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const trial=read('js/places/garage-review.js'),page=read('index.html');
assert(page.includes('js/places/garage-review.js')&&page.indexOf('js/places/garage-review.js')<page.indexOf('js/places/repair-yard.js'));
assert(read('js/city-works.js').includes('GarageReview?.step(dt)'));
for(const [hostname,search,active] of [['example.org','?garage=review',false],['localhost','',false],['[::1]','?garage=review',true]]){
 const ctx=vm.createContext({THREE,location:{hostname,search},URLSearchParams});
 vm.runInContext(trial,ctx);assert.equal(!!ctx.GarageReview,active);
}
for(const review of [false,true]){
const location={hostname:'127.0.0.1',search:review?'?garage=review':''};
const ctx=vm.createContext({THREE,window:{},console,assert,location,URLSearchParams,review});
const run=s=>vm.runInContext(s,ctx);
run(read('lib/cannon.js'));
run(read('js/core.js').split('const isMobile')[0].replace('document.getElementById(id)','({})'));
const world=read('js/world.js');
for(const page of ['index.html','workshop.html'])assert(read(page).includes('js/places/repair-yard.js'));
run(world.slice(world.indexOf('function warehouses('),world.indexOf('function buildCargoContainer(')));
run(world.slice(world.indexOf('const blocks='),world.indexOf('function shopDressing')));
run(`
 const CANNON=window.CANNON,STREET={steps:[]},scene=new THREE.Scene(),INTERIORS={emitters:[]};
 const registerPavementField=()=>{},MAT={asphalt:{},sidewalk:{},curb:{}},addGeo=(m,g)=>g.dispose();
 const pbr=(id,size,options)=>new THREE.MeshStandardMaterial(options.extra),REFL={uniforms:{}};
 const inFreightPort=()=>false,inDockYard=()=>false,freightGateAt=()=>false,dockYardGateAt=()=>false;
 const harborWalkingLimit=()=>null,collideCove=()=>null,traceCove=()=>1,collideProps=()=>null;
 const mosaicFloorAt=(x,z,y)=>y,coveFloorAt=(x,z,ref,y)=>y,stampCoveRoof=()=>{};
 const PoliceDepartment={touch(){}};
 for(let i=0;i<N;i++)for(let j=0;j<N;j++)blocks.push({i,j,x0:i*CELL+HALF,x1:(i+1)*CELL-HALF,
  z0:j*CELL+HALF,z1:(j+1)*CELL-HALF,bld:[],residual:[],dist:districtOf(i,j)});
`);
for(const name of ['city-view','environment/weather-cover','vehicles/phys','buildings/access','buildings/building-construction',
 'streets/roads','streets/street-plan','streets/street-surface','city-works','city-services','places/garden-cottages',
 'places/garage-review','places/repair-yard','game'])run(read('js/'+name+'.js'));
run(read('js/vehicles/cargen.js').split('const CARGEO=')[0]);
for(const file of ['vehicles/fleet','places/harbor-supply','vehicles/vehicle-components'])run(read('js/'+file+'.js'));
const core=read('js/core.js'),sky=read('js/environment/atmosphere.js');
run(core.slice(core.indexOf('const WETCODE='),core.indexOf('const PP=')));
run(sky.slice(sky.indexOf('const climateUniforms='),sky.indexOf('let weatherCover=')));
run(`
 const near=(a,b,e=.0002)=>assert(Math.abs(a-b)<e,a+' != '+b);
 const mock=RepairYard.layout.build();
 const triangles=root=>{
  let n=0;
  root.traverse(node=>{
   if(!node.isMesh)return;
   const {attributes:a,index}=node.geometry;
   for(const k of ['position','normal','color','uv']){
    assert.equal(a[k].count,a.position.count);assert(a[k].array.every(Number.isFinite));
   }
   assert(index.array.every(i=>i<a.position.count));n+=index.count/3;
  });
  return n;
 };
 const full=triangles(mock),far=triangles(mock.children[0]);
 let meshes=0;mock.traverse(n=>{if(n.isMesh)meshes++;});
 console.log(review?'Inspection':'Ordinary',full,'triangles,',meshes,'mesh batches');
 const programs=new Set();
 mock.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const m=mesh.material,key=m.customProgramCacheKey();
  if(!key.startsWith('wharf-weather-')||programs.has(key))return;
  const {fragmentShader,vertexShader}=THREE.ShaderLib.standard;
  const shader={fragmentShader,vertexShader,uniforms:{}};
  m.onBeforeCompile(shader);
  assert(shader.vertexShader.includes('vYardP=position'));
  assert(shader.fragmentShader.includes('vec3 p=vYardP'));
  assert(shader.uniforms.yardNoise.value.isDataTexture);
  programs.add(key);
 });
 assert.equal(programs.size,5);
 assert(full<36000&&far<4000&&far<full/6);assert(meshes<=(review?27:25));
 assert.equal(mock.userData.shutter.position.y,0);
 RepairYard.setGate(mock,1);near(mock.userData.shutter.position.y,3.53);
 RepairYard.setPower(mock,false);assert.equal(mock.userData.lamp.emissiveIntensity,0);
 const lot={x0:396,x1:436,z0:972,z1:991},block=blocks[6*N+15];
 assert.equal(block.dist,'docks');assert(!SPECIAL['6,15']);
 assert(!RepairYard.install(blocks[5*N+15],lot));assert(!RepairYard.install(block,{...lot,z1:1012}));
 warehouses(block,lot);assert(RepairYard.install(block,lot));assert.equal(ACCESS.doors.length,2);
 assert.equal(SEED,1378865943);
 const cargo=[],buildCargoContainer=(owner,...args)=>{assert.equal(owner,block);cargo.push(args);};
 containers(397,435,994,1011);
 assert.equal(cargo.length,55);assert.equal(cargo.filter(c=>c[5]).length,11);
 const {gate,exit}=block.repairYard,root=scene.children[0];
 assert.equal(INTERIORS.emitters.length,5);assert.equal(CITY_WORKS.panels.length,1);
 near(gate.ox,413);near(gate.oz,975.39);near(exit.ox,405.5);
 assert(block.bld.every(r=>r.x1>r.x0&&r.z1>r.z0&&r.h>r.y0&&r.x0>=396&&r.x1<=436&&r.z0>=972&&r.z1<=991));
 surveyDriveways();assert(nearDriveway(413,968.2));assert(!nearDriveway(405.5,968.2));
 assert(obstructsStreet(414.765,968.874,'barrel'));assert(!obstructsStreet(408,968.6,'lamp'));
 Object.assign(PAVING,{gutter:{},repair:{},warning:{}});
 buildSidewalk(block);buildCarriageway('ew',15,6);cityTerrainReady=true;indexStatic();
 const weather={wetness:0,snowCover:0},weatherCover=buildWeatherCover();
 near(groundY(413,969),.014+(.15-.014)/2.35);near(groundY(413,972),.15);
 near(groundY(413,982,8),7.64);
 assert(weatherCover.heightAt(413,981)>7.4);
 assert(weatherCover.heightAt(426,976)<1,'missing front roof sheet lets in rain');
 assert(weatherCover.heightAt(431,981)>7,'surviving sheet shelters the old floor');
 noise=()=>{};toast=()=>{};player={pos:new V3(413,.15,974),car:null};physInit();refreshPhysicalWorld(413,974);
 const count=PH.w.bodies.length;
 function height(x,z,from=12){
  const hit=new CANNON.RaycastResult();
  PH.w.raycastClosest(new CV(x,from,z),new CV(x,-.2,z),{skipBackfaces:true},hit);
  assert(hit.hasHit);
  return hit.hitPointWorld.y;
 }
 for(const [x,z] of [[431,981],[425,980],[430.87,984.04],[426,976]]){
  near(RepairYard.roofHeight(block,x,z,10,.15),height(x,z),.003);near(groundY(x,z,10),height(x,z),.003);
  near(groundY(x,z,.15),.15);
 }
 for(const z of [968.14,969.28,970.35,974])near(height(413,z),groundY(413,z));

 function walk(x,z,dx,dz){
  const p=new V3(x+dx,.15,z+dz);
  collideWorld(p,.36,{startX:x,startZ:z,dx,dz,dt:1/30});
  return p;
 }
 function tick(dt){
  GarageReview?.step(dt);physStep(dt);updateDoorMeshes();
  for(const door of [gate,exit]){
   const pose=doorwayPose(door,door.phase),model=door.model;
   near(door.body.position.y,pose.y);near(model.position.y+door.h/2,pose.y);
   near(door.body.position.x,model.position.x);near(door.body.position.z,model.position.z);
   assert(door.phase>=0&&door.phase<=1);
  }
 }
 function wait(fps,seconds=1){for(let i=0;i<fps*seconds;i++)tick(i===6?.17:1/fps);}
 near(walk(413,971,0,15).z,gate.oz-.36-gate.thickness/2);
 assert(walk(428,971,0,15).z<974,'boarded opening is solid');
 assert(walk(438,981,-12,0).x>=435.35,'outer brick wall blocks entry');
 assert(walk(413,981,13,0).x<421,'bench is solid');
 near(walk(410.9,986,0,5).z,975+14.091-.36);
 near(walk(414.2,986,0,5).z,975+14.141-.36);
 for(const x of [410.7,411.9,413,414.1,415.3])near(walk(x,976,0,11.84).z,987.84);
 // The stop stripe at z=987.74 leaves more than one metre of margin to all rear fittings.
 assert(block.bld.filter(r=>r.x0<415.33&&r.x1>410.67&&r.z0>985&&r.y0<2.6).every(r=>r.z0>988.74));

 near(walk(399,970,38,0).x,437);near(walk(399,991.2,38,0).x,437);
 // A missing pane admits a line of sight at the top. The intact panes and
 // the lower edge of the surviving glass still intercept the same line.
 let missing=0,intact=0;
 for(const r of block.bld.filter(p=>p.glass&&p.z1<975)){
  const x=(r.x0+r.x1)*.5;
  const bottom=r.y0+.08,top=r.y0+.72;
  assert(rayWorld(x,972,x,975,bottom,bottom)<1);
  if(r.h-r.y0<.25){near(rayWorld(x,972,x,975,top,top),1);missing++;}
  else{assert(rayWorld(x,972,x,975,top,top)<1);intact++;}
 }
 assert(missing>0&&intact>0);
 assert(rayWorld(413,972,413,981)<1);
 for(const fps of [24,30,60]){
  const action=doorInteraction(player.pos,1.83);assert.equal(action.label,'OPEN DOOR');action.fn();
  wait(fps);near(gate.phase,1);near(walk(413,972,0,12).z,984);near(rayWorld(413,972,413,981),1);
  player.pos.z=gate.oz;doorInteraction(player.pos,1.83).fn();wait(fps,1.5);
  near(gate.phase,1);assert.equal(gate.target,1);
  player.pos.z=974;doorInteraction(player.pos,1.83).fn();wait(fps);near(gate.phase,0);
 }
 player.pos.set(405.5,.15,974);doorInteraction(player.pos,1.83).fn();wait(30);
 near(exit.phase,1);near(walk(405.5,974,0,4).z,978);near(walk(405.5,978,0,-4).z,974);
 player.pos.set(420.7,.15,979.56);
 const lamp=root.children[1].children.find(node=>node.material===root.userData.lamp);
 const action=()=>worksAction(player.pos);
 assert.equal(action().label,'BAY LIGHTS OFF');action().fn();
 assert(INTERIORS.emitters.every(l=>l.display));assert(!root.userData.powered);near(root.userData.selector.rotation.x,Math.PI/2);
 action().fn();assert(root.userData.powered);
 const sector=serviceSector(413,979);sector.power=false;lamp.onBeforeRender();
 near(root.userData.selector.rotation.x,0);assert.equal(action().label,'BAY POWER OFF');assert(!root.userData.powered);action().fn();assert(block.repairYard.switched);
 assert(!worksAction(new V3(422.23,.15,979.56)),'cannot reach through the wall');
 player.pos.set(413,.15,974);doorInteraction(player.pos,1.83).fn();wait(30);
 near(gate.phase,1);sector.power=true;lamp.onBeforeRender();assert(root.userData.powered);
 CityView.collect(player.pos,0);assert(root.children.every(n=>n.visible));assert(gate.model.visible);
 CityView.collect(new V3(413,2,810),0);assert(root.children[0].visible&&!root.children[2].visible);
 refreshPhysicalWorld(40,40);assert(!gate.body&&!exit.body);assert.equal(PH.w.bodies.length,1);
 refreshPhysicalWorld(413,974);CityView.collect(player.pos,2);
 assert.equal(PH.w.bodies.length,count);near(gate.phase,1);near(exit.phase,1);assert(root.children[2].visible);
 assert.equal(INTERIORS.emitters.length,5);
 console.log('Wharf Street shell',far,'triangles, full lot',full,'triangles,',block.bld.length,'collision spans');
`);
// At this survey the post-warehouse seed preserves every stack height, tint and cargo door.
assert.equal(require('node:crypto').createHash('sha256').update(run('JSON.stringify(cargo)')).digest('hex'),
 '94eff61c3c14ac0e3d2db3ef5aeb7b8f99dcaa0575453c3e4267e709456b95c2');
run(`
 // Use actual vehicle suspension on the surveyed street and apron. Enter at
 // an offset and drive back out in reverse across the same wheel surfaces.
 player.pos.set(418,.15,979);
 for(const [fps,type,wetness,offset] of [[24,'sedan',0,.88],[30,'van',1,-.85],[60,'van',0,0]]){
  weather.wetness=wetness;
  const spec=CARSPEC[type];
  const car={type,spec,pos:new V3(413+offset,0,963),vel:new V3(),h:0,speed:5,hp:spec.hp,max:spec.hp,driver:'player'};
  player.car=car;physCarOn(car);
  const drive=(start,finish,speed)=>{
   physCarSet(car,413+offset,start,0,speed);
   for(let i=0;i<fps*5;i++){
    physCarControl(car,Math.sign(speed)*.42,0,false);tick(i===8?.143:1/fps);physCarRead(car);
    assert(car.upY>.94&&car.pos.y<.4&&Number.isFinite(car.speed));
    if((car.pos.z-finish)*speed>=0)return;
   }
   assert.fail(type+' stopped at '+car.pos.z+' before '+finish);
  };
  drive(963,983,5.4);drive(983,965,-5.4);
  assert.equal(PH.hits.length,0,'no chassis strike on gate, apron or posts');
  physCarSet(car,413+offset,gate.oz,0,0);
  car.body.sleep();gate.target=0;wait(fps,1.5);
  assert.equal(gate.target,1);near(gate.phase,1);assert(car.body.position.y<1.1);
  physCarOff(car);player.car=null;
 }
 // A falling maintenance item lands on the workshop roof, whereas a
 // fall through the missing sheets reaches the old engine works floor.
 function drop(x,z,endY){
  const b=physDyn(new CANNON.Sphere(.11),2,x,11,z);
  b.velocity.y=-35;
  for(let i=0;i<80;i++){
   tick(1/30);
   assert(Number.isFinite(b.velocity.y)&&b.position.y>endY-.01);
  }
  near(b.position.y,endY+.11,.02);physRemove(b);
 }
 drop(413,981,7.64);drop(426,976,.15);
 const obstruction=physDyn(new CANNON.Box(new CV(.06,.075,.025)),.75,413,.225,gate.oz);
 obstruction.sleep();gate.target=0;wait(30,1.5);
 assert.equal(gate.target,1);near(gate.phase,1);physRemove(obstruction);
 gate.target=0;wait(30);near(gate.phase,0);
 const fast=physDyn(new CANNON.Box(new CV(.05,.09,.05)),2,413,1,972);
 fast.velocity.z=78;wait(60,.1);assert(fast.position.z<gate.oz-.06);physRemove(fast);
 near(gate.phase,0);assert.equal(PH.w.bodies.length,count);
 console.log('Walks, gate, separate egress, light supply, streaming, sedan and van, wet approach, falls and obstructions passed');
`);
if(review){
 run(`
 const yard=block.repairYard;
 assert.equal(yard.sheets.length,7); // Diagonal brace is solid but never a walkable roof.
 const brace=block.bld.find(r=>r.obb&&!r.normal);
 assert(brace&&brace.walkIgnore);near(brace.obb.p.z,973.8);
 near(walk(426.43,972,0,4).z,973.84-.36);
 near(walk(428,972,0,4).z,973.92-.36);
 const plates=root.children[1].children.find(n=>n.name.endsWith(' · plate'));
 const plateBounds=new THREE.Box3().setFromObject(plates);
 near(plateBounds.min.z,984.28-.67);near(plateBounds.max.z,984.28+.67);
 near(plateBounds.min.x,411.77);near(plateBounds.max.x,414.23);
 near(plateBounds.max.y,.158);
 for(const x of [412.16,413.84])near(height(x,984.28,1),.15);
 const programme=key=>{
  const mesh=root.children[0].children.find(n=>n.name.endsWith(' · '+key));
  const {fragmentShader,vertexShader}=THREE.ShaderLib.standard;
  const shader={fragmentShader,vertexShader,uniforms:{}};mesh.material.onBeforeCompile(shader);
  return shader;
 };
 const brick=programme('brick'),cast=programme('cast');
 assert.equal(cast.uniforms.uWetness,climateUniforms.uWetness);
 assert.equal(cast.uniforms.uWet.value,.5);
 assert.equal(brick.uniforms.sillRain,climateUniforms.uRain);
 assert.equal(brick.uniforms.sillWet,climateUniforms.uWetness);
 assert(brick.fragmentShader.includes('float wet=run*'));
 assert(cast.fragmentShader.includes('float water=texture2D(tyreWater'));
 const map=cast.uniforms.tyreWater.value.image;
 const wet=()=>map.data.reduce((a,b)=>a+b,0);
 const at=(x,z)=>map.data[4*(Math.floor((z-972)*16)*map.width+Math.floor((x-409)*16))];
 const truck=CARSPEC.harborbox;
 assert.equal(truck.L,Math.max(...Object.values(CARSPEC).map(s=>s.L)));
 const vehicle={type:truck.type,spec:truck,pos:new V3(413,.15,973),vel:new V3(),h:0,speed:0,hp:truck.hp,max:truck.hp,driver:'player'};
 player.pos.set(413,.15,974);
 assert.equal(yard.signal,'align');assert.equal(INTERIORS.emitters[0].reach,5.86);
 for(const fraction of [0,.25,.5,.75,1]){
  gate.phase=fraction;syncDoorMesh(gate);
  const box=new THREE.Box3().setFromObject(gate.model);
  near(box.min.y,.15+fraction*3.53);near(box.max.y,box.min.y+3.4);
  assert(box.min.z>=gate.oz-gate.thickness/2-.0001&&box.max.z<=gate.oz+gate.thickness/2+.0001);
 }
 gate.phase=0;gate.target=1;wait(30);near(gate.phase,1);near(INTERIORS.emitters[0].reach,8);
 GarageReview.step(33); // Let the previous wet van pass dry before the stationary check.
 player.car=vehicle;physCarOn(vehicle);
 weather.wetness=1;wait(30);assert.equal(wet(),0,'stationary wheels stay clean');
 for(const [fps,offset,rain] of [[24,-.11,0],[30,.11,1],[60,0,1]]){
  const x=413+offset;
  weather.wetness=rain;
  physCarSet(vehicle,x,963,0,3.6);
  let margin=Infinity;
  function pedal(throttle,steer=0,stall=false){
   physCarControl(vehicle,throttle,steer,false);tick(stall?.14:1/fps);physCarRead(vehicle);
   assert(vehicle.upY>.98&&Number.isFinite(vehicle.speed));
   vehicle.body.updateAABB();
   const box=vehicle.body.aabb;
   if(box.lowerBound.z<=975.54&&box.upperBound.z>=975){
    margin=Math.min(margin,.15+3.407-box.upperBound.y);
   }
  }
  const previous=wet();
  for(let i=0;i<fps*9&&vehicle.pos.z<981.58;i++)pedal(vehicle.speed<3.55?.5:.07,0,i===fps*3);
  for(let i=0;i<fps*2&&vehicle.speed>.13;i++)pedal(-1);
  for(let i=0;i<fps/2;i++)pedal(0);
  const parkedZ=vehicle.pos.z;
  assert.equal(yard.signal,'stop');assert(Math.abs(vehicle.speed)<.15);
  assert(Math.abs(vehicle.pos.z+truck.wb-984.28)<.67);
  if(rain){
   assert(wet()>previous);
   for(const side of [-.94,.94]){
    assert(at(x+side,974)>0&&at(x+side,976)>0,'wet path straddles drain and threshold');
    assert.equal(at(x+side,982),0,'tyres dry before reaching plates');
   }
  }else assert.equal(wet(),0);
  sector.power=false;tick(1/fps);assert.equal(yard.signal,'off');near(root.userData.signal.emissiveIntensity,0);
  sector.power=true;tick(1/fps);assert.equal(yard.signal,'stop');
  for(let i=0;i<fps*14&&vehicle.pos.z>965;i++)pedal(-1,vehicle.pos.z<971?.11:0);
  console.log(fps,'Hz truck parked z',parkedZ.toFixed(3),'round trip header margin',margin.toFixed(3),'m');
  assert(vehicle.pos.z<=965);assert.equal(yard.signal,'align');
  assert(margin>.20&&margin<.34);assert.equal(PH.hits.length,0);
 }
 physCarSet(vehicle,413.51,982.36,0);
 physCarControl(vehicle,0,0,false);wait(60);assert.equal(yard.signal,'align','misaligned front axle');
 // Leave the loaded truck on the plates, walk beyond physics range,
 // then return to a sleeping chassis whose ray hits have been cleared.
 physCarSet(vehicle,413,982.36,0);
 vehicle.driver=null;player.car=null;cars.push(vehicle);
 wait(60,3);physCarRead(vehicle);tick(1/60);assert.equal(yard.signal,'stop');
 player.pos.set(40,.15,40);physLOD();assert(!vehicle.phys);
 refreshPhysicalWorld(40,40);GarageReview.step(1);assert.equal(yard.signal,'stop');
 player.pos.set(420.7,.15,979.56);refreshPhysicalWorld(413,974);physLOD();wait(30);
 assert(vehicle.phys);assert.equal(yard.signal,'stop');
 action().fn();assert.equal(yard.signal,'off');action().fn();assert.equal(yard.signal,'stop');
 cars.pop();
 physCarOff(vehicle);player.car=null;refreshPhysicalWorld(40,40);GarageReview.step(33);
 assert.equal(wet(),0);refreshPhysicalWorld(413,974);
 assert.equal(yard.signal,'align');assert.equal(PH.w.bodies.length,count);
 `);
}
}
