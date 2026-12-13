/* Build the platform-independent placement pass. No renderer and no 1,500-person cast. */
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const THREE=require('../lib/three.min.js');
const src=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const context=vm.createContext({THREE,window:{},assert,console});
const run=s=>vm.runInContext(s,context);
run(src('lib/cannon.js'));
run(`
 const CANNON=window.CANNON,V3=THREE.Vector3,scene=new THREE.Scene();
 const LOWSHADOW=false, QUALITY={level:2}, CELL=64, W=1024, HALF=8;
 const STREET_START={x:247.57,z:338}, ACCESS={doors:[{base:0,h:2.1,w:1,x:0,z:0,ox:45,oz:40}]};
 const STATIC=[],TREES=[],PALMS=[],PROPSPOTS=[],LAMPS=[],PROPS={list:[],active:new Set()};
 const groundY=()=>0,nearDriveway=(x,z)=>Math.abs(x-88)<.1&&z===16,obstructsStreet=()=>false;
 const districtOf=(i,j)=>i>=14?'beach':j>=13?'docks':(i+j)%5?'oldtown':'suburb';
 const events=[];
 globalThis.commonstreetAgentEvent=(k,row)=>events.push([k,row]);
`);
const core=src('js/core.js');
run(core.slice(core.indexOf('let SEED='),core.indexOf('const V3=')));
run(core.slice(core.indexOf('function mergeGeos('),core.indexOf('function flushBuckets(')));
for(const file of ['vehicles/phys','scenery/assemblies','scenery/esplanade','vehicles/cycle-works',
 'scenery/street-furniture','ui/workshop-impact'])run(src('js/'+file+'.js'));
