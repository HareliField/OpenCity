// Verve Street. Exercise the real sport suspension and service parts without a city boot.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const context=vm.createContext({THREE,console,assert,window:{},performance,setTimeout});
const run=source=>vm.runInContext(source,context);
if(process.argv.includes('--review'))context.VerveSite={closed:false,sample:()=>null,grateOffset:()=>0};
run(read('lib/cannon.js'));
run(`
 const V3=THREE.Vector3,clamp=THREE.MathUtils.clamp,CANNON=window.CANNON;
 const scene=new THREE.Scene(),QUALITY={physical:true,level:2},cars=[];
 // This harness isolates the car with no outdoor dressing or network.
 const sceneryPool={trim(){assert.equal(OUTDOOR_MODELS.length,0);}};
 const emit=()=>{},toast=()=>{},requestScenery=()=>null,lin=h=>new THREE.Color(h).convertSRGBToLinear();
`);
for(const file of ['environment/weather','environment/weather-cover','vehicles/phys','vehicles/cargen',
 'vehicles/fleet','vehicles/vehicle-components','vehicles/coastal-coupe','vehicles/road-mirrors','scenery/scenery'])run(read('js/'+file+'.js'));
const game=read('js/game.js');
run(game.slice(game.indexOf('function paintCar('),game.indexOf('function removeCar(')));
run(game.slice(game.indexOf('const _cqc='),game.indexOf('function damageCar(')));
run('CoastalCoupe.prepare()').then(()=>run(`
 const player={pos:new V3()},caseCamera={},updateDetailLOD=()=>{},updateDoorModels=()=>{},PROPS={list:[]};
 const groundY=()=>0;
 const weather=new CoastalWeather(70,10),weatherCover=new WeatherCoverMap();
 weather.wetness=weather.snowCover=0;
 const layout=CoastalCoupe.layouts.coupe;
 const close=(a,b,tol=1e-5)=>assert(Math.abs(a-b)<tol,a+' differs from '+b);
 const point=new V3(),box=o=>new THREE.Box3().setFromObject(o);
 function eachPoint(mesh,fn){
  const a=mesh.geometry.attributes.position;
  for(let i=0;i<a.count;i++)fn(point.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld));
 }
 function checkSilver(mesh,side,loose=false){
  const {attributes:{position,uv},index}=mesh.geometry;
  const n=side?16:20,u=4.5+2*side;
  // Existing UV islands identify the silver even after detachment.
  let first=0;
  while(first<uv.count&&Math.abs(uv.getX(first)-u)>.501)first++;
  assert(first<uv.count);
  const rim=first+2*(n+1),end=rim+n;
  const a=new V3(),b=new V3(),c=new V3();
  for(let k=index.count-3*(n-2);k<index.count;k+=3){
   for(let j=0;j<3;j++)assert(index.getX(k+j)>=rim&&index.getX(k+j)<end);
   a.fromBufferAttribute(position,index.getX(k));
   b.fromBufferAttribute(position,index.getX(k+1));
   c.fromBufferAttribute(position,index.getX(k+2));
   assert(b.sub(a).cross(c.sub(a)).z*(side||1)>1e-10,'nondegenerate cap with matching winding');
  }
  // Cast in the part's local frame so that the door swing and loose
  // body's orientation do not affect the 1 mm centre coverage check.
  const local=new THREE.Mesh(mesh.geometry,mesh.material),ray=new THREE.Raycaster();
  const x=loose?0:side?side*.985:.045,y=loose?0:side?.915:1.116;
  for(const radius of [0,.00085,.0011,.015])for(let i=0;i<(radius?8:1);i++){
   const angle=.133+i*Math.PI/4,dx=radius*Math.cos(angle),dy=radius*Math.sin(angle);
   ray.set(new V3(x+dx,y+dy,-1),new V3(0,0,1));
   const hit=ray.intersectObject(local).find(h=>h.face.a>=first&&h.face.a<=end+1);
   assert(hit,'uncovered glass at '+[side,dx,dy]);
   close(hit.uv.x,u+dx/(side?.168:.218));
   close(hit.uv.y,.5+dy/(side?.098:.062));
  }
 }
 const tints=new Set(),counts=[];
 for(const variant of [0,1,2]){
  const root=layout.build({variant});
  root.updateMatrixWorld(true);
  let draws=0,triangles=0;
  root.traverse(node=>{
   if(!node.isMesh)return;
   draws++;triangles+=node.geometry.index.count/3;
   for(const k of ['position','normal','color','uv'])assert(node.geometry.attributes[k].array.every(Number.isFinite),node.name+' '+k);
   if(node.userData.lacquer)tints.add(node.material.color.getHex());
  });
  counts.push([triangles,draws]);assert(triangles<=55000&&draws<=35);
  const b=box(root);
  close(b.min.y,0);close(b.max.y,1.25,.001);
  close(b.min.z,-2.26,.01);close(b.max.z,2.26,.01);
  const body=box(root.getObjectByName('Fixed wings, sills, roof and bumpers'));
  close(body.max.x,.94,.005);close(body.min.x,-.94,.005);
  const rims=root.children.filter(n=>n.name==='WheelPrototype');
  assert.equal(rims.length,4);assert.equal(rims[0].children[0].geometry,rims[3].children[0].geometry);
  close(rims[0].position.distanceTo(rims[2].position),2.8024);
  // Wheel envelope under full lock, sampled across both steering directions
  // with moderate compression. Check against actual lining vertices as well.
  let margin=Infinity;
  const tyre=rims[0].children[0],lining=root.getObjectByName('Gaskets, wheelhouses, trim and grilles');
  for(let yaw=-.84;yaw<.841;yaw+=.04){
   rims[0].rotation.y=yaw;root.updateMatrixWorld(true);
   eachPoint(tyre,p=>{
    const z=p.z-1.4012,y=Math.max(0,p.y-.345+.021);
    margin=Math.min(margin,.393-Math.hypot(y,z),p.x-.46);
   });
   const inv=rims[0].matrixWorld.clone().invert();
   eachPoint(lining,p=>{
    p.applyMatrix4(inv);
    if(Math.abs(p.x)<=.115&&Math.hypot(p.y,p.z)<=.345)assert.fail('wheelhouse intrudes at '+p.toArray());
   });
  }
  assert(margin>0,'clearance '+margin);
  if(!variant)console.log('minimum sampled wheel clearance (mm)',(margin*1000).toFixed(2));
  const closed=root.getObjectByName('Bonnet').getWorldPosition(new V3());
  for(const [i,[title]] of layout.views.entries()){
   for(let k=0;k<(title==='Mirror'?72:18);k++)layout.advance(root,1/30,i);
   root.updateMatrixWorld(true);
   root.traverse(n=>assert(n.matrixWorld.elements.every(Number.isFinite),title+' '+n.name));
   if(title==='Impact'){
    assert(root.getObjectByName('Lens glass').children[0]?.geometry.attributes.position.count>30);
    assert(root.getObjectByName('Windshield').children.some(n=>n.isLineSegments));
    if(!variant){
     const tag=root.getObjectByName('Registration plates'),ray=new THREE.Raycaster(),dir=new V3(0,0,-1);
     eachPoint(tag,p=>{
      if(p.z<0)return;
      ray.set(new V3(p.x,p.y,4),dir);
      assert.equal(ray.intersectObject(root,true)[0].object.name,tag.name,'plate clipped after impact');
     });
    }
   }
   if(title==='Side'||title==='Impact'||title==='Cabin'){
    close(root.getObjectByName('Bonnet').getWorldPosition(point).distanceTo(closed),0);
    close(root.getObjectByName('DoorFrontR').parent.rotation.y,0);
   }
   if(title==='Cabin')assert(!root.getObjectByName('Lens glass').children.length);
   if(title==='Cabin')assert(!root.getObjectByName('Windshield').children.some(n=>n.visible&&n.isLineSegments));
   if(title==='Engine'){
    const stay=root.getObjectByName('Bonnet stay piston');
    assert(stay.scale.y>.71&&stay.scale.y<1.1,stay.scale.y);
    const hinge=root.getObjectByName('Bonnet');
    const mount=hinge.localToWorld(new V3(.55,.756,1.544));
    close(stay.localToWorld(new V3(.55,1,0)).distanceTo(mount),0);
   }
   if(title==='Mirror'){
    const loose=root.getObjectByName('Detached mirror');assert(loose);
    close(loose.position.y,.062,.006);assert.equal(loose.children.length,2);
    layout.advance(root,1/60,0);assert(!root.getObjectByName('Detached mirror'));
    assert.equal(PH.w.bodies.length,1);
   }
  }
 }
 console.log('tris/draws for garnet, green, champagne',counts);assert.equal(tints.size,3);
 function vehicle(){
  const mesh=new THREE.Group(),body3=new THREE.Mesh(carGeo('sport').geo);
  scene.add(mesh);mesh.add(body3);mesh.userData.vehicleCoordinates=true;
  const mats=Array.from({length:6},()=>new THREE.MeshStandardMaterial());
  mats[5].userData.plate='AH 5271';
  const c={type:'sport',spec:CARSPEC.sport,mesh,body3,mats,plate:mats[5].userData.plate,
   paintMaterial:mats[0],paintColor:0x711b29,beam:{visible:false},snowDepth:{value:0},
   pos:new V3(),vel:new V3(),h:0,spin:0,speed:0,hp:90,max:90,heroWanted:true};
  const bulb=new THREE.BoxGeometry(.08,.05,.04);
  c.turnLamps={left:new THREE.Mesh(bulb),right:new THREE.Mesh(bulb)};
  mesh.add(c.turnLamps.left,c.turnLamps.right);
  cars.push(c);
  CoastalCoupe.mount(c,scene);
  updateOutdoorModels(1,0,0);
  assert(c.hero.coastal&&c.heroLoading&&c.heroWanted);
  return c;
 }
 for(const rate of [24,30,60,'stall']){
  PH.cars.length=PH.hits.length=PH.accumulator=0;physInit();
  QUALITY.level=rate===24?2:0;QUALITY.physical=QUALITY.level===2;
  const c=vehicle(),hero=c.hero,v=c.components;
  const {mirrors}=hero.coastal;
  assert(mirrors&&!mirrors.rearStreet.value);
  checkSilver(hero.coastal.cluster.node,0);
  for(const sign of [-1,1]){
   const door=v.joints.get(sign>0?'DoorFrontR':'DoorFrontL').part;
   const card=door.children.find(n=>n.userData.silver!==undefined);
   const {position,uv}=card.geometry.attributes;
   const first=card.userData.silver;
   const west=position.getX(first)>position.getX(first+8)?first:first+8,east=west===first?first+8:first;
   close(uv.getX(west),5+2*sign);close(uv.getX(east),4+2*sign);
   assert(uv.getY(first+4)>uv.getY(first+12));
   checkSilver(card,sign);
  }
  wheelTiles=new THREE.InstancedBufferAttribute(new Float32Array(4),1);
  [wheelTire,wheelRim,contactShadows]=[0,1,2].map(()=>new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),5));
  assert.equal(c.turnLamps.left.geometry,hero.coastal.mats.indicator);
  c.beam.visible=true;c.mats[4]=LENS.tailBrake;
  updateHeroLights(c);
  assert(hero.coastal.mats.head.emissive.r>1.5&&hero.coastal.mats.tail.emissive.r>2);
  assert.equal(v.joints.size,3);assert.equal(v.panes.size,6);
  assert.equal(hero.shell.getObjectByName('Registration plates').material.userData.plate,c.plate);
  assert(!c.body3.visible);assert.equal(c.spec.mass,1350);
  physCarOn(c);
  assert.equal(c.body.sleepState,CANNON.Body.SLEEPING);
  wheelBegin();pushWheels(c,1/30);wheelEnd();
  assert.equal(contactShadows.count,globalThis.VerveSite?5:4,'four patches plus the review body shadow');
  if(globalThis.VerveSite){
   const {support,mats}=hero.coastal;
   assert(support);close(support.plane.value.y,1);
   const shader={...THREE.ShaderLib.standard,uniforms:{}};
   mats.rubber.onBeforeCompile(shader);
   assert.equal(shader.uniforms.tyreSupport,support.plane);
   assert(shader.vertexShader.includes('dot(tyreSupport,modelMatrix'));
   globalThis.WETCODE='';
   mats.paint.onBeforeCompile(shader);
   assert(shader.fragmentShader.includes('float swage=')&&shader.uniforms.uPanelSnow);
  }
  assert.equal(wheelRim.count,0);
  const step=k=>rate==='stall'?(k%13===5?.196:1/60):1/rate;
  for(const [name,at] of [['Bonnet',new V3(0,0,2.68)],['DoorFrontR',new V3(1.44,0,-.53)]]){
   const j=v.joints.get(name),pivot=j.pivot.clone(),action=vehicleServiceAction(c,at);
   assert(action&&/^OPEN/.test(action.label),name);action.fn();
   const before=c.body.shapes.length;
   for(let k=0;k<50;k++){
    updateVehicleAssembly(c,step(k));assert(j.state.phase>=0&&j.state.phase<=1);
    close(pivot.distanceTo(j.joint.position),0);
    assert(c.body.shapeOffsets.every(p=>Number.isFinite(p.x+p.y+p.z)));
    if(j.state.phase>.024)assert(c.body.shapes.includes(j.collision));
   }
   close(j.state.phase,1);assert.equal(c.body.shapes.length,before+1);
   if(name==='DoorFrontR'){
    const door=new THREE.Box3();j.part.updateWorldMatrix(true,true);j.part.traverse(o=>{if(o.isMesh)eachPoint(o,p=>door.expandByPoint(p));});assert(door.max.x>1.98&&door.max.x<2.23,door.max.x);
    assert(box(v.panes.get('GlassFrontR').node).max.x>1.85);
   }
   c.speed=2;for(let k=0;k<50;k++)updateVehicleAssembly(c,step(k));
   close(j.state.phase,0);assert.equal(c.body.shapes.length,before);c.speed=0;
  }
  const post=physBox(1.44,1.448,0,1.6,-.24,-.16);
  const doorState=v.joints.get('DoorFrontR').state;
  doorState.target=1;
  for(let i=0;i<60;i++)updateVehicleAssembly(c,step(i));
  assert(doorState.phase>.05&&doorState.phase<.8,'8 mm post must block the door');
  PH.w.removeBody(post);
  updateVehicleAssembly(c,.75);close(doorState.phase,1);
  PH.w.addBody(post);doorState.target=0;
  updateVehicleAssembly(c,.75);assert(doorState.phase>.2,'obstruction while closing');
  PH.w.removeBody(post);updateVehicleAssembly(c,.75);close(doorState.phase,0);
  // A glancing contact below the release threshold dents the side. A severe
  // one drops only the struck housing. Repairs reclaim the dynamic body.
  const totalMass=c.body.mass,bodies=PH.w.bodies.length;
  const mirror=c.components.joints.get('DoorFrontR').part.children[0],indices=mirror.geometry.index.array;
  carDent(c,.985,.83,.522,.07);assert(!hero.coastal.loose.size);
  for(let repeat=0;repeat<2;repeat++)carDent(c,.985,.83,.522,.175);
  assert.equal(hero.coastal.loose.size,1);assert.equal(PH.w.bodies.length,bodies+1);
  const loose=hero.coastal.loose.get(1);
  assert.notDeepEqual(indices,mirror.geometry.index.array);
  const card=v.joints.get('DoorFrontR').part.children.find(n=>n.userData.silver!==undefined);
  const piece=loose.root.children.find(n=>n.material===card.material);
  const [start,end]=card.userData.mirror,originalIds=card.userData.undented.index.array;
  let next=0;
  for(let i=0;i<originalIds.length;i++){
   const id=originalIds[i],inside=id>=start&&id<end;
   assert.equal(card.geometry.index.getX(i),inside?0:id);
   if(inside)assert.equal(piece.geometry.index.getX(next++),id-start);
  }
  assert.equal(piece.geometry.index.count,next);
  checkSilver(piece,1,true);
  close(c.body.mass+loose.body.mass,totalMass);
  for(let k=0;k<155;k++)physStep(step(k));
  close(loose.root.position.y,.062,.006);
  assert.equal(loose.body.sleepState,CANNON.Body.SLEEPING);
  repairCar(c,0x711b29);assert.equal(c.body.mass,totalMass);assert.equal(PH.w.bodies.length,bodies);
  assert.equal(indices,mirror.geometry.index.array);assert(!hero.coastal.loose.size);
  assert(card.geometry.index.array===originalIds);
  checkSilver(card,1);
  // Ground contact at rest and on an elevated deck with real suspension rays.
  c.driver='player';c.body.wakeUp();
  physBox(4,14,0,.16,-6,24,PH.mat.concrete);
  for(const high of [false,true]){
   physCarSet(c,high?9:0,0,0);
   if(high)c.body.position.y+=.16;
   weather.wetness=high?1:0;
   for(let k=0;k<100;k++){
    physCarControl(c,0,k>65?1:0,true);physStep(step(k));physCarRead(c);syncCarMesh(c);
   }
   assert.equal(c.veh.numWheelsOnGround,4);
   if(globalThis.VerveSite){
    wheelBegin();wheelEnd();
    const plane=hero.coastal.support.plane.value;
    assert.equal(contactShadows.count,1);close(plane.y,1);close(plane.w,high?-.16:0,.002);
    const hit=c.veh.wheelInfos[0].raycastResult;
    hit.hitPointWorld.y+=.17;
    wheelBegin();wheelEnd();
    assert.equal(contactShadows.count,0,'no false contact across a kerb');
    close(plane.w,1);
    hit.hitPointWorld.y-=.17;
   }
   for(let i=0;i<4;i++){
    const wheel=c.veh.wheelInfos[i];c.veh.updateWheelTransform(i);
    const t=wheel.worldTransform,pose=hero.wheels[i];
    heroWheel(c,i,t.position,t.quaternion,true);pose.updateMatrixWorld(true);
    let low=Infinity;eachPoint(pose.children[0],p=>low=Math.min(low,p.y));
    close(low,high?.16:0,.003);close(wheel.raycastResult.hitPointWorld.y,high?.16:0);
   }
   assert(c.veh.wheelInfos[0].steering>.7);
  }
  if(globalThis.VerveSite){
   for(const speed of [-3,3]){
    physCarSet(c,0,0,0,speed);
    const distance=c.pos.z;
    for(let k=0;k<30;k++){
     physCarControl(c,0,0,false);physStep(step(k));physCarRead(c);syncCarMesh(c);
    }
    for(const w of c.veh.wheelInfos){
     assert(w.raycastResult.body,'loaded tyre');
     close(w.rotation*c.spec.wr,c.pos.z-distance,.035);
    }
   }
  }
  const door=v.joints.get('DoorFrontR').part.children[0],original=door.geometry;
  carDent(c,.934,.542,-.3,.124);
  assert.notEqual(door.geometry,original);assert.notDeepEqual(door.geometry.attributes.position.array,original.attributes.position.array);
  const pane=v.panes.get('GlassFrontR');assert(impactVehicleGlass(c,pane.centre,10));assert(!pane.node.visible);
  assert(impactVehicleGlass(c,new V3(.2,.56,2.25),16));
  assert(!impactVehicleGlass(c,new V3(.2,.56,2.25),16));
  updateOutdoorModels(1,c.pos.x+55,c.pos.z);assert(!c.body3.visible);
  wheelBegin();pushWheels(c,1/30);wheelEnd();
  assert(c.body3.visible&&!v.section.visible&&!hero.shell.visible&&hero.far);
  assert.equal(wheelRim.count,4);assert(hero.wheels.every(node=>!node.visible));
  updateOutdoorModels(1,c.pos.x+20,c.pos.z);assert(c.body3.visible);
  wheelBegin();pushWheels(c,1/30);wheelEnd();
  assert(!c.body3.visible&&v.section.visible&&!pane.node.visible);
  assert.equal(wheelRim.count,0);assert(hero.wheels.every(node=>node.visible));
  repairCar(c,0x013440);assert(pane.node.visible);assert(!hero.deformed);assert.equal(door.geometry,original);
  assert(door.material.color.equals(lin(0x013440)));
  releaseVehicleComponents(c);physCarOff(c);removeHeroCoupe(c);
  assert.equal(c.hero,null);assert.equal(c.turnLamps.left.geometry,hero.coastal.originalSignal);
  scene.remove(c.mesh);cars.pop();assert.equal(PH.cars.length,0);assert.equal(scene.children.length,0);
 }
console.log('Coupe dimensions, panels, rolling clearance, deck contacts, damage, LOD and repair passed at 24/30/60 Hz with a stall case.');
`)).then(checkDriver).catch(error=>{console.error(error);process.exitCode=1;});

