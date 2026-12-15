// No. 107 in one VM. Real room, machines, glass door, body and cloth.
// No WebGL, browser image decoder, other lots, lighting or wall renderer.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL,fileURLToPath}=require('node:url');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3;
const baseURI=pathToFileURL(path.resolve(__dirname,'..')+path.sep).href;
const read=url=>fs.readFileSync(fileURLToPath(new URL(url,baseURI)));
const text=url=>read(url).toString();
const search='?district=verve&revision=street&laundry=trial&ida=review';
const bytes=url=>{const b=read(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const flags=search.slice(1).split('&');
const site=text('js/places/wash-fitting.js');
for(const omitted of [...flags,'remote']){
 const location={hostname:omitted==='remote'?'example.org':'localhost',search:'?'+flags.filter(f=>f!==omitted).join('&')};
 const off={THREE,location,URLSearchParams,WashTrial:{},IdaStudy:{}};
 vm.runInNewContext(site,off);
 assert.equal(off.WashFitting,null);
 vm.runInNewContext(text('js/places/wash-house.js'),off);
 assert.equal(off.WashHouse.prime.name,'load');
}
const html=text('index.html');
const scripts=['residents/ida-study','places/wash-fitting','places/wash-house'].map(name=>html.indexOf('js/'+name+'.js'));
assert(scripts[0]>0&&scripts[0]<scripts[1]&&scripts[1]<scripts[2]);
const blank=new Proxy({},{get:()=>()=>{}});
const fetch=async url=>({ok:true,arrayBuffer:async()=>bytes(url)});
let powered=true,blocked=false;
const player={pos:new V(245,.174,367.3)},scene=new THREE.Scene();
const events=[];
const ctx=vm.createContext({THREE,V3:V,console,URL,URLSearchParams,Blob,TextDecoder,AbortController,fetch,
 window:{},document:{baseURI,createElement:()=>({getContext:()=>blank})},navigator:{userAgent:'node'},
 location:{hostname:'127.0.0.1',search},scene,player,CELL:64,N:16,SW:4,ROAD_SECTIONS:{local:{parking:1}},
 weatherCeilings:[],clamp:THREE.MathUtils.clamp,wrapA:a=>Math.atan2(Math.sin(a),Math.cos(a)),
 groundY:()=>.174,shopLightingRoom:()=>({}),roomLightAt:()=>.56,cityPowerAt:()=>powered,pressureAtFixture:()=>1,
 rayWorld:(x,z,u,v,y,b,pad,glass,ignore)=>blocked?0:ignore?1:ctx.WashHouse.ray(new V(x,y,z),new V(u-x,b-y,v-z)),
 commonstreetAgentEvent:(e,data)=>events.push([e,data]),PoliceDepartment:{touch(){}},noise(){},toast(){},
 roomLightMaterial:m=>m,plainBox(){},cyl(){},shadeFixture(){},addGeo(){}});
ctx.self=ctx;
const run=src=>vm.runInContext(src,ctx);
function section(file,from,to){
 const src=text('js/'+file+'.js'),a=src.indexOf(from),b=src.indexOf(to,a+1);assert(a>=0&&b>a);
 run(src.slice(a,b));
}
THREE.FileLoader.prototype.load=function(url,done,progress,error){
 queueMicrotask(()=>{try{done(bytes(url));}catch(e){error(e);}});
};
THREE.TextureLoader.prototype.load=function(url,done){
 const t=new THREE.Texture();queueMicrotask(()=>done(t));return t;
};
run(text('lib/GLTFLoader.js'));run(text('lib/cannon.js'));
run('const CANNON=window.CANNON;');
section('core','function mergeGeos(','function flushBuckets(');
section('game','function sweepFootprint(','function sweepWalk(');
section('game','function pushOut(','function indexStatic(');
section('game','function traceBox(','function rayWorld(');
run(text('js/world.js').split('\n').filter(s=>/^(function (sideFrame|lrect)\(|const (lpt|SIDEANG)=)/.test(s)).join('\n'));
for(const name of ['vehicles/phys','streets/streets','buildings/access','buildings/interiors','city-works','scenery/city-fixtures',
 'residents/resident-assets','residents/ida-study','places/wash-trial','places/wash-fitting','places/wash-house'])run(text('js/'+name+'.js'));
const {shop,door,panels,machines,world,block}=run(`
 PH.w=new CANNON.World();PH.mat.prop=new CANNON.Material();
 const block={i:3,j:5,bld:[],x0:200,x1:248,z0:328,z1:376},M=sideFrame(block,'E');
 const door=registerDoor(M,-15.3,.027,.175,1.289,2.6,'glass');
 door.body=new CANNON.Body({mass:0});ACCESS.active.push(door);
 buildInterior({block,M,u0:-21.5,u1:-9.1,depth:6.65,door0:-15.98,door1:-14.62,row:RETAIL.laundry});
 ({shop:WashHouse,door,panels:CITY_WORKS.panels,machines:CITY_MACHINES.washers,world:PH.w,block});
`);
assert.equal(panels.length,10);assert(machines.every(m=>m.laundry));
const row=()=>shop.record()[0],step=dt=>{
 ctx.updateCityMachines(dt,player.pos);ctx.animateDoorBodies(dt);shop.tick(dt);
};
const at=(x,z)=>new V(x,.174,z);
const near=(a,b,t=1e-6)=>assert(Math.abs(a-b)<t,a+' vs '+b);
const guest=shop.destination();near(guest.x,242.3);near(guest.z,367.65);
const far=at(310,380),outside=at(245,367.3);
const go=p=>player.pos.copy(p);
async function load(){
 go(outside);await shop.prime();
 assert.equal(shop.error,null);assert.equal(world.bodies.length,1);assert.equal(shop.record().length,1);
 assert.equal(row().personId,'AH-R0001');assert.equal(row().activity,'Rest');
 near(row().position.x,240.38);near(row().position.z,368.95);
 assert(!scene.getObjectByName('Ida Mercer | Laundry basket'));
 let count=0;scene.traverse(o=>{if(o.userData.residentId==='AH-R0001')count++;});
 assert.equal(count,1);assert.equal(ctx.IdaStudy.acquire(),null);
}
function leave(){
 go(far);step(.05);assert(!row());assert.equal(world.bodies.length,0);
 assert.equal(ctx.ResidentAssets.resourceCount(),0);
}
async function cold(){
 let finish;
 const delayed=new Promise(resolve=>{finish=resolve;});
 ctx.fetch=async url=>{await delayed;return fetch(url);};
 const a=shop.prime();assert.equal(a,shop.prime());assert(!row());
 go(far);step(.05);finish();await a;
 assert(!row());assert.equal(events.length,0);assert.equal(world.bodies.length,0);
 ctx.fetch=async url=>url.endsWith('jacket.bin')?{ok:true,arrayBuffer:async()=>new ArrayBuffer(16)}:fetch(url);
 const warnings=[];ctx.console={...console,warn:(...args)=>warnings.push(args)};
 go(outside);await shop.prime();assert.match(shop.error,/matching/);assert(!row());
 assert.equal(warnings.length,1);ctx.console=console;
 ctx.fetch=fetch;
 for(let i=0;i<201;i++)step(.05);
 await load();assert.equal(events.length,1);
}
const node=n=>shop.root.getObjectByName(n);
const local=(x,y,z)=>shop.root.localToWorld(new V(x,y,z));
function materials(){
 let n=0;
 shop.root.traverse(o=>{
  if(!o.isMesh)return;
  const mat=o.material,attrs=o.geometry.attributes;
  assert(o.isSkinnedMesh&&mat.isMeshStandardMaterial&&mat.skinning);
  for(const name of ['position','normal','uv','skinWeight','skinIndex',...(mat.vertexColors?['color']:[])]){
   assert.equal(attrs[name].count,attrs.position.count);
  }
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  mat.onBeforeCompile(shader);
  assert(shader.vertexShader.includes('#include <skinning_vertex>'));
  assert(!shader.vertexShader.includes('templeCoverage'));
  assert(shader.fragmentShader.includes('uniform float shopAmbient;'));
  assert(shader.fragmentShader.includes('reflectedLight.indirectDiffuse*=shopAmbient;'));
  near(shader.uniforms.shopAmbient.value,.56);
  if(o.morphTargetInfluences){
   assert(mat.morphTargets&&shader.vertexShader.includes('#include <morphtarget_vertex>'));
   assert.equal(o.morphTargetInfluences.length,o.geometry.morphAttributes.position.length);
   for(const a of o.geometry.morphAttributes.position)assert.equal(a.count,attrs.position.count);
  }
  n++;
 });
 console.log(n,'skinned meshes with shop lighting and standard attribute bindings');
}
function bounds(name){
 const mesh=node(name),box=new THREE.Box3(),point=new V();
 for(let i=0;i<mesh.geometry.attributes.position.count;i++){
  mesh.boneTransform(i,point);
  box.expandByPoint(point);
 }
 return box;
}
function support(){
 const sole=bounds('Soles'),shoe=bounds('Shoes'),brake=bounds('Pedals'),deck=bounds('Trolley'),tyre=bounds('Castors');
 const wheelTop=deck.max.y;
 near(sole.min.y,0,.0001);near(tyre.min.y,0,.0001);near(wheelTop,.500);
 near(bounds('WashBasket').min.y,wheelTop,.0001);
 const pedalNear=Math.min(...node('Pedals').geometry.attributes.position.array.filter((v,i)=>i%3===0).map(Math.abs));
 const gap=pedalNear-Math.max(sole.max.x,shoe.max.x,-sole.min.x,-shoe.min.x);
 assert(gap>.11&&brake.min.y>.08);
 console.log('local sole, castor, deck, pedal lateral gap (m)',sole.min.y,tyre.min.y,wheelTop,gap);
}
function routes(){
 const origin=at(244.45,367.3),junction=at(239,367.3),north=at(239,362.6),south=at(239,372.5);
 let min=Infinity;
 for(const [start,end] of [[origin,junction],[junction,north],[north,south],[south,junction],[junction,origin]]){
  const point=end.clone();assert.equal(shop.push(point,.36,.174,{startX:start.x,startZ:start.z}),null);
  const gap=shop.movementClearance(start,end,.36,.174).distance;min=Math.min(min,gap);
 }
 assert(min>.53);
 for(const p of panels){
  const v=at(p.x,p.z);
  assert(!shop.interaction(v));
  assert.equal(ctx.worksAction(v).label,'RUN WASHER');
  assert(!shop.push(v,.36,.174));
  for(const b of block.bld)if(b.h>.32)assert.equal(ctx.pushOut(v,.36,b),null);
 }
 console.log('controls',panels.length,'entry, washer aisle, return min gap (m)',min);
}
function collision(){
 const point=local(0,0,.389);
 for(const z of [0,.25,.51]){
  for(const sign of [-1,1]){
   const a=local(sign*2,0,z),b=local(-sign*2,0,z-.08);
   const normal=shop.push(b,.36,.174,{startX:a.x,startZ:a.z});
   assert(normal&&shop.root.worldToLocal(b.clone()).x*sign>.45);
   assert(shop.movementClearance(b,b,.36,.174).distance>-.0001);
  }
 }
 for(const p of [point,shop.root.position.clone(),local(.30,0,.13)]){
  assert(shop.push(p,.36,.174));assert(shop.movementClearance(p,p,.36,.174).distance>-.0001,'respawn overlap');
 }
 const ray=(x,y,z,x1,z1)=>{const a=local(x,y,z),b=local(x1,y,z1);return shop.ray(a,b.sub(a));};
 assert(ray(-2,.482,.37,2,.37)<.41);assert(ray(-2,.615,.37,2,.37)<.43);
 assert(ray(-2,.28,.37,2,.37)===1);
 assert(ray(-2,2,.37,2,.37)===1);assert(ray(-2,1.46,0,2,0)<.6);
 assert(!shop.push(point,.36,3.65));
 // A real loose sphere lands on the exposed strip of the deck.
 const C=ctx.window.CANNON;
 const ball=new C.Body({mass:.25,shape:new C.Sphere(.021),collisionFilterGroup:4});
 ball.position.copy(local(.367,.60,.516));world.gravity.set(0,-9.81,0);world.addBody(ball);
 for(let i=0;i<100;i++)world.step(1/90);
 near(ball.position.y,.174+.50+.021,.001);world.removeBody(ball);
}
function advance(seconds,hz=30){for(let i=0;i<Math.round(seconds*hz);i++)step(1/hz);}
function visitor(hz,sign){
 const eyes=node('Ida').morphTargetInfluences,basket=node('Basket'),rest=basket.position.clone();
 const pos=local(sign*1.18,0,1.85);
 go(outside);advance(1,hz);assert.equal(row().activity,'Rest');
 go(pos);blocked=true;advance(1,hz);assert.equal(row().animationTime,0);near(eyes[3],0,.001);blocked=false;
 player.car={pos};advance(1,hz);player.car=null;assert.equal(row().animationTime,0);
 go(local(0,0,-1.04));advance(1,hz);assert.equal(row().animationTime,0);
 go(pos);advance(.45,hz);assert(sign*eyes[3]>.68);assert(eyes[1]>.15);
 const open=ctx.doorInteraction(outside,1.83);
 assert.equal(open.label,'OPEN DOOR');
 let maxLift=0,minGap=Infinity,steady=0,blink=0,elapsed=0,prior=0,stalled=false;
 const modes=new Set();
 while(elapsed<9){
  const t=row().animationTime;
  if(t>2.82&&!door.target){go(outside);open.fn();}
  if(t>5.35)go(pos);
  const dt=!stalled&&t>3.25?.38:1/hz;
  if(dt>.1)stalled=true;
  step(dt);elapsed+=Math.min(.12,dt);
  const {activity,animationTime:phase}=row();
  if(prior>0&&phase<prior)assert(prior>6.93&&phase===0);
  if(phase>0)assert(phase-prior<=Math.min(.12,dt)+1e-7);
  if(phase>2.62&&phase<2.81)assert(sign*eyes[3]>.59);
  if(activity==='Steady'){steady++;blink=Math.max(blink,eyes[0]);}
  prior=phase;modes.add(activity);
  maxLift=Math.max(maxLift,basket.position.y-rest.y);
  if(phase>0){
   const a=at(239,367.3),b=at(239,372.5);
   minGap=Math.min(minGap,shop.movementClearance(a,b,.36,.174).distance);
   for(const v of world.bodies[0].shapeOffsets)assert(Number.isFinite(v.x+v.y+v.z));
   if(phase>2.5&&phase<2.7){
    const q=basket.localToWorld(new V(-1,-.245,0)),v=basket.localToWorld(new V(1,-.245,0)).sub(q);
    assert(shop.ray(q,v)<.36);
    const walk=local(1.9,0,.34);assert(shop.push(walk,.36,.174,{...xy(local(-1.9,0,.34))}));
   }
  }
 }
 assert(stalled&&steady>1&&blink>.83&&door.phase===1);
 assert(minGap>.50&&maxLift>.14&&maxLift<.20);
 for(const m of ['Steady','Listen','Lift','Hold','Lower','Release','Recover','Rest'])assert(modes.has(m));
 assert.equal(row().activity,'Rest');assert(basket.position.distanceTo(rest)<1e-6);
 advance(9,hz);assert.equal(row().animationTime,0);
 go(outside);ctx.doorInteraction(outside,1.83).fn();advance(.7,hz);
 assert.equal(row().activity,'Steady');advance(1.4,hz);assert.equal(row().activity,'Rest');
 console.log(hz,'Hz | door interruption, return during release, lift (m), aisle (m), blink',maxLift,minGap,blink);
}
function xy(v){return {startX:v.x,startZ:v.z};}
function machine(){
 go(panels[3]);const action=()=>ctx.worksAction(player.pos);
 assert(!shop.interaction(player.pos));
 action().fn();assert.equal(action().label,'STOP WASHER');
 advance(8.5);action().fn();advance(10);assert.equal(row().activity,'Rest');
 action().fn();advance(9);powered=false;
 const m=machines[3],frozen=m.remaining;advance(2);near(m.remaining,frozen);assert.equal(row().activity,'Rest');
 powered=true;advance(31.5);assert.equal(row().activity,'Reach');
 assert(m.laundry.state.finished&&m.remaining===0&&action().label==='RUN WASHER');
 advance(1);const previous=shop.root;go(far);advance(2);
 assert(shop.root===previous&&row().basketHeld);
 go(guest);advance(4.2);assert.equal(row().activity,'Rest');
 leave();assert.equal(previous.children.length,0);
 console.log('Manual stop, paused supply, spin completion, return under load and release');
}
async function verify(){
 await cold();materials();support();routes();collision();
 for(const hz of [24,30,60])visitor(hz,hz===30?-1:1);
 machine();await load();advance(13);assert.equal(row().activity,'Rest');
 assert.equal(events.length,2);assert(events.every(([e])=>e==='residentReady'));
 leave();
}
const timeout=setTimeout(()=>{throw Error('Wash House did not complete the loading cycle');},60000);
verify().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>clearTimeout(timeout));
