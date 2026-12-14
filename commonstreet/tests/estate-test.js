// CS01 · same wagon, split sections and 48 m scenery switch as the street.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),noop=()=>{};
const canvas={getContext:()=>({fillRect:noop,strokeRect:noop,fillText:noop,beginPath:noop,stroke:noop,
 moveTo:noop,lineTo:noop,createLinearGradient:()=>({addColorStop:noop})})};
const ctx=vm.createContext({window:{},console,THREE,noop,assert,document:{createElement:()=>canvas}});
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const run=(s,name)=>vm.runInContext(s,ctx,{filename:name});
function region(id,a,b){
 const text=read('js/'+id+'.js');
 run(text.slice(text.indexOf(a),text.indexOf(b)),id);
}
run(read('lib/cannon.js'));
run(`
 const CANNON=window.CANNON,V3=THREE.Vector3,clamp=THREE.MathUtils.clamp;
 const QUALITY={level:2,physical:true},unitBox=new THREE.BoxGeometry(),scene=new THREE.Scene();
 const weather={wetness:0,snowCover:0,headlights:1},weatherCover={heightAt:()=>0};
 const player={pos:new V3(0,0,0)},caseCamera={},cars=[],sceneryPool={trim:noop};
 const updateDoorModels=noop,updatePropModels=noop,updateDetailLOD=noop,emit=noop,updateHeroLights=noop,toast=noop;
 const PoliceDepartment={plateSerial:2823},requests=[],requestScenery=id=>{requests.push(id);return null;};
`);
for(const id of ['vehicles/phys','vehicles/cargen','vehicles/fleet','vehicles/estate','vehicles/vehicle-components','vehicles/coastal-coupe'])
 run(read('js/'+id+'.js'),id);
