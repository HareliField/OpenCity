/* Real Three geometry, physics and fixed steps. No renderer, city or audio. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const THREE=require('../lib/three.min.js'),V=THREE.Vector3;
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const html=read('index.html');
const study=['js/places/quay-review.js','js/places/quay-craft.js'];
assert(html.includes(study[0])&&html.indexOf(study[0])>html.indexOf('js/places/harbor.js')&&
 html.indexOf(study[1])>html.indexOf(study[0]));
for(const [hostname,search] of [['example.org','?quay=review'],['localhost',''],['127.0.0.1','?quay=1']]){
 const g=vm.createContext({location:{hostname,search},URLSearchParams});
 for(const file of study)vm.runInContext(read(file),g);
 assert.equal(g.QuayReview,null);assert.equal(g.QuayCraft,undefined);
}
const noop=()=>{},ink={fillRect:noop,beginPath:noop,moveTo:noop,lineTo:noop,closePath:noop,stroke:noop,
 fill:noop,strokeRect:noop,save:noop,restore:noop,translate:noop,scale:noop,fillText:noop,measureText:s=>({width:22*s.length})};
const document={createElement:()=>({getContext:()=>ink})};
const ctx=vm.createContext({window:{},console,THREE,URLSearchParams,noop,ink,document,
 location:{hostname:'127.0.0.1',search:'?quay=review'}});
const run=source=>vm.runInContext(source,ctx);
run(read('lib/cannon.js'));
run(`
 const CANNON=window.CANNON,clamp=THREE.MathUtils.clamp,V3=THREE.Vector3,lerp=THREE.MathUtils.lerp;
 const W=1024,HALF=8,CELL=64,COVE={z:838.8},QUALITY={level:2};
 const scene=new THREE.Scene(),MAT={},STATIC=[],STREET={materials:{},steps:[]};
 const ATLAS={mat:new THREE.MeshStandardMaterial()},atlasSlot=fn=>{fn(ink,512,128);return {u0:0,u1:1,v0:0,v1:1};};
 const signQuad=noop,plainBox=noop,cyl=noop,registerDeckBoards=noop,addGeo=noop;
 const player={pos:new V3(1086,.25,960.8)},camera={position:player.pos},_v=new V3();
 const weather={windX:0,windZ:0,gust:0,wetness:0},events=[];
 globalThis.commonstreetAgentEvent=(name,data)=>events.push({name,...data});
 let time=0;
 function tick(dt){time+=dt;physStep(dt);}
`);
const core=read('js/core.js');
run(core.slice(core.indexOf('function mergeGeos('),core.indexOf('function flushBuckets(')));
run(core.match(/function lin\(h\).*$/m)[0]);
for(const name of ['vehicles/phys','scenery/props','scenery/scenery','places/harbor','places/quay-review','places/quay-craft',
 'environment/microclimate','environment/coast','environment/flotation','scenery/soundings']){
 const file='js/'+name+'.js';if(html.includes(file))run(read(file));
}
run(`
 sampleBeachRelief();
 buildDockSeawall=noop;buildHarborBreakwater=noop;
 buildMooredBoat=()=>{throw Error('duplicate hull in study')};
 buildHarbor();physInit();
 for(const r of STREET.steps)physBox(r.x0,r.x1,.005,r.y,r.z0,r.z1);
 for(const r of STATIC)physBox(r.x0,r.x1,r.y0,r.h,r.z0,r.z1);
 const rim=STATIC.find(r=>r.x1===HARBOR.quay.x1&&r.h===.46&&r.z0<960.8&&r.z1>960.8);
 streamProp(QuayReview.landing.row);
`);
const {PH,PROPS,HARBOR,player,weather,tick,CANNON,events,rim}=run('({PH,PROPS,HARBOR,player,weather,tick,CANNON,events,rim})');
const {fleet,landing}=ctx.QuayReview;
const near=(a,b,t=.00001)=>assert(Math.abs(a-b)<=t,a+' vs '+b);
assert.equal(fleet.length,4);assert.equal(landing.edges.length,15);
assert.equal(rim.x0,1086.88);assert.equal(rim.y0,.25);
const shaders={uniforms:{},fragmentShader:'float sunTrail=1.;'};
ctx.QuayReview.waterContact(shaders);
assert.equal(shaders.uniforms.quayFrame.value.length,4);assert.match(shaders.fragmentShader,/occlusion=max/);
let triangles=0,bytes=0,draws=0;
for(const group of [landing.root,landing.row.node])group.traverse(o=>{
 if(!o.isMesh)return;
 draws++;const g=o.geometry;
 triangles+=(g.index?.count??g.attributes.position.count)/3;
 for(const a of Object.values(g.attributes)){assert(a.array.every(Number.isFinite));bytes+=a.array.byteLength;}
 bytes+=g.index?.array.byteLength||0;
});
console.log('Harbor candidate excluding existing world batches',{triangles,bytes,draws});
assert(triangles<100000&&bytes<8000000&&draws<100);
const trolley=landing.row.body;
tick(1/60);assert.equal(trolley.shapes.length,8);
const parked=trolley.position.clone();
assert(parked.z+.347<955-.12&&parked.z-.347>953.5);
trolley.wakeUp();trolley.velocity.x=1.2;
let clearance=Infinity,min=Infinity,max=-Infinity,tension=0,compressed=0;
let timberGap=Infinity,railGap=Infinity,lanyardGap=Infinity,lengthError=0,seatError=0;
const point=new V(),prev=new V(),mid=new V(),inv=new THREE.Quaternion();
const ray=new THREE.Raycaster();
function checkMooring(a,probe){
 const vertices=a.warps.geometry.attributes.position;
 inv.copy(a.root.quaternion).invert();
 if(probe)a.root.updateMatrixWorld(true);
 for(const [k,line] of a.lines.entries()){
  // Use the rings of the drawn tube, independently of the force calculation.
  let length=0;
  for(let i=0;i<9;i++){
   mid.set(0,0,0);
   for(let j=0;j<6;j++){
    point.fromBufferAttribute(vertices,(k*9+i)*6+j);
    mid.add(point);
    timberGap=Math.min(timberGap,a.b.side*(point.z-a.edge));
    point.sub(a.root.position).applyQuaternion(inv);
    const r=a.at(point.x/a.b.length);
    if(point.y<r.y+.018)railGap=Math.min(railGap,-a.b.side*point.z-r.w-.044);
   }
   mid.multiplyScalar(1/6);
   if(i===0)near(mid.distanceTo(line.dock),0,.0001);
   else length+=mid.distanceTo(prev);
   if(i===8)near(mid.distanceTo(line.current),0,.0001);
   prev.copy(mid);
  }
  lengthError=Math.max(lengthError,Math.abs(length-Math.max(line.rest,line.current.distanceTo(line.dock))));
 }
 for(const f of a.fenders){
  const centre=point.copy(f.group.position).applyQuaternion(a.root.quaternion).add(a.root.position);
  const half=f.diameter*f.group.scale.z*.5;
  const outside=a.b.side*(centre.z-a.edge)-half;
  assert(outside>=-.00001);
  if(f.compression>0)near(outside,0);
  const seat=prev.copy(f.fixed).applyQuaternion(a.root.quaternion).add(a.root.position);
  near(a.b.side*(seat.z-centre.z),half);
  near(centre.y+.19,seat.y);
  if(probe){
   const paint=a.root.children.find(o=>o.material?.name==='Weathered topsides');
   ray.set(centre.setY(centre.y+.19),mid.set(0,0,a.b.side));
   const hit=ray.intersectObject(paint,false)[0];
   assert(hit,'upper fender shoulder alongside painted hull');
   seatError=Math.max(seatError,Math.abs(hit.distance-half));
  }
  near(a.body.shapeOffsets[f.index].distanceTo(f.group.position),0);
  near(a.body.shapes[f.index].halfExtents.z,half,.001);
  const cap=prev.set(0,.337,0).applyQuaternion(f.group.quaternion).add(f.group.position);
  for(let i=0;i<=8;i++){
   point.set(0,(i/8-.5)*f.link.scale.y,0).applyQuaternion(f.link.quaternion).add(f.link.position);
   if(i===0)near(point.distanceTo(cap),0);
   if(i===8)near(point.distanceTo(f.eye),0);
   const r=a.at(point.x/a.b.length);
   lanyardGap=Math.min(lanyardGap,Math.hypot(point.z+a.b.side*r.w,point.y-r.y+.027)-.044-.012);
  }
 }
}
for(const hz of [24,30,60]){
 for(const side of [0,-1,1]){
  Object.assign(weather,{windZ:16*side,windX:6*side,gust:side?17.09:0,wetness:side>0?.88:0});
  for(let i=0;i<5*hz;i++){
   tick(i===hz&&hz===30?.37:1/hz);
   for(const a of fleet){
    checkMooring(a,i%6===0);
    near(a.body.position.distanceTo(a.root.position),0,.0001);
    assert(a.body.shapes.length>17&&a.body.type===CANNON.Body.KINEMATIC);
    const {state:s}=a;
    assert(Object.values(s).every(Number.isFinite));
    min=Math.min(s.heave,min);max=Math.max(s.heave,max);
    assert(Math.abs(s.roll)<=.067&&Math.abs(s.pitch)<=.067&&Math.abs(s.yaw)<=.016);
    for(const r of a.stations){
     const p=new V(r.x,r.y-.027,-a.b.side*r.w).applyQuaternion(a.root.quaternion).add(a.root.position);
     clearance=Math.min(clearance,a.b.side*(p.z-a.edge)-.044);
    }
    for(const f of a.fenders)compressed=Math.max(compressed,f.compression);
    for(const l of a.lines){
     const p=l.local.clone().applyQuaternion(a.root.quaternion).add(a.root.position);
     near(p.distanceTo(l.current),0);tension=Math.max(tension,-l.slack);
    }
   }
  }
  assert.equal(ctx.QuayCraft.rain.value,weather.wetness);
  if(side)assert(fleet.every(a=>Math.sign(a.state.across)===side),'wind change visible in sway');
 }
}
console.log('Gust bounds in metres',{min,max,clearance,compressed,tension,timberGap,railGap,lanyardGap,lengthError,seatError});
assert(seatError<.001);
assert(timberGap>.01&&railGap>.01&&railGap<Infinity&&lanyardGap>.01&&lengthError<.001);
assert(max-min>.08&&clearance>.12&&compressed>.01&&tension>0&&tension<.146);
assert(trolley.position.x>parked.x+.04&&landing.wheels[0].rotation.z<-.1);
near(trolley.position.y,parked.y,.012);
for(const wheel of landing.wheels){
 const p=trolley.pointToWorldFrame(new CANNON.Vec3(wheel.position.x,wheel.position.y-.42,wheel.position.z));
 near(p.y-.091,.25,.004);
}
const identities=fleet.map(a=>a.body);
player.pos.set(1098,1,1019);tick(1/30);
assert(fleet.every(a=>!a.detail.visible));
player.pos.set(101,1,405);tick(1/30);
assert(!landing.root.visible);
player.pos.set(1101,.25,953);tick(1/30);
assert(landing.root.visible&&fleet[0].detail.visible&&fleet.every((a,i)=>a.body===identities[i]));
// When the returned bottle is installed, use that exact fixture and its
// real water solver. Keep the harbor independent of optional loose cargo.
if(ctx.Soundings&&ctx.CoastalFloat){
 run(`
  PH.w.removeBody(PH.ground);
  physBox(1038,1200,-2.62,-2.42,880,1032);
  const shoreBarrier=physBox(1087.1,1088,-1,.47,955,969);
  shoreBarrier.shoreBoundary=true;
 `);
 player.pos.set(1086.18,.25,960.8);
 Object.assign(weather,{windX:2,windZ:0,gust:2});
 const bottle=PROPS.list.find(p=>p.t==='sealed-bottle');
 assert(bottle);near(bottle.x,1086.76);near(bottle.z,960.8);
 run("streamProp(PROPS.list.find(p=>p.t==='sealed-bottle'));");
 const b=bottle.body,p=b.position;
 near(b.mass,ctx.Soundings.mass);near(p.y,.356);
 const results=[];
 for(const hz of [24,30,60])for(const [attitude,angle] of [['flat',Math.PI/2],['cap',Math.PI-.07],['base',.07]]){
  run('time=0;PH.accumulator=0;');events.length=0;bottle.sea=null;bottle.inWater=false;
  p.set(1087.9,1.17,960.8);b.velocity.set(.4,-1,0);b.angularVelocity.setZero();
  b.quaternion.setFromEuler(0,0,angle);b.aabbNeedsUpdate=true;b.wakeUp();
  for(let i=0;i<hz*6;i++)tick(1/hz);
  const axis=b.quaternion.vmult(new CANNON.Vec3(0,1,0));
  const tilt=Math.acos(Math.min(1,Math.abs(axis.y)))*180/Math.PI;
  const lift=p.y-ctx.CoastalSea.sample(p.x,p.z,6,weather).y;
  const contact=ctx.CoastalSea.cityContact().uniforms.contactState.value;
  assert(bottle.inWater&&events.length===1&&contact.x===1&&contact.y===1);
  assert(tilt>60&&lift>0&&lift<.08);
  results.push({hz,attitude,tilt:+tilt.toFixed(2),lift:+lift.toFixed(4),splash:events.length});
 }
 console.table(results);
 // Use the same fixture against the installed toe rail without a barrier
 // between it and the timber. Count the first rebound, not resting contacts.
 for(const hz of [24,30,60]){
  p.set(1086.94,.89,960.8);b.velocity.set(0,-1.7,0);b.angularVelocity.setZero();
  b.quaternion.setFromEuler(Math.PI/2,0,0);b.aabbNeedsUpdate=true;b.wakeUp();
  let rebounds=0,vy=b.velocity.y;
  const count=()=>{
   if(vy<-.5&&b.velocity.y>.04)rebounds++;
   vy=b.velocity.y;
  };
  PH.w.addEventListener('postStep',count);
  for(let i=0;i<hz;i++)tick(1/hz);
  PH.w.removeEventListener('postStep',count);
  console.log('Rail',hz,{rebounds,base:p.y-.0335});
  assert(rebounds<4);near(p.y-.0335,.46,.004);
 }
}
// Measure each axle path after the solver at 90 Hz, independently of the
// render rate. A rebounding wheel can briefly lose support at the end cap.
const {wheels,row}=landing;
assert.equal(trolley.mass,41);assert.equal(wheels.length,4);
const results=[];
function roll(hz,name,vx,vz,turn=0){
 const bumper=name==='cap';
 // A low obstruction under the platform stops the front tyres first.
 const block=name==='wheel stop'?run('physBox(1093.60,1093.68,.25,.362,952,954)'):null;
 trolley.position.set(bumper?1114.42:1092.27,.67,953);
 trolley.quaternion.set(0,0,0,1);trolley.aabbNeedsUpdate=true;
 trolley.velocity.set(vx,0,vz);trolley.angularVelocity.set(0,turn,0);trolley.wakeUp();
 const paths=wheels.map((w,i)=>({last:trolley.pointToWorldFrame(trolley.shapeOffsets[i+4]),
  angle:w.rotation.z,metres:0,rolled:0}));
 let lift=0,hit=false;
 const measure=()=>{
  if(block&&!hit)hit=PH.w.contacts.some(c=>(c.bi===block||c.bj===block)&&
   [5,7].some(i=>c.si===trolley.shapes[i]||c.sj===trolley.shapes[i]));
  for(const [i,p] of paths.entries()){
   const w=wheels[i],at=trolley.pointToWorldFrame(trolley.shapeOffsets[i+4]);
   const axle=trolley.shapeOrientations[i+4].vmult(new CANNON.Vec3(0,1,0));
   near(axle.x,Math.sin(w.rotation.y));near(axle.z,Math.cos(w.rotation.y));
   lift=Math.max(lift,Math.abs(at.y-.341));
   p.metres+=Math.hypot(at.x-p.last.x,at.z-p.last.z);
   p.rolled+=Math.abs(w.rotation.z-p.angle)*.091;
   p.last=at;p.angle=w.rotation.z;
  }
 };
 PH.w.addEventListener('postStep',measure);
 for(let i=0;i<4*hz;i++)tick(hz===30&&i===15?.37:1/hz);
 PH.w.removeEventListener('postStep',measure);
 const slip=Math.max(...paths.map(p=>Math.abs(p.metres-p.rolled)));
 const travel=paths.map(p=>p.metres);
 if(block){
  assert(hit&&lift<.025&&slip<.025&&trolley.position.x+.527+.091<=1093.60);
  PH.w.removeBody(block);
 }else assert(slip<(bumper?.012:.001)&&lift<(bumper?.012:.002));
 assert(Math.min(...travel)>.15);
 if(turn)assert(Math.max(...travel)-Math.min(...travel)>.05);
 if(bumper)assert(trolley.position.x+.695<=1115.88);
 assert.equal(trolley.sleepState,CANNON.Body.SLEEPING);
 const stopped=trolley.position.clone();
 for(let i=0;i<hz/2;i++)tick(1/hz);
 near(stopped.distanceTo(trolley.position),0);
 for(const [i,w] of wheels.entries())near(w.rotation.z,paths[i].angle);
 for(const [i,sign] of [[2,-1],[3,1]]){
  const centre=trolley.shapeOffsets[i];
  near(centre.x,sign*.318);near(centre.y-trolley.shapes[i].halfExtents.y,.284-.42);
 }
 results.push({hz,name,metres:+travel[0].toFixed(4),slip:+slip.toFixed(6),lift:+lift.toFixed(6)});
}
Object.assign(weather,{windX:0,windZ:0,gust:0,wetness:0});
for(const hz of [24,30,60]){
 roll(hz,'slow',.42,0);roll(hz,'fast',1.55,0);roll(hz,'along boards',0,-.85);
 roll(hz,'yaw',1.25,0,.53);roll(hz,'cap',1.6,0);roll(hz,'wheel stop',1.6,0);roll(hz,'reverse',-.85,0);
}
console.table(results);
// Sync through the real prop renderer and unload the sleeping body.
row.wasAwake=true;
run('updProps(.4,1090,953)');
const before=trolley.position.clone(),angles=wheels.map(w=>w.rotation.z);
run('updProps(.4,980,875)');
assert(!row.body&&!PROPS.active.has(row));
run('updProps(.4,1090,953)');tick(1/30);
assert(row.body!==trolley&&row.body.shapes.length===8&&PROPS.active.has(row));
near(row.body.position.distanceTo(before),0);
for(const [i,w] of wheels.entries()){
 near(w.rotation.z,angles[i]);
 const axis=row.body.shapeOrientations[i+4].vmult(new CANNON.Vec3(0,1,0));
 near(axis.x,Math.sin(w.rotation.y));near(axis.z,Math.cos(w.rotation.y));
}
// Press into the handle through the walking collision path after reload.
// Small impulses should not flip a yoke as the weight settles.
const {collideProps,updProps}=run('({collideProps,updProps})');
for(const hz of [24,30,60]){
 const dt=1/hz,dx=1.55*dt,x=row.body.position.x,z=row.body.position.z;
 player.pos.set(x-2,.25,z);
 const start=wheels.map(w=>w.rotation.y);
 for(let i=0;i<hz*3;i++){
  const startX=player.pos.x;
  player.pos.x+=dx;
  collideProps(player.pos,.36,.25,{dt,dx,dz:0,startX,startZ:z});
  tick(dt);updProps(dt,player.pos.x,player.pos.z);
  for(const [j,w] of wheels.entries())assert(Math.abs(w.rotation.y-start[j])<.4);
 }
 const move=row.node.position.x-x;
 assert(move>.7&&move<1&&Math.abs(row.node.position.z-z)<.005);
 console.log('Walking push',hz,move);
 for(let i=0;i<4*hz;i++)tick(dt);
}
console.log('Quay gate, four hulls, protected access, contact and return passed.');
