// Exercise the shipped Blender layout with the game's foot, camera and rigid-body queries.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js'),read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const layout=JSON.parse(read('models/scenery/cove-layout.json'));
const cx=vm.createContext({window:{},THREE,layout,assert,console});
const run=src=>vm.runInContext(src,cx);
run(read('lib/cannon.js'));
run(read('js/environment/weather.js'));run(read('js/environment/weather-cover.js'));
run(`const CANNON=window.CANNON,CV=CANNON.Vec3,V3=THREE.Vector3,W=1024,HALF=8,CELL=64,N=16,PHYS_GROUP={world:1};
 const weather=new CoastalWeather(172,12,'clear');
 const PH={mat:{concrete:new CANNON.Material()},w:new CANNON.World({gravity:new CV(0,-9.81,0)})};
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t;
 const PROPS={},CITY_WORKS={fixtures:[]},CITY_MACHINES={washers:[]},CIVIC={cisterns:[]};`);
run(read('js/city-services.js'));
run("const supply=serviceSector(1059,838.8);assert.equal(supply.name,'Southeast');");
run(read('js/places/lighthouse.js'));
run(read('js/places/garden-cottages.js'));
const game=read('js/game.js');
run(game.slice(game.indexOf('function traceBox('),game.indexOf('function rayWorld(')));
run(`prepareCove(layout);
 const {x,z}=COVE,tread=(layout.gallery-layout.door.floor)/layout.steps;
 const stairPoint=i=>{const a=Math.PI+2*Math.PI*i/layout.stepsPerTurn;return new V3(x+1.08*Math.cos(a),0,z-1.08*Math.sin(a));};
 for(const backwards of [false,true]){
  let y=backwards?layout.gallery:layout.door.floor;
  for(let j=0;j<layout.steps*6;j++){
   const i=(backwards?layout.steps*6-1-j:j)/6+.04/6,p=stairPoint(i);
   const h=coveFloorAt(p.x,p.z,y,.02);
   assert(Math.abs(h-y)<=tread+.00003,'Each ascending and descending footfall has a reachable surface at '+i+' / '+y+' → '+h);
   assert.equal(collideCove(p,.36,h),null,'Body clears the stair, bottom and roof at '+i);
   y=h;
  }
  assert(Math.abs(y-(backwards?layout.door.floor+tread:layout.gallery))<.001);
 }
 // Starting on sand, pass the foyer head and finish on the external gallery through the glazed cage's opening.
 let y=.02;
 for(let u=-5.17;u<=-1.02;u+=.07){
  const p=new V3(x+u,y,z-.025);
  y=coveFloorAt(p.x,p.z,y,.02);assert.equal(collideCove(p,.36,y),null,'Free approach through keeper door');
 }
 for(let r=1.02;r<2.13;r+=.035){
  const p=new V3(x-r,layout.gallery,z+.04);
  assert.equal(coveFloorAt(p.x,p.z,p.y,.02),layout.gallery);
  assert.equal(collideCove(p,.36,p.y),null,'An adult fits through the lantern cage doorway');
 }
 for(let i=0;i<120;i++){
  const th=i*2*Math.PI/120,p=new V3(x+2.03*Math.cos(th),layout.gallery,z+2.03*Math.sin(th));
  assert.equal(coveFloorAt(p.x,p.z,p.y,.02),layout.gallery);
  assert.equal(collideCove(p,.36,p.y),null,'Visitor fits around external gallery');
 }
 assert(traceCove(new V3(x-2,7,z),new V3(-2,0,0),0,true)<1,'The ashlar shell blocks the camera');
 assert.equal(traceCove(new V3(x-5,1.55,z),new V3(3.8,0,0),0,true),1,'The open west doorway admits a view');
 const body=coveBody();assert.equal(body.shapes.length,layout.solids.length);
 // Drop a small parcel into the middle of the 49th tread. No neighbouring support is vertically reachable.
 const at=stairPoint(48.51),height=layout.door.floor+tread*49;
 // A single horizontal query must resolve to a different tread on each revolution.
 const stacked=[];
 for(let step=1;step<=layout.steps;step+=layout.stepsPerTurn){
  const previous=layout.door.floor+(step-1)*tread;
  const surface=coveFloorAt(at.x,at.z,previous,.02);
  assert(Math.abs(surface-previous-tread)<.00001,'Wrong stair turn at tread '+step);
  stacked.push(surface);
 }
 console.log('Tread heights at one x,z pair (m)',stacked);
 const ball=new CANNON.Body({mass:1,shape:new CANNON.Box(new CV(.038,.049,.042)),position:new CV(at.x,height+.48,at.z)});
 PH.w.addBody(ball);
 for(let tick=0;tick<230;tick++)PH.w.step(1/90);
 assert(Math.abs(ball.position.y-height-.049)<.008,'Parcel rests on the visible tread height');
 COVE.optic=new THREE.Group();COVE.lit=[new THREE.MeshStandardMaterial()];COVE.lit[0].name='Beacon filament';
 updateCoveBeacon(1);assert(COVE.phase>0&&COVE.lit[0].emissiveIntensity>0);
 const noonGlow=COVE.lit[0].emissiveIntensity;
 weather.hour=23;weather.updateLight();updateCoveBeacon(0);
 assert(COVE.lit[0].emissiveIntensity>noonGlow*4,'The optic brightens as night falls');
 const cover=new WeatherCoverMap();stampCoveRoof(cover);
 assert(cover.heightAt(x,z)>layout.gallery && cover.heightAt(x+5,z)===0,'The lantern room is sheltered and the adjacent sand is exposed');
 const angle=COVE.optic.rotation.y;supply.power=false;updateCoveBeacon(1);
 assert.equal(COVE.optic.rotation.y,angle);assert.equal(COVE.lit[0].emissiveIntensity,0);
 console.log('Climbed and descended',layout.steps,'treads, cleared the complete gallery, landed a parcel at',height.toFixed(3),'m and isolated the beacon circuit.');
`);

