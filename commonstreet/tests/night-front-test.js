// 105 Verve E frontage. Exercise both the isolated study and the real
// access, collision, lighting materials and window streaming at the lot.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),noop=()=>{},labels=[];
const document={createElement:()=>({getContext:()=>({fillRect:noop,fillText:s=>labels.push(s)})})};
const ctx=vm.createContext({THREE,assert,window:{},console,performance,document,noop});
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const run=(source,filename)=>vm.runInContext(source,ctx,{filename});
function region(id,a,b){
 const source=read('js/'+id+'.js');
 run(source.slice(source.indexOf(a),source.indexOf(b)),id);
}
run(read('lib/cannon.js'));
run(`
 const CANNON=window.CANNON,V3=THREE.Vector3,clamp=THREE.MathUtils.clamp,lin=c=>new THREE.Color(c).convertSRGBToLinear();
 const _v=new V3(),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),unitBox=new THREE.BoxGeometry();
 const W=1024,N=16,CELL=64,SW=4,QUALITY={level:2},groundY=()=>.174,traceCove=()=>1;
 const MAT={darkMetal:new THREE.MeshStandardMaterial()},blocks=[],player={pos:new V3(245.1,.174,356.45)};
 const block=blocks[3*N+5]={i:3,j:5,x0:200,x1:248,z0:328,z1:376,bld:[],residual:[]};
 const noise=noop,PoliceDepartment={touch:noop},weather={lamps:0,wetness:0};
 let time=0;
`);
region('world','const SIDEANG=','const PASTEL=');
region('core','function mergeGeos(','function flushBuckets(');
region('game','function pushOut(','function indexStatic(');
region('game','function sweepFootprint(','function collideWorld(');
region('game','function traceBox(','const los=');
for(const name of ['vehicles/phys','city-view','buildings/access','buildings/interiors','buildings/shop-architecture',
 'buildings/building-construction','buildings/glazing','buildings/shop-geometry','streets/verve/night-front'])
 run(read('js/'+name+'.js'),name);
