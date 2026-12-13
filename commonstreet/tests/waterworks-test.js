// Actual booster geometry, test tap, water network and consumers. No renderer,
// asset streaming, navigation mesh or real-time input in this harness.
const T=require('../lib/three.min.js'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context=vm.createContext({THREE:T,window:{},assert,console});
const run=source=>vm.runInContext(source,context);
const load=name=>run(fs.readFileSync(path.resolve(__dirname,'../js',name+'.js'),'utf8'));
const near=(a,b,eps=.00001)=>assert(Math.abs(a-b)<=eps,a+' vs '+b);
context.near=near;
load('places/waterworks');
const W=context.Waterworks,root=W.exhibit();
const box=new T.Box3().setFromObject(root);
near(box.min.y,0);
box.getSize(new T.Vector3()).toArray().forEach((v,i)=>near(v,W.size[i],.002));
let draws=0,triangles=0;
root.traverse(m=>{
 if(!m.isMesh)return;
 const g=m.geometry;
 for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite),m.name);
 assert(m.material.isMeshStandardMaterial);
 draws++;triangles+=g.index.count/3;
});
assert(draws<=16&&triangles<30000);
const view=new T.PerspectiveCamera(30,1000/650,.04,120);
for(const [name,eye,target,fov] of W.views){
 view.position.fromArray(eye);view.lookAt(new T.Vector3(...target));
 view.fov=fov;view.updateProjectionMatrix();view.updateMatrixWorld();
 const q=new T.Vector3(...target).project(view);
 near(q.x,0);near(q.y,0);assert(q.z<1&&q.z>-1,name);
 if(name==='Booster'||name==='Gauges'){
  for(const id of ['Inlet needle','Delivery needle','Test valve','Sample stream']){
   const p=root.getObjectByName(id).getWorldPosition(new T.Vector3());
   const ray=new T.Raycaster(view.position,p.sub(view.position).normalize());
   assert.equal(ray.intersectObject(root,true)[0]?.object.name,id,name+' blocked '+id);
  }
 }
 if(name==='Booster')for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
  const p=new T.Vector3(x,y,z).project(view);
  assert(Math.abs(p.x)<1&&Math.abs(p.y)<1,'Master view crops skid');
 }
}
console.log('Standalone booster',draws,'meshes',triangles,'triangles');
const flow=root.getObjectByName('Sample stream'),fan=root.getObjectByName('Fan and drive shaft');
const running=W.advance(root,.13);
assert(flow.visible&&running.flow>.23&&running.delivery>384&&fan.rotation.x>0);
assert(flow.material.opacity<.55&&flow.geometry.parameters.radiusTop<=.008);
assert(flow.material.map.offset.y>0,'flowing stream carries highlights downward');
for(const hz of [24,30,60]){
 const step=seconds=>{
  let sample;
  for(let i=0;i<hz*seconds;i++){
   sample=W.advance(root,i===11?.173:1/hz);
   assert(sample.rpm>=0&&sample.rpm<=1440&&sample.delivery>=0&&sample.delivery<=385);
   root.updateMatrixWorld(true);root.traverse(m=>assert(m.matrixWorld.elements.every(Number.isFinite)));
  }
  return sample;
 };
 W.setPower(root,false);
 const coast=W.advance(root,.2);
 assert(coast.rpm<1440&&coast.rpm>0&&coast.flow>0);
 const off=step(6);assert(off.delivery<3&&off.rpm===0&&!flow.visible&&off.inlet>78);
 W.setPower(root,true);assert(step(6).delivery>383&&flow.visible);
 W.setValve(root,false);assert(!flow.visible&&step(6).delivery<3);
 W.setValve(root,true);assert(step(6).flow>.238);
}
for(const head of [-200,0,1e6]){
 const other=W.exhibit({sourceHead:head}),sample=W.advance(other,86400);
 assert(sample.delivery>=0&&sample.delivery<=385&&sample.inlet<=24*9.81);
 if(head<=0)assert.equal(sample.flow,0);
 assert(flow.visible,'one exhibit cannot shut down another');
}

