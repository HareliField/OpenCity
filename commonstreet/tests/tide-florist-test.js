// One compact lot, real door, payment, shared pickup and carry, no renderer.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3,noop=()=>{};
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const labels=[],messages=[],document={createElement:()=>({getContext:()=>({fillRect:noop,stroke:noop,beginPath:noop,moveTo:noop,quadraticCurveTo:noop,fillText:t=>labels.push(t)})})};
const ctx=vm.createContext({THREE,window:{},console,TextDecoder,navigator:{userAgent:'node'},self:{URL},
 document,noop,CompactCity:{width:448},messages});
const run=src=>vm.runInContext(src,ctx);
function section(file,start,end){
 const text=read('js/'+file+'.js'),i=text.indexOf(start),j=text.indexOf(end,i+1);
 assert(i>=0&&j>i,file+' '+start);run(text.slice(i,j));
}
const shop='js/places/tide-florist.js',no={};
vm.runInNewContext(read(shop),no);assert.equal(no.TideFlorist,undefined);
for(const name of ['cannon','GLTFLoader','SkeletonUtils'])run(read('lib/'+name+'.js'));
run(`
 const CANNON=window.CANNON,scene=new THREE.Scene(),QUALITY={level:2},LOWSHADOW=false;
 const INTERIORS={fixtures:[],materials:{brick:new THREE.MeshStandardMaterial()}},FREIGHT={},peds=[],events=[];
 const blocks=Array.from({length:256},(_,i)=>({i:i>>4,j:i%16,bld:[],residual:[]}));
 const lin=h=>new THREE.Color(h),groundY=(x,z)=>.15,traceCove=()=>1,toast=m=>messages.push(m);
 const B=blocks[82],weather={daylight:.75},STREET={materials:{},steps:[]},MAT={},TREES=[],STATIC=[];
 const topQuad=noop,plainBox=noop,cyl=noop,worksBeam=noop,CITY_WORKS={panels:[],lifts:[],fixtures:[],m:{}};
 const PALM_CORNER={receipts:[]};let power=true,pressure=1,time=0;
 const cityPowerAt=()=>power,pressureAtFixture=()=>pressure;
 globalThis.commonstreetAgentEvent=(name,data)=>events.push({name,data});
`);
section('core','const rnd=','const isMobile=');
for(const id of ['cvs','ctex'])run(read('js/core.js').match(new RegExp('^function '+id+'\\(.*$','m'))[0]);
section('core','function mergeGeos(','function flushBuckets(');
section('world','const SIDEANG=','const PASTEL=');
section('buildings/access','const ACCESS=','function initializeDoorMeshes(');
section('buildings/access','function syncDoorRegion(','function updateDoorModels(');
section('buildings/access','function doorOverlap(','function updateDoorMeshes(');
section('game','function pushOut(','const los=');
section('scenery/scenery','function syncPropMesh(','const heroModels=');
section('city-works','function worksPanel(','function buildLift(');
section('city-works','function buildBasin(','function worksRoofTank(');
section('city-works','function worksAction(','function liftDoorOccupied(');
section('places/palm-corner','function payAtCounter(','function cornerCounterSale(');
for(const name of ['vehicles/phys','residents/chars','scenery/assemblies','scenery/props','scenery/esplanade',
 'scenery/street-furniture','scenery/handling','environment/weather-cover','buildings/shop-geometry'])run(read('js/'+name+'.js'));
run(read(shop));
const {TideFlorist:s,Handling:carry}=ctx;
const {PH,PROPS,events,physStep,updProps,updChar,physBox,B,scene,ACCESS,worksAction,pushOut,receipts}=
 run('({PH,PROPS,events,physStep,updProps,updChar,physBox,B,scene,ACCESS,worksAction,pushOut,receipts:PALM_CORNER.receipts})');
