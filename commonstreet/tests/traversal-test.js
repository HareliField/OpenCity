// Real sliding panes, flight collision, two-sided X action and player gravity.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),ctx=vm.createContext({THREE,assert,console});
const read=name=>fs.readFileSync(path.join(__dirname,'..','js',name+'.js'),'utf8'),run=src=>vm.runInContext(src,ctx);
const game=read('game');
run(`const V3=THREE.Vector3,clamp=THREE.MathUtils.clamp,lerp=THREE.MathUtils.lerp,
 N=1,CELL=64,HALF=8,W=64,traceCove=()=>1,collideCove=()=>null,collideProps=()=>null,
 walkVehicleParts=()=>null,collideGradeRails=()=>null,inFreightPort=()=>false,inDockYard=()=>false,
 freightGateAt=()=>false,dockYardGateAt=()=>false,harborWalkingLimit=()=>null,
 MAT={fac:{},darkMetal:{},trim:{}},INTERIORS={materials:{glass:{}}},blocks=[{x0:8,x1:56,z0:8,z1:56,i:0,j:0,bld:[],residual:[],lightsGlazing:[]}],
 b=blocks[0],player={pos:new V3(20,.15,19.37),hp:100,yaw:0},damagePlayer=d=>player.hp-=d;
 let floor=.15;
 const groundY=()=>floor;`);
run(game.slice(0,game.indexOf('function groundY(')));
run(game.slice(game.indexOf('function pushOut('),game.indexOf('const los=')));
for(const id of ['buildings/access','buildings/building-construction','buildings/traversal'])run(read(id));
run(`
 const p=player,pos=p.pos,t=Traversal;
 function finish(hz=30){
  let n=0;
  do{t.advance(p,1/hz);assert(++n<hz*5);}while(p.jump);
 }
 for(const hz of [24,30,60]){
  p.hp=100;t.jump(p);t.advance(p,.11);assert.equal(pos.y,.15);
  t.advance(p,.11);assert(pos.y>.15);finish(hz);
  assert.equal(p.hp,100);
  for(const [drop,damage] of [[.26,0],[1,3],[3,27],[10,100]]){
   pos.y=.15+drop;p.hp=100;finish(hz);assert.equal(p.hp,100-damage);
  }
 }
 p.hp=100;
 const holder={x0:19,x1:22,z0:20,z1:20.15,y0:1.54,h:3.23,glazing:true,parts:[],modified:new Map(),sashes:[]};
 b.bld.push(holder,{x0:19,x1:22,z0:20,z1:20.15,y0:0,h:1.54});b.lightsGlazing.push(holder);
 addGlazing(holder,holder,'N',19,22,1.54,3.23,'a',true,q=>holder.parts.push(q),null,{frame:{},glass:{}});
 assert(!t.interaction(p));
 const sash=holder.sashes[0];
 function slide(phase){
  sash.target=sash.phase=phase;
  for(const part of sash.parts)moveSashPart(part,phase);
 }
 slide(1);
 const obstruction={x0:19,x1:22,z0:20.55,z1:21,h:.93,y0:.15};
 b.bld.push(obstruction);assert(!t.interaction(p),'obstructed sill landing');b.bld.pop();
 const enter=t.interaction(p);
 assert.equal(enter?.label,'Climb through');enter.fn();finish();assert(pos.z>20.5);
 const exit=t.interaction(p);exit.fn();finish();assert(pos.z<19.6);
 slide(0);assert(!t.interaction(p));
 const pane=sash.parts.find(q=>q.paneKey);
 pane.damage={missing:true};assert(t.interaction(p));
 b.lightsGlazing.length=b.bld.length=0;
 const rail={x0:10,x1:30,z0:20,z1:20.09,h:1.18,y0:.25};
 b.bld.push(rail);p.yaw=0;
 const cross=t.interaction(p);
 assert.equal(cross.label,'Vault');cross.fn();finish();assert(pos.z>20.5);
 b.bld.length=0;
 const row={x:20,y:.15,z:22,yaw:0,spec:{w:1.6,h:1.2,d:1.3}};
 globalThis.CityObjects={nearby:()=>[row]};
 const climb=t.interaction(p);assert.equal(climb.label,'Mantle');climb.fn();finish();
 assert(Math.abs(pos.y-1.35)<1e-6);pos.x+=2;finish();assert.equal(pos.y,.15);
 console.log('Gravity at 24/30/60 Hz, high sash in/out, missing glass, rail crossing and stable object top verified.');
`);
// Exercise a generated core with the actual city lift and kinematic cabin.
ctx.window={};
run(fs.readFileSync(path.join(__dirname,'..','lib/cannon.js'),'utf8'));
run(`
 const CANNON=window.CANNON,CV=CANNON.Vec3,PH={w:new CANNON.World(),mat:{},ground:new CANNON.Body()},
 PHYS_GROUP={world:1},scene=new THREE.Scene(),unitBox=new THREE.BoxGeometry(),STATIC=[],
 HARBOR={basin:{x0:64,x1:128,z0:48,z1:72,bed:-1}},ROAD_SECTIONS={local:{parking:1}},plainBox=()=>{},physBox=()=>{};
 MAT.metal=MAT.stone=new THREE.MeshStandardMaterial();
`);
run(read('city-works'));run(read('city-services'));
run(`
 CITY_WORKS.m={lamp:MAT.stone,panel:MAT.stone,enamel:MAT.stone,service:MAT.stone};
 const rect={x0:10,x1:33,z0:10,z1:40},s={...rect,block:b,y0:.15,h:10.35,
  core:planStairCore(rect,.15,[3.55,6.95,10.35]),levels:[.15,3.55,6.95].map((y0,index)=>({index,rect,y0,h:y0+3.4,tier:{kind:'tower'}}))};
 b.structures=[s];
 const shaft=t.reserve(s,{});
 assert(shaft&&shaft.z1+1.4<s.core.opening.z0);
 t.install(b);installWorksPhysics();
 const lift=s.lift;assert.equal(lift.levels.length,3);
 pos.set(shaft.x0+1.6,.15,shaft.z0+1.65);
 for(const level of [1,2,0]){
  worksAction(pos).fn();
  for(let i=0;i<285;i++){
   updateWorksLift(lift,1/30,pos);
   assert(Math.abs(storeyGroundAt(b,pos.x,pos.z,pos.y,.15)-lift.y)<1e-6);
  }
  assert.equal(lift.doors,1);assert(Math.abs(pos.y-lift.levels[level])<1e-6);
 }
 floor=10.35;pos.set(21,10.35,39.38);p.yaw=0;
 const roof=t.interaction(p);assert.equal(roof.label,'Vault');
 roof.fn();floor=.15;finish();assert(p.hp<=0&&pos.z>40);
 console.log('Generated shaft, three occupied levels, sliding gates and round trip verified.');
`);
