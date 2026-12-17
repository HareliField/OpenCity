// CS83–88 and CS198–206. Build both ships, every crane and a short row of actual opening
// containers. Keep unrelated buildings, fixture streaming and WebGL out.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js'),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const ctx=vm.createContext({THREE,console,window:{},URLSearchParams,assert});
const run=src=>vm.runInContext(src,ctx);
function section(file,a,b){
 const s=read('js/'+file+'.js'),lo=s.indexOf(a),hi=s.indexOf(b,lo);
 assert(lo>=0&&hi>lo,a);run(s.slice(lo,hi));
}
run(read('lib/cannon.js'));
run(`
 const V3=THREE.Vector3,W=1024,N=16,CELL=64,HALF=8,clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp;
 const qp=new URLSearchParams(),location={hostname:'localhost'},scene=new THREE.Scene();
 const CANNON=window.CANNON,PH={w:new CANNON.World()},STREETS_PHYS={bodies:new Map()},STATIC=[];
 const weather={windZ:4,rain:0,lamps:0},player={pos:new V3(0,0,0)};
 const HARBOR={basin:{x0:1024}},STREET={materials:{},steps:[]},REFL={hide:[],waterBounds:[]};
 const pbr=()=>new THREE.MeshStandardMaterial(),MAT=new Proxy({},{get:()=>pbr()});
 const CITY_WORKS={panels:[],lifts:[]},toast=()=>{},rayWorld=()=>1;
 const SIDEANG={E:Math.PI/2},lpt=(M,u,v)=>new V3(u,0,-v).applyMatrix4(M);
 const ink=[],cargo=[],arcs=[],trackLayers=[],concrete=[],finishes=new Set(),ranks=new Map();
 globalThis.CityView={screen(mesh,box,reach){ranks.set(mesh,reach);}};
 function addGeo(m,g){
  finishes.add(m);
  if(g.type==='PlaneGeometry'&&g.parameters.height===38)concrete.push(m);
  if(g.type==='BoxGeometry'&&g.parameters.width===FREIGHT.x1-FREIGHT.x0-12){
   g.computeBoundingBox();trackLayers.push(g.boundingBox);
  }
  if(g.type==='RingGeometry')arcs.push(g);
  if(m===FREIGHT_MARKS.ink)ink.push(g.userData.nearDetail);
  g.dispose();
 }
 const lin=c=>new THREE.Color(c).convertSRGBToLinear(),plateText=[];
 const cvs=(w,h)=>[{},new Proxy({},{get:(_,key)=>key==='fillText'&&w===1024&&h===512?
  text=>plateText.push(text):key==='fillText'&&w===192?text=>plateText.push('slip '+text):()=>{}})],ctex=()=>new THREE.Texture();
 const detailFallback=()=>()=>{},registerStreetFitting=(id,x,y,z,dims)=>cargo.push({x,y,z,dims});
 const near=(a,b,eps=1e-6)=>assert(Math.abs(a-b)<eps,a+' vs '+b);
`);
for(const s of ['places/freight-review','places/freight','buildings/shop-geometry','buildings/access'])run(read('js/'+s+'.js'));
run('const climateUniforms={uWetness:{value:0}};REFL.uniforms={tRefl:{value:null}};');
run(read('js/environment/weather-cover.js'));
section('environment/atmosphere','function coverCoordinates','let weatherCover=');
section('core','const WETCODE=','/* ---- post:');
section('vehicles/cargen','const CARSPEC=','const CARGEO=');
section('vehicles/fleet','const CITY_FLEET=','function fleetSection');
section('places/harbor-supply','const HARBOR_SUPPLY','function parkReferenceVehicles');
section('world','function plainBox(','/* ---- sign atlas');
section('world','function buildCargoContainer(','/* ---- landmarks');
section('city-works','function worksPanel(','function buildLift(');
section('city-works','function worksAction(','function liftDoorOccupied(');
section('city-services','const CITY_SERVICES','function liftPowered(');
run(`
 assert.equal(freightReview(),null);
 qp.set('freight','review');location.hostname='localhost.example';assert.equal(freightReview(),null);
 location.hostname='127.0.0.1';
 buildFreightShed=buildFreightGate=buildFreightRail=()=>{};
 FREIGHT.yards=[{x0:216,x1:276,z0:1086,z1:1096}];
 buildFreightTerminal();
 const rev=FREIGHT.review,rigs=FREIGHT.cranes,c=rigs[0],op={x:c.x-10.1,y:.11,z:1222};
 assert.equal(rigs.length,4);assert.equal(rev.lamps.length,2);
 assert(ink.length>20&&ink.every(Boolean));assert.equal(arcs.length,8);
 assert.equal(ACCESS.doors.length,4);
 assert(cargo.length>50);
 for(const door of ACCESS.doors){
  for(let i=0;i<=100;i++){
   const p=doorwayPose(door,i/100);
   assert(p.x+Math.abs(Math.cos(p.yaw))*door.w/2+.034<door.x+1.99);
  }
 }
 // The 14 m truck turn crosses the marked straight aisle at z 1206.
 for(const g of arcs){
  g.computeBoundingBox();near(g.boundingBox.min.z,1192,.001);
  assert(g.boundingBox.max.z>=1205&&g.boundingBox.max.z<1207.2);
 }
 const matrix=new THREE.Matrix4();
 // Inspect the built rail stack and the actual tread and flange vertices
 // at each fixed foot. These legs never translate with the overhead load.
 const feet=rev.root.children.filter(n=>n.name==='Runway bogie');
 assert.equal(feet.length,16);
 function support(){
  for(const foot of feet){
   const {x,y,z}=foot.position;
   near(y,.11);assert([1227,1246].includes(z));
   assert(rigs.some(r=>Math.abs(Math.abs(r.x-x)-8.35)<1e-6));
   const layers=trackLayers.filter(b=>b.min.z<z&&b.max.z>z).sort((a,b)=>a.min.y-b.min.y);
   assert.equal(layers.length,3);
   let h=y;
   for(const {min,max} of layers){
    near(min.y,h);h=max.y;near((min.z+max.z)/2,z);
    assert(min.x<x-2&&max.x>x+2);
   }
   const [frame,trim]=foot.children.map(n=>n.geometry.attributes.position);
   for(const side of [-1,1]){
    const bottom=(p,edge)=>{
     let low=Infinity;
     for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i)-side*1.51)<.45&&Math.abs(p.getZ(i))>=edge)
      low=Math.min(low,p.getY(i));
     return low+y;
    };
    near(bottom(trim,0),h);
    near(bottom(frame,.119)-layers[0].max.y,.006);
    assert(layers[1].max.z-z<.12&&layers[2].max.z-z<.12);
   }
  }
 }
 support();
 // Only the four cast bases meet the slab. The pressed sheet finishes
 // above the contact plane. Measure the built feet and shoe rectangles.
 function contact(group,top){
  const corners=new Map();
  for(const n of group.children){
   if(!n.isMesh||n.isInstancedMesh)continue;
   const p=n.geometry.attributes.position;
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),h=p.getY(i),z=p.getZ(i);
    if(group.name.startsWith('Corrugated')){
     assert(Math.abs(x)<6.07501&&Math.abs(z)<1.22001&&h>=-1e-6&&h<2.60001);
     if(Math.abs(x)<5.84)assert(h>.036&&h<2.564);
    }
    if(Math.abs(h-top)>1e-6)continue;
    const key=Math.sign(x)+':'+Math.sign(z);
    if(!corners.has(key))corners.set(key,new THREE.Box3());
    corners.get(key).expandByPoint(new V3(x,h,z));
   }
  }
  assert.equal(corners.size,4);
  return corners;
 }
 for(const r of rigs){
  const feet=contact(r.load,0),seats=contact(r.load,2.6),shoes=contact(r.frame,0);
  for(const [key,b] of seats){
   const p=b.getCenter(new V3()),foot=feet.get(key),shoe=shoes.get(key);
   near(Math.abs(p.x),5.96);near(Math.abs(p.z),1.11);
   const size=b.getSize(new V3());near(size.x,.23);near(size.z,.22);
   near(foot.getCenter(new V3()).distanceTo(shoe.getCenter(new V3())),0);
   assert(foot.expandByScalar(1e-6).containsBox(shoe));
  }
 }
 // The 6.70 m delivery truck is the longest chassis. Sweep all four
 // signed 14 m gate turns and the straight continuation past the berth.
 const truck=Object.values(CARSPEC).sort((a,b)=>b.L-a.L)[0];
 assert.equal(truck,CARSPEC.harborbox);
 const fitting=rev.root.children.find(n=>n.name.startsWith('Crane 3 ·'));
 const bound=new THREE.Box3().setFromObject(fitting);
 assert(bound.min.y>1.1&&bound.max.y<3.61&&bound.min.z>1227.29&&bound.max.z<1227.941);
 assert(plateText.includes('slip CRANE 3')&&plateText.includes('slip LOAD CHECK'));
 assert.equal(ranks.get(fitting.getObjectByName('Loading slip')),3);
 assert.equal(ranks.get(fitting.getObjectByName('Landing diffuser')),1);
 const low=FREIGHT.solids.filter(r=>r.y0<3.24&&r.h>.11&&!r.walkIgnore&&r.z1>1187&&r.z0<1236);
 function route(x,z,dx,dz,length,width){
  const w=Math.abs(dx)*length+Math.abs(dz)*width,d=Math.abs(dz)*length+Math.abs(dx)*width;
  for(const r of low){
   if(x-w>=r.x1||x+w<=r.x0||z-d>=r.z1||z+d<=r.z0)continue;
   const u=x-(r.x0+r.x1)/2,v=z-(r.z0+r.z1)/2,a=(r.x1-r.x0)/2,b=(r.z1-r.z0)/2;
   assert(Math.abs(dx*u+dz*v)>=length+Math.abs(dx)*a+Math.abs(dz)*b||
    Math.abs(dz*u-dx*v)>=width+Math.abs(dz)*a+Math.abs(dx)*b,'clearance at '+x+','+z);
  }
  assert(z+d<bound.min.z||x+w<bound.min.x||x-w>bound.max.x);
 }
 for(const {x} of FREIGHT.gates)for(const s of [-1,1])for(let i=0;i<=180;i++){
  const a=i*Math.PI/360;
  route(x+s*14*(1-Math.cos(a)),1192+14*Math.sin(a),s*Math.sin(a),Math.cos(a),truck.L/2,truck.W/2);
 }
 for(let x=401;x<=480;x+=.1)route(x,1206,1,0,truck.L/2,truck.W/2);
 for(let x=450.8;x<=476;x+=.1)route(x,1224.537,1,0,.4,.4);
 for(let z=1224.537;z<1235;z+=.1)route(450.8,z,0,1,.4,.4);
 // Confirm the bearing path against the rendered T rails, then check all
 // four moving instances on both legs of every shift, including stops.
 const rails=rev.root.children.filter(n=>n.name==='Maintenance landings and suspended runway');
 assert.equal(rails.length,4);
 for(const rail of rails){
  const p=rail.children[0].geometry.attributes.position;
  for(const side of [-1,1])for(const end of [1210,1291])for(const edge of [1.84,2.48])
   assert(p.array.some((value,i)=>i%3===0&&Math.abs(value-side*edge)<1e-5&&
    Math.abs(p.array[i+1]-36.915)<1e-5&&p.array[i+2]===end));
 }
 const tread=c.wheels.geometry.attributes.position;
 const radius=Math.max(...Array.from({length:tread.count},(_,i)=>Math.hypot(tread.getY(i),tread.getZ(i))));
 near(radius,.112);
 function rolling(rig){
  near(rig.trolley.position.z,rig.z);
  const angle=(rig.z-rig.landZ)/.112;
  for(let i=0;i<4;i++){
   rig.wheels.getMatrixAt(i,matrix);
   const e=matrix.elements,x=Math.abs(e[12]),z=e[14]+rig.z;
   near(e[12],i<2?-2.355:2.355);near(e[13]-radius,36.915,.000003);
   assert(x-.105>2.21&&x+.105<2.48&&z-radius>1211&&z+radius<1290);
   near(e[14],i%2?1.33:-1.33);
   near(e[5],Math.cos(angle));near(e[6],Math.sin(angle));
  }
 }
 let minStack=Infinity,minLeg=Infinity;
 function check(c){
  assert(Number.isFinite(c.solid.y0+c.shoe.h+c.z+c.pitch));
  assert(c.solid.y0>=.11-1e-6&&c.shoe.h<=30.1);
  assert(c.gap>=-1e-6&&c.gap<=4.00001);
  if(c.gap>0){
   near(c.lock,0);near(c.solid.y0,c.clock>56?6.15:.11);
   near(c.shoe.obb.p.y-.32*Math.cos(c.pitch)-c.solid.h,c.gap,.0004);
  }
  if(!c.gap){
   for(const s of [-1,1])for(const hand of [-1,1]){
    const top=new V3(hand*5.96,2.6,s*1.11).applyQuaternion(c.load.quaternion).add(c.load.position);
    const lock=new V3(hand*5.96,0,s*1.11).applyQuaternion(c.frame.quaternion).add(c.frame.position);
    near(top.distanceTo(lock),0);
   }
  }
  for(let i=0;i<4;i++){
   c.cables.getMatrixAt(i,matrix);
   const x=i<2?-2.5:2.5,z=i%2?.86:-.86;
   const a=new V3(x,.76,z).applyQuaternion(c.frame.quaternion).add(c.frame.position);
   near(new V3(0,-.5,0).applyMatrix4(matrix).distanceTo(a),0,.00008);
   near(new V3(0,.5,0).applyMatrix4(matrix).distanceTo(new V3(c.x+x,35.74,c.z+z)),0,.00008);
   const length=new V3().setFromMatrixColumn(matrix,1).length();
   c.guides.getMatrixAt(i,matrix);
   const g=matrix.elements,hand=Math.sign(z);
   near(g[12],x);near(g[13],35.74,.00001);near(g[14]+hand*.09,z);
   near(g[5],Math.cos(length/.09),.00005);near(g[6],hand*Math.sin(length/.09),.00005);
   c.locks.getMatrixAt(i,matrix);
   const e=matrix.elements;
   near(e[12],Math.sign(x)*5.96);near(e[14],hand*1.11);
   assert(Math.abs(e[12])+(Math.abs(e[0])+Math.abs(e[8]))/2<6.1);
   assert(Math.abs(e[14])+(Math.abs(e[2])+Math.abs(e[10]))/2<1.2);
   assert(e[13]-e[5]/2>.05&&e[13]+e[5]/2<.13);
  }
  for(const r of cargo){
   if(r.z<1252||Math.abs(c.x-r.x)>12.15)continue;
   const gap=Math.max(c.solid.y0-r.y-r.dims[1],c.solid.z0-r.z-1.22,r.z-1.22-c.solid.z1);
   minStack=Math.min(minStack,gap);assert(gap>0);
  }
  for(const r of FREIGHT.solids){
   if(r.moving||r.h<3||r.y0>31||r.z0>c.solid.z1||r.z1<c.solid.z0)continue;
   minLeg=Math.min(minLeg,Math.max(c.solid.x0-r.x1,r.x0-c.solid.x1));
  }
 }
 const data=[];
 for(const hz of [24,30,60]){
  let swing=0,tilt=0,travel=0,lift=0,empty=0;
  const events=new Set();
  for(let i=0;i<hz*112;i++){
   const start=c.z,h=c.solid.y0;
   updateFreightCranes(i/hz,1/hz);
   for(const rig of rigs)rolling(rig);
   swing=Math.max(swing,Math.abs(c.offset));tilt=Math.max(tilt,Math.abs(c.pitch));
   travel=Math.max(travel,Math.abs(c.z-start)*hz);lift=Math.max(lift,Math.abs(c.solid.y0-h)*hz);
   if(c.gap>0)empty=Math.max(empty,Math.abs(c.offset));
   events.add(c.phase);
   if(i%3===0)for(const rig of rigs)check(rig);
  }
  assert.equal(events.size,7);near(c.z,1271);near(c.solid.y0,6.15);
  assert(swing>.1&&swing<.661&&empty>0&&tilt<.024&&lift<3.6&&travel<6);
  data.push([hz,swing,tilt,travel,lift,empty].map(v=>+v.toFixed(5)));
 }
 console.log('Hz, loaded sway m, pitch rad, travel m/s, lift m/s, empty sway m',data);
 console.log('Minimum leg and ship-stack bounding gaps m',minLeg,minStack);
 assert(minLeg>1&&minStack>.6);near(data[0][1],data[2][1],.003);
`);
run(`
 const step=seconds=>{for(let i=0;i<Math.round(90*seconds);i++)updateFreightCranes(1e8,1/90);};
 const southwest=serviceSector(c.x,c.landZ),[west,east]=rev.lamps;
 // Prepare the actual standard shader through the wet-ground and landing
 // hooks. GPU compilation, contrast and sample coverage require playback.
 function program(material){
  const sh={...THREE.ShaderLib.standard,uniforms:{}};
  material.onBeforeCompile(sh);
  return sh;
 }
 assert.equal(concrete.length,1);
 const slab=concrete[0],apron=program(slab),railCap=[...finishes].find(m=>m.metalness===.61);
 assert(!slab.transparent&&slab.depthWrite&&slab.fog);
 assert.equal(apron.fragmentShader.split('#include <fog_fragment>').length,2);
 assert(apron.fragmentShader.includes('mix(uWetness,pad.z,underBox)'));
 assert(apron.fragmentShader.includes('drainDist')&&apron.fragmentShader.includes('jointWear'));
 const lamp=apron.uniforms.landingLamp,pad=apron.uniforms.landingPads.value;
 assert.equal(pad.length,4);
 for(const [i,r] of rigs.entries()){
  assert.equal(pad[i],r.pad);near(r.pad.x,r.x);near(r.pad.y,r.landZ);
 }
 for(const mat of [railCap,slab]){
  const sh=program(mat);
  assert.equal(sh.uniforms.tRefl,REFL.uniforms.tRefl);
  assert.equal(sh.uniforms.uWetness,climateUniforms.uWetness);
  assert.equal(sh.uniforms.landingLamp,lamp);
  assert(sh.fragmentShader.includes('texture2DProj(tRefl,ru)'));
 }
 const lens=fitting.getObjectByName('Landing diffuser');
 assert.equal(lens.material,west.head);
 near(lens.getWorldPosition(new V3()).distanceTo(new V3().copy(lamp.value)),0);
 near(lamp.value.w,0);
 for(const mesh of [fitting.getObjectByName('Loading slip'),feet[0].children[0],rigs[2].selector.children[0]]){
  const sh=program(mesh.material);
  assert.equal(sh.uniforms.landingLamp,lamp);
  assert(sh.fragmentShader.includes('reflectedLight.directDiffuse+=energy'));
 }
 const rope=program(c.cables.material);
 for(const height of [720,1440]){
  c.cables.onBeforeRender({getRenderTarget:()=>height===720?{height}:null,
   getDrawingBufferSize:v=>v.set(2560,height)});
  assert.equal(rope.uniforms.fallHeight.value,height);
 }
 const bridges=rev.root.children.filter(n=>n.name.startsWith('Bridge,'));
 assert.equal(bridges.length,2);
 for(const b of bridges){
  const g=b.getObjectByName('Bridge glazing'),pos=g.geometry.attributes.position;
  const tint=g.geometry.attributes.color;
  assert(new Set(Array.from({length:tint.count},(_,i)=>tint.getX(i))).size>=3);
  const ends=new Set();
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),h=pos.getY(i);
   if(h>10.48||Math.abs(x)<7)continue;
   const level=Math.floor(h/2.62),end=x>0?7.7-level*.20:-7.85+level*.22;
   assert(Math.abs(x-end)<.109&&Math.abs(x-end)>.074);
   ends.add(level*Math.sign(x)+':'+Math.sign(x));
  }
  assert.equal(ends.size,8);
 }
 assert(!west.pool.visible&&!east.pool.visible);
 weather.rain=weather.lamps=1;
 step(4);
 near(pad[2].z,0);assert(pad[0].z>.70);
 assert.equal(lamp.value.w,1);
 step(18);assert(pad[2].z>.9&&pad[2].z<1);
 assert(west.pool.visible&&west.head.emissiveIntensity===2.5);
 assert.equal(worksAction(op).label,'HOLD CRANE 1');
 assert.equal(worksAction({...op,z:op.z-4}),null);
 worksAction(op).fn();
 const z=c.z;step(2);
 assert(c.rate===0&&c.z<z&&c.z>z-5);
 const stopped=c.z;
 weather.windZ=0;step(10);near(c.z,stopped);
 assert(Math.abs(c.offset)<.01);
 console.log('Braking run m, residual at 10 s m',z-stopped,c.offset);
 assert.equal(worksAction(op).label,'RESUME CRANE 1');
 worksAction(op).fn();step(3);assert(c.z<stopped);
 southwest.power=false;step(2);near(c.rate,0);
 near(lamp.value.w,0);near(lens.material.emissiveIntensity,0);
 assert(!west.pool.visible&&west.head.emissiveIntensity===0&&east.pool.visible&&east.head.emissiveIntensity>0);
 const phase=c.clock;step(5);near(c.clock,phase);
 southwest.power=true;player.pos.set(c.x,.11,c.landZ);step(30);
 near(lamp.value.w,1);assert(pad[0].z>.99);
 assert(c.blocked&&c.bottom>4.5&&c.rate===0);
 const parcel=new CANNON.Body({mass:7,shape:new CANNON.Box(new CANNON.Vec3(.01,.12,.48))});
 parcel.position.set(c.x+6,.23,c.landZ);parcel.quaternion.setFromAxisAngle(new CANNON.Vec3(0,1,0),.6);
 PH.w.addBody(parcel);player.pos.copy(op);step(1);assert(c.blocked);
 PH.w.removeBody(parcel);step(1);assert(!c.blocked&&c.rate>0);
 // Drive the streamed kinematic box using the same shape and solver as play.
 function stream(r){
  const {p,q,h,w,d}=r.obb;
  const b=new CANNON.Body({mass:0,shape:new CANNON.Box(new CANNON.Vec3(w/2,h/2,d/2))});
  b.type=CANNON.Body.KINEMATIC;b.position.copy(p);b.quaternion.copy(q);
  STREETS_PHYS.bodies.set(r,b);PH.w.addBody(b);
 }
 stream(c.solid);stream(c.shoe);weather.windZ=18;
 for(let i=0;i<90*45;i++){
  if(i===90*8){
   for(const body of STREETS_PHYS.bodies.values())PH.w.removeBody(body);
   STREETS_PHYS.bodies.clear();
  }
  if(i===90*12){stream(c.solid);stream(c.shoe);}
  updateFreightCranes(i/90,1/90);PH.w.step(1/90);
  for(const [r,b] of STREETS_PHYS.bodies){
   near(b.position.distanceTo(r.obb.p),0);
   near(b.quaternion.x,r.obb.q.x);
  }
  assert(Math.abs(c.offset)<=.66);
  check(c);
 }
 const was=c.clock;
 for(const dt of [0,NaN,-1,Infinity,10000]){updateFreightCranes(1e12,dt);check(c);}
 near(c.clock,was+.1);
 support();
 const third=rigs[2],desk={x:452.9,y:.11,z:1222},sector=serviceSector(third.x,third.landZ);
 assert.equal(new Set(rigs.map(r=>r.pilot)).size,4);
 for(const [i,rig] of rigs.entries()){
  assert(plateText.includes('CRANE '+(i+1))&&plateText.includes(String(i+1)));
  const p={...desk,x:rig.x-10.1};
  assert.equal(worksAction(p).label,'HOLD CRANE '+(i+1));
  assert.equal(worksAction({...p,z:1221}),null);
  worksAction(p).fn();
  assert.equal(worksAction(p).label,'RESUME CRANE '+(i+1));
  assert(rig.selector.rotation.z===-.78&&rigs.every(r=>r.hold===(r===rig)));
  updateFreightCranes(0,.08);
  const first=rig.selector.rotation.z;
  assert(first>-.78&&first<0);
  worksAction(p).fn();updateFreightCranes(0,.04);
  assert(rig.selector.rotation.z>-.78&&rig.selector.rotation.z<first);
  worksAction(p).fn();
  for(let k=0;k<3;k++)updateFreightCranes(0,.09);
  near(rig.selector.rotation.z,.78);
  const box=new THREE.Box3().setFromObject(rig.selector);
  assert(box.min.z>=1223.18-.155&&box.max.z<1223.18-.084);
  worksAction(p).fn();assert(rig.selector.rotation.z>0);
  for(let k=0;k<3;k++)updateFreightCranes(0,.09);
  near(rig.selector.rotation.z,-.78);
 }
 for(const hz of [24,30,60]){
  function drive(t){
   for(let i=0;i<Math.round(t*hz);i++){
    updateFreightCranes(0,1/hz);
    for(const rig of rigs)rolling(rig);
   }
  }
  weather.rain=hz===30?0:1;
  Object.assign(third,{clock:20,rate:1,speed:0,offset:0,velocity:undefined});
  drive(1);
  const time=third.clock;
  updateFreightCranes(0,.8);near(third.clock,time+.1);rolling(third);
  worksAction(desk).fn();drive(.2);
  assert(third.rate>0&&third.rate<1&&third.signal===0xffa116);
  assert(rigs.every(r=>r===third||r.signal===0x32d999));
  drive(1.6);assert.equal(third.rate,0);assert.equal(third.signal,0xf54122);
  const stopped=third.z,version=third.wheels.instanceMatrix.version;
  drive(.3);near(third.z,stopped);assert.equal(third.wheels.instanceMatrix.version,version);
  worksAction(desk).fn();drive(1);assert(third.z<stopped&&third.signal===0x32d999);
  sector.power=false;drive(2);near(third.rate,0);
  assert.equal(third.pilot.emissive.getHex(),0);assert(rigs[3].signal===0x32d999);
  sector.power=true;player.pos.set(third.x,.11,third.landZ);drive(19);
  assert(third.blocked&&!third.hold&&third.rate===0&&third.signal===0xf54122);
  player.pos.copy(desk);drive(1);assert(!third.blocked&&third.rate>0&&third.signal===0x32d999);
  support();
 }
 console.log('CS198/200 passed at 24, 30 and 60 Hz. Four stations, 32 parked wheels and 16 travelling rollers.');
 for(const wetness of [.82,.38,0]){
  weather.rain=0;weather.wetness=wetness;step(.1);
  for(const v of pad)assert(v.z<=wetness);
 }
 weather.lamps=.24;step(.1);near(lamp.value.w,.24);
 // Interleave refresh rates, a stall and a zero-duration redraw while
 // braking a loaded carriage. Its clock integrates the ramp to 0.8 s.
 Object.assign(third,{clock:21,rate:1,speed:0,offset:0,velocity:undefined});
 worksAction(desk).fn();
 const irregular=[1/24,.8,1/60,0,1/30];
 for(let i=0;i<55;i++){
  const last=third.rate;
  updateFreightCranes(0,irregular[i%irregular.length]);
  assert(third.rate<=last);check(third);rolling(third);
 }
 near(third.clock,21.8,.00001);near(third.rate,0);
 console.log('Contact, guide travel, wet slab, feeder, bridge and service-post routes passed.');
 let meshes=0,triangles=0,casters=0,shadowTriangles=0,lights=0;
 const layouts=new Map();
 rev.root.traverse(n=>{
  if(n.isLight)lights++;
  if(!n.isMesh)return;
  if(n.isInstancedMesh){
   const colour=!!n.instanceColor;
   if(layouts.has(n.material))assert.equal(colour,layouts.get(n.material),'mixed instanceColour layout');
   layouts.set(n.material,colour);
  }
  meshes++;
  const count=n.geometry.index.count/3*(n.isInstancedMesh?n.count:1);
  triangles+=count;
  if(n.castShadow){casters++;shadowTriangles+=count;}
 });
 assert(new Set(layouts.values()).size===2,'exercise both instance layouts');
 console.log('Unculled study group, two yard stacks',{meshes,triangles,casters,shadowTriangles,lights});
 assert(!lights&&triangles<160000&&shadowTriangles<80000);
 console.log('Freight contact, end stops, brake, landing occupancy, weather, stream and night checks passed.');
`);

