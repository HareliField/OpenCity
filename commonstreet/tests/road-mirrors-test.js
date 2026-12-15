// Render-list and lens checks only. A browser pass is still needed for GL output.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js'),ctx=vm.createContext({THREE,console,assert,window:{}});
const run=source=>vm.runInContext(source,ctx);
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
run(read('lib/cannon.js'));
run(`
 const V3=THREE.Vector3,clamp=THREE.MathUtils.clamp,CANNON=window.CANNON;
 const QUALITY={level:0,physical:false},cars=[],scene=new THREE.Scene(),sky=new THREE.Mesh();
 const POST=true,REFL={uniforms:{reflOn:{value:1}}},MAT={asphalt:new THREE.MeshStandardMaterial(),fac:{}};
 const PAVING={},CONSTRUCTION={near:new Set(),coatings:new Map(),tintMaterials:new WeakMap()},sun=new THREE.DirectionalLight();
 const facade=MAT.fac.brick=new THREE.MeshStandardMaterial(),coat=facade.clone();
 CONSTRUCTION.coatings.set(facade,coat);
 const wall=new THREE.InstancedMesh(new THREE.BoxGeometry(),coat,12),chair=new THREE.Mesh();
 const oversized=new THREE.InstancedMesh(wall.geometry,coat,1);
 oversized.count=10000;
 CONSTRUCTION.near.add({x0:-12,x1:-6,z0:-20,z1:-4,partMeshes:[wall,chair,oversized]});
 wall.frustumCulled=oversized.frustumCulled=false;
 const pavement=new THREE.Mesh(new THREE.BoxGeometry(8,.02,12),MAT.asphalt);
 pavement.position.set(0,0,-12);scene.fog=new THREE.FogExp2(0x736557,.02);
 scene.add(pavement,sky,sun);scene.updateMatrixWorld();
 const prior={},exposures=[];
 let target=prior,fail=false,disposed=0;
 const renderer={
  shadowMap:{autoUpdate:false,needsUpdate:true},
  getRenderTarget(){return target;},
  setRenderTarget(value){target=value;},
  render(view,eye){
   assert.notEqual(view,scene);
   assert.equal(view.fog,scene.fog);
   assert(view.children.includes(sky)&&view.children.includes(sun));
   assert(!view.children.includes(car.mesh));
   assert.equal(REFL.uniforms.reflOn.value,0);
   assert(!this.shadowMap.needsUpdate);
   if(fail)throw Error('interrupted capture');
   const bodies=view.children.filter(o=>Array.isArray(o.material));
   const positions=bodies.map(b=>new V3().setFromMatrixPosition(b.matrixWorld));
   assert(!view.children.includes(chair)&&!view.children.includes(oversized));
   const streetNodes=view.children.filter(o=>o.isMesh&&o!==sky&&!Array.isArray(o.material)&&o.material!==wheelTire.material);
   exposures.push({target,view,eye:eye.clone(),positions,streetNodes,viewport:target.viewport.toArray([]),scissor:target.scissorTest&&target.scissor.toArray([]),street:view.children.includes(pavement),wall:view.children.includes(wall)});
  }
 };
`);
for(const file of ['phys','cargen','fleet','vehicle-components','coastal-coupe','road-mirrors'])run(read('js/vehicles/'+file+'.js'));
run(`
 physInit();
 wheelTire=new THREE.Mesh();
 function vehicle(x,z){
  const mesh=new THREE.Group(),c={type:'sport',spec:CARSPEC.sport,mesh,body3:{},paintColor:0x822435,
   beam:{visible:false},mats:Array.from({length:6},()=>new THREE.MeshStandardMaterial()),
   h:0,speed:0,vel:new V3(),pos:new V3(x,0,z),steerA:0};
  mesh.position.copy(c.pos);mesh.userData.vehicleCoordinates=true;scene.add(mesh);cars.push(c);return c;
 }
 const car=vehicle(0,0),trailing=vehicle(2,-8),ahead=vehicle(0,7);
 trailing.mesh.visible=false; // CityView excludes rear traffic on Low and Medium.
 const hero=CoastalCoupe.mount(car,scene);
 const u=hero.coastal.mirrors,live=u.rearLive.value;
 const shader={...THREE.ShaderLib.standard,uniforms:{}};
 hero.coastal.mats.vinyl.onBeforeCompile(shader);
 assert.equal(shader.uniforms.rearStreet,u.rearStreet);
 assert(shader.fragmentShader.includes('texture2D(rearStreet,at)'));
 assert(shader.vertexShader.includes('vSilver=uv'));
 const frame=(t,inside=true)=>RoadMirrors.update(t,car,inside);
 frame(0);assert(!exposures.length);
 car.seatedDriver={};frame(0,false);assert(!exposures.length);
 frame(0);const first=exposures[0];
 assert(first.street&&first.wall&&first.positions.length===1);
 const back=first.eye.getWorldDirection(new V3());
 assert(back.z<-.999&&back.y<0&&back.y>-.04);
 assert(Math.abs(new V3(0,1,-50).project(first.eye).y)<.1);
 assert.equal(first.target.width,288);
 assert.equal(u.rearStreet.value,first.target.texture);
 assert(first.positions[0].equals(trailing.mesh.position));
 assert(first.positions[0].clone().project(first.eye).x>0,'+X must land on driver left glass');
 assert.deepEqual(live.toArray([]),[1,1,1]);
 assert.equal(target,prior);assert.equal(REFL.uniforms.reflOn.value,1);
 assert(renderer.shadowMap.needsUpdate&&!trailing.mesh.visible);
 assert(!first.view.children.length&&pavement.parent===scene);
 const door=car.components.joints.get('DoorFrontR');
 door.state.phase=.7;frame(.02);assert.deepEqual(live.toArray([]),[1,1,0]);
 door.state.phase=0;frame(.04);assert.deepEqual(live.toArray([]),[1,1,1]);
 assert.equal(exposures.length,1);
 trailing.mesh.position.set(-2,0,-9);frame(.1);
 assert(exposures[1].positions[0].clone().project(exposures[1].eye).x<0);
 for(let i=0;i<20;i++)vehicle(.25,-12-i);
 frame(.2);assert.equal(exposures.at(-1).positions.length,4);
 CoastalCoupe.dent(car,.985,.9,.53,.07);frame(.21);
 assert(!hero.coastal.loose.size);assert.deepEqual(live.toArray([]),[1,1,0]);
 CoastalCoupe.dent(car,.985,.9,.53,.17);frame(.22);
 assert(hero.coastal.loose.has(1));assert.deepEqual(live.toArray([]),[1,1,0]);
 CoastalCoupe.repair(car);frame(.24);assert.deepEqual(live.toArray([]),[1,1,1]);
 first.target.addEventListener('dispose',()=>disposed++);
 QUALITY.level=1;frame(.26);assert.equal(disposed,1);
 assert.equal(exposures.at(-1).target.width,384);assert.equal(exposures.at(-1).positions.length,6);
 QUALITY.level=2;frame(.27);assert.equal(exposures.at(-1).target.width,480);
 assert.equal(exposures.at(-1).positions.length,8);
 car.mesh.rotation.y=Math.PI;frame(.28);
 assert(!exposures.at(-1).wall);assert.equal(exposures.at(-1).positions.length,1);
 assert(exposures.at(-1).positions[0].equals(ahead.mesh.position));
 fail=true;assert.throws(()=>frame(.5),/interrupted/);
 assert.equal(target,prior);assert.equal(REFL.uniforms.reflOn.value,1);assert(renderer.shadowMap.needsUpdate);
 fail=false;frame(.51,false);assert(!u.rearStreet.value&&live.lengthSq()===0);
 frame(.6);assert(u.rearStreet.value);car.dead=true;frame(.61);assert(!u.rearStreet.value);
 car.dead=false;frame(.7);
 const next=CoastalCoupe.mount(ahead,scene);ahead.seatedDriver={};
 RoadMirrors.update(.71,ahead,true);
 assert(!u.rearStreet.value&&next.coastal.mirrors.rearStreet.value);
 CoastalCoupe.dispose(ahead);assert(!next.coastal.mirrors.rearStreet.value);
 // Three independent views share the same texel budget in the review.
 globalThis.VerveSite={closed:false,roadMeshes:()=>[]};
 globalThis.VervePaving={materials:()=>({})};
 cars.length=0;
 const observer=vehicle(0,0),passing=vehicle(0,-13);
 const study=CoastalCoupe.mount(observer,scene);
 observer.seatedDriver={};
 const draw=t=>{exposures.length=0;RoadMirrors.update(t,observer,true);return exposures;};
 // Car +X is driver left, sampled from the rightmost quarter of the texture.
 const [right,left,centre]=draw(1);
 assert.deepEqual(right.viewport,[0,0,120,160]);assert.deepEqual(left.viewport,[360,0,120,160]);
 assert.deepEqual(centre.viewport,[120,0,240,160]);
 for(const e of exposures)assert.deepEqual(e.scissor,e.viewport);
 assert.equal(right.eye.position.x,-.985);assert.equal(left.eye.position.x,.985);
 assert.equal(centre.eye.position.y,1.116);
 const inView=(e,p)=>Math.abs(p.clone().project(e.eye).x)<1;
 assert(inView(centre,passing.mesh.position)&&!inView(right,passing.mesh.position)&&!inView(left,passing.mesh.position));
 for(const s of [-1,1]){
  const side=s<0?right:left,other=s<0?left:right;
  passing.mesh.position.set(s*3.6,0,-4.5);
  assert(inView(side,passing.mesh.position)&&!inView(centre,passing.mesh.position)&&!inView(other,passing.mesh.position));
  const a=passing.mesh.position.clone().project(side.eye).x;
  passing.mesh.position.z=-2.8;
  const b=passing.mesh.position.clone().project(side.eye).x;
  assert((b-a)*s>.22,'a passing vehicle moves to the outside of the door glass');
 }
 for(const yaw of [-Math.PI/2,Math.PI/2]){
  observer.mesh.rotation.y=yaw;observer.mesh.position.set(0,0,1.6);
  passing.mesh.position.copy(observer.mesh.position).add(new V3(0,0,-9).applyQuaternion(observer.mesh.quaternion));
  const views=draw(yaw<0?2:3);
  assert.equal(views.length,3);assert(inView(views[2],passing.mesh.position));
  for(const e of views)assert(e.positions.length<=1);
 }
 observer.components.joints.get('DoorFrontR').state.phase=1;
 assert.equal(draw(4).length,2);
 assert.deepEqual(study.coastal.mirrors.rearLive.value.toArray([]),[1,1,0]);
 fail=true;assert.throws(()=>draw(5),/interrupted/);fail=false;
 assert.equal(target,prior);assert(!right.target.scissorTest);
 assert.deepEqual(right.target.viewport.toArray([]),[0,0,480,160]);
 RoadMirrors.update(6,observer,false);assert(!study.coastal.mirrors.rearStreet.value);
 // At Verve the approach markings used to consume every draw on both
 // door eyes before the nested asphalt, leaving only a floating kerb.
 scene.remove(pavement);
 const p={asphalt:MAT.asphalt.clone(),warning:MAT.asphalt.clone()};
 VervePaving.materials=()=>p;
 function block(parent,mat,x,y,z,w,h,d){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 for(let i=0;i<60;i++)block(scene,p.warning,0,.01,-24-i*.1,30,.01,.03);
 const street=new THREE.Group(),horizon=new THREE.Group();
 horizon.name='Verve • beyond the crossings';
 scene.add(street,horizon);
 const surface=block(street,p.asphalt,0,-.02,-12,16,.04,32);
 VerveSite.roadMeshes=()=>[surface];
 const farWall=block(horizon,MAT.fac.panels=facade.clone(),0,9,-117,28,18,1);
 const trunks=new THREE.InstancedMesh(new THREE.BoxGeometry(),coat,2672);
 trunks.frustumCulled=false;trunks.name='Street fittings';horizon.add(trunks);
 const crowns=block(horizon,coat,6,5,-61,2,2,2);
 const shops=[];
 globalThis.SHOP_ROOMS=[-1,1].map(sign=>{
  const root=new THREE.Group(),shell=new THREE.Group();
  scene.add(root);root.add(shell);root.position.set(sign*12,0,-18);
  shops.push(block(shell,coat,0,2,0,.3,4,8));
  return {juniper:root};
 });
 observer.components.joints.get('DoorFrontR').state.phase=0;
 observer.mesh.rotation.y=0;observer.mesh.position.set(0,.135,0);
 cars.length=1;
 scene.updateMatrixWorld(true);
 function cast(e,y){
  const ray=new THREE.Raycaster();ray.setFromCamera({x:0,y},e.eye);
  ray.far=e.eye.far;
  return ray.intersectObjects(e.streetNodes.filter(m=>!m.isInstancedMesh),false)[0]?.object;
 }
 for(const level of [0,1,2]){
  QUALITY.level=level;
  const frames=draw(7+level);
  assert.equal(frames.length,3);
  frames.forEach((e,i)=>{
   const share=i===2?.5:.25,nodes=e.streetNodes;
   assert.equal(e.target.width,[288,384,480][level]);
   assert(nodes.length<=Math.floor([30,42,56][level]*share));
   assert.equal(new Set(nodes).size,nodes.length);
   const triangles=nodes.reduce((sum,m)=>sum+Math.min(m.geometry.drawRange.count,m.geometry.index.count)/3*(m.isInstancedMesh?m.count:1),0);
   assert(triangles<=[55000,78000,108000][level]*share);
   assert.equal(nodes.includes(trunks),i===2&&level>0);
   assert.equal(nodes.includes(crowns),nodes.includes(trunks));
   assert(cast(e,-.75)===surface,'the lower glass sees pavement');
   assert(cast(e,.33)===(i===2?farWall:shops[i]),'correct side of the street above the road');
   if(i!==2)assert(!nodes.includes(shops[1-i]));
  });
 }
 SHOP_ROOMS[0].juniper.visible=false;
 surface.geometry.setDrawRange(0,0);
 const masked=draw(10);
 assert(!masked[0].streetNodes.includes(shops[0]));
 assert(masked.every(e=>!e.streetNodes.includes(surface)));
 assert(!SHOP_ROOMS[0].juniper.visible&&surface.parent===street&&farWall.parent===horizon);
 RoadMirrors.update(11,observer,false);
 CoastalCoupe.dispose(observer);
 console.log('Rear glass orientation, traffic, cadence, capture limits, door damage, repairs and cleanup passed.');
`);