// The wheel solver and the camera consume the fitted player, so test the actual
// skinned player vertices, including both shoes, after a full entry and exit.
async function checkDriver(){
 Object.assign(context,{TextDecoder,self:{URL},navigator:{userAgent:'node'}});
 for(const file of ['lib/GLTFLoader.js','lib/SkeletonUtils.js','js/residents/chars.js'])run(read(file));
 async function load(name){
  const data=JSON.parse(read('models/'+name+'.json'));
  if(data.materials)data.materials=data.materials.map(({name})=>({name}));
  return new Promise((resolve,reject)=>new THREE.GLTFLoader().parse(JSON.stringify(data),'',resolve,reject));
 }
 const cast=JSON.parse(read('models/cast.json')),name=Object.keys(cast).find(id=>cast[id]==='player');
 context.template=await load(name);context.motion=await load('anim_x');context.playerName=name;
 const car=run(`
  player.c={name:playerName};addAnimSource('x',motion,0,null);addTemplate(playerName,template,'player','x',{});
  const occupied=vehicle();occupied.driver='player';occupied.phys=true;occupied.steerA=0;
  CoastalCoupe.driver(occupied);occupied.mesh.updateMatrixWorld(true);occupied;
 `);
 const seat=car.seatedDriver;
 assert.equal(seat.name,name);assert.equal(seat.model.scale.x,context.template.scene.scale.x);
 // WebGL unpacks normalized integer weights automatically. The shipped CPU
 // boneTransform helper needs floats for comparison with the rendered body.
 const point=new THREE.Vector3(),high=new THREE.Vector3(0,0,0);
 let low=Infinity,seatY=Infinity,headroom=Infinity;
 seat.model.traverse(o=>{
  if(!o.isSkinnedMesh||!o.visible)return;
  const g=o.geometry;
  for(const key of ['position','skinWeight']){
   const src=g.attributes[key];if(!src.normalized)continue;
   const max={Int16Array:32767,Uint16Array:65535,Uint8Array:255}[src.array.constructor.name];
   const values=new Float32Array(src.count*src.itemSize);
   const keys=['getX','getY','getZ','getW'];
   for(let i=0;i<src.count;i++)for(let k=0;k<src.itemSize;k++)values[i*src.itemSize+k]=Math.max(-1,src[keys[k]](i)/max);
   g.setAttribute(key,new THREE.BufferAttribute(values,src.itemSize));
  }
  for(let i=0;i<g.attributes.position.count;i++){
   o.boneTransform(i,point).applyMatrix4(o.matrixWorld);
   if(point.y>high.y)high.copy(point);
   if(point.z>0)low=Math.min(point.y,low);
   if(point.z<0)seatY=Math.min(point.y,seatY);
  }
 });
 const ceiling=car.mesh.getObjectByName('Gaskets, wheelhouses, trim and grilles');
 const hit=new THREE.Raycaster(high,new THREE.Vector3(0,1,0)).intersectObject(ceiling)[0];
 assert(hit&&hit.distance<.1);headroom=hit.distance;
 assert(low>.2225&&low<.239,low);assert(headroom>.018,headroom);
 assert(seatY>=.259&&seatY<.28,seatY);
 const {cluster}=car.hero.coastal,speedHand=()=>cluster.node.geometry.attributes.position.getX(cluster.first+6);
 const stopped=speedHand();
 let error=0,flex=0,maxAngle=-Infinity,minGrip=Infinity,maxGrip=-Infinity;
 let minThumb=Infinity,maxThumb=-Infinity;
 for(const steer of Array.from({length:85},(_,i)=>(i-42)*.02)){
  car.mesh.position.set(93,.14,108);car.mesh.rotation.set(.04,1.19,.01,'YXZ');
  car.steerA=steer;car.speed=23;run('CoastalCoupe.driver(occupied)');
  assert.notEqual(speedHand(),stopped);assert(cluster.rpm>.1);
  // No sleeve above the lower edge of the windscreen. Use the rendered
  // vertices in the central forward field, including on the banked pose.
  car.mesh.updateMatrixWorld(true);
  const inverse=car.mesh.matrixWorld.clone().invert();
  const eye=seat.bones.Bip01_Head.getWorldPosition(new THREE.Vector3()).applyMatrix4(inverse);
  eye.y+=.085;eye.z+=.117;
  // Cast from the actual driver's eye on the banked pose. The upper rim
  // previously cut straight through both dials. At full lock one spoke can
  // cross a dial, but the opposite clock must remain clear.
  const ray=new THREE.Raycaster(),worldEye=eye.clone().applyMatrix4(car.mesh.matrixWorld);
  const blocked=[347,675].map(cx=>{
   const x=.414+(.5-cx/1024)*.435;
   let count=0;
   for(let k=0;k<25;k++){
    const a=k*Math.PI/12,r=k===24?0:.054;
    const mark=new THREE.Vector3(x+r*Math.cos(a),.773+r*Math.sin(a),.275).applyMatrix4(car.mesh.matrixWorld);
    ray.set(worldEye,mark.sub(worldEye).normalize());
    if(ray.intersectObject(car.steeringWheel).length)count++;
    if(steer===0){
     const first=ray.intersectObject(car.components.cabin,true)[0];
     assert.equal(first.object.name,k===24?'Instruments, fascia and fittings':'Analogue clocks and stereo');
    }
   }
   return count;
  });
  assert.equal(Math.min(...blocked),0);
  if(Math.abs(steer)<=.11)assert.equal(Math.max(...blocked),0);
  // Measure the contact on the skin. The middle knuckle must stay outside
  // the rim, with the four pads curling around the far side towards the hub.
  const wheelSpace=car.steeringWheel.matrixWorld.clone().invert();
  const grip=[1,-1].map(s=>({at:new THREE.Vector3(s*.157,.038,-.012),palm:Infinity,pads:Array(5).fill(Infinity)}));
  const skin=new THREE.Vector3();
  seat.model.traverse(o=>{
   if(!o.isSkinnedMesh||!o.visible)return;
   const local=inverse.clone().multiply(o.matrixWorld);
   const labels=o.skeleton.bones.map(b=>/^Bip01_([LR])_(?:Hand|Finger([0-4])?([12])?)$/.exec(b.name));
   for(let i=0;i<o.geometry.attributes.position.count;i++){
    o.boneTransform(i,point);
    const match=labels[o.geometry.attributes.skinIndex.getX(i)];
    if(match){
     const hand=grip[match[1]==='L'?0:1];
     skin.copy(point).applyMatrix4(o.matrixWorld).applyMatrix4(wheelSpace);
     hand.palm=Math.min(hand.palm,skin.distanceTo(hand.at));
     if(match[3]==='2'){
      const d=Math.hypot(Math.hypot(skin.x,skin.y)-.158,skin.z)-.015;
      hand.pads[match[2]]=Math.min(hand.pads[match[2]],d);
     }
    }
    point.applyMatrix4(local).sub(eye);
    if(point.z>.12&&Math.abs(point.x)<point.z*.55)maxAngle=Math.max(maxAngle,Math.atan2(point.y,point.z));
   }
  });
  for(const hand of grip){
   error=Math.max(error,hand.palm);
   minThumb=Math.min(minThumb,hand.pads[0]);maxThumb=Math.max(maxThumb,hand.pads[0]);
   minGrip=Math.min(minGrip,...hand.pads);
   maxGrip=Math.max(maxGrip,...hand.pads);
  }
  for(const side of [-1,1]){
   const knuckle=seat.bones['Bip01_'+(side>0?'L':'R')+'_Finger2'].getWorldPosition(point);
   const local=knuckle.clone().applyMatrix4(wheelSpace);
   assert(Math.hypot(local.x,local.y)>.173&&Math.hypot(local.x,local.y)<.2);
   const arm=seat.arms.find(a=>a.sign===side);
   const wrist=arm.wrist.getWorldPosition(new THREE.Vector3());
   const forearm=wrist.clone().sub(arm.elbow.getWorldPosition(new THREE.Vector3()));
   flex=Math.max(flex,forearm.angleTo(knuckle.clone().sub(wrist)));
  }
 }
 assert(minGrip>-.005&&maxGrip<.009,[minGrip,maxGrip].join('/'));
 if(context.VerveSite)assert(minThumb>-.0015&&maxThumb<.0025,'thumb to rim '+[minThumb,maxThumb]);
 assert(error<.018,error);assert(flex<.26,flex);assert(maxAngle<-.165&&Number.isFinite(maxAngle),maxAngle);
 car.driver=null;run('CoastalCoupe.driver(occupied)');
 assert.equal(car.seatedDriver,null);assert.equal(seat.model.parent,null);
 run('releaseVehicleComponents(occupied);removeHeroCoupe(occupied);scene.remove(occupied.mesh);cars.pop()');
 console.log('Player clearances (mm)',{shoe:Math.round((low-.2225)*1000),roof:Math.round(headroom*1000),
  thumbGaps:[minThumb,maxThumb].map(d=>Math.round(d*10000)/10),
  seatCompression:Math.round((.263-seatY)*1000),worstPalmError:Math.round(error*1000),
  fingerGaps:[minGrip,maxGrip].map(d=>Math.round(d*1000)),wristFlexDeg:Math.round(flex*180/Math.PI),centralSleeveDeg:Math.round(maxAngle*180/Math.PI)});
}
