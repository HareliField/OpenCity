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
 const supply={power:true},cityPowerAt=()=>supply.power;`);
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
 const bytes=fs.readFileSync(path.join(__dirname,'../models/scenery/cove-lighthouse.glb'));
 const load=THREE.TextureLoader.prototype.load;
 THREE.TextureLoader.prototype.load=function(src,done){done(new THREE.Texture());};
 try{
  const gltf=await new Promise((resolve,reject)=>new THREE.GLTFLoader().parse(
   bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'',resolve,reject));
  cx.source=gltf.scene;
 }finally{THREE.TextureLoader.prototype.load=load;}
 run(`
 const scene=new THREE.Scene(),STREET={materials:{},steps:[]},STREET_TERRAIN=new Map();
 const lin=h=>new THREE.Color(h).convertSRGBToLinear(),cellKey=()=>0,topQuad=()=>{},toast=()=>{},registerDoor=()=>{};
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
 const ordinaryPanel=panel;
 scene.clear();
 qp.set('beacon','review');location.hostname='example.org';
 assert(!coveBeaconReview());
 location.hostname='127.0.0.1';
 prepareCove(layout);
 lighthouse();
 THREE.GLTFLoader.prototype.load=originalLoad;
 assert(COVE.fitting);
 const {pilot,rocker}=COVE.fitting;
 for(const key of ['x','y','z','radius'])assert.equal(panel[key],ordinaryPanel[key]);
 assert.equal(collideCove(new V3(panel.x,panel.y,panel.z),.36,panel.y),null);
 assert.equal(COVE.optic.children.length,1);
 assert.equal(COVE.optic.children[0].name,'Fresnel drum');
 assert(!COVE.display.getObjectByName('Frame').children.some(o=>o.material.name==='Beacon filament'));
 assert.equal(COVE.lit.length,2);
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
 const glass=COVE.lit.find(m=>m.name==='Pressed lamp prisms');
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
 console.log('Foyer and optic circuit passed on the shipped model. Rotating triangles',triangles,'swept radius',radius.toFixed(4));
 `);
}
checkBeacon().catch(e=>{console.error(e);process.exitCode=1;});