// Load the exported node names, pivots, materials and geometry, substituting
// empty textures for image decoding in Node. Exercise the actual panel
// callback on the local review path as well as the ordinary display.
async function checkBeacon(){
 Object.assign(cx,{self:{URL},Blob,ArrayBuffer,TextDecoder,qp:new URLSearchParams(),location:{hostname:'127.0.0.1'}});
 run(read('lib/GLTFLoader.js'));
 run(read('js/buildings/shop-geometry.js'));
 const core=read('js/core.js'),world=read('js/world.js'),phys=read('js/vehicles/phys.js');
 run(core.slice(core.indexOf('const WETCODE='),core.indexOf('function makeWet(')));
 run(world.slice(world.indexOf('const lpt='),world.indexOf('const PASTEL=')));
 run(phys.slice(phys.indexOf('const contactAxes='),phys.indexOf('function sweepRigidContacts(')));
 run(phys.slice(phys.indexOf('function physRemove('),phys.indexOf('function physImpulseRadial(')));
 run(game.slice(game.indexOf('function pushOut('),game.indexOf('function indexStatic(')));
 run(read('js/buildings/access.js').split('function buildAccessibleShell(')[0]);
 const bytes=fs.readFileSync(path.join(__dirname,'../models/scenery/cove-lighthouse.glb'));
 const load=THREE.TextureLoader.prototype.load;
 THREE.TextureLoader.prototype.load=function(src,done){done(new THREE.Texture());};
 try{
  const gltf=await new Promise((resolve,reject)=>new THREE.GLTFLoader().parse(
   bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'',resolve,reject));
  cx.source=gltf.scene;
 }finally{THREE.TextureLoader.prototype.load=load;}
 run(`
 const scene=new THREE.Scene(),STREET={materials:{wornSlab:new THREE.MeshStandardMaterial()},steps:[]},STREET_TERRAIN=new Map();
 const lin=h=>new THREE.Color(h).convertSRGBToLinear(),topQuad=()=>{},toast=()=>{};
 const player={pos:new V3(),car:null},peds=[];
 const groundY=(px,pz,y)=>coveFloorAt(px,pz,y,.02);
 let panel;
 const worksPanel=(x,y,z,label,use,radius)=>{panel={x,y,z,label,use,radius};};
 const originalLoad=THREE.GLTFLoader.prototype.load;
 THREE.GLTFLoader.prototype.load=(path,done)=>{
  assert.equal(path,'models/scenery/cove-lighthouse.glb');done({scene:source.clone()});
 };
 supply.power=true;
 lighthouse();
 assert.equal(COVE.fitting,null);
 assert.equal(COVE.optic.children.length,3);
 assert.equal(COVE.solids.length,layout.solids.length);
 assert(COVE.display.getObjectByName('Frame').children.some(o=>o.material.name==='Beacon filament'));
 assert(!COVE.keeper&&!COVE.door.model);
 ACCESS.doors.length=STREET.steps.length=0;ACCESS.grid.clear();ACCESS.byFloor.clear();
 const ordinaryPanel=panel;
 scene.clear();
 qp.set('beacon','review');location.hostname='example.org';
 assert(!coveBeaconReview());
 location.hostname='127.0.0.1';
 prepareCove(layout);
 lighthouse();
 THREE.GLTFLoader.prototype.load=originalLoad;
 assert(COVE.fitting);
 const renderOf=model=>model.getObjectByName('Frame').children.find(o=>o.material.name==='Keeper house lime render').geometry;
 const lime=renderOf(COVE.display),original=renderOf(source);
 assert.notEqual(lime,original);
 assert.deepEqual(lime.index.array,original.index.array);
 assert.deepEqual(lime.attributes.position.array,original.attributes.position.array);
 let upright=0;
 const {position:pos,normal:Nrm,uv:coords}=lime.attributes;
 for(let j=0;j<lime.index.count;j+=3){
  const [a,b,c]=[0,1,2].map(i=>lime.index.getX(j+i));
  if(Math.abs(Nrm.getY(a))>.01)continue;
  upright++;
  const u=i=>coords.getX(i),v=i=>coords.getY(i);
  const d=Math.abs((u(b)-u(a))*(v(c)-v(a))-(u(c)-u(a))*(v(b)-v(a)));
  const points=[a,b,c].map(i=>new V3().fromBufferAttribute(pos,i));
  const area=new THREE.Triangle(...points).getArea();
  const span=Math.abs(Nrm.getX(a))>.99?7.76:6.90;
  assert(Math.abs(.5*d*span*3.15-area)<.00002,'collapsed keeper wall mapping at '+j);
 }
 assert.equal(upright,72);
 const {pilot,rocker}=COVE.fitting;
 for(const key of ['x','y','z','radius'])assert.equal(panel[key],ordinaryPanel[key]);
 assert.equal(collideCove(new V3(panel.x,panel.y,panel.z),.36,panel.y),null);
 assert.equal(COVE.optic.children.length,1);
 assert.equal(COVE.optic.children[0].name,'Fresnel drum');
 assert(!COVE.display.getObjectByName('Frame').children.some(o=>o.material.name==='Beacon filament'));
 assert.equal(COVE.lit.length,1);
 assert.equal(COVE.solids.length,layout.solids.length+2);
 assert.equal(coveBody().shapes.length,COVE.solids.length);
 const active=on=>{
  assert.equal(pilot.emissiveIntensity>0,on);
  for(const lamp of COVE.lit)assert.equal(lamp.emissiveIntensity>0,on);
 };
 active(true);
 const selected=rocker.rotation.x;
 assert.equal(panel.label(),'SWITCH BEACON OFF');
 panel.use();active(false);
 assert.equal(panel.label(),'SWITCH BEACON ON');
 assert.equal(rocker.rotation.x,-selected);
 const stop=COVE.phase;
 updateCoveBeacon(15);assert.equal(COVE.phase,stop);
 panel.use();active(true);
 updateCoveBeacon(.1);assert.notEqual(COVE.phase,stop);
 supply.power=false;
 const loss=COVE.phase;
 updateCoveBeacon(12);active(false);
 assert.equal(COVE.phase,loss);
 assert.equal(rocker.rotation.x,selected);
 supply.power=true;
 updateCoveBeacon(0);active(true);
 assert.equal(COVE.phase,loss);
 supply.power=false;
 panel.use();active(false);
 supply.power=true;
 updateCoveBeacon(12);active(false);
 assert.equal(COVE.phase,loss);
 panel.use();active(true);
 for(const hz of [24,30,60]){
  const phase=COVE.phase;
  for(let i=0;i<hz;i++)updateCoveBeacon(1/hz);
  assert(Math.abs(COVE.phase-(phase+.51)%(2*Math.PI))<1e-9);
 }
 for(const dt of [0,-1,NaN,Infinity,10000]){updateCoveBeacon(dt);assert(Number.isFinite(COVE.phase));}
 scene.updateMatrixWorld(true);
 const ray=new THREE.Raycaster(new V3(x+2.25,1.362,z+.625),new V3(1,0,0));
 assert.equal(ray.intersectObject(COVE.display,true)[0].object.material,pilot);
 const paddle=rocker.children.find(p=>p.material.name==='Keeper enamel and Bakelite');
 const face=paddle.geometry.attributes.position,tip=new V3();
 for(let i=0;i<=50;i++){
  rocker.rotation.x=-.26+.52*i/50;rocker.updateMatrix();
  for(let j=0;j<face.count;j++){
   tip.fromBufferAttribute(face,j).applyMatrix4(rocker.matrix);
   assert(tip.z>.018&&Math.abs(tip.x+.072)<.042&&Math.abs(tip.y)<.085);
  }
 }
 updateCoveBeacon(0);
 const glass=COVE.fitting.glass;
 const lensShader={...THREE.ShaderLib.standard};
 glass.onBeforeCompile(lensShader);
 assert(lensShader.fragmentShader.includes('gl_FragColor.a+=.48*edge*edge*edge'));
 assert.equal(glass.emissive.getHex(),0);
 for(const [hour,front] of [[startingHour('sunrise',172),'clear'],[23,'clear'],[14,'storm'],[12,'clear']]){
  weather.hour=hour;weather.setFront(front,true);weather.updateLight();
  updateCoveBeacon(.2);
  const intensity=COVE.lit[0].emissiveIntensity;
  assert(intensity>=1.34&&intensity<=4.101);
  for(let cycle=0;cycle<2;cycle++){
   const before=COVE.phase;
   setFeederPower(supply,false);active(false);
   assert.equal(rocker.rotation.x,selected);
   updateCoveBeacon(.37);assert.equal(COVE.phase,before);
   setFeederPower(supply,true);active(true);
   assert.equal(COVE.phase,before);
   panel.use();active(false);assert.equal(rocker.rotation.x,-selected);
   updateCoveBeacon(.8);assert.equal(COVE.phase,before);
   panel.use();active(true);
   updateCoveBeacon(.1);assert(Math.abs(COVE.phase-(before+.051)%(2*Math.PI))<1e-10);
   assert.equal(glass.emissiveIntensity,0);
  }
  console.log('Beacon',hour.toFixed(2),front,'emission',intensity.toFixed(3),pilot.emissiveIntensity.toFixed(3),glass.emissiveIntensity);
 }
 assert(glass.transparent&&!glass.depthWrite&&glass.opacity<.2);
 const drum=COVE.optic.children[0],point=new V3();
 let triangles=0,radius=0;
 for(const part of drum.children){
  const g=part.geometry;
  triangles+=g.index.count/3;
  for(let i=0;i<g.attributes.position.count;i++){
   point.fromBufferAttribute(g.attributes.position,i);
   radius=Math.max(radius,Math.hypot(point.x,point.z));
   assert(point.y>=-.5001&&point.y<=.554);
  }
 }
 assert(radius<COVE.solids.at(-1).lo[0][0]*Math.cos(Math.PI/20));
 assert(triangles<12156);
 for(let i=0;i<layout.steps;i+=.125){
  const p=stairPoint(i+.01);
  assert.equal(collideCove(p,.36,layout.door.floor+(Math.floor(i)+1)*tread),null);
 }
 for(let i=0;i<120;i++){
  const a=i*Math.PI/60;
  const walk=r=>new V3(x+r*Math.cos(a),layout.gallery,z+r*Math.sin(a));
  assert.equal(collideCove(walk(1.08),.36,layout.gallery),null);
  assert(collideCove(walk(.745),.36,layout.gallery));
 }
 const {keeper,door}=COVE;
 const closeto=(a,b,eps=.00001)=>assert(Math.abs(a-b)<eps,a+' vs '+b);
 const drawn=new THREE.Box3().setFromObject(keeper.walk),path=STREET.steps[0];
 for(const axis of ['x','z']){
  closeto(drawn.min[axis],path[axis+'0']);closeto(drawn.max[axis],path[axis+'1']);
 }
 closeto(drawn.max.y,path.y);
 for(const direction of [1,-1])for(const side of [1,-1]){
  let prev=path.y;
  for(let i=0;i<=100;i++){
   const u=(direction===1?i:100-i)*.01,px=x-5.87+2.94*u,pz=z+side*(.67-.58*u);
   const ground=coveFloorAt(px,pz,prev,px<=path.x1?path.y:.02);
   closeto(ground,px<=path.x1?.15:.17);
   assert.equal(collideCove(new V3(px,ground,pz),.36,ground),null);
   prev=ground;
  }
 }
 const rain={rain:1,wetness:1,snowCover:0};
 const catchment=keeper.flow;
 let reference;
 for(const hz of [24,30,60]){
  Object.assign(catchment,{surface:0,edge:0,absorbed:0,received:0});
  for(let i=0;i<8*hz;i++)keeper.advance(1/hz,rain);
  keeper.advance(.37,rain);
  assert(catchment.surface>catchment.edge&&catchment.edge>0&&catchment.absorbed>0);
  closeto(catchment.received,catchment.surface+catchment.edge+catchment.absorbed);
  if(reference)for(const k of Object.keys(reference))closeto(catchment[k],reference[k]);
  reference={...catchment};
  keeper.advance(70,{...rain,rain:0,wetness:0});
  closeto(catchment.received,catchment.absorbed);
 }
 const axes=new V3(),lever=door.model.getObjectByName('Latch spindle');
 const {x:hingeX,z:hingeZ}=door;
 for(let i=0;i<=108;i++){
  door.phase=i/108;syncDoorMesh(door);door.model.updateMatrixWorld(true);
  closeto(lever.rotation.z,.32*Math.sin(Math.PI*Math.min(1,door.phase*5)));
  axes.set(-door.w/2,0,0).applyMatrix4(door.model.matrixWorld);
  closeto(axes.x,hingeX);closeto(axes.z,hingeZ);
  const bounds=new THREE.Box3().setFromObject(lever);
  for(const g of lever.children){
   const attr=g.geometry.attributes.position;
   for(let j=0;j<attr.count;j++){
    axes.fromBufferAttribute(attr,j).applyMatrix4(lever.matrix);
    assert(Math.abs(axes.x)<door.w/2&&Math.abs(axes.z)<door.thickness/2&&axes.y>0&&axes.y<door.h);
   }
  }
  assert(bounds.min.x>x-3.25||bounds.min.z>z-.83&&bounds.max.z<z+.83);
 }
 const visitor={pos:new V3()},noise=()=>{},PoliceDepartment={touch(){}};
 player.pos.set(x-4.48,.17,z);syncDoorRegion(x,z);
 for(const hz of [24,30,60]){
  door.phase=door.target=0;syncDoorMesh(door);
  const enter=doorInteraction(player.pos,1.83);
  assert.equal(enter.label,'OPEN DOOR');enter.fn();
  visitor.pos.set(hingeX+.68,.17,z+.05);peds.push(visitor);
  for(let i=0;i<hz;i++)animateDoorBodies(i===3?.13:1/hz);
  assert(door.phase<.65&&!doorOverlap(door,door.phase,visitor.pos,.30));
  assert(!door.body.velocity.lengthSquared()&&!door.body.angularVelocity.lengthSquared());
  visitor.pos.x+=.14;visitor.pos.z+=.61;
  for(let i=0;i<hz;i++){visitor.pos.z+=1.6/hz;animateDoorBodies(1/hz);}
  peds.length=0;updateDoorMeshes();assert.equal(door.phase,1);
  syncDoorRegion(22,22);assert(!door.body);syncDoorRegion(x,z);
  assert.equal(door.phase,1);assert(door.body);
  closeto(door.body.position.x,door.model.position.x);closeto(door.body.position.z,door.model.position.z);
  player.pos.set(hingeX+.72,.17,z);
  doorInteraction(player.pos,1.83).fn();
  for(let i=0;i<hz;i++)animateDoorBodies(1/hz);
  assert.equal(door.target,1,'close backs off from player');
  player.pos.set(x-4.48,.17,z);
  for(let i=0;i<hz;i++)animateDoorBodies(1/hz);
  doorInteraction(player.pos,1.83).fn();
  for(let i=0;i<hz;i++)animateDoorBodies(1/hz);
  assert.equal(door.phase,0);
 }
 // The existing lantern guard and gallery soffit narrow the final turn.
 for(const [i,r] of [[90.1,.83],[84.1,1.12]]){
  const a=Math.PI+i*Math.PI/12,h=layout.door.floor+Math.ceil(i)*tread;
  const p=new V3(x+r*Math.cos(a),h,z-r*Math.sin(a));
  assert(collideCove(p,.36,h),'guard contact at '+i);
 }
 let footfalls=0;
 for(const r of [.918,1.002,1.084])for(const reverse of [false,true]){
  let current=reverse?layout.gallery:layout.door.floor;
  for(let j=0;j<layout.steps*6;j++){
   const i=reverse?layout.steps-(j+.5)/6:(j+.5)/6,a=Math.PI+i*Math.PI/12;
   const p=new V3(x+r*Math.cos(a),0,z-r*Math.sin(a));
   current=coveFloorAt(p.x,p.z,current,.02);
   closeto(current,layout.door.floor+Math.ceil(i)*tread);
   assert.equal(collideCove(p,.36,current),null,'stair side '+r+' at '+i);
   p.y=current+.013;
   assert.equal(traceCove(p,new V3(0,1.82,0),0,true),1,'headroom at '+i);
   footfalls++;
  }
 }
 let extra=0,draws=0;
 for(const g of [keeper.walk,door.model,scene.getObjectByName('Keeper door stops'),COVE.display.getObjectByName('Newel brackets')]){
  g.traverse(o=>{if(o.isMesh){extra+=o.geometry.index.count/3;draws++;}});
 }
 assert(extra<19000&&draws<=7);
 const checkSurface=m=>{
  const sh={...THREE.ShaderLib.standard,uniforms:{}};
  m.onBeforeCompile(sh);assert(!sh.fragmentShader.includes('undefined'));
  return sh;
 };
 for(const g of COVE.display.getObjectByName('Frame').children){
  if(g.material.customProgramCacheKey().startsWith('keeper-surface-')){
   const sh=checkSurface(g.material);assert(sh.uniforms.keeperWater.value.isVector4);
  }
 }
 checkSurface(keeper.walk.material);checkSurface(door.model.getObjectByName('Salt-worn red boards').material);
 console.log('Keeper trial',{footfalls,draws,triangles:extra});
 console.log('Foyer and optic circuit passed on the shipped model. Rotating triangles',triangles,'swept radius',radius.toFixed(4));
 `);
}
checkBeacon().catch(e=>{console.error(e);process.exitCode=1;});