const world=src('js/world.js');
run(world.slice(world.indexOf('function streetProps('),world.indexOf('function beach()')));
run(`
 physInit();
 const svc=StreetFurniture;
 const input=[
  {type:'lamp',x:12,z:10},{type:'bin',x:12,z:10,site:'overlap'},
  {type:'bench',x:45,z:40,site:'entrance'},
  {type:'menu',x:88,z:16,site:'driveway'},
  {type:'bench',x:8,z:8,site:'bench'},
  {type:'bin',x:20,z:8,site:'test-bin',variant:0},
  {type:'news',x:37,z:8,site:'duplicate-finish',variant:2},
  {type:'news',x:36,z:8,site:'news',variant:2},
  {type:'bin',x:28,z:8,site:'service-box'},
 ];
 STATIC.push({x0:27,x1:29,z0:7,z1:9,y0:0,h:3});
 LAMPS.push({x:968.8,z:609}); // conflicting preferred bicycle spot
 const left=svc.install(input.concat(LAMPS.map(a=>({...a,type:'lamp'}))));
 assert.deepEqual(left.map(x=>x.type),['lamp','lamp']);
 const get=site=>svc.sites.find(p=>p.site===site);
 for(const id of ['entrance','overlap','driveway','service-box'])assert(!get(id),'invalid placement '+id);
 assert(get('SB-C01')&&get('SB-C01').z!==609);
 assert(svc.reservedBay(962.65,672)&&!svc.reservedBay(962.65,680));
 assert.equal(get('CV-M01').record.keeper,null);
 const bench=get('bench'),bin=get('test-bin');
 svc.tick(1,8,8);
 assert.equal(bench.detail,0);
 assert.equal(bench.body.mass,45);
 assert.equal(bench.body.shapes.length,13);
 assert.equal(bin.loose.length,2);
 const cup=bin.loose.find(n=>n.t==='Cup');
 assert(cup&&cup.body.mass===.006);
 const first=PROPS.active.size,original=bench.rig;
 assert.equal(first,6);
 assert.equal(get('news').visible,get('duplicate-finish').visible);
 assert.equal(get('news').visible.count,2);
 for (const {meshes} of svc.batches.values())for(const m of meshes) {
  assert(m.geometry.attributes.position&&m.geometry.attributes.uv);
  assert(m.geometry.attributes.color||m.material.transparent);
  assert(m.count<=m.instanceMatrix.count);
 }
 svc.tick(.3,40,8);
 assert.equal(bench.detail,1);
 svc.tick(.3,82,8);
 assert.equal(bench.detail,2);
 assert.equal(bench.rig,original,'LOD changes keep body identity');
 svc.tick(.3,500,300);
 assert.equal(PROPS.active.size,0);assert.equal(PH.w.bodies.length,1);
 assert(!bench.rig,'untouched assemblies released');
 assert(!cup.body);
 svc.tick(.3,8,8);
 assert.equal(PROPS.active.size,first);
 assert.equal(cup.body.mass,.006);assert(cup.body.assembly.root.visible);
 const cart=WorkshopImpact.launch(new V3(2,.91,.57),7,bench.rig);
 cart.body.position.x+=8;cart.body.position.z+=8;
 for(let k=0;k<180;k++){physStep(1/60);svc.tick(1/60,8,8);}
 assert(cart.contacts>0&&bench.broken&&bench.moved);
 assert.equal(bench.visible,null);
 assert.equal(events.filter(([type])=>type==='fixture-break').length,bench.rig.broken.length);
 assert(bench.rig.chunks.every(c=>PROPS.active.has(c.proxy)&&c.body.prop===c.proxy));
 const chunks=bench.rig.chunks,trs=chunks.map(c=>c.root.position.clone());
 physRemove(cart.body);
 for(const p of PROPS.active)p.body.sleep();
 svc.tick(.3,500,300);
 assert.equal(PH.w.bodies.length,1);
 assert(chunks.every(c=>!c.body&&!c.root.visible));
 svc.tick(.3,8,8);
 assert(bench.broken);assert.equal(bench.visible,null);
 chunks.forEach((c,i)=>{assert(c.root.visible);assert(c.root.position.distanceTo(trs[i])<1e-6);});
 assert.equal(chunks.reduce((a,c)=>a+c.body.mass,0),45);
 assert.equal(PROPS.active.size,first+chunks.length-1);
 for(let k=0;k<20;k++){
  for(const p of PROPS.active)p.body.sleep();
  svc.tick(.45,500,300);assert.equal(PH.w.bodies.length,1);
  svc.tick(.35,8,8);assert.equal(PROPS.active.size,first+chunks.length-1);
 }
 console.log('Shared batches, clearance, lamp/driveway rejection, parked ownership, one impact and 20 returns passed.');
 assert(!svc.claim(bench));
 for(const p of [get('SB-C01'),get('CV-M01')]){
  svc.tick(.4,p.x,p.z);
  const rig=p.rig,live=PROPS.active.size;
  p.body.wakeUp();
  assert(!svc.claim(p),'only stationary units can be mounted');
  p.body.sleep();
  for(let i=0;i<8;i++){
   assert(svc.claim(p));
   assert(!svc.claim(p)&&!p.body&&!p.visible&&rig.root.visible);
   assert.equal(PROPS.active.size,live-1);
   svc.tick(.4,p.x,p.z);
   assert(!p.body&&!svc.active.has(p)&&p.rig===rig);
   rig.root.position.x+=.25;
   assert(svc.release(p));
   assert(!svc.release(p)&&p.body&&p.rig===rig);
   assert.equal(p.x,rig.root.position.x);
   assert.equal(PROPS.active.size,live);
  }
  svc.tick(.4,500,300);
  svc.tick(.4,p.x,p.z);
  assert(p.body&&p.rig===rig&&!p.visible);
 }
 console.log('Eight mounts, movement, unload and return passed on both cycles.');
`);
// Stress a second, independent scene with all 256 seeded street strips.
const scale=vm.createContext({THREE,window:{},assert,console});
const runScale=s=>vm.runInContext(s,scale);
runScale(src('lib/cannon.js'));
runScale(`
 const CANNON=window.CANNON,V3=THREE.Vector3,scene=new THREE.Scene();
 const LOWSHADOW=true,QUALITY={level:0},CELL=64,W=1024,HALF=8;
 const STREET_START={x:247.57,z:338}, ACCESS={doors:[]};
 const STATIC=[],TREES=[],PALMS=[],PROPSPOTS=[],LAMPS=[],PROPS={list:[],active:new Set()};
 const groundY=()=>0,nearDriveway=()=>false,obstructsStreet=()=>false;
 const districtOf=(i,j)=>i>=14?'beach':j>=13?'docks':(i+j)%5?'oldtown':'suburb';
`);
runScale(core.slice(core.indexOf('let SEED='),core.indexOf('const V3=')));
runScale(core.slice(core.indexOf('function mergeGeos('),core.indexOf('function flushBuckets(')));
for(const file of ['vehicles/phys','scenery/assemblies','scenery/esplanade','vehicles/cycle-works','scenery/street-furniture'])runScale(src('js/'+file+'.js'));
runScale(world.slice(world.indexOf('function streetProps('),world.indexOf('function beach()')));
runScale(`
 physInit();
 for(let i=0;i<16;i++)for(let j=0;j<16;j++){
  SEED=4242+i*7381+j*7793+i*j*127;
  streetProps({i,j,x0:i*64+8,x1:i*64+56,z0:j*64+8,z1:j*64+56});
 }
 const svc=StreetFurniture, input=PROPSPOTS.concat(LAMPS.map(a=>({...a,type:'lamp'})));
 const left=svc.install(input),originalCount=input.length-left.length;
 const counts={};
 for(const p of svc.sites){
  counts[p.t]=(counts[p.t]||0)+1;
  assert(!left.some(a=>a.type===p.t));
 }
 assert(svc.sites.length>originalCount*.75);
 let maxBodies=0,maxDraws=0,maxTris=0,maxVisible=0,total=0;
 for(let i=0;i<32;i++){
  const x=32+64*(i%16),z=32+64*((i*7+Math.floor(i/16))%16);
  svc.tick(.33,x,z);
  let draws=0,tris=0,visible=0;
  for(const {meshes,count} of svc.batches.values()){
   visible+=count;
   for(const m of meshes){
    if(!m.visible)continue;
    draws++;tris+=m.geometry.index.count*m.count/3;
    assert.equal(m.count,count);assert(m.count<=m.instanceMatrix.count);
    for(let k=0;k<16*m.count;k++)assert(Number.isFinite(m.instanceMatrix.array[k]));
   }
  }
  const near=svc.sites.filter(p=>(p.renderPosition.x-x)**2+(p.renderPosition.z-z)**2<=86**2);
  assert.equal(visible,near.length);
  assert.equal(new Set(near.map(p=>p.site)).size,near.length);
  maxBodies=Math.max(maxBodies,PH.w.bodies.length-1);
  maxDraws=Math.max(maxDraws,draws);maxTris=Math.max(maxTris,tris);maxVisible=Math.max(maxVisible,visible);
  total+=visible;
 }
 assert(maxBodies<64&&maxDraws<40&&maxTris<150000);
 svc.tick(.5,-400,-400);
 assert.equal(PH.w.bodies.length,1);
 console.log('Seeded strip stress (flat proxy, no building meshes)',{originalCount,counts,maxBodies,maxDraws,maxTris,maxVisible,total});
`);
