// The review server injects the book's template immediately before the district
// loader. Assemble its two blocks with the game's street, ground, service and
// collision paths. Omit buildings, scenery, dashboard, audio and GPU rendering.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const core=read('js/core.js');
const page=read('index.html'),main=read('js/main.js'),book=read('verve-plan.html');
const anchor='<script src="js/ui/district-test.js"></script>';
const template=book.match(/<template id="verve-preview">([\s\S]+?)<\/template>/)[1];
assert.equal(page.split(anchor).length,2);
assert(!page.includes('js/streets/verve/'),'review must not ship in ordinary play');
const scripts=Array.from(page.replace(anchor,template+anchor).matchAll(/<script src="js\/(.+?)\.js"><\/script>/g),m=>m[1]);
const shared=new Set(('environment/weather environment/weather-cover environment/microclimate ui/district-test city-view '+
 'vehicles/phys vehicles/cargen vehicles/fleet vehicles/vehicle-components places/harbor places/freight streets/streets '+
 'buildings/access buildings/building-construction buildings/suite-interiors buildings/domestic-fittings '+
 'streets/roads streets/street-plan streets/street-surface streets/street-signals streets/city-traffic city-works city-services '+
 'scenery/city-fixtures scenery/civic-fittings scenery/city-vegetation places/garden-cottages places/harbor-supply places/lighthouse environment/coast game').split(' '));