region('scenery/scenery','/* Reviewed GLB','function updatePropModels(');
region('game','function setCarLights(','function updateHeadlights(');
region('game','function syncCarMesh(','function pushWheels(');
run(`
 beamMat=new THREE.MeshBasicMaterial();beamGeo=new THREE.PlaneGeometry();tailSpill=new THREE.Texture();
 const type='volvo240',spec=CARSPEC[type],G=carGeo(type),M=makeCarMesh(type,0x0d4a30,'none');
 const c={mesh:M.grp,body3:M.body,mats:M.mats,beam:M.beam,rearGlow:M.rearGlow,type,spec,pos:new V3(),vel:new V3(),
   h:0,speed:0,steerA:0,hp:spec.hp,max:spec.hp,plate:'AH 2823'};
 cars.push(c);scene.add(c.mesh);
 const close=(a,b,t=.00001)=>assert(Math.abs(a-b)<t,a+' differs from '+b);
 assert(!carGeo('rav4').sections,'other vehicles keep their existing loft');
 assert.equal(G.geo.index.count,[...G.sections.values()].reduce((sum,g)=>sum+g.index.count,0));
 assert.equal(M.mats[2],G.fittings);
 assert.equal(WHEEL_TRIMS.find(r=>r[0]===type)[3],15);
 spec.wheelTile=WHEEL_TRIMS.findIndex(r=>r[0]===type);
 const wheel=new THREE.InstancedMesh(new THREE.CylinderGeometry(),new THREE.MeshStandardMaterial(),4);
 const tiles=new THREE.InstancedBufferAttribute(new Float32Array(4),1);
 EstateReview.tyreFinish(wheel,tiles);
 const shader={...THREE.ShaderLib.standard,uniforms:{}};
 wheel.material.onBeforeCompile(shader);
 assert.equal(wheel.geometry.attributes.wheelTile,tiles);
 assert(shader.fragmentShader.includes('estateTyre.w-'+spec.wheelTile.toFixed(1)));
 const p=G.geo.attributes.position;
 for(const a of Object.values(G.geo.attributes))assert(a.count===p.count&&a.array.every(Number.isFinite));
 assert(G.geo.index.array.every(i=>i<p.count));
 const stream=r=>{updateOutdoorModels(.7,r,0);scene.updateMatrixWorld(true);};
 stream(48.01);assert(!c.components);
 stream(47.99);
 const v=c.components;
 assert(v.cabin&&v.wheel&&v.joints.size===5&&v.panes.size===8);assert(!requests.includes('passenger-cabin'));
 assert.equal(v.cabin.getObjectByName('Steering wheel'),v.wheel);

 const ray=(from,to)=>{
  const a=new V3(...from),dir=new V3(...to).sub(a).normalize();
  const hits=new THREE.Raycaster(a,dir).intersectObject(c.mesh,true);
  return hits.find(hit=>{for(let n=hit.object;n;n=n.parent)if(!n.visible)return false;return true;});
 };
 const intervals=[2,8,20,45,47.99,48,48.01,60,45,2];
 for(const [i,r] of intervals.entries()){
  QUALITY.level=i%3;stream(r);
  assert.equal(v.section.visible,r<48);assert.equal(v.cabin.visible,r<48);
  assert.equal(c.body3.geometry,r<48?G.sections.get('Frame'):G.geo);
  for(const side of [-1,1]){
   const sign=side<0?'L':'R';
   for(const z of [-1.91,-.71,.107,.615])for(const y of [.49,.65,.755]){
    for(const offset of [-.18,0,.18]){
     const hit=ray([side*r,y,z+offset],[side*.846,y,z]);
     assert(hit&&Math.abs(hit.point.x)>.81,'continuous flank at '+[r,side,z,y]);
     assert.equal(hit.face.materialIndex,0,'paint hides the inside trim '+[r,side,z,y,hit.point.toArray()]);
    }
   }
   for(const [z,name] of [[-1.919,'Cargo'],[-.784,'Rear'],[.011,'Front']]){
    const hit=ray([side*r,1.195,z],[0,1.195,z]);
    assert(hit&&Math.abs(hit.point.x)>.75);
    if(r<48)assert.equal(hit.object.name,'Glass'+name+sign);
    else assert.equal(hit.face.materialIndex,1);
   }
   for(const y of [1.01,1.20,1.352]){
    const z=.985-(y-.929)*(.44/.485);
    const hit=ray([side*r,y,z],[0,y,z]);
    assert(hit&&!hit.object.name&&Math.abs(hit.point.x)>.69,'A post meets roof and sill');
   }
   for(const axle of [-spec.wb,spec.wb]){
    const arch=ray([side*.697,spec.wr,axle],[side*.697,1,axle]);
    assert(arch&&arch.distance>spec.wr+.06,'clearance above tyre');
   }
  }
 }
 for(const y of [.46,.61,.73]){
  const hit=ray([0,y,0],[0,-1,0]);assert(hit.point.y>.18,'continuous floor under seat');
 }
 // The rear crossmember previously occupied the upper third of both
 // moving tyres. Sweep the whole tread width across the rear wheelhouse.
 for(const side of [-1,1]){
  for(const offset of [-.089,0,.089])for(let i=-6;i<=6;i++){
   const x=side*(spec.W/2-.14+offset),a=i*Math.PI/14;
   const hit=ray([x,spec.wr,-spec.wb],[x,spec.wr+Math.cos(a),-spec.wb+Math.sin(a)]);
   assert(hit&&hit.distance>spec.wr+.06,'clear tread at '+[side,offset,i,hit?.distance]);
  }
  for(const z of [-1.1945,-.2535,.8995])for(const y of [.768,.865,.906]){
   const hit=ray([side*2,y,z],[0,y,z]);
   assert(hit&&hit.point.x*side>.75,'closed door rebate '+[side,y,z]);
  }
  for(const z of [1.074,1.46,2.20]){
   const hit=ray([side*.6485,2,z],[side*.6485,0,z]);
   assert(hit&&hit.point.y>.75,'bonnet seam at '+z);
  }
  const seats=v.cabin.children[0],raycast=new THREE.Raycaster();
  for(const z of [-1.022,-.101]){
   const seatHit=y=>{
    raycast.set(new V3(side*.394,y,z+.09),new V3(0,0,-1));
    return raycast.intersectObject(seats).some(h=>h.distance<.17);
   };
   assert(seatHit(1.209)&&!seatHit(1.126)&&seatHit(1.047),'padded open restraint at '+z);
  }
 }
 for(const [z,key] of [[-3,'RearGlass'],[3,'Windshield']]){
  const hit=ray([.46,1.19,z],[.46,1.19,0]);assert.equal(hit.object.name,key);
 }
 const nearTriangles=G.geo.index.count/3+v.cabin.children.reduce((n,m)=>n+m.geometry.index.count/3,0)
  +G.sections.get('Bonnet').index.count/3; // inner bonnet liner
 assert(nearTriangles<16000);
 physInit();physCarOn(c);
 for(const [name,j] of v.joints){
  if(name==='DoorFrontL')continue;
  const pos=name==='Bonnet'?new V3(0,0,2.55):new V3(name.endsWith('R')?1.28:-1.28,0,name.includes('Front')?.53:-1.024);
  const action=vehicleServiceAction(c,pos);assert(action,name+' reachable');action.fn();assert.equal(j.state.target,1);
  const cargo=v.panes.get('GlassCargoR').node;
  const before=cargo.getWorldPosition(new V3());
  for(let k=0;k<30;k++){updateVehicleAssembly(c,1/60);scene.updateMatrixWorld(true);}
  assert(j.collision&&j.state.phase===1&&c.body.shapes.includes(j.collision));
  if(name!=='Bonnet'){
   assert.equal(v.panes.get(name.replace('Door','Glass')).node.parent,j.joint);
   close(cargo.getWorldPosition(new V3()).distanceTo(before),0);
  }
  action.fn();for(let k=0;k<30;k++)updateVehicleAssembly(c,1/60);
  assert.equal(j.collision,null);assert.equal(j.state.phase,0);
 }
 const door=v.joints.get('DoorFrontR');
 const post=physBox(1.151,1.161,.1,1.58,-.38,.42);
 door.state.target=1;updateVehicleAssembly(c,.52);assert(door.state.phase>0&&door.state.phase<1,'thin post stops a stalled opening');
 physRemove(post);updateVehicleAssembly(c,.52);assert.equal(door.state.phase,1);
 c.speed=2;updateVehicleAssembly(c,.52);assert.equal(door.state.phase,0);
 const cargo=v.panes.get('GlassCargoR');assert(impactVehicleGlass(c,cargo.centre,10));
 stream(58);assert(v.section.visible&&!cargo.node.visible&&v.panes.get('GlassRearR').node.visible);
 repairVehicleComponents(c);stream(58);assert(!v.section.visible);stream(8);assert(cargo.node.visible);
 c.driver='player';setCarLights(c,true);assert.equal(c.mats[4],LENS.tailBrake);
 setCarLights(c,false);assert.equal(c.mats[4],LENS.tailOn);
 const braking=[];
 for(const hz of [24,30,60]){
  const drive=(seconds,power,steer)=>{
   for(let i=0;i<seconds*hz;i++){
    const dt=i===5?.17:1/hz;
    physCarControl(c,power,steer,false);physStep(dt);physCarRead(c);syncCarMesh(c);updateVehicleAssembly(c,dt);
    assert(c.mesh.position.toArray().every(Number.isFinite)&&c.upY>.90);
   }
  };
  const distances=[];
  for(const wet of [0,1]){
   weather.wetness=wet;physCarSet(c,0,0,0,0);drive(.75,0,0);
   assert.equal(c.veh.numWheelsOnGround,4);
   for(const w of c.veh.wheelInfos){
    assert(w.raycastResult.body);close(w.raycastResult.hitPointWorld.y,0,.002);
    c.veh.updateWheelTransform(c.veh.wheelInfos.indexOf(w));close(w.worldTransform.position.y,spec.wr,.011);
   }
   physCarSet(c,0,0,0,17);
   let k=0;while(c.speed>.45&&k++<hz*7)drive(1/hz,-1,0);
   assert(c.speed<=.45);distances.push(c.pos.z);
   physCarSet(c,0,0,0,9);drive(1.20,.24,.49);
   assert(Math.abs(c.h)>.1&&Math.abs(v.wheel.rotation.z)>.1);
   assert(Math.abs(c.veh.wheelInfos[0].steering)>Math.abs(c.veh.wheelInfos[1].steering));
   assert(c.veh.wheelInfos.every(w=>Math.abs(w.rotation)>1));
  }
  assert(distances[1]>distances[0]);braking.push(distances.map(x=>+x.toFixed(2)));
 }
 stream(60);assert(!v.section.visible);
 carDent(c,0,.54,2.364,.1);stream(8);
 assert(c.ownGeo&&v.section.visible);
 assert.equal(c.body3.geometry.index.count,G.sections.get('Frame').index.count,'a dented frame does not duplicate the doors');
 releaseVehicleComponents(c);physCarOff(c);assert(!c.components&&!c.phys);
 console.log('CS01 estate',{nearTriangles,farTriangles:G.geo.index.count/3,braking});
`,'estate checks');
