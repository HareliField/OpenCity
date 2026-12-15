// Local compact coast only. Real fixed steps, boat meshes, tide, lighthouse
// layout and pedestrian clearances, without creating a browser or renderer.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3;
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const noop=()=>{},ink=new Proxy({measureText:s=>({width:s.length*18})},{get:(o,k)=>o[k]||noop});
const signs=[];
ink.fillText=text=>signs.push(text);
const scene=new THREE.Scene(),document={createElement:()=>({getContext:()=>ink})};
const ctx=vm.createContext({window:{},TextDecoder,self:{URL},navigator:{userAgent:"node"},THREE,scene,console,assert,URLSearchParams,document,ink,noop,
 CompactCity:{},location:{hostname:'127.0.0.1',search:'?swell=review&beacon=review&q=2'},
 layout:JSON.parse(read('models/scenery/cove-layout.json'))});
const run=source=>vm.runInContext(source,ctx);
const source=name=>read('js/'+name+'.js');
function load(name){run(source(name));}
function part(name,begin,end){
 const file=source(name),start=file.indexOf(begin),stop=file.indexOf(end,start);
 assert(start>=0&&stop>start,name+' '+begin);run(file.slice(start,stop));
}
const near=(a,b,tol=1e-5)=>assert(Math.abs(a-b)<tol,a+' vs '+b);
for(const file of ['cannon','GLTFLoader','SkeletonUtils'])run(read('lib/'+file+'.js'));
run(`
 const CANNON=window.CANNON,clamp=THREE.MathUtils.clamp,V3=THREE.Vector3,lerp=THREE.MathUtils.lerp;
 const W=448,N=16,CELL=64,HALF=8,QUALITY={level:2},qp=new URLSearchParams(location.search);
 const STREET_TERRAIN=new Map(),cellKey=(x,z)=>clamp(Math.floor(x/CELL),0,N-1)*N+clamp(Math.floor(z/CELL),0,N-1);
 const MAT={},STATIC=[],STREET={materials:{},steps:[]},LOWSHADOW=false,COVER_SHADER='';
 const ATLAS={mat:new THREE.MeshStandardMaterial()},atlasSlot=fn=>{fn(ink,512,128);return {u0:0,u1:1,v0:0,v1:1};};
 const northBeachSpit=noop;
 const signQuad=noop,plainBox=noop,cyl=noop,registerDeckBoards=noop,addGeo=noop,worksBeam=noop;
 const player={pos:new V3(533.475,.25,393.9)},camera={position:player.pos};
 const weather={windX:1,windZ:.35,gust:1.1,wetness:0},events=[];
 const WATERT={value:0},climateUniforms={},REFL={uniforms:{},hide:[],waterBounds:[]};
 const TLD={load:()=>new THREE.Texture()},pbr=()=>new THREE.MeshStandardMaterial();
 globalThis.commonstreetAgentEvent=(name,data)=>events.push({name,...data});
 let time=0;
 function tick(dt){time+=dt;WATERT.value=time;physStep(dt);}
`);

part('core','const wrapA=','let SEED=');
part('core','function mergeGeos(','function flushBuckets(');
part('core','const WETCODE=','function makeWet(');
run(source('core').match(/function lin\(h\).*$/m)[0]);
part('game','function pushOut(','function indexStatic(');
for(const name of ['vehicles/phys','residents/chars','scenery/props','scenery/scenery','places/harbor','places/quay-review','places/quay-craft','places/coast-transit',
 'environment/microclimate','environment/swell-review','environment/pier-review','environment/coast','places/lighthouse'])load(name);
// Optional loose-body studies can coexist with the fixed harbor. A clean
// game install still runs all four hulls, the entire circuit and its IK.
const loose=['environment/flotation','scenery/soundings'];
const includesLoose=loose.every(name=>fs.existsSync(path.join(__dirname,'../js',name+'.js')));
if(includesLoose)for(const name of loose)load(name);
run(`
 prepareCove(layout);sampleBeachRelief();
 buildMooredBoat=()=>{throw Error('duplicate hull in compact harbor')};
 buildHarbor();physInit();
 for(const d of STREET.steps)physBox(d.x0,d.x1,.005,d.y,d.z0,d.z1);
 for(const r of STATIC)if(!r.walkIgnore)physBox(r.x0,r.x1,r.y0,r.h,r.z0,r.z1);
 streamProp(QuayReview.landing.row);
`);
const {HARBOR,COVE,STATIC,STREET,player,weather,events,PH,tick,harborWalkingLimit,pushOut,collideCove,coveFloorAt,PROPS}=
 run('({HARBOR,COVE,STATIC,STREET,player,weather,events,PH,tick,harborWalkingLimit,pushOut,collideCove,coveFloorAt,PROPS})');
