// A pair of ground floors, not the whole city. Rendering uses the shipped
// indexed buffers and a print recorder. Font appearance requires the workshop.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const THREE=require('../lib/three.min.js');
function exercise(hostname,search,level,review){
const labels=[],noop=()=>{};
const document={createElement:tag=>{
 assert.equal(tag,'canvas');
 return {getContext:()=>({fillRect:noop,lineTo:noop,beginPath:noop,ellipse:noop,stroke:noop,fill:noop,
  fillText:s=>labels.push(s)})};
}};
const ctx=vm.createContext({THREE,assert,console,window:{},document,URLSearchParams,location:{hostname,search},level,review});
const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
const run=source=>vm.runInContext(source,ctx);
const world=read('js/world.js'),game=read('js/game.js'),core=read('js/core.js');
run(read('lib/cannon.js'));
run(`
 const CANNON=window.CANNON, V3=THREE.Vector3,scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry();
 const N=16,CELL=64,W=1024,SW=4,HALF=8,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const QUALITY={level},LOWSHADOW=true,PROPS={list:[],active:new Set()},player={pos:new V3()};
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
 'scenery/assemblies','scenery/street-furniture','buildings/room-furniture','buildings/cottage-fittings',
 'buildings/branch-details','buildings/bank-hall','city-view']){
 const source=read('js/'+file+'.js');
 run(file==='buildings/interiors'?source.slice(source.indexOf('function addRoomCollider('),source.indexOf('function makeFixture(')):source);
}
run(`
 assert.equal(!!BranchDetails,review);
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
  assert.equal(root.children.length,review?10:9);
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
 assert(count<47500&&bytes<4*1024*1024,count+" triangles "+bytes+" bytes");
 const all=bounds.slice();
 for(const f of loose){
  const [w,h,d]=(RoomFurniture.items[f.id]||ctx.BranchDetails.source.items[f.id]).size;
  assert(near(Math.sin(f.yaw),0));
  all.push({name:f.id,x0:f.x-w/2,x1:f.x+w/2,z0:f.z-d/2,z1:f.z+d/2,y0:0,h});
 }
 assert.equal(loose.length,review?15:11);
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
if(review){
 // Neither the support nor the rim may occlude the active area, from the
 // centre, either edge, or the front at standing or sitting height.
 for(const [x,h] of [[-2.17,.792],[0,1.034],[2.17,1.034]]){
  for(const u of [-.246,0,.246])for(const v of [.14,.27,.406]){
   const ray=first([x-.18+u,h+v,4.77],[0,0,1]);
   assert.equal(ray.object.name,'Coast ledger');
   assert(near(ray.point.z,5.1994));
   assert.notEqual(first([x-.18+u,h+v,5.66],[0,0,-1]).object.name,'Coast ledger');
  }
  for(const y of [1.2,1.7]){
   const direction=new THREE.Vector3(0,h+.272-y,5.1994-4.28).normalize();
   assert.equal(first([x-.18,y,4.28],direction.toArray()).object.name,'Coast ledger');
  }
 }
 for(const power of [false,true]){
  BankHall.setPower(view,power);
  assert.equal(view.userData.supply.materials.ledger.color.r,power?1.12:0);
 }
 // Open lip. The first surface inside the neck is water, not a solid cap.
 const vase=first([2.982+.048,1.034+.24,5.34],[0,-1,0]);
 assert.equal(vase.object.name,'Coast glass');
 assert(near(vase.point.y,1.139));
 const vessel=vase.object,uv=vessel.geometry.attributes.uv;
 let lip=0,wall=0,windowPane=0;
 for(let i=0;i<uv.count;i++){
  if(uv.getX(i)<1.5){windowPane++;continue;}
  assert(uv.getY(i)>=0&&uv.getY(i)<.207);
  if(uv.getY(i)>.205)lip++;else wall++;
 }
 assert(lip&&wall&&windowPane);
 const vesselShader={...THREE.ShaderLib.standard,uniforms:{}};
 vessel.material.onBeforeCompile(vesselShader);
 assert(vesselShader.uniforms.branchPower&&vesselShader.vertexShader.includes('jarUV=uv;'));
 assert(vesselShader.fragmentShader.includes('jarUV.x>1.5'));
 const detail=one.root.getObjectByName('Coast plaster');
 const geometry=detail.geometry,camera=new THREE.PerspectiveCamera();
 for(const distance of [2,55,2]){
  camera.position.copy(one.root.position);camera.position.z+=distance;
  detail.onBeforeRender(null,null,camera,geometry);
  const removed=(geometry.index.count-geometry.drawRange.count)/3;
  assert(distance<28?removed===0:removed>3800);
 }
 const source=ctx.BranchDetails.source;
 let boxes;
 for(const lod of [0,1,2]){
  const chair=source.build('advice-chair',{lod,variant:1}).children[0];
  boxes??=chair.userData.physics.boxes;
  assert.deepEqual(chair.userData.physics.boxes,boxes);
  chair.geometry.computeBoundingBox();
  assert(near(chair.geometry.boundingBox.min.y,0));
  assert(chair.geometry.index.count/3<1300);
  const desk=source.build('workstation',{lod,variant:3,powered:false});
  const form=desk.getObjectByName('Blank appointment sheet');
  assert.equal(form.parent.name,'Tabbed client folders');
  assert(near(form.parent.userData.physics.boxes[0].size[1],.048));
  assert(!RoomFurniture.build('workstation',{lod,variant:0}).getObjectByName(form.name));
 }
 // Preserve the original shell materials. The same live wetness uniform
 // drives both the exposed treads and the much fainter sheltered splash.
 run(`
  const climateUniforms={uWetness:{value:0}};
  MAT.column=material;
  const outside=BranchDetails.approach(MAT);
  // Execute both actual portico placements. Compare the cap, tread and
  // walking rectangle with the same coordinate samples on each step.
  for(const {b,root} of [one,two]){
   const B={...b,bld:[]},M=sideFrame(B,'S'),sp={kind:'bank'},boxes=[],columns=[];
   const plainBox=(...args)=>boxes.push(args),cyl=(...args)=>columns.push(args);
   STREET.steps.length=0;
   ${world.slice(world.indexOf('const pb=(mat,u0'),world.indexOf('  const R=fb(MAT.fac.stone_light,-19'))}
   ${world.slice(world.indexOf('  for(let k=0;k<6;k++){',world.indexOf('  const bank=shell(')),world.indexOf('  pb(MAT.stone,-18.5'))}
   }
   assert.equal(STREET.steps.length,7);
   for(const [i,tread] of STREET.steps.entries()){
    const box=boxes[i*2],nose=boxes[i*2+1];
    assert.equal(box[0],outside.stone);assert.equal(nose[0],outside.trim);
    assert.equal(tread.y,box[4]);assert.equal(tread.z1,box[6]);
    assert(Math.abs(nose[4]-tread.y-.004)<.00001);
    assert(Math.abs(tread.z1-root.position.z-21.75+i*.56)<.00001);
   }
   assert.equal(columns.filter(c=>c[0]===outside.column).length,12);
  }
  for(const [part,m] of Object.entries(outside)){
   assert.notEqual(m,material);
   const shader={...THREE.ShaderLib.standard,uniforms:{}};
   m.onBeforeCompile(shader);
   assert(shader.fragmentShader.includes(part==='column'?'float contact=':'float openSky='));
   for(const wetness of [0,.91,.45,0]){
    climateUniforms.uWetness.value=wetness;
    assert.equal(shader.uniforms.branchWet.value,wetness);
   }
  }
 `);
 run(`
  {
   const {x,y,z}=one.root.position;
   const crosses=(u,h,v)=>{
    const result=new CANNON.RaycastResult();
    PH.w.raycastClosest(new CV(x+u-.34,y+h,z+v),new CV(x+u+.34,y+h,z+v),{},result);
    return result.hasHit?x+u-result.hitPointWorld.x:0;
   };
   for(const u of [-2.6,2.6]){
    for(const v of [7.4,8.78,10.16]){
     assert(Math.abs(crosses(u,.022,v)-.16)<.001);
     assert(Math.abs(crosses(u,.55,v)-.027)<.001);
     assert(Math.abs(crosses(u,.97,v)-.052)<.001);
    }
    for(const v of [8.09,9.47]){
     for(const h of [.025,.46,.862,.941])assert.equal(crosses(u,h,v),0);
     assert(Math.abs(crosses(u,.902,v)-.007)<.001);
    }
    for(const v of [7.4,8.09,8.78,9.47,10.16])for(const s of [-1,1]){
     const p={x:x+u+s*.86,y,z:z+v};
     assert(sweepWalk(p,.36,{startX:x+u-s*.86,startZ:z+v}));
     assert(Math.abs((x+u-p.x)*s-(v===8.09||v===9.47?.367:.412))<.001);
    }
   }

   // Isolated Cannon fixture: the branch test omits the shell floor.
   const floor=new CANNON.Body({mass:0,material:PH.mat.concrete,collisionFilterGroup:PHYS_GROUP.world});
   floor.position.set(x,y-.056,z);
   floor.addShape(new CANNON.Box(new CV(18.8,.05,13.3)));
   PH.w.addBody(floor);
   for(const hz of [24,30,60])for(const h of [.32,.902]){
    const carton=new CANNON.Body({mass:2,material:PH.mat.prop,collisionFilterGroup:PHYS_GROUP.prop});
    carton.addShape(new CANNON.Box(new CV(.12,.095,.12)));
    carton.position.set(x+2.07,y+h,z+8.09);carton.velocity.x=1.2;
    carton.linearFactor.y=0; // Level support to isolate contact with the ribbon.
    PH.w.addBody(carton);
    let contact=false;
    for(let i=0;i<hz*.58;i++){
     PH.w.step(1/120,1/hz,6);
     contact ||= carton.velocity.x<.8;
    }
    assert.equal(contact,h>.8);
    assert.equal(carton.position.x<x+2.6,h>.8);
    physRemove(carton);
   }
   StreetFurniture.tick(.5,x-13,z+6.8,y);
   const seats=Array.from(StreetFurniture.nearbyRooms()).filter(p=>p.t==='advice-chair'&&p.z>z+7);
   assert.equal(seats.length,2);
   for(const p of seats){
    const b=p.body,side=p.variant===0;
    assert.equal(b.shapes.length,8);
    b.wakeUp();b.applyImpulse(side?new CV(-6,0,0):new CV(0,0,-6),new CV(0,.07,0));
   }
   for(let i=0;i<100;i++){
    const dt=i===3?.12:1/30;
    PH.w.step(1/120,dt,16);StreetFurniture.tick(dt,x-13,z+6.8,y);
   }
   const resting=seats.map(p=>{
    const t=p.renderPosition;
    assert(p.moved&&p.body.sleepState===CANNON.Body.SLEEPING);
    assert(Math.abs(t.y-(y-.006))<.01);
    assert(p.variant===0?t.x<p.x-.01:t.z<p.z-.01);
    assert(t.z>z+6.8+.355+.224);
    return t.clone();
   });
   StreetFurniture.tick(.5,x+420,z,y);
   for(const p of seats)assert(!p.body);
   StreetFurniture.tick(.5,x-13,z+6.8,y);
   seats.forEach((p,i)=>assert(p.body&&p.rig.root.position.distanceTo(resting[i])<.0001));
   physRemove(floor);
  }
 `);
}
console.log(hostname,search,'Q'+level,'both Bank of the Coast halls. Per fixed fit-out:',result.count,'triangles,',result.bytes,
 'buffer bytes,',one.root.children.length,'draws plus',one.root.userData.loose.length,'streamed pieces. Door, routes, stair, utility, contact and exhibit checks passed.');
}
exercise('localhost','?branch=review',2,true);
exercise('127.0.0.1','?branch=review',0,true);
exercise('localhost','',0,false);
exercise('commonstreet.example','?branch=review',2,false);
