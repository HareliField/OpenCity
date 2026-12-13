// A pair of ground floors, not the whole city. Rendering uses the shipped
// indexed buffers and a print recorder. Font appearance requires the workshop.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js');
const labels=[],noop=()=>{};
const document={createElement:tag=>{
 assert.equal(tag,'canvas');
 return {getContext:()=>({fillRect:noop,lineTo:noop,beginPath:noop,ellipse:noop,stroke:noop,fill:noop,
  fillText:s=>labels.push(s)})};
}};
const ctx=vm.createContext({THREE,assert,console,window:{},document});
const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
const run=source=>vm.runInContext(source,ctx);
const world=read('js/world.js'),game=read('js/game.js'),core=read('js/core.js');
run(read('lib/cannon.js'));
run(`
 const CANNON=window.CANNON, V3=THREE.Vector3,scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry();
 const N=16,CELL=64,W=1024,SW=4,HALF=8,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const QUALITY={level:0},LOWSHADOW=true,PROPS={list:[],active:new Set()},player={pos:new V3()};
 const material=new THREE.MeshStandardMaterial();
 const MAT={fac:{stone_light:material},stone:material,trim:material,metal:material,darkMetal:material};
 const INTERIORS={materials:{ceiling:material,tile:material,glass:material},emitters:[]};
 const STREET={steps:[]},weatherCeilings=[],renderer={capabilities:{floatVertexTextures:false}};
 const lin=v=>new THREE.Color(v).convertSRGBToLinear(),plainBox=()=>null,topQuad=()=>null;
 const blocks=Array.from({length:N*N},(_,k)=>{
  const i=Math.floor(k/N),j=k%N;
  return {i,j,bld:[],residual:[],x0:i*CELL+8,x1:i*CELL+56,z0:j*CELL+8,z1:j*CELL+56};
 });
 const groundY=(x,z,y)=>storeyGroundAt(blocks[cellKey(x,z)],x,z,y,1.795);
`);
run(core.slice(core.indexOf('function mergeGeos('),core.indexOf('function flushBuckets(')));
run(world.slice(world.indexOf('const SPECIAL='),world.indexOf('const PASTEL=')));
run(game.slice(game.indexOf('function pushOut('),game.indexOf('function collideWorld(')));
for(const file of ['vehicles/phys','streets/street-plan','city-works','city-services','buildings/shop-architecture',
 'buildings/access','buildings/interiors','buildings/building-construction','buildings/suite-interiors',
 'scenery/assemblies','scenery/street-furniture','buildings/room-furniture','buildings/bank-hall','city-view']){
 const source=read('js/'+file+'.js');
 run(file==='buildings/interiors'?source.slice(source.indexOf('function addRoomCollider('),source.indexOf('function makeFixture(')):source);
}
run(`
 physInit();
 function branch(i,j){
  const b=blocks[i*N+j],side=SPECIAL[i+','+j].side,M=sideFrame(b,side);
  const R=lrect(M,-19,19,7,34),base=1.795,ceiling=5.14;
  const tier={mat:material,rect:R,h:16,style:0,fh:5,bay:4.2};
  const structure=createStoreys(b,R,base,ceiling,[tier]);
  const opts={structure,base,ceiling,bank:true,selected:[side],kind:'lobby',wall:material,
   ceilingOpenings:[structure.core.opening]};
  assert(BankHall.fits(R,opts));
  assert(!BankHall.fits(R,{...opts,bank:false}));
  assert(!BankHall.fits(lrect(M,-15,15,34.13,40),{...opts,base:.15,ceiling:3.55,selected:['N']}));
  const old=scene.children.length;
  buildAccessibleShell(b,R,opts);
  const root=scene.children[old];
  assert(root?.isGroup&&root.name==='Bank of the Coast');
  assert(Math.abs(root.position.y-base-.006)<1e-6);
  assert.equal(root.children.length,9);
  return {b,structure,root,door:ACCESS.doors.at(-1)};
 }
 const one=branch(4,3),two=branch(10,8);
`);
const {one,two,rectDistance}=run('({one,two,rectDistance})');
const {BankHall,RoomFurniture}=ctx;
const near=(a,b,e=.0001)=>Math.abs(a-b)<e;
const overlap=(a,b)=>['x','z'].every(c=>Math.min(a[c+1],b[c+1])-Math.max(a[c+0],b[c+0])>.0001)&&
 Math.min(a.h,b.h)-Math.max(a.y0,b.y0)>.0001;