run(`
 physInit();
 const close=(x,y)=>assert(Math.abs(x-y)<1e-5,x+' differs from '+y);
 const exhibit=NightFront.build(),bounds=new THREE.Box3().setFromObject(exhibit);
 close(bounds.min.x,-4.65);close(bounds.max.x,4.65);close(bounds.min.y,.15);close(bounds.max.y,4.1);
 close(bounds.min.z,-.23);close(bounds.max.z,.726);
 let triangles=0,bytes=0,draws=0;
 exhibit.traverse(m=>{
  if(!m.isMesh)return;
  const g=m.geometry,n=g.attributes.position.count;
  assert(m.name&&m.parent.name);assert(g.index.array.every(i=>i<n));
  triangles+=g.index.count/3;bytes+=g.index.array.byteLength;draws++;
  for(const a of Object.values(g.attributes)){
   assert(a.count===n&&a.array.every(Number.isFinite));bytes+=a.array.byteLength;
  }
 });
 assert(triangles<11000&&draws<=12&&bytes<1500000);
 INTERIORS.materials.glass=shopGlazing();INTERIORS.lights=[1,2,3].map(()=>new THREE.PointLight());
 const M=sideFrame(block,'E'),room=shopLightingRoom(M,-9.1,.2,6.65);
 const root=NightFront.place(block,M,-9.1,.2,room),d=root.userData;
 close(root.position.x,244);close(root.position.z,356.45);
 for(const [power,lamps,on] of [[true,0,false],[true,1,true],[false,1,false],[true,.5,true]]){
  NightFront.setPower(root,power,lamps);
  assert.equal(d.powered,power);assert.equal(d.bulb.emissiveIntensity>0,on);assert.equal(d.face.emissiveIntensity>0,on);
 }
 const shader={...THREE.ShaderLib.standard,uniforms:{}};
 d.face.onBeforeCompile(shader);assert(shader.fragmentShader.includes('vec2 board='));
 const at=(u,v)=>new V3(244-v,.174,356.45-u),street=at(0,-1.1),inside=at(0,1.62);
 const blocked=(a,b)=>!!sweepWalk(b,.36,{startX:a.x,startZ:a.z,continuous:true},true);
 const streetRay=(u,y)=>rayWorld(245,356.45-u,243,356.45-u,y,y);
 const solid=(u,y)=>{
  const result=new CANNON.RaycastResult();
  PH.w.raycastClosest(new CV(245,y,356.45-u),new CV(243,y,356.45-u),{},result);
  return result.hasHit;
 };
 const solids=d.solids.map(([l,r,f,b,lo,hi])=>{
  assert(l<r&&f<b&&lo<hi);
  const q=lrect(M,-4.45+l,-4.45+r,f,b);
  const body=physBox(q.x0,q.x1,lo,hi,q.z0,q.z1);
  return contactShape(body,0);
 });
 assert.equal(ACCESS.doors.length,1);assert.equal(block.lightsGlazing.length,1);
 const [door]=ACCESS.doors,[holder]=block.lightsGlazing;
 const fixed=holder.parts.filter(p=>p.role==='glass');
 assert.equal(new Set(fixed.map(p=>p.paneKey)).size,13);
 finishBuildingProxies(true);physicalParts(holder);constructionMeshes(244,356.45);
 syncDoorRegion(244,356.45);close(door.ox,243.965);close(door.oz,356.45);
 assert.equal(door.model,d.leaf);assert.equal(d.leaf.parent,scene);
 for(const [i,p] of fixed.entries()){
  const u=356.45-(p.z0+p.z1)/2,y=(p.y0+p.h)/2;
  close(u,NightFront.panes[i][0]);close(p.z1-p.z0,NightFront.panes[i][1]);
  assert(solid(u,y));close(streetRay(u,y),.5145);
  const ray=new THREE.Raycaster(new V3(u,y,.5),new V3(0,0,-1));
  close(ray.intersectObject(exhibit,true)[0].point.z,-.035);
  assert(blocked(at(u,-1),at(u,1)));
 }
 assert(streetRay(-1.864,1.45)<.5);assert(streetRay(.1,2.82)<.5);
 assert(streetRay(-4.345,1.45)<.36);
 // A raised kick-plate screw can catch the inside of a jamb beyond 90
 // degrees even if the collision slab passes. Check the actual metal too.
 const hardware=exhibit.userData.leaf.children.find(m=>m.material.name.includes('Brass')).geometry.attributes.position;
 const point=new V3();
 // Compare 161 angular samples with the access motor and the actual
 // jambs, sill and stops. The pull and both plates move with this leaf.
 for(let i=0;i<=160;i++){
  door.phase=i/160;syncDoorMesh(door);NightFront.setDoor(exhibit,door.phase);
  const local=exhibit.userData.leaf,expected=at(local.position.x,-local.position.z);
  close(d.leaf.position.x,expected.x);close(d.leaf.position.z,expected.z);
  local.updateMatrix();
  for(let j=0;j<hardware.count;j++){
   point.fromBufferAttribute(hardware,j).applyMatrix4(local.matrix);
   if(point.z>=-.112&&point.z<=.042)assert(Math.abs(point.x)<.69,'hardware clears jamb');
   if(point.z>=-.004&&point.z<=.020)assert(Math.abs(point.x)<.631,'hardware clears stop');
  }
  const hinge=new V3(door.w/2,0,0).applyQuaternion(d.leaf.quaternion).add(d.leaf.position);
  close(hinge.x,door.x);close(hinge.z,door.z);
  const p=doorwayPose(door,door.phase),q=new CANNON.Quaternion();
  q.setFromEuler(0,p.yaw,0);
  const slab=contactShape(door.body,0,q,new CV(p.x,p.y,p.z));
  solids.forEach((s,j)=>assert(!contactInterval(slab,s,new CV(),true),'leaf touches '+d.solids[j]+' at '+i));
 }
 door.phase=0;syncDoorMesh(door);
 function move(target,hz){
  door.target=target;
  for(let i=0;i<hz;i++){
   physStep(i===4?.21:1/hz);updateDoorMeshes();
   assert(door.phase>=0&&door.phase<=1);
   assert(d.leaf.position.toArray().every(Number.isFinite));
  }
 }
 for(const hz of [24,30,60]){
  weather.wetness=hz===30?1:0;NightFront.setPower(root,hz!==30,1);
  move(0,hz);assert.equal(door.phase,0);assert(blocked(street,inside)&&solid(0,1.45));
  const use=doorInteraction(street,1.5);assert.equal(use.label,'OPEN DOOR');use.fn();assert.equal(door.target,1);
  player.pos.copy(at(.02,.79));move(1,hz);
  assert(door.phase>0&&door.phase<1);assert(!doorOverlap(door,door.phase,player.pos,.36));
  player.pos.copy(street);move(1,hz);
  assert.equal(door.phase,1);assert(!solid(0,1.45)&&!blocked(street,inside)&&!blocked(inside,street));
  player.pos.copy(at(0,.15));move(0,hz);assert.equal(door.target,1);
  player.pos.copy(street);move(1,hz);
 }
 syncDoorRegion(104,104);assert(!door.body);
 syncDoorRegion(244,356.45);assert(door.body&&door.phase===1&&!solid(0,1.45));
 // Gentle load, oblique impact, broken pane and a second visit. A solid
 // plinth always remains under the opening, even after losing both lites.
 const panel=fixed[1],u=NightFront.panes[1][0];
 function impact(speed,hz){
  const body=new CANNON.Body({mass:4,shape:new CANNON.Box(new CV(.099,.12,.095)),
    position:new CV(244.185,1.5,356.45-u),velocity:new CV(-speed,0,.4)});
  PH.w.addBody(body);
  for(let i=0;i<hz;i++)physStep(i===1?.21:1/hz);
  physRemove(body);
 }
 impact(2,30);assert(!panel.damage);
 impact(6,24);assert(panel.damage&&!panel.damage.missing&&solid(u,1.5));
 impact(38,60);assert(panel.damage.missing&&!solid(u,1.5));
 assert.equal(streetRay(u,1.5),1);assert(solid(u,.36)&&blocked(at(u,-1),at(u,1)));
 assert(fixed.every(p=>p===panel||!p.damage));
 constructionMeshes(104,104);physRemove(holder.body);holder.body=null;
 const {vertex,sector}=holder.glassProxy,proxy=sector.mesh.geometry.attributes.position;
 close(proxy.getZ(vertex+4),proxy.getZ(vertex+5));
 constructionMeshes(244,356.45);physicalParts(holder);
 assert(!panel.draw&&!solid(u,1.5)&&solid(u,3));
 assert.equal(fixed[0].draw.batch.count,12);
 console.log('Night Shift frontage', {triangles,draws,bytes,solids:solids.length,panes:fixed.length});
`,'night-front checks');
for(const text of ['Night Shift Donuts','BAKERY & COFFEE'])assert(labels.includes(text));