const {fleet,landing}=ctx.QuayReview;
assert.equal(fleet.length,4);
assert.equal(HARBOR.basin.x0,462);assert.equal(HARBOR.basin.z0,304);
assert.equal(COVE.x,483);near(COVE.z,262.8);
assert.equal(harborWalkingLimit(303.8),null);assert.equal(harborWalkingLimit(305),462);
assert.equal(harborWalkingLimit(377),540);assert.equal(harborWalkingLimit(395),547);
assert.equal(harborWalkingLimit(412),536);assert.equal(harborWalkingLimit(405),511);
assert.equal(fleet[1].b.type,'launch');near(fleet[1].origin.x,535);near(fleet[1].origin.z,391.344);
assert.equal(landing.row.t,'landing-trolley');
assert(signs.includes('BOARD HERE')&&signs.includes('HARBOR LOOP'));
const bottle=PROPS.list.find(o=>o.t==='sealed-bottle');
if(includesLoose){assert(bottle);near(bottle.x,510.76);near(bottle.z,384.8);}
else assert.equal(bottle,undefined);
const water=run('buildCoastalWater({z0:56,z1:456})');
const shader={...THREE.ShaderLib.standard,uniforms:{}};
water.material.onBeforeCompile(shader);
assert(shader.fragmentShader.includes('p.x-488.,abs(p.y-188.16)'));
if(shader.fragmentShader.includes('sunHit-vec2('))assert(shader.fragmentShader.includes('sunHit-vec2(543.,188.16)'));
assert(!/undefined|NaN|430\.08/.test(shader.fragmentShader));
assert(shader.uniforms.quayFrame.value.length===4);
assert(shader.fragmentShader.includes('bubbles=max(bubbles,trailFoam'), 'wake was compiled');
assert.equal(run('REFL.waterBounds.length'),1);
// A path to the middle berth and the boarding mark never crosses a tire,
// a bollard, a toe rail or a missing walkable board.
function freeAt(x,z){
 const p=new V(x,.25,z);
 assert(STREET.steps.some(d=>x>=d.x0&&x<=d.x1&&z>=d.z0&&z<=d.z1&&d.y===.25));
 for(const r of STATIC){
  if(r.walkIgnore||r.y0>1.92||r.h<.4)continue;
  assert(!pushOut(p,.36,r),'obstructed at '+[x,z]);
 }
}
for(let z=304;z<395;z+=.1)freeAt(459.4,z);
for(let x=459.4;x<546.2;x+=.08)freeAt(x,395);
for(let z=395;z>393.8;z-=.04)freeAt(533.475,z);
let h=.02;
for(let x=COVE.x-5.17;x<COVE.x-1.02;x+=.07){
 const p=new V(x,h,COVE.z-.025);h=coveFloorAt(p.x,p.z,h,.02);
 assert.equal(collideCove(p,.36,h),null);
}
for(let i=0;i<ctx.layout.steps*6;i++){
 const angle=Math.PI+2*Math.PI*(i+.04)/(6*ctx.layout.stepsPerTurn);
 const p=new V(COVE.x+1.08*Math.cos(angle),h,COVE.z-1.08*Math.sin(angle));
 h=coveFloorAt(p.x,p.z,h,.02);assert.equal(collideCove(p,.36,h),null);
}
near(h,ctx.layout.gallery,.001);
for(const hz of [24,30,60]){
 weather.gust=hz===30?13:2;
 for(let k=0;k<2*hz;k++){
  tick(k===4?.37:1/hz);
  for(const a of fleet){
   assert(a.body&&a.body.world===PH.w);
   assert(a.root.position.distanceTo(a.body.position)<1e-4);
   assert(Math.abs(a.state.heave)<=.3&&a.clearance>0);
  }
 }
}
console.log('Compact coast passed. Clear promenade and berths, keeper stairs, sampled sea and four tracked hulls.');
async function asset(id){
 const data=JSON.parse(read('models/'+id+'.json'));
 if(data.materials)data.materials=data.materials.map(({name})=>({name}));
 return new Promise((ok,no)=>new THREE.GLTFLoader().parse(JSON.stringify(data),'',ok,no));
}
async function onboard(){
 ctx.anim=await asset('anim_x');ctx.avatar=await asset('Male_Adult_07');
 run(`
  addAnimSource('x',anim,0,null);
  addTemplate('Male_Adult_07',avatar,'player','x',{idle:'idle',walk:'walk',run:'run'});
  Object.assign(player,{c:makeChar('Male_Adult_07',{shadow:true}),hp:100,down:0,car:null,yaw:Math.PI,personId:'visitor'});
 `);
 const route=ctx.CoastTransit,launch=fleet[1],button=()=>route.interaction(player);
 const step=dt=>{tick(dt);route.tick(dt,player);};
 const world=node=>node.getWorldPosition(new V()),local=node=>launch.root.worldToLocal(world(node));
 // r128's CPU skinning path needs WebGL-normalized values in floats.
 const meshes=[];
 player.c.root.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return;
  meshes.push(mesh);
  for(const key of ['position','skinWeight']){
   const a=mesh.geometry.attributes[key];if(!a?.normalized)continue;
   const max={Int16Array:32767,Uint16Array:65535,Uint8Array:255}[a.array.constructor.name];
   assert(max);
   const values=new Float32Array(a.count*a.itemSize);
   for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)
    values[i*a.itemSize+j]=Math.max(-1,a[['getX','getY','getZ','getW'][j]](i)/max);
   mesh.geometry.setAttribute(key,new THREE.BufferAttribute(values,a.itemSize));
  }
 });
 function contact(){
  const {deck,seat}=launch.pilot,inverse=launch.root.matrixWorld.clone().invert();
  const shoe=[Infinity,Infinity],q=new V();let cushion=Infinity;
  for(const mesh of meshes){
   for(let i=0;i<mesh.geometry.attributes.position.count;i++){
    mesh.boneTransform(i,q).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse);
    const side=q.z>0?1:0;
    shoe[side]=Math.min(shoe[side],q.y-deck);
    if(Math.abs(q.x-seat.x)<.255&&Math.abs(q.z)<.28)cushion=Math.min(cushion,q.y-seat.y);
   }
  }
  near(shoe[0],0,.004);near(shoe[1],0,.004);
  assert(cushion>=-.012&&cushion<.003,'seat clearance '+cushion);
 }
 const wake=shader.uniforms.launchWash.value,model=player.c.root,body=launch.body;
 const reset=()=>{player.pos.set(533.475,.25,393.9);player.yaw=Math.PI;model.position.copy(player.pos);};
 const press=label=>{const b=button();assert.equal(b?.label,label);b.fn();b.fn();};
 const log=()=>Array.from(events).filter(e=>e.name==='launch').map(e=>e.action);
 const blocked=()=>ctx.peds=[{pos:new V(533.475,.25,393.9)}];
 reset();blocked();press('BERTH BUSY');assert(!route.active);ctx.peds=[];
 player.pos.z=394.4;freeAt(player.pos.x,player.pos.z);assert.equal(button().label,'HARBOR LOOP');
 ctx.Handling={held:{}};assert.equal(button(),null);ctx.Handling=null;
 player.pos.z=397.8;assert.equal(button(),null);reset();
 press('HARBOR LOOP');for(let i=0;i<45;i++)step(1/30);
 press('CANCEL');for(let i=0;i<50;i++)step(1/30);
 assert(!route.active);assert.deepEqual(log(),['boarding','cancel','ashore']);
 for(const hz of [24,30,60]){
  const sign=hz===30?-1:1,wind=hz===24?1:13;
  Object.assign(weather,{windX:sign*wind,windZ:sign*.71*wind,gust:wind*1.42,wetness:hz===24?0:1});
  events.length=0;reset();
  const other=fleet.filter(a=>a!==launch);
  let closest=Infinity,gripError=0,maxX=0,leastZ=Infinity,slowed=false,resumed=false,
   visibleWash=false,midStep=false,loaded=false;
  press('HARBOR LOOP');
  for(let k=0;k<65*hz;k++){
   step(k===13*hz?.37:1/hz);
   const s=launch.trip,r=launch.root;
   assert(s&&route.active&&player.c.root===model&&model.visible);
   assert(launch.body===body&&launch.body.world===PH.w);
   assert(r.position.distanceTo(body.position)<1e-4);
   assert(Math.abs(s.speed)<=4.401&&Math.abs(launch.state.roll)<.068);
   assert(r.quaternion.toArray().every(Number.isFinite));
   if(s.phase==='boarding'&&s.elapsed>1.13&&s.elapsed<1.33){
    const foot=world(player.c.bones.RightFoot);
    near(foot.y-.107,.466,.003);near(foot.z,393.234,.003);midStep=true;
   }
   if(s.phase==='outward'||s.phase==='return'){
    assert(!launch.warps.visible&&s.load===78);
    assert(other.every(a=>a.warps.visible&&a.root.position.distanceTo(a.origin)<.45));
    if(s.speed>3.4&&!slowed){press('SLOW');slowed=true;}
    if(slowed&&!resumed&&s.speed<2.21){press('CRUISE');resumed=true;}
    if(s.speed>4&&wake.every(row=>row.z>.2))visibleWash=true;
    if(s.travel>25&&!loaded){contact();loaded=true;}
    near(local(player.c.bones.LeftFoot).y,.549,.001);
    for(const side of ['Left','Right']){
     const q=launch.pilot.wheel.worldToLocal(world(player.c.bones[side+'Knuckle']));
     gripError=Math.max(gripError,Math.abs(q.x-.001),Math.abs(Math.hypot(q.y,q.z)-.215));
    }
    maxX=Math.max(maxX,r.position.x);leastZ=Math.min(leastZ,r.position.z);
    // Both gunwales including the rub strip. Check every hull station
    // against every deck, also on the inside of the turn.
    for(const station of launch.stations)for(const side of [-1,1]){
     const point=r.localToWorld(new V(station.x,station.y,side*(station.w+.044)));
     for(const d of HARBOR.docks){
      const dx=Math.max(0,d.x0-point.x,point.x-d.x1),dz=Math.max(0,d.z0-point.z,point.z-d.z1);
      closest=Math.min(closest,Math.hypot(dx,dz));
     }
    }
   }
   if(s.phase==='berthed')break;
  }
  assert(midStep&&loaded&&slowed&&resumed&&visibleWash);
  assert(maxX>566.9&&leastZ<366.5&&closest>.19&&gripError<.009);
  assert(launch.warps.visible&&launch.root.position.distanceTo(launch.origin)<.37);
  blocked();press('BERTH BUSY');assert(route.active);ctx.peds=[];
  press('STEP ASHORE');
  for(let k=0;k<5*hz;k++)step(1/hz);
  assert(!route.active&&launch.trip===null&&launch.body===body);
  near(player.pos.z,393.9);near(player.pos.y,.25);
  assert(wake.every(q=>q.z===0));
  assert.deepEqual(log(),['boarding','seated','depart','slow','cruise','astern','arrived','moored','disembarking','ashore']);
  console.log(hz+' Hz. Hull clearance '+closest.toFixed(3)+' m, rim placement error '+(1000*gripError).toFixed(1)+' mm.');
 }
 // A change of location releases the rig and restores the same boat.
 press('HARBOR LOOP');for(let i=0;i<375;i++)step(1/30);
 assert(launch.root.position.distanceTo(launch.origin)>12);
 route.leave(player);step(1/30);
 assert(!route.active&&launch.body===body&&body.velocity.length()<1);
 assert(launch.warps.visible&&launch.root.position.distanceTo(launch.origin)<.37);
 assert.equal(log().at(-1),'reset');
}
onboard().catch(error=>{console.error(error);process.exitCode=1;});
