// The shipped Verve seat, brick and ten Wash House machines. Decode the
// geometry, keep texture slots and skip bitmap decode, GPU and full city boot.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const T=require('../lib/three.min.js'),scene=new T.Scene(),read=f=>fs.readFileSync(path.join(__dirname,'..',f));
const ctx=vm.createContext({THREE:T,scene,console,performance,URL,Blob,TextDecoder,ArrayBuffer,VerveSite:{},QUALITY:{level:2},
 fetch:async file=>({ok:true,json:()=>JSON.parse(read(file))}),navigator:{userAgent:'node'},cityPowerAt:()=>true,
 lin:n=>new T.Color(n).convertSRGBToLinear(),worksPanel:()=>{},pressureAtFixture:()=>1});
ctx.self=ctx;
const run=code=>vm.runInContext(code,ctx);
function load(file,start,end){
 const src=read(file+'.js').toString();
 run(start?src.slice(src.indexOf(start),src.indexOf(end)):src);
}
load('lib/GLTFLoader');
T.FileLoader.prototype.load=function(file,done){
 const bytes=read(file);queueMicrotask(()=>done(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)));
};
T.TextureLoader.prototype.load=function(file,done){
 const texture=new T.Texture();queueMicrotask(()=>done(texture));return texture;
};
load('js/core','const rnd=','const isMobile=');
load('js/core','function geometryWithBounds(','function addGeo(');
load('js/core','function mergeGeos(','function flushBuckets(');
load('js/world','const SIDEANG=','const PASTEL=');
for(const file of ['buildings/building-construction','buildings/suite-interiors','buildings/domestic-fittings',
 'buildings/access','buildings/shop-architecture','scenery/scenery-library','scenery/city-fixtures',
 'streets/verve/bounds','streets/verve/shells','streets/verve/fitting-view'])load('js/'+file);
run(`
 const INTERIORS={fixtures:[]},MAT={fac:{brick_tan:new THREE.MeshStandardMaterial()}};
 const room={uniforms:{}};
 const west={i:3,j:5,x0:200,x1:248,z0:328,z1:376,bld:[],dist:'downtown'};
 const east={...west,i:4,x0:264,x1:312,bld:[]};
 const M=sideFrame(west,'E');
 // Same upper floor widths, elevations and stair cores as shopFacade.
 for(const [b,side,shops] of [[west,'E',[[-21.5,-9.1,15,false],[11.1,21.5,18.5,true]]],
  [east,'W',[[-21.5,-7.5,18.4,true],[-7.5,3.1,18.4,false],[3.1,21.5,22.2,false]]]]){
  for(const [u,v,h,stock] of shops){
   const frame=sideFrame(b,side),rect=lrect(frame,u,v,0,17.5);
   const s=createStoreys(b,rect,.174,4.1,[{rect,h,fh:3.45,mat:MAT.fac.brick_tan}]);
   s.core=planStairCore(lrect(frame,u,v,6.65+(stock?2.36:1.10),17.5),.174,s.levels.map(f=>f.h));
  }
  planUpperRooms(b);
 }
 const seats=[west,east].flatMap(b=>b.structures.flatMap(s=>s.levels.flatMap(l=>l.fittings||[])))
  .filter(f=>f.id==='seat'&&f.y<9.17&&Math.hypot(f.x-253,f.z-355)<22);
 const bricks=[];
 west.bondWalls=[{side:'E',x0:243.72,x1:244.022,z0:335,z1:345,y0:.17,h:1.12}];
 CONSTRUCTION.near.add(west);
 collectNearBrickwork(new V3(247,.17,339),b=>bricks.push(b));
 for(const id of ['seat','bond-brick','flat-refrigerator'])fittingTemplate(id);
 function laundry(template){
  const dims=[.96,1.12,.90],yaw=Math.PI/2;
  for(let u=-21.5+1;u<-9.1-.65;u+=1.10){
   const p=lpt(M,u,6.65-.74),node=new THREE.Group(),model=modelInstance(template,dims);
   node.rotation.y=yaw;node.position.set(p.x,.172,p.z);
   model.traverse(m=>{if(m.isMesh)m.material=roomLightMaterial(m.material,room);});
   const device=placeCityMachine('laundry-machine',p.x,.172,p.z,yaw,dims);
   bindCityMachine(device,model);node.add(model);scene.add(node);
   INTERIORS.fixtures.push({id:'laundry-machine',node,model,device});
  }
 }
`);
const pass=ctx.VerveFittingView;
function eye(pos,aim,fov=56){
 const c=new T.PerspectiveCamera(fov,1398/1181,.12,2600);
 c.position.fromArray(pos);c.lookAt(...aim);c.updateMatrixWorld();return c;
}
const road=eye([260.35,.57,354.94],[258.37,.367,355.51]),wash=eye([251,1.4,367.4],[238.1,.8,367.4]),
 front=eye([253.64,1.7,339],[253.64,1.7,350]),rear=eye([253.64,1.7,339],[253.64,1.7,330]);
