/* Run with node tests/contact-motion-test.js. Isolated flat block, no game or art bootstrap. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const context=vm.createContext({window:{},THREE,assert,$:()=>({})});
const run=source=>vm.runInContext(source,context);
run(read('lib/cannon.js'));
run(`
 const CANNON=window.CANNON,V3=THREE.Vector3,CELL=64,N=2,W=128,HALF=8;
 const clamp=(a,l,h)=>Math.min(h,Math.max(a,l));
 const blocks=Array.from({length:N*N},()=>({bld:[],residual:[]}));
 const inFreightPort=()=>false,inDockYard=()=>false,freightGateAt=()=>false,dockYardGateAt=()=>false;
 const harborWalkingLimit=()=>null,walkVehicleParts=()=>null,collideGradeRails=()=>null,collideCove=()=>null;
`);
for(const file of ['vehicles/phys','buildings/access','buildings/building-construction','scenery/props','game']){
 run(read('js/'+file+'.js'));
}
run(`
 groundY=(x,z,ref)=>ref??0;
 player={pos:new V3(30,0,30),car:null};
 physInit();
 function walk(x,z,dx,dz,y=0){
  const p=new V3(x+dx,y,z+dz);
  collideWorld(p,.36,{startX:x,startZ:z,dx,dz,dt:1/30});
  return p;
 }
 const close=(a,b)=>assert(Math.abs(a-b)<.0002,a+' vs '+b);
 const wall={x0:4,x1:4.012,z0:1,z1:8,y0:0,h:2};
 blocks[0].bld.push(wall);
 const slide=walk(2,2,5,3);
 close(slide.x,3.64);close(slide.z,5);
 close(walk(6,3,-4,0).x,4.372);
 close(walk(3.64,4,-1,0).x,2.64);
 close(walk(2,3,5,0,4).x,7);
 close(walk(2,8.37,5,0).x,7);
 // The rounded corner clears a point in the expanded rectangle's square corner.
 close(walk(3,8.35,.8,0).x,3.8);
 blocks[0].bld.length=0;
 blocks[0].residual.push({x0:63.95,x1:64.05,z0:2.95,z1:3.05,radius:.05,h:2});
 close(walk(61,3,6,0).x,63.59);
 blocks[0].residual.length=0;
 const pane={...wall,glazing:true,parts:[{...wall,role:'glass'}]};
 blocks[0].bld.push(pane);
 close(walk(1,4,7,0).x,3.64);
 blocks[0].bld.length=0;
 const fixture=physDyn(new CANNON.Box(new CV(.05,.5,.4)),10,8,.5,3);
 fixture.quaternion.setFromEuler(0,.63,0);
 PROPS.active.add({body:fixture});
 const local=fixture.pointToLocalFrame(new CV().copy(walk(6,3,4,0)));
 close(local.x,-.41);assert(fixture.velocity.x>0,'a swept nudge still moves a light prop');
 PROPS.active.clear();physRemove(fixture);
 const frame=physDyn(new CANNON.Box(new CV(.12,.8,.12)),120,16,1,9);
 frame.shapeOffsets[0].set(0,0,-1);
 frame.addShape(new CANNON.Box(new CV(.12,.8,.12)),new CV(0,0,1));
 frame.addShape(new CANNON.Box(new CV(.12,.10,1.12)),new CV(0,1,0));
 frame.addShape(new CANNON.Box(new CV(.15,.15,.15)),new CV(0,0,5));
 frame.aabbNeedsUpdate=true;PROPS.active.add({body:frame});
 close(walk(14,8,4,0).x,15.52);
 close(walk(14,10,4,0).x,15.52);
 close(walk(14,9,4,0).x,18); // gap under lintel
 close(walk(14,14,4,0).x,15.49); // farther than the old 4.6 m centre cutoff
 frame.shapeOrientations[1].setFromEuler(.7,.41,.15);
 frame.aabbNeedsUpdate=true;
 assert(walk(14,10,4,0).x<16,'twisted child uses its projected outline');
 PROPS.active.clear();physRemove(frame);
 const post=physDyn(new CANNON.Box(new CV(.07,3,.07)),100,10,.3,12);
 post.quaternion.setFromEuler(0,Math.PI/4,Math.PI/2,'YXZ');
 PROPS.active.add({body:post});
 close(walk(11,13,.15,0).x,11.15); // empty corner inside the tilted post's AABB
 assert(walk(8,12,4,0).x<10,'fallen diagonal post remains solid');
 PROPS.active.clear();physRemove(post);
 const moving=physDyn(new CANNON.Box(new CV(.05,.10,.10)),2,27,.9,30);
 moving.prop={};moving.velocity.x=80;
 physStep(1/30);physStep(1/30);
 assert(moving.position.x<29.61&&Math.abs(moving.velocity.x)<.01,
  'a fast prop cannot cross a stationary player between walking frames');
 assert(moving.velocity.y<0,'gravity is retained at a horizontal contact');
 physRemove(moving);
 const falling=physDyn(new CANNON.Sphere(.06),1,2,1,2);
 falling.velocity.y=-70;physStep(1/30);
 assert(falling.position.y>.05,'a small fixture stays above the ground plane');
 physRemove(falling);
 const left=physDyn(new CANNON.Box(new CV(.05,.1,.1)),1,1,1,2);
 const right=physDyn(new CANNON.Box(new CV(.05,.1,.1)),1,3,1,2);
 left.velocity.x=60;right.velocity.x=-60;
 physStep(1/30);
 assert(left.position.x<right.position.x,'two moving pieces cannot exchange sides');
 assert(Math.abs(left.velocity.x+right.velocity.x)<.01,'equal and opposite momentum is retained');
 physRemove(left);physRemove(right);

 const door={kind:'glass',x:12,z:4,ox:13,oz:4,yaw:0,base:0,w:2,h:2.2,thickness:.058,phase:0,target:0};
 ACCESS.grid.set(0,[door]);syncDoorRegion(12,4);
 close(walk(13,2,0,5).z,3.611);
 door.phase=1;close(walk(13,2,0,5).z,7);
 door.phase=.5;physStep(PHYS_DT);
 const latch=doorwayPose(door,door.phase-1.87*PHYS_DT);
 player.pos.set(latch.x,0,latch.z);
 const before=door.phase;
 physStep(PHYS_DT);
 assert.equal(door.target,1);assert.equal(door.phase,before);
 close(door.body.position.x,doorwayPose(door,before).x);
 close(door.body.position.z,doorwayPose(door,before).z);
 assert.equal(door.body.velocity.lengthSquared()+door.body.angularVelocity.lengthSquared(),0);
 player.pos.set(30,0,30);
 const crate=physDyn(new CANNON.Box(new CV(.10,.22,.10)),6,latch.x,.22,latch.z);
 crate.sleep();door.target=0;
 animateDoorBodies(PHYS_DT);assert.equal(door.target,1,'sleeping load holds door');
 physRemove(crate);
 peds.push({pos:new V3(latch.x,0,latch.z)});door.target=0;
 animateDoorBodies(PHYS_DT);assert.equal(door.target,1,'walker holds door');
 peds[0].pos.y=4;door.target=0;
 animateDoorBodies(PHYS_DT);assert(door.phase<before,'another floor stays independent');
 peds.length=0;
 Object.assign(door,{kind:'shutter',x:13,phase:.5,target:0});
 const truck=physDyn(new CANNON.Box(new CV(.8,.85,3)),1200,13,.85,6.85);
 truck.car={};truck.sleep();
 animateDoorBodies(PHYS_DT);assert.equal(door.target,1,'truck nose blocks the shutter from outside');
 physRemove(truck);door.target=0;
 animateDoorBodies(PHYS_DT);assert(door.phase<.5);

 const car={pos:new V3(6,0,6),vel:new V3(65,0,0),spec:{L:4,W:1.8,r:1.5},h:0};
 cars.push(car);rememberCarPose(car);car.pos.x=10;
 const at=new V3(8,0,6);
 assert.equal(carHitsBody(at,.3),car,'vehicle passes a stationary walker between frames');
 at.z=8.31;assert.equal(carHitsBody(at,.3),null,'outside the bumper');
 at.set(8,4,6);assert.equal(carHitsBody(at,.3),null,'separate storey');
 at.set(8,0,10);assert.equal(carHitsBody(at,.3,8,2),car,'crossing relative paths');
 time+=1;at.z=6;assert.equal(carHitsBody(at,.3),null,'old motion cannot replay');
`);
console.log('Walking sweeps, sliding, prop nudge, doors, shutters and relative traffic passed.');

// Compare spatial rejection with the original ordered walk, including
// adjoining walls, a moving gate, a second floor and a stale index.
run(`
 globalThis.CityView={full:true};
 const STATIC=[];
 for(const [i,b] of blocks.entries()){
  b.i=i>>1;b.j=i%2;b.bld=[];b.residual=[];
 }
 const group=blocks[0].bld;
 for(let i=0;i<200;i++){
  const x=2+(i%20)*3,z=20+Math.floor(i/20)*3;
  group.push({x0:x,x1:x+1,z0:z,z1:z+1,y0:i%3===0?3:0,h:6});
 }
 const gate={x0:5,x1:6,z0:40,z1:41,h:3,moving:true};
 group.push(gate);indexStatic();
 assert(group.walkPages);gate.x0=25;gate.x1=26;
 function scan(){
  const results=[];
  for(let x=1;x<63;x+=.73)for(let z=19;z<51;z+=1.43){
   const p=new V3(x,x>35?3:0,z);
   const hit=collideWorld(p,.36);results.push([p.x,p.z,hit]);
  }
  return results;
 }
 const accelerated=scan();
 delete group.walkPages;
 assert.deepEqual(accelerated,scan());
 indexStatic();
 group.push({x0:54,x1:56,z0:51,z1:52,h:4});
 assert(collideWorld(new V3(55,0,51.95),.36));
`);