assert(!s.build({i:6,j:2}));assert(s.build(B));assert(s.build(B));
assert.equal(ACCESS.doors.length,2);
for(const door of ACCESS.doors){
 const visitor=new V(door.ox,.15,door.oz),hit=run('doorOverlap');
 assert(hit(door,0,visitor,.36));assert(!hit(door,1,visitor,.36));
}
run('CITY_WORKS.floors=[];const stampCoveRoof=noop,GRADE_ROADS={routes:[]};');
const roof=run('buildWeatherCover()');
assert(roof.heightAt(352,154)>6&&roof.heightAt(346,154)>3.5);
assert(roof.heightAt(352,154)>roof.heightAt(357,154)&&roof.heightAt(344,154)===0);
assert.equal(run('CITY_WORKS.fixtures.length'),1);
assert.equal(run('CITY_WORKS.panels.length'),2);
const world=scene.getObjectByName('Tide & Stem'),spots=s.places();
assert(world&&spots.length===5);
function stop(id){const a=spots.find(p=>p.id==='town-'+id);return new V(a.x,.15,a.z);}
function walk(x,z){
 for(const r of B.bld){
  if(r.y0>1.85||r.h<.30)continue;
  assert(!pushOut(new V(x,.15,z),.36,r),'blocked at '+x+','+z);
 }
}
for(const p of spots)walk(p.x,p.z);
for(let z=140;z<180;z+=.09)walk(352,z);
for(let x=352;x<355.3;x+=.1)walk(x,153.565);
for(const str of ['Tide & Stem','Dahlias','Sunflowers','Tulips','White daisies'])assert(labels.includes(str));
const rail=world.getObjectByName('Blind leading rail');
const traveller={pos:stop('shades')};
s.tick(.01,traveller);
let draws=0,tris=0,bytes=0;
const seen=new Set();
world.traverseVisible(node=>{
 if(!node.isMesh)return;
 const g=node.geometry;
 if(!seen.has(g)){
  seen.add(g);for(const k of Object.keys(g.attributes)){
   assert(g.attributes[k].array.every(Number.isFinite));bytes+=g.attributes[k].array.byteLength;
  }
 }
 draws++;tris+=g.index.count/3*(node.count??1);
});
console.log('Greenhouse geometry',{draws,tris,bytes,contacts:B.bld.length});