function inspect({root,b,structure,door}){
 const {bounds,loose}=root.userData;
 let count=0,bytes=0;
 for(const m of root.children){
  const g=m.geometry,{position,normal,color,uv}=g.attributes;
  count+=g.index.count/3;
  for(const a of [position,normal,color,uv]){
   bytes+=a.array.byteLength;
   assert.equal(a.count,position.count);
   assert(a.array.every(Number.isFinite));
  }
  bytes+=g.index.array.byteLength;
  assert(g.index.array.every(i=>i<position.count));
  const v=new THREE.Vector3();
  for(let k=0;k<position.count;k++)assert(near(v.fromBufferAttribute(normal,k).length(),1));
  if(m.material.isMeshStandardMaterial){
   const shader={...THREE.ShaderLib.standard,uniforms:{}};
   m.material.onBeforeCompile(shader);
   assert.equal(shader.uniforms.branchPower,root.userData.supply.lit);
   assert(shader.fragmentShader.includes('pool*branchPower'));
  }
 }
 assert(count<47500&&bytes<4*1024*1024);
 const all=bounds.slice();
 for(const f of loose){
  const [w,h,d]=RoomFurniture.items[f.id].size;
  assert(near(Math.sin(f.yaw),0));
  all.push({name:f.id,x0:f.x-w/2,x1:f.x+w/2,z0:f.z-d/2,z1:f.z+d/2,y0:0,h});
 }
 assert.equal(loose.length,11);
 const {x:X,z:Z}=root.position;
 for(const [i,a] of all.entries()){
  assert(a.x0>-18.83&&a.x1<18.83&&a.z0>-13.33&&a.z1<13.33);
  for(const b of all.slice(i+1)){
   if(a.name==='queue post'&&b.name==='queue belt')continue;
   assert(!overlap(a,b),a.name+' intersects '+b.name);
  }
  for(let k=0;k<=32;k++){
   const p=ctx.doorwayPose(door,k/32);
   for(let j=-8;j<=8;j++){
    const x=p.x-X+Math.cos(p.yaw)*j*door.w/16,z=p.z-Z-Math.sin(p.yaw)*j*door.w/16;
    assert(rectDistance(a,x,z)>door.thickness/2+.36,'door clearance '+a.name);
   }
  }
 }
 // Test a continuous 84 cm wide route in both directions using the same
 // swept circle used by the city, plus the loose objects at their home poses.
 door.phase=door.target=1;
 function walk(...points){
  for(const path of [points,points.slice().reverse()])for(let k=1;k<path.length;k++){
   const [x,z]=path[k-1],[u,v]=path[k],pos={x:X+u,y:1.795,z:Z+v};
   const route=[x,z,u,v].join(',');
   assert.equal(ctx.sweepWalk(pos,.42,{startX:X+x,startZ:Z+z}),null,route);
   for(const p of all.slice(bounds.length))assert.equal(ctx.sweepFootprint(x,z,u-x,v-z,.42,
    (p.x0+p.x1)/2,(p.z0+p.z1)/2,(p.x1-p.x0)/2,(p.z1-p.z0)/2),null,route+' at '+p.name);
  }
 }
 walk([0,14.1],[0,11.35],[0,6.65],[-2.17,6.65],[2.17,6.65]);
 walk([0,11.03],[-6.14,11.03],[-6.14,-.68],[-3.26,-.68]);
 walk([-6.14,8.68],[-10.45,8.68],[-12.86,8.68]);
 walk([-6.14,3.12],[-10.45,3.12],[-12.86,3.12]);
 walk([-6.14,3.12],[-3.55,3.12],[3.55,3.12]);
 walk([0,11.35],[11.78,11.35],[11.78,4.1],[12.7,4.1]);
 walk([-6.14,-.68],[-6.14,-3.4],[7.48,-3.4],[7.48,-6.42],[10.2,-6.42],[10.2,-9.32]);
 walk([-6.14,-3.4],[-7.47,-3.4],[-7.47,-6.42],[-12,-6.42],[-12,-7.51]);
 walk([0,-3.4],[0,-6.42],[-2.35,-6.42],[-2.35,-10.66],[2.35,-10.66]);
 const c=structure.core;
 let y=1.795;
 for(const s of [-1,1]){
  for(let i=0;i<10;i++){
   const x=c.v0+c.run*(s===1?9.5-i:i+.5)/10,z=c.uc+s*.68;
   const h=ctx.storeyGroundAt(b,x,z,y,1.795);
   assert(near(h-y,.16725));
   for(const a of all)if(a.h+root.position.y>h+.15)assert(rectDistance(a,x-X,z-Z)>.36,'stair against '+a.name);
   y=h;
  }
 }
 assert(near(y,5.14));door.phase=door.target=0;
 return {count,bytes};
}
const result=inspect(one);inspect(two);
for(const name of ['BANK OF THE COAST','ADVICE','WAITING','BUSINESS','MEETING','PRINT & POST','FORMS'])
 assert(labels.includes(name),name);