function draws(c){
 const view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
 const result={calls:0,triangles:0,seat:0,brick:0,glass:0,machines:0};
 scene.traverseVisible(m=>{
  if(!m.isMesh||m.frustumCulled&&!view.intersectsObject(m))return;
  const n=m.isInstancedMesh?m.count:1;
  result.calls++;result.triangles+=n*m.geometry.index.count/3;
  if(m.userData.partKind==='seat')result.seat+=n;
  if(m.userData.partKind==='bond-brick')result.brick+=n;
  if(m.material.transparent)result.glass++;
  if(m.userData.partKind==='laundry-machine')result.machines++;
 });
 return result;
}
const close=(a,b)=>a.elements.every((x,i)=>Math.abs(x-b.elements[i])<.00001);
const frustum=c=>new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
const brick=eye([247,1.5,339],[244,1.2,339]),crop=wash.clone();
crop.setViewOffset(1398,1181,100,430,650,530);
function check(c,label){
 const before=draws(c),f=frustum(c),children=scene.children.slice(),owners=run('INTERIORS.fixtures');
 const all=[],glass=[],rows=[];
 for(const {model,node} of owners)if(node.visible)model.traverseVisible(m=>{
  if(m.isMesh&&f.intersectsObject(m))(m.material.transparent?glass:all).push(m);
 });
 for(const m of children)if(m.isInstancedMesh&&m.visible&&f.intersectsObject(m)){
  const poses=[],colors=[];
  for(let i=0;i<m.count;i++){
   const p=new T.Matrix4();m.getMatrixAt(i,p);
   if(!f.intersectsBox(m.geometry.boundingBox.clone().applyMatrix4(p.clone().premultiply(m.matrixWorld)).expandByScalar(.002)))continue;
   poses.push(p);
   if(m.instanceColor){
    const tint=new T.Color();m.getColorAt(i,tint);colors.push(tint);
   }
  }
  rows.push({m,poses,colors,count:m.count,array:m.instanceMatrix.array,tints:m.instanceColor?.array,
   a:m.instanceMatrix,c:m.instanceColor,
   revision:pass.revision(m)??m.instanceMatrix.version});
 }
 const expected=all.map(m=>m.matrixWorld.clone());
 let actual;
 try{
  pass.select(scene,c);
  actual=draws(c);
  for(const {m,poses,colors} of rows){
   assert.equal(m.visible?m.count:0,poses.length);
   for(const [i,p] of poses.entries()){
    const q=new T.Matrix4();m.getMatrixAt(i,q);assert(p.equals(q));
    if(m.instanceColor){
     const tint=new T.Color();m.getColorAt(i,tint);assert(colors[i].equals(tint));
    }
   }
  }
  for(const m of glass)assert(m.visible,'pane must keep its original node and material');
  assert.equal(actual.glass,before.glass);
  const pending=new Set(all.filter(m=>!m.visible));
  for(const b of scene.children)if(b.userData.partKind==='laundry-machine'){
   for(let i=0;i<b.count;i++){
    const p=new T.Matrix4();b.getMatrixAt(i,p);p.premultiply(b.matrixWorld);
    const original=all.find((m,j)=>pending.has(m)&&m.geometry===b.geometry&&m.material===b.material&&close(p,expected[j]));
    assert(original,'batch placement, geometry or material differs from the live machine');
    pending.delete(original);
   }
  }
  assert.equal(pending.size,0);
 }finally{pass.restore();}
 assert(children.length===scene.children.length&&children.every((m,i)=>scene.children[i]===m));
 assert(all.every((m,i)=>m.visible&&m.matrixWorld.equals(expected[i])));
 for(const {m,count,array,tints,revision,poses,a,c} of rows){
  assert.equal(m.instanceMatrix,a);assert.equal(m.instanceColor,c);
  assert.equal(m.instanceMatrix.array,array);assert.equal(m.instanceColor?.array,tints);
  assert(m.visible&&m.count===count);assert.equal(pass.revision(m)??m.instanceMatrix.version,revision);
  assert.equal(pass.submitted(m)??m.count,poses.length);
 }
 assert.deepEqual(draws(c),before);
 if(label)console.log(label,before.calls,'->',actual.calls,'draws,',before.triangles,'->',actual.triangles,
  'triangles, seats',before.seat,'->',actual.seat,'bricks',before.brick,'->',actual.brick);
 return actual;
}
async function verify(){
 const template=await ctx.requestScenery('laundry-machine');
 await run('Promise.all(sceneryModels.values())');
 await new Promise(resolve=>setImmediate(resolve));
 ctx.laundry(template);
 run("for(const [id,items] of [['seat',seats],['bond-brick',bricks]])refreshFittingBatches(id,items,fittingTemplate(id))");
 scene.updateMatrixWorld(true);
 assert.equal(draws(road).seat,8);
 const crossing=check(road,'Road wheel');
 assert(crossing.seat<4&&crossing.machines===10&&crossing.glass===10);
 assert.equal(check(wash,'Laundry prewarm').machines,10);
 check(front,'Down Verve');assert.equal(check(rear,'Looking away').calls,0);
 for(const c of [road,wash,front]){
  check(c);
  const {packed,reused,bytes}=pass.report();
  assert(packed>0&&packed===reused&&bytes===0,'the same eye must reuse its compacted buffers');
 }
 const seat=run("BUILDING_FITTINGS.pool.get('seat')[0]"),rev=pass.revision(seat);
 const originalMatrix=seat.instanceMatrix,originalColor=seat.instanceColor;
 const get=seat.getMatrixAt;
 let reads=0;
 seat.getMatrixAt=function(...args){reads++;get.apply(this,args);};
 originalColor.array.fill(.25);originalColor.needsUpdate=true;
 try{
  pass.select(scene,road);
  assert.equal(reads,0,'a color update must not rebuild bounds');
  assert.equal(pass.report().bytes,seat.count*12);
  assert.equal(seat.instanceColor.array[0],.25);
  assert.equal(pass.revision(seat),rev);
 }finally{pass.restore();}
 assert.equal(seat.instanceColor,originalColor);
 seat.position.y=.4;scene.updateMatrixWorld(true);
 assert.throws(()=>{
  try{pass.select(scene,road);throw Error('failed fitting draw');}
  finally{pass.restore();}
 },/failed fitting draw/);
 assert.equal(reads,seat.count,'world transform must rebuild bounds');
 assert.equal(seat.instanceMatrix,originalMatrix);assert.equal(seat.instanceColor,originalColor);
 assert.equal(seat.count,8);assert.equal(pass.revision(seat),rev);
 seat.getMatrixAt=get;
 check(road);seat.position.y=0;scene.updateMatrixWorld(true);check(road);
 assert(check(brick,'Brick frontage').brick<draws(brick).brick/2);
 check(crop,'Cropped mirror');
 // Keep a distinct live angle on every washer and cover a hidden owner.
 const devices=run('CITY_MACHINES.washers'),owners=run('INTERIORS.fixtures');
 for(const [i,d] of devices.entries()){d.remaining=25;d.phase=i*.47;}
 owners[3].node.visible=false;
 for(let t=0;t<6;t++){
  ctx.updateCityMachines(.05,wash.position);scene.updateMatrixWorld(true);
  assert.equal(check(wash).machines,10);
  for(const d of devices)assert.equal(d.parts[0].rotation.z,d.phase);
 }
 assert(!owners[3].node.visible);owners[3].node.visible=true;
 // Streaming out a slot and moving a hinge must update the real shadow
 // stamp. Eye-only work across all the prior checks must not change it.
 const placements=run('seats'),templateSeat=ctx.fittingTemplate('seat');
 run('BUILDING_FITTINGS.batches.shift()');
 ctx.refreshFittingBatches('seat',placements.slice(1),templateSeat);
 assert.equal(seat.count,7);assert(pass.revision(seat)>rev);
 check(front);check(road);
 const fridges=[342,358,369].map(z=>({x:242,y:.174,z,dims:[.6,1.65,.64],leaf:{phase:0}}));
 ctx.refreshFittingBatches('flat-refrigerator',fridges,ctx.fittingTemplate('flat-refrigerator'));
 scene.updateMatrixWorld(true);check(front);
 for(const handle of fridges[1].leaf.draw){
  const m=handle.batch,previous=pass.revision(m)??m.instanceMatrix.version;
  ctx.moveRefrigeratorDraw(handle,.6);
  assert((pass.revision(m)??m.instanceMatrix.version)>previous);
 }
 check(road);check(front);
 load('js/buildings/room-furniture');load('js/scenery/street-furniture');
 ctx.LOWSHADOW=false;
 for(const z of [342,358,369])
  ctx.StreetFurniture.furnish(ctx.RoomFurniture,'workstation',242,4.1,z,0,{variant:0});
 ctx.StreetFurniture.tick(.25,253,355,.17);
 assert(ctx.StreetFurniture.batches.size);
 scene.updateMatrixWorld(true);check(road);check(front);
 const full=draws(road),casters=new Map();
 scene.traverseVisible(m=>{if(m.castShadow)casters.set(m,m.count);});
 pass.select(scene,road,true);
 for(const [m,n] of casters)assert(m.visible&&m.count===n);
 assert.equal(draws(road).machines,0);
 pass.restore();assert.deepEqual(draws(road),full);
 for(const mode of ['medium','ordinary']){
  if(mode==='medium')ctx.QUALITY.level=1;
  if(mode==='ordinary'){ctx.QUALITY.level=2;ctx.VerveSite=null;}
  pass.select(scene,road);assert.deepEqual(draws(road),full);pass.restore();
 }
 ctx.VerveSite={};ctx.qp=new URLSearchParams('instanceViews=off');
 load('js/streets/verve/fitting-view');
 const old=ctx.VerveFittingView;
 for(let i=0;i<2;i++){
  const a=seat.instanceMatrix,v=a.version;
  try{
   old.select(scene,road);
   assert.equal(seat.instanceMatrix,a);
   assert(old.report().bytes>0&&!old.report().reused&&!old.report().enabled);
  }finally{old.restore();}
  assert.equal(a.version,v+2);assert.deepEqual(draws(road),full);
 }
 seat.dispose();assert.equal(old.submitted(seat),undefined);assert.equal(pass.submitted(seat),undefined);
 console.log('Fittings, tints, drum animation, streaming, sun, bounds reuse, rollback and comparison mode passed');
}
verify().catch(e=>{console.error(e);process.exitCode=1;});