function slice(s,start,end){
 const i=s.indexOf(start),j=s.indexOf(end,i);
 assert(i>=0&&j>i,start);
 return s.slice(i,j);
}
const near=(actual,expected,label,eps=.001)=>assert(Math.abs(actual-expected)<=eps,label+' '+actual+' vs '+expected);
const noop=()=>{};
async function assemble(revision){
 const g=vm.createContext({
  window:{},THREE,scene:new THREE.Scene(),console,GL2:true,document:{getElementById:()=>null},
  qp:new URLSearchParams({district:'verve',revision,activity:['survey','street','ground'].includes(revision)?'quiet':'busy',q:'0'}),
  lin:c=>new THREE.Color(c).convertSRGBToLinear(),
  makeWet:m=>m,QUALITY:{level:0},CAST:{},places:[],blocks:[],STATIC:[],LAMPS:[],PROPSPOTS:[],TREES:[],PALMS:[],
  ATLAS:{mat:{map:{}}},MAT:{},$:()=>({style:{},classList:{add(){}}}),setTimeout:f=>f(),
  PoliceDepartment:{touch:noop},fittings:[]
 });
 const run=(source,filename='fixture')=>vm.runInContext(source,g,{filename});
 run(read('lib/cannon.js'),'cannon.js');
 run('const CANNON=window.CANNON;');
 for(const name of scripts){
  if(shared.has(name)||name.startsWith('streets/verve/'))run(read('js/'+name+'.js'),name);
  if(name==='core'){
   run('let weather=new CoastalWeather(179,12,"clear",()=>.5);const weatherCover=new WeatherCoverMap(),buckets=new Map();');
   run(slice(core,'const rnd=','const isMobile=')+core.slice(core.indexOf('function addGeo(')));
  }
  if(name==='world'){
   const world=read('js/world.js');
   run(slice(world,'function districtOf(','const SIDEANG=')+slice(world,'function streetProps(','function beach('));
  }
 }
 run(slice(main,'async function buildCityRest','const startTime=')+
  slice(main,'const STREET_START=','function makePlayerChar(')+slice(main,'function nearestCar(','function canReachPlace(')+
  slice(main,'function carDoorSpot(','function serviceCar(')+slice(main,'function toggleCar(','function knockPlayer('));
 for(const name of ('initAwnings initSigns initStreetMaterials initInteriors initWorksMaterials initRetailFascias '+
  'initShopArchitecture plainBox setSurfaceRepeat streetDetails planUpperRooms installFireEscapes '+
  'finishBuildingProxies setLoad finishCityDetail topQuad plantTrees cyl initializeDoorMeshes '+
  'collideProps updProps setCarLights toast reportVehicleEntry crime beep').split(' '))g[name]=noop;
 for(const key of ['asphalt','sidewalk','curb','metal','darkMetal','grass'])g.MAT[key]=new THREE.MeshStandardMaterial();
 g.MAT.fac={brick_tan:new THREE.MeshStandardMaterial({vertexColors:true}),
  panels:new THREE.MeshStandardMaterial({vertexColors:true})};
 g.TLD={load(src){assert(fs.existsSync(path.join(__dirname,'..',src)),src);return new THREE.Texture();}};
 g.buildWorksBlock=()=>false;g.buildAuthoredBlock=()=>true;
 g.makeStreetSigns=()=>new THREE.MeshStandardMaterial();
 g.pedestrianAtlas=()=>new THREE.Texture();g.signFace=noop;
 g.pbr=()=>new THREE.MeshStandardMaterial();
 g.cvs=(width,height)=>[{width,height},new Proxy({},{get:()=>noop})];
 g.ctex=()=>new THREE.Texture();
 g.registerStreetFitting=(...args)=>g.fittings.push(args);
 g.carPlateMat=()=>new THREE.MeshStandardMaterial();
 g.carSeamTex=g.carBeamTex=g.tailSpillTexture=()=>new THREE.Texture({height:1});
 await g.buildCityRest([],g.DistrictTest);
 assert.equal(!!g.scene.getObjectByName('Facing blocks'),revision!=='survey','review horizon in '+revision);
 run(`
  physInit();installWorksPhysics();indexStatic();
  const start=DistrictTest.start;
  player={pos:new V3(start.x,groundY(start.x,start.z,.17),start.z),car:null,c:{root:new THREE.Group()}};
  refreshPhysicalWorld(start.x,start.z);
  DistrictTest.seed();scene.updateMatrixWorld(true);
  Object.assign(globalThis,{player,cars,peds,PH,PHYS_GROUP,STREETS_PHYS,CITY_WORKS,CITY_MACHINES,weather,
   setClock:j=>{time=signalGroup(4,j)*6+34;},advanceClock:dt=>{time+=dt;}});
 `);
 return g;
}
const down=(x,z)=>new THREE.Raycaster(new THREE.Vector3(x,1,z),new THREE.Vector3(0,-1,0));
function hit(g,x,z){
 const C=g.window.CANNON,h=new C.RaycastResult();
 g.PH.w.raycastClosest(new C.Vec3(x,1,z),new C.Vec3(x,-9,z),
  {skipBackfaces:true,collisionFilterMask:g.PHYS_GROUP.world},h);
 assert(h.hasHit,'missing support at '+[x,z]);
 return h.hitPointWorld.y;
}
function topology(g){
 const {VerveSite:s,VerveWorksPlan:p,DistrictTest:d}=g;
 assert.equal(d.count,2);
 assert.equal(d.lots().length,2);
 assert(d.lots().every(b=>b.j===5&&(b.i===3||b.i===4)));
 const old=g.scene.children.filter(o=>o.material===g.MAT.asphalt);
 assert(old.length>0);
 assert(down(253.5,327.9).intersectObjects(old).length,'approach pavement missing');
 const stamps=[];
 g.CoastalGround.stampDrains({stampDrain(x,z){if(p.surface(x,z)!==null)stamps.push([x,z]);}});
 assert.deepEqual(stamps.sort(),Array.from(p.drains,d=>[d.x,d.z]).sort());
 assert(!g.fittings.some(([,x,,z])=>p.surface(x,z)!==null),'legacy ironwork overlaps the site');
 // A lower, invisible foundation can coexist with a valid first hit. Check
 // every candidate, including bodies left over after a region change.
 const C=g.window.CANNON,owners=new Map();
 for(const [tile,body] of g.STREETS_PHYS.bodies)owners.set(body,tile);
 for(const x of [251.8,253.1,256.1,258.5])for(const z of [328.01,339.78,351.251,356,375.99]){
  assert.equal(down(x,z).intersectObjects(old).length,0,'old asphalt at '+[x,z]);
  g.PH.w.raycastAll(new C.Vec3(x,1,z),new C.Vec3(x,-9,z),{skipBackfaces:true},h=>{
   assert(owners.get(h.body)?.verve,'old ground under '+[x,z]);
  });
 }
 stream(g);
 assert.throws(()=>s.start(),/already/);
}
function stream(g){
 const d=g.DistrictTest,before=g.PH.w.bodies.length;
 g.refreshPhysicalWorld(850,850);
 assert(!Array.from(g.STREETS_PHYS.bodies.keys()).some(t=>t.verve));
 g.refreshPhysicalWorld(d.start.x,d.start.z);
 assert.equal(g.PH.w.bodies.length,before);
 assert(!g.PH.w.bodies.includes(g.PH.ground));
}
function surface(g){
 const {VerveWorksPlan:p}=g,meshes=[];
 for(const child of g.scene.children)if(!child.userData.vehicleCoordinates)
  child.traverseVisible(o=>{if(o.isMesh)meshes.push(o);});
 function sample(x,z,y,appearance=y){
  near(g.groundY(x,z,.15),y,'walk '+[x,z]);
  near(hit(g,x,z),y,'wheel '+[x,z]);
  const seen=down(x,z).intersectObjects(meshes,false);
  assert(seen.length,'missing mesh at '+[x,z]);
  near(seen[0].point.y,appearance,'visible '+[x,z]);
 }
 for(const x of [253.5,256,258.5]){
  for(const z of [327.998,376.002])sample(x,z,0,-.009);
  for(const z of [328.002,336.66,341.91,351.249,351.251,362.1,367.91,375.998])sample(x,z,p.surface(x,z));
 }
 for(const {x,z} of [p.cover,...p.drains])sample(x,z,p.surface(x,z));
 for(const m of p.markings){
  const x=(m.x0+m.x1)/2,z=(m.z0+m.z1)/2,y=p.surface(x,z);
  sample(x,z,y,y+m.thickness);
 }
 for(const x of [247.9,247.98,264.02,264.1])sample(x,352,.15);
}
function walk(g,x,z,X,Z,hz){
 const p=g.player.pos.set(x,g.groundY(x,z),z),n=Math.ceil(Math.hypot(X-x,Z-z)/2*hz);
 for(let i=1;i<=n;){
  const k=Math.min(n,i+(i===hz?Math.ceil(.135*hz):0));
  const motion={startX:p.x,startZ:p.z};
  p.x=x+(X-x)*k/n;p.z=z+(Z-z)*k/n;
  assert(!g.collideWorld(p,.36,motion),'obstruction at '+[p.x,p.z]);
  p.y=g.groundY(p.x,p.z,p.y);
  if(i%5===1||k===n)near(hit(g,p.x,p.z),p.y,'foot support '+[p.x,p.z]);
  i=k+1;
 }
}
let contacts=0;
function drive(g,hz,dir){
 const c=g.player.car,s=g.VerveSite;
 const x=dir===1?253.9:258.5,z=dir===1?323:381;
 g.physCarSet(c,x,z,dir===1?0:Math.PI,11);
 g.physCarControl(c,.11,0,false);
 const lid=new Set();
 if(dir===1){
  g.caseCamera={enabled:false};
  for(const id of ['coffee-grip','coffee-above','coffee-thumb','coffee-aisle']){
   const shot=g.VerveReview.select(id,()=>assert.fail('customer moved'));
   assert(shot.operatorVisible&&shot.id===id);
   assert(shot.eye.every(Number.isFinite)&&shot.aim.every(Number.isFinite)&&shot.fov>=20);
   assert.throws(()=>g.VerveReview.select(id,noop,{to:'east-walk',seconds:2}));
  }
  const survey=g.VerveReview.select('cover-pass',()=>assert.fail('tripod teleported driver'));
  assert(survey.operatorVisible&&survey.id==='cover-pass');
 }
 for(let n=0;n<hz*7&&dir*(c.pos.z-z)<57;n++){
  const dt=n===hz?.135:1/hz;
  g.physStep(dt);g.physCarRead(c);
  assert(c.upY>.98&&Math.abs(c.pos.x-x)<.5&&c.speed>8&&c.speed<12);
  if(dir===1){
   g.syncCarMesh(c);g.advanceClock(dt);s.readPass();
  }
  const wheels=s.report().wheels;
  assert.equal(wheels.length,4);
  for(const w of wheels){
   assert(w.touching,'lost wheel '+w.wheel+' at '+c.pos.z);
   near(w.error,0,'wheel vs foot '+[w.x,w.z]);
   const wet=Math.max(g.weather.wetness,s.sample(w.x,w.z)?.wetness||0);
   const traction=w.material==='concrete'?.92-.15*wet:.88-.20*wet;
   near(w.slip,(w.wheel<2?c.spec.gripF:c.spec.gripR)*traction,'grip',1e-6);
   if(w.material==='concrete')lid.add(w.wheel);
   contacts++;
  }
 }
 assert(dir*(c.pos.z-z)>=57,'failed to clear the opposite tie-in');
 if(dir===1){
  assert.equal(lid.size,2,'front and rear must cross the cover');
  const r=s.report().pass;
  assert.equal(r.mode,'car');assert(r.touched>1&&r.seen.filter(v=>v>0).length===2);
  assert(r.minSill>0&&r.nearestGap<0&&r.minZ<329&&r.maxZ>375&&r.sampleErrors===0,JSON.stringify(r));
  s.endPass();assert.equal(s.report().pass,null);
 }
}
function turn(g,hz,dir){
 const c=g.player.car,j=dir===1?5:6;
 const ai=c.ai={a:[4-dir,j],b:[4,j]},m=ai.movement=g.planMovement(ai,[4,j+dir]);
 g.physCarSet(c,m.x-m.dx*32,m.z+m.dx*m.u,Math.atan2(m.dx,m.dz),8);
 g.physCarControl(c,0,0,false);c.driver='ai';c.driverPace=1;c.clearing=null;
 g.setClock(j);
 for(let n=0;n<hz*16&&c.ai.movement===m;n++){
  const dt=n===hz?.135:1/hz;
  g.aiTraffic(c,dt);g.physStep(dt);g.physCarRead(c);
  g.advanceClock(dt);
  for(const w of g.VerveSite.report().wheels){
   assert(w.touching,'lost support turning at '+j);
   near(w.error,0,'turn support');contacts++;
  }
 }
 assert(c.ai.b[0]===4&&c.ai.b[1]===j+dir);
 assert(Math.abs(c.pos.x-(256-dir*2.5))<1,'missed receiving lane');
 c.ai=c.clearing=null;c.driver='player';
}
function gutter(g,hz,dir){
 const c=g.player.car,x=dir===1?249.1:262.9,z=dir===1?359:349;
 const d=g.VerveWorksPlan.drains.find(r=>Math.abs(r.x-x)<1);
 // The tyre spans gaps between bars. An isolated ray still passes through.
 const C=g.window.CANNON,h=new C.RaycastResult();
 g.PH.w.raycastClosest(new C.Vec3(d.x+.083,1,d.z+.089),new C.Vec3(d.x+.083,-.08,d.z+.089),{},h);
 assert(!h.hasHit,'grate slot filled');
 g.physCarSet(c,x,z,dir===1?0:Math.PI,3);g.physCarControl(c,.15,0,false);
 const mounts=c.veh.wheelInfos.map(w=>w.chassisConnectionPointLocal.clone());
 let bridged=false;
 for(let n=0;n<4*hz&&dir*(c.pos.z-z)<9.75;n++){
  g.physStep(n===hz?.135:1/hz);g.physCarRead(c);
  for(const w of g.VerveSite.report().wheels){
   assert(w.touching,d.id+' lost tyre '+w.wheel+' at '+c.pos.z);
   if(Math.abs(w.x-d.x)<.16&&Math.abs(w.z-d.z)<.4){
    const wheel=c.veh.wheelInfos[w.wheel],p=wheel.chassisConnectionPointWorld,v=wheel.directionWorld;
    const offset=Math.abs(w.z-(p.z-p.y*v.z/v.y));
    assert(offset<=d.grate.pitch/2+1e-6,'sample outside tread');
    if(offset>.001){
     bridged=true;
     assert.equal(w.material,'concrete');
     assert(wheel.raycastResult.hitNormalWorld.y>.999);
     near(hit(g,w.x,w.z),w.y,'actual bar at tyre contact');
    }
   }
   near(w.error,0,'grate support');contacts++;
  }
 }
 assert(bridged,d.id+' did not bridge an open slot');
 for(const [i,w] of c.veh.wheelInfos.entries())assert.deepEqual(w.chassisConnectionPointLocal,mounts[i]);
}
function transfer(g,x,z){
 const c=g.player.car;
 g.physCarSet(c,x,z,0);
 g.physCarControl(c,0,0,false);
 for(let i=0;i<12;i++)g.physStep(1/30);
 g.physCarRead(c);g.toggleCar();
 assert.equal(g.player.car,null);
 const at=g.player.pos;
 near(at.y,hit(g,at.x,at.z),'exit height');
 g.toggleCar();assert.equal(g.player.car,c);
}
function brake(g,hz){
 const c=g.player.car;
 g.physCarSet(c,253.5,344,0,13);g.physCarControl(c,-1,0,false);
 for(let i=0;i<3*hz;i++){
  g.physStep(i===hz?.135:1/hz);g.physCarRead(c);
  if(Math.abs(c.speed)<.2)break;
 }
 assert(Math.abs(c.speed)<.2&&c.pos.z>344&&c.pos.z<357);
 return c.pos.z-344;
}
async function survey(){
 const g=await assemble('survey');
 assert.equal(g.VerveSite,null);
 assert.equal(g.DistrictTest.count,2);
 assert(g.fittings.some(([type,x,,z])=>type==='municipal-cover'&&Math.hypot(x-253.1,z-356)<.001));
 assert(g.scene.children.some(m=>m.material===g.MAT.asphalt&&down(253.1,356).intersectObject(m).length));
 near(hit(g,253.1,356),g.groundY(253.1,356),'survey support');
}
async function ground(){
 const g=await assemble('ground'),s=g.VerveSite,a=s.ground,c=a.clay.grid;
 assert(!s.closed&&a&&c.nx===100&&c.nz===40);
 const p=g.player.pos;
 near(p.x,250.5,'work stance x');near(p.z,349.2,'work stance z');
 topology(g);
 const center=()=>a.clay.target(p,0);
 const target=center();
 assert(target&&target.depth>.09&&target.pileX>target.x);
 const {x,z,pileX,pileZ}=target;
 const soil=a.mesh;
 let tested=0;
 function check(x,z){
  const y=c.height(x,z);
  near(g.builtStreetHeight(x,z),y,'sole '+[x,z],.0001);
  near(g.groundY(x,z,y),y,'world '+[x,z],.0001);
  near(hit(g,x,z),y,'physical '+[x,z],.0001);
  const h=down(x,z).intersectObject(soil)[0];
  assert(h,'no mud triangle at '+[x,z]);near(h.point.y,y,'visual '+[x,z],.0001);
  for(const receiver of s.roadMeshes()){
   assert.equal(down(x,z).intersectObject(receiver).length,0,'buried asphalt');
  }
  tested++;
 }
 check(x,z);check(pileX,pileZ);
 for(let i=4;i<c.nx;i+=4)for(let j=1;j<c.nz;j++){
  const X=c.box.x0+i*c.spacing,Z=c.box.z1-j*c.spacing;
  near(hit(g,X,Z),c.height(X,Z),'exact grid ray '+[i,j],.000002);
 }
 assert.equal(a.clay.cut({...target,depth:NaN}),null);
 for(let i=0;i<3;i++){
  const t=center(),before=a.height(x,z);
  assert(t);
  const mass=a.clay.cut(t);
  assert(mass&&mass.kg>1&&mass.kg<14);
  assert(a.height(x,z)<before-.07);
  assert.equal(a.clay.cut(t),null);
  near(a.clay.report().balanceL,0,'in transit',.00001);
  const pile=a.height(pileX,pileZ);
  near(a.clay.tip(),mass.volume,'received',.000001);
  assert(a.height(pileX,pileZ)>pile);
  near(a.clay.report().balanceL,0,'mound',.00001);
  for(let k=0;k<68;k++)check(x-.175+.35*(k%9)/8+.00087,z-.175+.35*((k*7)%13)/12+.00084);
  for(let k=0;k<24;k++)check(pileX-.21+.42*k/24,pileZ-.093+.19*((k*7)%13)/13);
 }
 const built=a.clay.report();assert(built.holeM>.26&&built.moundM>.11);
 assert.equal(a.clay.tip(),0);assert.equal(center(),null);
 const body=c.body;stream(g);assert.notEqual(c.body,body);
 check(x,z);check(pileX,pileZ);
 near(a.clay.report().holeM,built.holeM,'streamed depth');
 assert(c.height(250.7,350.501)===null);
 for(const [x,z] of [[249.5,350],[252,350],[250.7,349.5],[251,350.5]]){
  near(c.height(x,z),g.VerveWorksPlan.surface(x,z),'bonded edge');
 }
 assert(a.bed.sample(x,z).mud>.7);
 for(const hz of [24,30,60]){
  walk(g,248.8,350,252.6,350,hz);
  const ball=g.physDyn(new g.window.CANNON.Sphere(.033),.12,x,c.height(x,z)+.21,z);
  for(let k=0;k<hz*2;k++)g.physStep(1/hz);
  assert(Math.abs(ball.position.y-(c.height(ball.position.x,ball.position.z)+.033))<.009,'loose body');
  assert(ball.position.y<target.y-.09,'sphere did not enter depression');
  g.physRemove(ball);
 }
 a.reset();near(a.clay.report().holeM,0,'reset');
 const fresh=c.height(251.4,350.1);
 a.bed.print({x:251.4,z:350.1,yaw:0,pressure:.91,amount:0,side:1,kind:'shoe'});
 c.flush();
 assert(c.height(251.4,350.1)<fresh-.005);
 check(251.4,350.1);
 assert(a.bed.sample(252.1,350).mud===0);
 const wet=a.clay.humidity.value;const samples=[];
 for(const hz of [24,30,60]){
  a.reset();for(let k=0;k<hz*180;k++)a.clay.weatherStep(1/hz,{rain:0,direct:1});
  samples.push(a.clay.humidity.value);
 }
 near(samples[0],samples[2],'drying',1e-8);assert(samples[2]<wet);
 a.clay.weatherStep(80,{rain:1,direct:0});assert(a.clay.humidity.value>wet);
 const w={suspensionForce:3800},contact={x:251.5,z:350.1,y:a.height(251.5,350.1)};
 const response=a.wheel(w,contact);
 assert(response&&response.traction<.6&&response.resistance>.43);
 c.flush();assert(a.height(contact.x,contact.z)<contact.y-.01);
 assert(a.pace(contact)<.8);
 // A fracture replaces the exact original support, including at joints.
 const road=a.road,baseBodies=g.PH.w.bodies.length,plan=g.VerveWorksPlan;
 const {x:cx,z:cz}=g.VerveFracture.route,top=plan.surface(cx,cz);
 const initial=road.tiles.map(p=>[p.mesh.geometry,g.STREETS_PHYS.bodies.get(p.tile)]);
 const sampleRoad=(x,z)=>{
  const datum=road.height(x,z);assert(Number.isFinite(datum));
  near(g.builtStreetHeight(x,z),datum,'walking height',.00003);
  near(hit(g,x,z),datum,'direct ray',.000003);
  const hits=down(x,z).intersectObjects(road.tiles.map(t=>t.mesh),false);
  assert(hits.length);near(hits[0].point.y,datum,'visible height',.00015);
  for(const h of hits)near(h.point.y,datum,'intact face left behind',.00015);
 };
 assert(!a.impact(cx,top+7,cz));
 assert(!a.impact(NaN,0,cz));
 assert(!a.impact(250.5,0,350));
 assert(!a.impact(plan.cover.x,plan.cover.y,plan.cover.z));
 assert(!a.impact(244,0,350));
 assert.throws(()=>s.supervise({action:'impact',delay:-1}));
 // Water, manhole, repair bed and cross street each keep their own support.
 for(const [X,Z] of [[253.3,329.4],[258.6,341.42],[257.01,350.12],[253.2,360.3],[253.6,366.9],[260.4,372.3]])
  sampleRoad(X,Z);
 s.supervise({action:'impact',delay:.2});
 for(let n=0;n<5;n++)s.step(1/30);
 assert.equal(road.report().count,0);near(hit(g,cx,cz),top,'intact pending panel');
 s.step(1/30);
 assert.equal(road.report().count,1);
 assert.equal(road.report().panels,2);
 assert.equal(g.PH.w.bodies.length,baseBodies+6);
 assert(top-road.height(cx,cz)>.115);
 const d=road.report().last;
 assert(d.netRemovedL>40&&d.deepest<.32&&d.changed>300);
 let surfaceSamples=0;
 for(let k=0;k<40;k++)for(let j=0;j<45;j++){
  const x=cx-.9673+k*.049,z=cz-1.12+j*.05;
  sampleRoad(x,z);surfaceSamples++;
 }
 for(const q of road.tiles.filter(x=>x.active)){
  assert(q.tile.buildFieldBody);
  assert.equal(g.STREETS_PHYS.bodies.get(q.tile),q.grid.body);
  assert(!initial[road.tiles.indexOf(q)][1].world);
  assert(q.grid.geo.drawRange.count<q.grid.geo.index.count);
 }
 for(const hz of [24,30,60])walk(g,257.1,355.52,259.5,355.52,hz);
 for(let n=0;n<183;n++){const dt=n===38?.13:1/60;g.physStep(dt);s.step(dt);}
 assert.equal(road.report().plates.length,6);
 for(const piece of road.report().plates){
  assert(Number.isFinite(piece.gap)&&piece.gap>-.009&&piece.speed<.43);
 }
 assert(road.root.getObjectByName('Verve road / bonded fragments and hairlines'));
 const damaged=road.height(cx,cz);stream(g);near(hit(g,cx,cz),damaged,'retained damage');
 const v=road.tiles.find(o=>o.active).grid.revision;
 assert(road.impact(cx,damaged,cz));s.step(.025);
 assert(road.height(cx,cz)<damaged&&road.report().count===2);
 assert(road.tiles.find(o=>o.active).grid.revision>v);
 s.supervise({action:'reset-ground'});
 assert.equal(g.PH.w.bodies.length,baseBodies);assert.equal(road.report().plates.length,0);
 assert.equal(road.report().count,0);near(hit(g,cx,cz),top,'road restored');
 for(const [i,node] of road.tiles.entries()){
  assert.equal(node.mesh.geometry,initial[i][0]);assert(!node.tile.buildFieldBody);
 }
 for(const [X,Z] of [[251.2,342.1],[256,349.5],[260.1,362.36],[258.4,368]]){
  const before=plan.surface(X,Z);
  assert(road.impact(X,before,Z));s.step(.04);
  for(let u=-5;u<=5;u++)for(let v=-5;v<=5;v++){
   sampleRoad(X+.106*u+.00097,Z+.099*v+.00137);surfaceSamples++;
  }
  a.reset();near(hit(g,X,Z),before,'grade restored');
 }
 // The review scene must connect the same clay store to the runoff and
 // contact models, without applying the standalone weather update again.
 vm.runInContext('weather=new CoastalWeather(179,12,"storm",()=>.5)',g);
 s.step(2);
 const storm=s.report().runoff;
 assert(storm.soil.rainL>0&&storm.soil.storedL>storm.soil.initialL);
 near(storm.soil.balanceL,0,'moisture after a shower',1e-8);
 near(storm.balanceL,0,'street after a shower',1e-8);
 near(storm.soil.storedL/storm.soil.capacityL,a.clay.humidity.value,'visible clay moisture',1e-8);
 near(s.sample(x,z).wetness,a.bed.sample(x,z).moisture,'soil contact wetness',1e-8);
 near(a.bed.sample(253.1,356).moisture,s.sample(253.1,356).wetness,'road contact wetness',1e-8);
 near(a.bed.sample(247,356).moisture,vm.runInContext('weather.wetness',g),'outside the catchment',1e-8);
 s.supervise({action:'reset-ground'});
 const reset=s.report().runoff;
 near(reset.soil.storedL,reset.soil.initialL,'restored soil',1e-8);
 near(reset.soil.balanceL,0,'restored moisture',1e-8);
 near(reset.rainL,storm.rainL,'rain retained after repair reset',1e-8);
 console.log('Verve road:',surfaceSamples,'render / foot / physical heights, repeat impact, streaming, support and reset.');
 console.log('Verve mud:',tested,'contact triples, 3 scoops,',built.removedL.toFixed(2),
  'L shifted,',built.holeM.toFixed(3),'m deep,',built.moundM.toFixed(3),'m mound.');
}
async function street(){
 const g=await assemble('street'),s=g.VerveSite,c=g.cars[0];
 assert(!s.closed&&c.type==='sport'&&c.keep&&c.heroWanted);
 topology(g);routes(g);surface(g);
 assert.throws(()=>s.supervise({action:'lift',id:'municipal-cover',metres:.1}),/closed/);
 g.caseCamera={enabled:false};
 const pos=g.player.pos;
 const before=pos.clone();
 assert(g.VerveReview.select('inlet-pass',()=>assert.fail('tripod moved avatar')).operatorVisible);
 assert.deepEqual(pos,before);
 pos.set(263.72,0,340.6);s.readPass();s.readPass();
 const onFoot=s.report().pass;
 assert.equal(onFoot.frames,1);assert.equal(onFoot.mode,'foot');
 assert.equal(onFoot.touched,1);assert.equal(onFoot.worstMismatch,0);
 pos.copy(before);s.endPass();
 const dry=[],storm=[];
 for(const wet of [false,true]){
  if(wet){
   vm.runInContext('weather=new CoastalWeather(179,12,"storm",()=>.5);globalThis.weather=weather;',g);
   s.supervise({action:'blockage',id:'storm',ratio:1});
   s.step(120);
   const {runoff:r}=s.report();
   assert(r.drains.every(d=>d.sumpL>d.trapL)&&r.rainL>0&&r.surfaceL>0&&r.outfallL===0);
   near(r.balanceL,0,'storm balance',1e-6);
   s.supervise({action:'blockage',id:'storm',ratio:0});s.step(5);
   assert(s.report().runoff.outfallL>0);
   assert(s.sample(253.1,356).wetness>g.weather.wetness,'local film must exceed global wetness');
  }
  for(const hz of [24,30,60]){
   walk(g,246,332.55,266,332.55,hz);walk(g,266,371.45,246,371.45,hz);
   walk(g,253.1,327,253.1,377,hz);
  }
  walk(g,246.12,338,247.3,340.75,30);
  g.toggleCar();assert.equal(g.player.car,c);
  for(const hz of [24,30,60]){
   // Repeat after streaming out every street body. The hoist and rain
   // state live on the site, while each return creates new terrain bodies.
   for(let pass=0;pass<2;pass++){
    if(pass)stream(g);
    for(const dir of [1,-1]){
     turn(g,hz,dir);drive(g,hz,dir);gutter(g,hz,dir);
    }
   }
   const d=brake(g,hz);
   (wet?storm:dry).push(d);
  }
  for(const z of [328,351.25,376])transfer(g,253.5,z);
  g.toggleCar();assert.equal(g.player.car,null);
  g.physCarOff(c);g.physCarSet(c,249.9,340.75,0);
 }
 for(const [i,d] of dry.entries())assert(storm[i]>d,'wet braking must take longer');
 const distances=ds=>ds.map(v=>v.toFixed(3)).join(', ');
 console.log('Verve dry / storm from 13 m/s at 24, 30, 60 Hz (m):',distances(dry),'/',distances(storm),contacts,'wheel samples.');
}
function branches(g){
 const s=g.VerveSite;
 for(const [side,x,other] of [['west',244,'east'],['east',268,'west']]){
  const tap={x,z:350,y:1,time:1,flow:.2},upper={...tap,y:30,riserZone:1};
  const washer={...tap,remaining:50,water:0,discharge:0};
  g.CITY_WORKS.fixtures.push(tap);g.CITY_MACHINES.washers.push(washer);
  const set=(service,on)=>s.supervise({action:'supply',side,service,on}).lots;
  const normal=set('power',true);
  assert(normal[side].draw>=tap.flow+1.5&&normal[side].volts>220&&normal[side].kPa>300);
  const dark=set('power',false);
  assert(!g.cityPowerAt(x,350)&&g.cityPowerAt(x,410));
  assert.equal(dark[side].volts,0);
  near(dark[side].draw,tap.flow,side+' unpowered washer');
  g.advanceLaundry(washer,1);assert.equal(washer.water,0);
  const darkPressure=g.pressureAtFixture(upper);
  assert.equal(dark[other].volts,normal[other].volts);
  set('power',true);
  const off=set('water',false);
  assert.equal(g.pressureAtFixture(tap),0);
  assert.equal(off[side].kPa,0);
  assert.equal(off[side].draw,0);
  g.advanceLaundry(washer,1);assert.equal(washer.water,0);
  assert.equal(off[other].kPa,normal[other].kPa);
  assert.deepEqual(set('water',true),normal);
  g.advanceLaundry(washer,1);near(washer.water,1.5,side+' restarted washer');
  near(darkPressure,(normal[side].kPa-9.81*upper.y)/260,side+' unpowered booster');
  g.CITY_WORKS.fixtures.pop();g.CITY_MACHINES.washers.pop();
 }
}
function transit(g){
 // The east trunk carries the west tap as well. Closing the east lateral
 // only cuts off that tap, and leaves the through flow to the west.
 const s=g.VerveSite;
 for(const [x,flow] of [[244,.2],[268,.3]])g.CITY_WORKS.fixtures.push({x,y:1,z:350,time:1,flow});
 for(const on of [true,false,true]){
  const {east,west}=s.supervise({action:'supply',side:'east',service:'water',on}).lots;
  for(const key of ['draw','discharge']){
   near(west[key],.2,'west local '+key);
   near(east[key],on?.3:0,'east local '+key);
   near(g.supplyAt(268,350)[key],on?.5:.2,'trunk '+key);
  }
  near(east.transitDraw,.2,'east through flow');
  near(east.transitDischarge,.2,'east through return');
  near(west.transitDraw,0,'west through flow');
  near(west.transitDischarge,0,'west through return');
 }
}
function hoist(g){
 const s=g.VerveSite,p=g.VerveWorksPlan;
 const lift=(id,metres)=>s.supervise({action:'lift',id,metres});
 assert.throws(()=>lift(p.cover.id,.57));
 for(const [i,d] of [p.cover,...p.drains].entries()){
  const hz=[24,30,60][i];
  const run=(action,id=d.id)=>s.supervise({action,id});
  let cycle=run('cycle');
  assert(cycle.installation.rigged&&cycle.installation.seated&&!cycle.travelDone);
  assert.throws(()=>run('release'));assert.throws(()=>run('cycle'));
  const phases=new Set();
  for(let n=0;n<hz*6&&!cycle.travelDone;n++){
   s.step(n===13?.135:1/hz);cycle=s.report();
   phases.add(cycle.travelPhase);
   assert(cycle.installation.rigged&&cycle.installation.lift>=0&&cycle.installation.lift<=.56);
  }
  assert.deepEqual([...phases],['Attached','Lifting','Raised','Lowering','Seated']);
  assert(cycle.travelDone&&cycle.installation.seated);
  assert.throws(()=>run('cycle',d===p.cover?p.drains[0].id:p.cover.id));
  assert(!run('release').installation.rigged);
  for(const target of [.56,0]){
   let state=lift(d.id,target);
   assert(!state.travelDone);
   assert.throws(()=>lift(d.id,target));
   for(let n=0;!state.travelDone&&n<hz*3;n++){
    const before=state.installation.lift;
    s.step(n===5?.135:1/hz);state=s.report();
    assert(Math.abs(target-state.installation.lift)<=Math.abs(target-before));
   }
   const r=state.installation;
   assert(state.travelDone&&r.seated===(target===0));
   near(r.lift,target,d.id+' travel');
   near(r.workJ,r.kg*9.81*target,d.id+' lift work');
   if(target)assert.throws(()=>lift(d===p.cover?p.drains[0].id:p.cover.id,0));
  }
 }
}
function barriers(g){
 const s=g.VerveSite;
 assert(s.closed&&s.report().barriers>0);
 assert.equal(g.DistrictTest.meta.mode,'quiet');
 assert.equal(g.cars.length+g.peds.length,0);
 for(const [x,z,X,Z] of [[246,352,251,352],[266,352,262,352],[256,324,256,332],[256,380,256,370]]){
  const C=g.window.CANNON,contact=new C.RaycastResult();
  g.PH.w.raycastClosest(new C.Vec3(x,.5,z),new C.Vec3(X,.5,Z),{},contact);
  assert(contact.hasHit,'missing barrier collider at '+[x,z]);
  const p=g.player.pos.set(X,g.groundY(x,z),Z);
  assert(g.collideWorld(p,.36,{startX:x,startZ:z}),'entered closed works');
  assert(p.x<248||p.x>264||p.z<328||p.z>376);
 }
 // Keep the through route on the shop side of the signal masts and trees.
 for(const x of [245.25,266.75])walk(g,x,330,x,374,30);
 g.caseCamera={enabled:false};
 assert.throws(()=>g.VerveReview.select('inlet-pass',noop),/stationary/);
 for(const id of g.VerveReview.select('list'))g.VerveReview.select(id,({x,z})=>{
  assert(x<247.2||x>264.8||z<327.2||z>376.8,'unsafe survey landing '+id);
 });
}
function seating(g){
 const {parts}=g.scene.children.find(o=>o.userData.parts?.[0]?.ballastLitres).userData;
 assert.equal(parts.length,g.VerveSite.report().barriers);
 const rails=new Set(parts.map(p=>p.rect));
 const obstacles=g.STATIC.filter(r=>!rails.has(r));
 for(const {id,pads,rect:r} of parts){
  assert(pads?.length,id+' has no bearing pads');
  for(const pad of pads)for(const [x,y,z] of pad)near(y,g.builtStreetHeight(x,z),id+' foot '+[x,z]);
  for(const q of obstacles){
   assert(r.x1<=q.x0||r.x0>=q.x1||r.z1<=q.z0||r.z0>=q.z1||r.h<=(q.y0??0)||r.y0>=q.h,
    id+' overlaps static at '+[q.x0,q.z0]);
  }
 }
}
function routes(g){
 for(const z of [5,6]){
  const routes=g.neighbors([4,z]);
  assert(routes.some(([i,j])=>i===3&&j===z)&&routes.some(([i,j])=>i===5&&j===z));
  assert.equal(routes.some(([i,j])=>i===4&&j===11-z),!g.VerveSite.closed,'route crosses closed street');
 }
}
async function closed(revision){
 const g=await assemble(revision),p=g.VerveWorksPlan;
 topology(g);barriers(g);seating(g);
 if(revision==='service'){
  hoist(g);branches(g);transit(g);
 }else if(revision==='section'){
  near(hit(g,258.9,346.8),p.sectionFloor,'exposed floor');
  near(hit(g,256,352.1),p.surface(256,352.1),'retained half');
 }else{
  for(const x of [253.1,256,258.9]){
   const z=349.3,y=p.height(x,z,revision);
   assert(y<0);near(hit(g,x,z),y,'trench support');near(g.groundY(x,z),y,'trench walk');
  }
 }
 routes(g);
}
(async()=>{
 const failed=[];
 for(const revision of ['ground','survey','street','section','trench','service']){
  try{
   if(revision==='ground')await ground();
   else if(revision==='survey')await survey();
   else if(revision==='street')await street();
   else await closed(revision);
  }catch(error){
   failed.push(revision);
   console.error(revision,error);
  }
 }
 assert.equal(failed.length,0,'Verve review failed for '+failed.join(', '));
 console.log('Verve review passed for ground, survey, street, section, trench and service.');
})().catch(error=>{console.error(error);process.exitCode=1;});