run(`
 groupStaticParts();
 for(const {root,b,door} of [one,two]){
  const {x,y,z}=root.position,sector=serviceSector(x,z);
  const groups=new Set(b.bld.filter(r=>r.compound).map(r=>r.compound));
  for(const g of groups)staticPartsBody(g);
  const ray=new CANNON.RaycastResult();
  PH.w.raycastClosest(new CV(x,y+2,z+5.65),new CV(x,y,z+5.65),{},ray);
  assert(ray.hasHit&&Math.abs(ray.hitPointWorld.y-y-1.034)<.001,'physical countertop');
  const blocked={x:x+4,z:z+8.01,y};
  assert(sweepWalk(blocked,.36,{startX:x,startZ:z+8.01}));
  assert(blocked.x<x+2.27,'a fast crossing cannot pass a thin queue belt');
  player.pos.set(x,y,z+14.8);syncDoorRegion(x,z);
  for(const hz of [24,30,60]){
   door.phase=0;door.target=1;
   for(let k=0;k<hz;k++)animateDoorBodies(1/hz);
   assert.equal(door.phase,1);
   player.pos.set(x,y,z+12.98);
   door.target=0;
   for(let k=0;k<hz;k++)animateDoorBodies(k===0?.12:1/hz);
   assert.equal(door.target,1,'held door reopens');
   player.pos.set(x,y,z+14.8);door.target=0;
   for(let k=0;k<hz;k++)animateDoorBodies(1/hz);
   assert.equal(door.phase,0);
  }
  CityView.collect(new V3(x,y,z),0);assert(root.visible);
  for(const on of [true,false,true]){
   sector.power=on;
   root.children[0].onBeforeRender();
   assert.equal(root.userData.supply.lit.value,Number(on));
   assert.equal(root.userData.supply.materials.lamp.color.r,on?2.6:.046);
   StreetFurniture.tick(.5,x-13,z+6.8,y);
   const p=StreetFurniture.nearbyRooms().find(p=>p.t==='workstation'&&Math.hypot(p.x-x+13,p.z-z-6.8)<.01);
   assert(p&&p.body&&p.powered===on);
  }
  CityView.collect(new V3(x+420,y,z),0);assert(!root.visible);
  StreetFurniture.tick(.5,x+420,z,y);
  CityView.collect(new V3(x,y,z),0);assert(root.visible);
 }
`);
const view=BankHall.exhibit();
view.updateMatrixWorld(true);
assert.deepEqual(view.userData.bounds,one.root.userData.bounds);
assert.deepEqual(view.userData.loose,one.root.userData.loose);
function first(point,dir){
 const ray=new THREE.Raycaster(new THREE.Vector3(...point),new THREE.Vector3(...dir));
 return ray.intersectObject(view,true)[0];
}
for(const [x,y] of [[-2.17,.792],[0,1.034],[2.17,1.034]])
 assert(near(first([x,2,5.735],[0,-1,0]).point.y,y));
assert(near(first([0,1,11.35],[0,-1,0]).point.y,0));
assert.equal(first([0,2.416,12],[0,0,-1]).object.name,'Coast print');
assert.equal(first([0,.902,8.07],[1,0,0]).object.name,'Coast plaster');
for(const powered of [false,true]){
 BankHall.setPower(view,powered);
 const desk=view.children.find(m=>m.userData.id==='workstation');
 desk.traverse(m=>{
  if(m.isMesh&&m.material.userData.roomPower)assert.equal(m.material.name,powered?'Mains supplied':'Disconnected');
 });
}
console.log('Both Bank of the Coast halls passed. Per fixed fit-out:',result.count,'triangles,',result.bytes,
 'buffer bytes,',one.root.children.length,'draws plus',one.root.userData.loose.length,'streamed pieces. Door, routes, stair, utility, contact and exhibit checks passed.');
