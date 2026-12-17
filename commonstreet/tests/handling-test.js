// The ordinary actor, freight cartons or one litter bin, and the street solver.
// No game boot, rendering, browser, network or sound.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3;
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const ctx=vm.createContext({THREE,window:{},console,TextDecoder,navigator:{userAgent:'node'},self:{URL}});
const run=src=>vm.runInContext(src,ctx);
function section(file,start,end){
 const text=read('js/'+file+'.js'),i=text.indexOf(start),j=text.indexOf(end,i+1);
 assert(i>=0&&j>i,file+' '+start);run(text.slice(i,j));
}
for(const name of ['cannon','GLTFLoader','SkeletonUtils'])run(read('lib/'+name+'.js'));
run(`
 const CANNON=window.CANNON,scene=new THREE.Scene(),QUALITY={level:2},LOWSHADOW=false;
 const INTERIORS={fixtures:[]},FREIGHT={},peds=[],events=[],PoliceDepartment={touch(){}};
 const blocks=Array.from({length:256},()=>({bld:[],residual:[]}));
 const lin=h=>new THREE.Color(h),groundY=(x,z)=>0,traceCove=()=>1,toast=()=>{};
 globalThis.commonstreetAgentEvent=(name,data)=>events.push({name,data});
`);
section('core','const rnd=','const isMobile=');
section('core','function mergeGeos(','function flushBuckets(');
section('buildings/access','const ACCESS=','function initializeDoorMeshes(');
section('buildings/access','function syncDoorRegion(','function updateDoorModels(');
section('buildings/access','function doorOverlap(','function updateDoorMeshes(');
section('game','function pushOut(','const los=');
section('places/freight','function dockCarton(','function dockPalletLoad(');
section('scenery/scenery','function syncPropMesh(','const heroModels=');
for(const name of ['vehicles/phys','residents/chars','scenery/assemblies','scenery/props','scenery/esplanade',
 'scenery/street-furniture','scenery/handling'])run(read('js/'+name+'.js'));
const {PH,PROPS,events,physStep,updProps,updChar,physBox,physRemove,dockCarton,collideProps}=run(
 '({PH,PROPS,events,physStep,updProps,updChar,physBox,physRemove,dockCarton,collideProps})');