ctx.camera=new THREE.PerspectiveCamera(55,16/9,.1,200);
for(const [x,z,tx,tz] of [[352,135,352,145],[350.75,141.7,347.15,143.92],[355.26,153.565,355.26,154.16],[340,171,336,168],[362,115,352,145]]){
 ctx.camera.position.set(x,1.65,z);ctx.camera.lookAt(tx,1.55,tz);traveller.pos.set(x,.15,z);
 s.tick(.1,traveller);
 let draw=0,tri=0;world.traverseVisible(m=>{if(m.isMesh){draw++;tri+=m.geometry.index.count/3*(m.count??1);}});
 assert(draw<=27&&tri<205000);console.log({x,z,draw,tri});
}
delete ctx.camera;
run('indexStatic();physInit();');
const shade=()=>worksAction(stop('shades'));
assert.equal(shade().label,'RETRACT SHADE');shade().fn();
s.tick(1,traveller);const middle=rail.position.z;
run('power=false');s.tick(4,traveller);
assert.equal(rail.position.z,middle);assert.equal(shade().label,'SHADE OFFLINE');
run('power=true');s.tick(5,traveller);assert(rail.position.z<middle);shade().fn();s.tick(5,traveller);
assert.equal(rail.position.z,161.61);
const tap=()=>worksAction(stop('potting'));
assert.equal(tap().label,'RUN BASIN TAP');run('pressure=0');tap().fn();assert.equal(run('CITY_WORKS.fixtures[0].time'),0);
run('pressure=1');tap().fn();assert.equal(run('CITY_WORKS.fixtures[0].time'),3.5);
function asset(name){
 const data=JSON.parse(read('models/'+name+'.json'));
 if(data.materials)data.materials=data.materials.map(({name})=>({name}));
 return new Promise((ok,no)=>new THREE.GLTFLoader().parse(JSON.stringify(data),'',ok,no));
}
async function visit(){
 ctx.anim=await asset('anim_x');ctx.avatar=await asset('Male_Adult_07');
 run(`
 addAnimSource('x',anim,0,null);
 addTemplate('Male_Adult_07',avatar,'player','x',{idle:'idle',walk:'walk',run:'run'});
 globalThis.player={pos:new V3(),yaw:0,c:makeChar('Male_Adult_07',{shadow:true}),down:0,car:null,hp:88,cash:2};
 syncDoorRegion(352,145.5);
 `);

 const p=ctx.player;p.pace=0;
 // Optional denser fit replays the exact compact preview pickup and
 // backward walk using its display skeleton and real skinned vertices.
 let lab;
 if(process.argv.includes('--fitted')){
  const {wardrobe}=require('./player-wardrobe-test.js');
  for(const path of ['player-transfers','player-actions','player-study'])run(read('js/residents/'+path+'.js'));
  await ctx.PlayerStudy.prepare(new URLSearchParams('study=player'),{preview:async()=>lab=await wardrobe.preview()});
  assert(lab);p.c.mixer.setTime(0);
 }

 for(const r of B.bld)if(!r.obb)physBox(r.x0,r.x1,r.y0,r.h,r.z0,r.z1);
 physBox(345,359,-.05,.15,145.5,162.5);
 function frame(dt=1/30){
  carry.unpose();physStep(dt);p.c.root.position.copy(p.pos);p.c.yaw=p.yaw;updChar(p.c,0,dt,true);
  carry.tick(dt,p,true);s.fitHandle(dt,p);updProps(dt,p.pos.x,p.pos.z);
  ctx.PlayerStudy?.tick(dt,p,{play:true});s.tick(dt,p);
 }
 p.pos.copy(stop('posy'));for(let n=0;n<12;n++)frame();
 const buy=()=>s.interaction(p);
 buy().fn();assert.equal(messages.at(-1),'Insufficient cash');
 assert.equal(PROPS.list.length,0);p.cash=45;run('power=false');
 buy().fn();assert.equal(messages.at(-1),'Register offline');assert.equal(p.cash,45);
 run('power=true');
 const specimen=world.getObjectByName('Tide & Stem · boxed posy');
 const first=buy();first.fn();first.fn();
 assert.equal(p.cash,39);assert.equal(receipts.length,1);assert.equal(PROPS.list.length,1);
 const row=PROPS.list[0];
 assert(row.node===specimen&&row.body.world===PH.w);
 assert.equal(buy().label,'COLLECT POSY');buy().fn();assert.equal(p.cash,39);
 for(let n=0;n<8;n++)frame();const action=carry.interaction(p);assert.equal(action?.label,'PICK UP POSY');
 action.fn();assert(carry.held===row,messages.at(-1));

 for(let k=0;k<40;k++)frame();
 if(lab){
  const body=lab.root.getObjectByName('Body');
  const {skinIndex:j,skinWeight:w}=body.geometry.attributes,ids=[];
  for(const id of new Set(body.geometry.index.array)){
   let bone,weight=0;
   for(let k=4*id;k<4*id+4;k++)if(w.array[k]>weight){bone=j.array[k];weight=w.array[k];}
   if(bone>=57&&bone<=72)ids.push(id);
  }
  let min=Infinity,max=-Infinity;
  for(let k=0;k<=38;k++){
   if(k){p.pace=-.75;p.pos.z+=p.pace/30;frame();}
   assert(ctx.PlayerStudy.info().active&&carry.held===row);
   row.node.updateWorldMatrix(true,true);
   const local=row.node.matrixWorld.clone().invert().multiply(body.matrixWorld),v=new V();
   let gap=Infinity;
   for(const id of ids){
    body.boneTransform(id,v);v.applyMatrix4(local);
    if(Math.abs(v.x)<.059)gap=Math.min(gap,Math.hypot(v.y-.378,v.z)-.0065);
   }
   min=Math.min(min,gap);max=Math.max(max,gap);
  }
  console.log('Stationary and 38 backward frames, hand to handle (mm)',min*1000,max*1000);
  assert(min>-.004&&max<.004);
  carry.drop();ctx.PlayerStudy.detach();lab.dispose();
  return;
 }


 // The grip follows the actual parcel. Both sides of the waxed handle
 // have a fingertip below its centreline, even while the body is moving.
 const fingers=run('nodeMap(player.c.model)');
 function checkGrip(){
  row.node.updateWorldMatrix(true,true);p.c.root.updateMatrixWorld(true);
  const at=bone=>row.node.worldToLocal(bone.getWorldPosition(new V()));
  const knuckle=at(p.c.bones.RightKnuckle);
  assert(knuckle.distanceTo(new V(0,.401,.015))<.006);
  for(let i=0;i<5;i++){
   const distal=at(fingers['Bip01_R_Finger'+i+'2']);
   assert(Math.abs(distal.x)<.061&&distal.y<.369&&distal.y>.339);
   assert(i?distal.z>.001:distal.z<-.009);
  }
 }
 checkGrip();
 assert.equal(carry.status().phase,'hold');
 assert.equal(carry.interaction(p).label,'SET DOWN');
 for(let k=0;k<44;k++){p.pos.z-=.041;frame();checkGrip();}
 assert(row.node.position.z<152.56);
 carry.interaction(p).fn();for(let k=0;k<62;k++)frame();
 assert.equal(carry.held,null);assert.equal(PROPS.list.length,1);
 assert.equal(receipts.length,1);assert.equal(p.hp,88);
 p.pos.copy(stop('posy'));
 for(let n=0;n<5;n++){
  assert.equal(buy().label,'BUY POSY · $6');buy().fn();
  const next=PROPS.list.at(-1);assert(next!==row&&next.node!==specimen);
  next.body.position.x-=n+1;next.body.aabbNeedsUpdate=true;
  assert.equal(buy().label,next===PROPS.list[5]?'SOLD OUT':'RESTOCKING');
  s.tick(.8,p);
 }
 assert.equal(buy().label,'SOLD OUT');buy().fn();assert.equal(receipts.length,6);
 assert.equal(p.cash,9);assert.equal(new Set(PROPS.list.map(r=>r.node)).size,6);
 const count=()=>world.getObjectByName('Growing stock').children.reduce((n,m)=>n+m.count,0);
 const before=count();p.pos.set(373,.15,161);s.tick(.1,p);
 assert.equal(count(),before);p.pos.set(168,.15,158);s.tick(.1,p);assert(!world.visible);
 console.log('Purchase, pickup, walk, release and receipt passed.');
}
visit().catch(e=>{console.error(e);process.exitCode=1;});