// The local berth has its own physical apron. Expanding the road mesh
// below the water would hide the hulls and corrupt sea reflections.
for(const [host,flag,expected] of [['localhost','review',true],['[::1]','review',true],
 ['localhost','off',false],['example.org','review',false]]){
 let built=0;
 const context={qp:new URLSearchParams('district=freight&activity=busy&freight='+flag),
  location:{hostname:host},document:{getElementById:()=>null},W:1024,CELL:64,HALF:8,
  STATIC:[],MAT:{},plainBox(){},buildFreightTerminal(){built++;},
  FREIGHT:{x0:118,x1:642,z0:1032,z1:1252,gateHalf:9,gates:[{x:192},{x:384}]}};
 vm.runInNewContext(read('js/ui/district-test.js'),context);
 const site=context.DistrictTest;
 assert.equal(site.key,expected?'freight':'verve');
 if(!expected)continue;
 assert.equal(site.meta.walkers+site.meta.traffic,0);
 assert.equal(site.count,1);
 site.delimit();
 assert.equal(built,1);
 assert.equal(site.roadBounds.z1,context.FREIGHT.z0);
 assert.equal(context.STATIC.length,2);
 assert(site.inside(site.start.x,site.start.z,1));
 assert(!site.inside(463,1270));
 assert(site.places().every(({x,z})=>site.inside(x,z,1)));
 assert(site.places().some(p=>p.id==='test-crane'));
}