run(fs.readFileSync(path.resolve(__dirname,'../lib/cannon.js'),'utf8'));
run(`
 const V3=THREE.Vector3,N=16,CELL=64,W=N*CELL,ROAD_SECTIONS={local:{parking:7}};
 const scene=new THREE.Scene(),STATIC=[],blocks=Array.from({length:N*N},(_,k)=>({i:Math.floor(k/N),j:k%N}));
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t;
 const toast=()=>{},plainBox=()=>{},addGeo=()=>{},rayWorld=()=>1;
 const CANNON=window.CANNON,CV=CANNON.Vec3,onPropHit=()=>{},physRemove=()=>{};
 const physDyn=(shape,mass,x,y,z)=>new CANNON.Body({shape,mass,position:new CV(x,y,z)});
 const jets=[],rnd=(a,b)=>(a+b)*.5,emit=(...args)=>jets.push(args);
 const MAT={},unitBox=new THREE.BoxGeometry(1,1,1),cyl=()=>{};
`);
for(const name of ['buildings/access','buildings/interiors','city-works','city-services','scenery/civic-fittings','scenery/city-fixtures','scenery/props'])load(name);
const stamps=[];
context.document={createElement:()=>({getContext:()=>({
 fillText:text=>stamps.push(text),measureText:text=>({width:text.length*62}),
 createRadialGradient:()=>({addColorStop(){}}),save(){},restore(){},rotate(){},translate(){},scale(){},
 fillRect(){},strokeRect(){},arc(){},beginPath(){},fill(){}
})})};
run(`
 const w=CITY_WORKS,m=new THREE.MeshStandardMaterial();
 w.m={service:m,pipe:m,iron:m,ochre:m,lamp:m,channel:m,chamber:m,panel:m};w.signs={};
 worksPlacard=worksSign=worksWall=()=>{};
 worksModel=id=>assert.notEqual(id,'municipal-pump','old pump would duplicate new installation');
 const nearPump={x:340.34,y:.17,z:281.60},far={x:800,y:.17,z:810};
 buildStation(blocks[5*N+4]);buildWorksGallery();installCityServices();
 const s=w.plant,root=CITY_SERVICES.root;
 assert.equal(CITY_SERVICES.lots.length,256);
 assert.equal(s.units.length,2);
 assert.equal(INTERIORS.emitters.length,6);
 assert(INTERIORS.emitters.every(e=>e.floorY===.17&&e.municipal));
 assert(s.header.getObjectByName('Painted station lettering').geometry.attributes.position.count===32);
 assert(s.header.getObjectByName('Worn pump bay outlines').position.y<.172);
 assert(s.battens.emissiveIntensity>1);
 assert.equal(s.units[0].shaft.geometry,s.units[1].shaft.geometry);
 const open=p=>worksAction(p).fn();
 const advance=(t,pos=nearPump)=>{
  const frames=Math.round(60*t);
  for(let i=0;i<frames;i++){
   updateCityWorks(1/60,pos);
   assert(Number.isFinite(w.pressure)&&w.pressure>=0&&w.pressure<=1);
  }
 };
 const clear=p=>!STATIC.some(b=>b.y0<1.82&&b.h>.17&&p.x>b.x0-.36&&p.x<b.x1+.36&&p.z>b.z0-.36&&p.z<b.z1+.36);
 for(const x of [340.34,344.34]){
  const p={...nearPump,x};assert(clear(p)&&worksAction(p).label==='OPEN TEST TAP');
 }
 for(let x=336;x<345;x+=.05)assert(clear({x,z:281.60}));
 advance(6);
 near(root.discharge,s.baseReturn);near(root.draw,root.discharge);
 const drainPanel={x:340.74,y:.17,z:285.45},mainPanel={x:345.2,y:.17,z:283.2};
 assert(clear(drainPanel)&&clear(mainPanel));
 open(drainPanel);const water=w.water;open(nearPump);advance(1);
 assert(w.water>water&&w.wastewater>.18&&w.tap.visible);
 open(drainPanel);assert(w.pump);
 assert(s.units[0].stream.visible&&!s.units[1].stream.visible);
 near(root.draw,s.baseReturn+s.sampleFlow,.001);
 near(root.discharge,root.draw);
 const upper={x:960,z:950,y:52},lower={...upper,y:0};
 assert(pressureAtFixture(lower)>.9&&pressureAtFixture(upper)===0);
 upper.riserZone=2;assert(pressureAtFixture(upper)>.7);
 setFeederPower(serviceSector(960,950),false);
 assert.equal(pressureAtFixture(upper),0);assert(pressureAtFixture(lower)>.9);
 assert.strictEqual(s.powered,true);
 setFeederPower(serviceSector(960,950),true);
 const leak={x:714,z:770,spray:0,renderPosition:new V3(714,0,770),renderQuaternion:new THREE.Quaternion(),
  P:{spray:1,shape:()=>new CANNON.Cylinder(.2,.2,.8,8),off:new CV(0,.4,0),mass:90}};
 PROPS.list.push(leak);updProps(.4,714,770);
 const hit=velocity=>leak.body.dispatchEvent({type:'collide',body:{car:{}},contact:{getImpactVelocityAlongNormal:()=>velocity}});
 hit(.4);assert(!s.leaks.size);hit(4);hit(5);updProps(.1,714,770);
 assert.equal(jets.length,1);near(jets[0][4],11*Waterworks.hydrantHead(leak));
 advance(3,far);
 assert(!s.units[0].root.visible&&s.leaks.size===1);
 assert(w.pressure<.9&&w.pressure>.5&&root.draw>10&&root.discharge<.39);
 near(root.draw-root.discharge,Waterworks.leakRate(leak));
 updProps(.4,far.x,far.z);assert.equal(leak.body,null);
 advance(6.1,far);assert(!s.leaks.size&&leak.spray===0);
 updProps(.4,714,770);hit(7);assert.equal(leak.spray,0);
 advance(6);assert(s.units[0].root.visible&&s.units[0].stream.visible&&w.pressure>.995);
 const feeder=serviceSector(w.station.x0,w.station.z0);
 setFeederPower(feeder,false);advance(8);
 assert.equal(s.battens.emissiveIntensity,0);
 assert(!s.units[0].stream.visible&&s.rpm===0&&Waterworks.hydrantHead(leak)===0);
 assert.equal(root.draw,0);assert.equal(root.discharge,0);
 const cistern={...lower,volume:6,total:0,emptying:true,discharge:0};
 CIVIC.cisterns.push(cistern);advanceCistern(cistern,.5);updateServiceGraph(1);
 near(root.discharge,2.4);near(root.draw,0);
 cistern.emptying=false;advanceCistern(cistern,.5);near(cistern.volume,4.8);
 CIVIC.cisterns.length=0;
 setFeederPower(feeder,true);advance(7);assert(s.rpm>1439&&w.pressure>.99);
 assert(s.battens.emissiveIntensity>1);
 w.grid=false;advance(.2);assert.equal(s.battens.emissiveIntensity,0);
 w.grid=true;advance(4);assert(s.battens.emissiveIntensity>1);
 CIVIC.cisterns.push(cistern);
 const before=cistern.volume;
 advanceCistern(cistern,.5);updateServiceGraph(1);
 assert(cistern.volume>before);near(root.draw-root.discharge,(cistern.volume-before)/.5);CIVIC.cisterns.length=0;
 const washer={...lower,water:0,remaining:40,phase:0,discharge:0};
 CITY_MACHINES.washers.push(washer);
 updateServiceGraph(1);advanceLaundry(washer,.5);
 near((root.draw-root.discharge)*.5,washer.water);
 washer.remaining=0;advanceLaundry(washer,.5);updateServiceGraph(1);
 near(washer.water,0);near(root.discharge-root.draw,1.5);
 CITY_MACHINES.washers.length=0;
 open(mainPanel);advance(7);near(root.draw,0);assert(!s.units[0].stream.visible&&!w.tap.visible);
 near(w.handwheel.rotation.z,Math.PI*.85);
 open(mainPanel);s.sourceHead=0;advance(7);assert.equal(s.rpm,0);
 s.sourceHead=8;advance(7);assert(w.pressure>.99);
 console.log('256 lots, pressure, local and district power, sample, drain, washer, cistern, hydrant loss and recovery passed.');
`);
assert(stamps.includes('P - 01')&&stamps.includes('P - 02')&&stamps.includes('TEST TAP'));