const {Handling:h,StreetFurniture:street}=ctx;
function asset(name){
 const data=JSON.parse(read('models/'+name+'.json'));
 if(data.materials)data.materials=data.materials.map(({name})=>({name}));
 return new Promise((resolve,reject)=>new THREE.GLTFLoader().parse(JSON.stringify(data),'',resolve,reject));
}
const world=o=>o.getWorldPosition(new V());
async function main(){
 ctx.anim=await asset('anim_x');ctx.avatar=await asset('Male_Adult_07');
 run(`
 addAnimSource('x',anim,0,null);
 addTemplate('Male_Adult_07',avatar,'player','x',{idle:'idle',walk:'walk',run:'run'});
 physInit();
 globalThis.player={pos:new V3(),yaw:0,c:makeChar('Male_Adult_07',{shadow:true}),down:0,car:null};
 `);
 const p=ctx.player;
 let fps=60;
 const samples=[];
 function frame(dt=1/fps,move=0){
  h.unpose();physStep(dt);
  if(move){
   const {x:startX,z:startZ}=p.pos;
   p.pos.z+=move;
   collideProps(p.pos,.36,p.pos.y,{dx:0,dz:move,startX,startZ,dt});
  }
  p.c.yaw=p.yaw;p.c.root.position.copy(p.pos);updChar(p.c,Math.abs(move)/dt,dt,true);
  const start=performance.now();
  h.tick(dt,p,true);
  if(h.held)samples.push(performance.now()-start);
  updProps(dt,p.pos.x,p.pos.z);
 }
 function advance(t){
  for(let i=0;i<Math.round(t*fps);i++)frame();
 }
 function carton(x=0,z=.68,y=0,dims=[.463,.34,.353],yaw=.31,mass=4.2){
  dockCarton(x,y,z,dims,yaw,mass);
  const row=PROPS.list.at(-1);
  run('streamProp(PROPS.list.at(-1))');
  return row;
 }
 function cleanup(row){
  if(row.body)physRemove(row.body);
  PROPS.active.delete(row);PROPS.list.splice(PROPS.list.indexOf(row),1);
  p.pos.set(0,0,0);p.yaw=0;
 }
 function carry(row){
  const b=row.body,shape=b.shapes[0],mass=b.mass;
  const action=h.interaction(p);
  assert(action?.label.startsWith('PICK UP'),row.t+' should be within reach');
  action.fn();action.fn();assert(h.held===row,'one grip on '+row.t);
  assert(h.busy);
  h.interaction(p).fn(true); // Impatient second input should not toss a floor item.
  let start=b.position.clone();
  for(let i=0;i<Math.ceil(fps*1.3);i++){
   frame(i===Math.floor(fps*.48)?.2:1/fps);
   assert(b.position.distanceTo(start)<.225,'bounded lift across a stall');
   start.copy(b.position);
   assert(Number.isFinite(world(p.c.bones.RightHand).length()));
   for(const side of ['Left','Right'])assert(Math.abs(world(p.c.bones[side+'Toe']).y-p.pos.y)<.05,'feet remain planted');
  }
  assert(h.held===row&&row.body===b&&shape===b.shapes[0]&&b.mass===mass&&b.world===PH.w);
  assert.equal(h.status().phase,'hold');
  assert(!h.busy);
  for(const side of row.t==='receiving-carton'?['Left','Right']:['Right']){
   const delta=world(p.c.bones[side+'Knuckle']).sub(b.position).applyAxisAngle(new V(0,1,0),-p.yaw);
   assert(Math.abs(Math.abs(delta.x)-shape.halfExtents.x-.018)<.007,'knuckle on side of '+row.t);
   assert(Math.abs(delta.z)<.006&&Math.abs(delta.y)<.045);
  }
 }
 frame();
 const bottle=carton(0,.58,0,[.067,.210,.067],0,.196);
 bottle.t='sealed-bottle';
 assert.equal(h.interaction(p).label,'PICK UP BOTTLE');
 carry(bottle);h.interaction(p).fn(true);advance(.55);
 assert(!h.held&&bottle.moved&&bottle.body.position.z>.94);
 cleanup(bottle);
 const row=carton();
 const wall=physBox(-.5,.5,0,2,.30,.309);
 h.interaction(p).fn();assert(!h.held,'a thin panel blocks reaching');
 physRemove(wall);
 const pending=h.interaction(p),upper=carton(0,.68,.34);
 pending.fn();assert(!h.held,'no lifting through an adjacent body');
 carry(upper);h.drop();
 cleanup(upper);
 const blocker=physBox(.17,.42,.355,.49,.52,.8);
 h.interaction(p).fn();assert(!h.held,'box corner blocked while the center is clear');physRemove(blocker);
 p.pos.y=3.2;assert(!h.interaction(p));p.pos.y=0;
 row.body.velocity.z=3;assert(!h.interaction(p));row.body.velocity.setZero();
 row.body.isTrigger=true;assert(!h.interaction(p));row.body.isTrigger=false;
 cleanup(row);
 for(fps of [24,30,60]){
  const item=carton(),b=item.body;
  carry(item);
  for(let i=0;i<fps;i++)frame(1/fps,2.2/fps);
  assert(h.held===item,'walking');
  p.pos.y=.18;advance(.25);assert(Math.abs(b.position.y-1.33)<.01,'step up');
  p.pos.y=0;advance(.25);
  for(let i=0;i<fps;i++){p.yaw+=2.55/fps;frame();}
  advance(.3);assert(h.held===item,'turning');
  h.interaction(p).fn();advance(2.4);
  assert(!h.held&&b.position.y>.165&&b.position.y<.175&&b.velocity.length()<.02,'set down');
  const end=b.position.clone(),at=p.pos.clone();
  p.pos.set(150,0,0);advance(.45);assert(!item.body,'sleeping carton left local region');
  p.pos.copy(at);advance(.45);
  assert(item.body!==b&&item.body.position.distanceTo(end)<.001,'return at the new position');
  carry(item);
  const tossed=item.body;
  h.interaction(p).fn(true);
  assert(!h.held&&tossed.velocity.y>0&&tossed.velocity.length()<2,'short toss');
  advance(2);
  assert(tossed.position.distanceTo(p.pos)<2&&tossed.position.distanceTo(p.pos)>1,'travel bound');
  cleanup(item);
  const obstructed=carton(0,.72,0,[.487,.31,.361],-.14,5.4);carry(obstructed);
  const panel=physBox(-1,1,0,2,1,1.005);
  for(let i=0;i<fps*.5;i++){
   frame(1/fps,2.2/fps);
   assert(obstructed.body.position.z<.85,'held carton does not cross a 5 mm panel');
   assert(p.pos.z<.55,'walker stays behind the carton');
  }
  h.drop();physRemove(panel);cleanup(obstructed);
 }
 assert.equal(events.filter(e=>e.data.action==='toss'&&e.data.kind==='receiving-carton').length,3);
 assert.equal(events.filter(e=>e.data.action==='toss'&&e.data.kind==='sealed-bottle').length,1);
 assert.equal(events.filter(e=>e.data.action==='set-down').length,3);
 const struck=carton();carry(struck);
 struck.body.velocity.x=6;frame();
 assert(!h.held&&struck.body.velocity.x>5,'an impact unseats the load without overwriting momentum');
 cleanup(struck);
 const nearDoor=carton();carry(nearDoor);
 run(`const door={x:-.65,z:.54,ox:0,oz:.54,yaw:0,w:1.3,h:2.2,hand:1,base:0,thickness:.058,
  phase:1,target:0,kind:'wood'};ACCESS.grid.set(0,[door]);syncDoorRegion(0,0);`);
 advance(1);
 assert(run('door.phase>.05&&door.target===1'),'closing leaf returns on the held object');
 assert(h.held===nearDoor);
 p.pos.set(100,0,0);frame();assert(!h.held&&nearDoor.body.position.x<.1,'relocation leaves load behind');
 cleanup(nearDoor);
 const bin=street.register(ctx.Esplanade,{type:'bin',x:20,z:8,variant:0,site:'test-bin'});
 p.pos.set(20,0,9);p.yaw=Math.PI;frame(.4);
 assert.equal(run('propInteraction(player.pos)').label,'NUDGE');
 for(const kind of ['Cup','Receipt']){
  const loose=bin.loose.find(r=>r.t===kind),b=loose.body;
  p.pos.set(b.position.x,0,b.position.z+.53);p.yaw=Math.PI;
  frame();
  carry(loose);
  ctx.CoastalGround={air:()=>({exposed:true,wind:9,windX:9,windZ:0})};
  advance(.15);
  assert(Math.abs(b.velocity.x)<.01&&Math.abs(b.force.x)<1e-7,'wind stays off the held body');
  delete ctx.CoastalGround;
  for(let i=0;i<fps;i++){p.pos.z+=1.8/fps;frame();}
  p.car={};frame();assert(!h.held&&!loose.held,'free the hand on loss of availability');p.car=null;
  advance(2);
 }
 const cup=bin.loose.find(r=>r.t==='Cup'),end=cup.body.position.clone();
 for(const chunk of bin.rig.chunks)chunk.body.sleep();
 p.pos.set(190,0,0);frame(.4);assert(!cup.body);
 p.pos.copy(end);frame(.4);
 assert(cup.body.position.distanceTo(end)<.001&&cup.body.prop===cup&&cup.body.mass===.006);
 samples.sort((a,b)=>a-b);
 console.log('24/30/60 Hz cartons with stalls, moving door, streaming and real litter passed.',
  'Isolated held pose p95 (ms)',samples[Math.floor(samples.length*.95)].toFixed(3));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
